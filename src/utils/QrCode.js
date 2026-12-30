// A small QR encoder for room invites: byte mode, medium error correction, versions 1-10.
// It runs locally so an invite never goes to a third-party image service.
const ECC_PER_BLOCK = [10, 16, 26, 18, 24, 16, 18, 22, 22, 26];
const BLOCKS = [1, 1, 1, 2, 2, 4, 4, 4, 5, 5];
const MASKS = [
    (x, y) => (x + y) % 2 === 0,
    (x, y) => y % 2 === 0,
    x => x % 3 === 0,
    (x, y) => (x + y) % 3 === 0,
    (x, y) => (Math.floor(x / 3) + Math.floor(y / 2)) % 2 === 0,
    (x, y) => x * y % 2 + x * y % 3 === 0,
    (x, y) => (x * y % 2 + x * y % 3) % 2 === 0,
    (x, y) => ((x + y) % 2 + x * y % 3) % 2 === 0
];
const bit = (value, index) => (value >>> index & 1) === 1;

function rawModules(version) {
    let result = (16 * version + 128) * version + 64;
    if (version >= 2) {
        const align = Math.floor(version / 7) + 2;
        result -= (25 * align - 10) * align - 55;
        if (version >= 7) result -= 36;
    }
    return result;
}
function dataCodewords(version) { return Math.floor(rawModules(version) / 8) - ECC_PER_BLOCK[version - 1] * BLOCKS[version - 1]; }

function multiply(x, y) {
    let z = 0;
    for (let index = 7; index >= 0; index--) { z = z << 1 ^ (z >>> 7) * 0x11d; z ^= (y >>> index & 1) * x; }
    return z;
}
function divisor(degree) {
    const result = new Array(degree - 1).fill(0).concat(1);
    let root = 1;
    for (let round = 0; round < degree; round++) {
        for (let index = 0; index < degree; index++) {
            result[index] = multiply(result[index], root);
            if (index + 1 < degree) result[index] ^= result[index + 1];
        }
        root = multiply(root, 2);
    }
    return result;
}
function remainder(data, generator) {
    const result = generator.map(() => 0);
    for (const value of data) {
        const factor = value ^ result.shift();
        result.push(0);
        generator.forEach((coefficient, index) => { result[index] ^= multiply(coefficient, factor); });
    }
    return result;
}

function encodeData(bytes, version) {
    const bits = [];
    const append = (value, length) => { for (let index = length - 1; index >= 0; index--) bits.push(value >>> index & 1); };
    append(4, 4);
    append(bytes.length, version < 10 ? 8 : 16);
    for (const value of bytes) append(value, 8);
    const capacity = dataCodewords(version) * 8;
    append(0, Math.min(4, capacity - bits.length));
    append(0, (8 - bits.length % 8) % 8);
    for (let pad = 0xec; bits.length < capacity; pad ^= 0xec ^ 0x11) append(pad, 8);
    return Array.from({ length: bits.length / 8 }, (_, index) => parseInt(bits.slice(index * 8, index * 8 + 8).join(''), 2));
}
function interleave(data, version) {
    const count = BLOCKS[version - 1], ecc = ECC_PER_BLOCK[version - 1], raw = Math.floor(rawModules(version) / 8);
    const shortBlocks = count - raw % count, shortLength = Math.floor(raw / count), generator = divisor(ecc), blocks = [];
    for (let index = 0, offset = 0; index < count; index++) {
        const length = shortLength - ecc + (index < shortBlocks ? 0 : 1), part = data.slice(offset, offset + length);
        offset += length;
        const check = remainder(part, generator);
        if (index < shortBlocks) part.push(null);
        blocks.push(part.concat(check));
    }
    return blocks[0].flatMap((_, column) => blocks.map(block => block[column])).filter(value => value !== null);
}

function penalty(modules) {
    const size = modules.length;
    let score = 0, dark = 0;
    for (const lines of [modules, modules[0].map((_, x) => modules.map(row => row[x]))]) for (const line of lines) {
        let run = 1;
        for (let index = 1; index <= size; index++) {
            if (index < size && line[index] === line[index - 1]) { run++; continue; }
            if (run >= 5) score += run - 2;
            run = 1;
        }
        const text = line.map(value => value ? 1 : 0).join('');
        for (let index = 0; index + 11 <= size; index++) if (['10111010000', '00001011101'].includes(text.slice(index, index + 11))) score += 40;
    }
    for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
        if (modules[y][x]) dark++;
        if (x && y && modules[y][x] === modules[y - 1][x] && modules[y][x] === modules[y][x - 1] && modules[y][x] === modules[y - 1][x - 1]) score += 3;
    }
    return score + Math.floor(Math.abs(dark * 20 - size * size * 10) / (size * size)) * 10;
}

/** Returns a square matrix of booleans (true is dark), or null when the text is too long. */
export function qrMatrix(text) {
    const bytes = [...new TextEncoder().encode(text)];
    let version = 1;
    while (version <= 10 && 4 + (version < 10 ? 8 : 16) + bytes.length * 8 > dataCodewords(version) * 8) version++;
    if (!bytes.length || version > 10) return null;
    const size = version * 4 + 17;
    const modules = Array.from({ length: size }, () => new Array(size).fill(false));
    const reserved = Array.from({ length: size }, () => new Array(size).fill(false));
    const set = (x, y, dark) => { modules[y][x] = dark; reserved[y][x] = true; };

    for (let index = 0; index < size; index++) { set(6, index, index % 2 === 0); set(index, 6, index % 2 === 0); }
    for (const [cx, cy] of [[3, 3], [size - 4, 3], [3, size - 4]]) for (let dy = -4; dy <= 4; dy++) for (let dx = -4; dx <= 4; dx++) {
        const x = cx + dx, y = cy + dy, distance = Math.max(Math.abs(dx), Math.abs(dy));
        if (x >= 0 && x < size && y >= 0 && y < size) set(x, y, distance !== 2 && distance !== 4);
    }
    if (version > 1) {
        const count = Math.floor(version / 7) + 2, step = Math.ceil((size - 13) / (count * 2 - 2)) * 2;
        const positions = [6, ...Array.from({ length: count - 1 }, (_, index) => size - 7 - (count - 2 - index) * step)];
        positions.forEach((cy, row) => positions.forEach((cx, column) => {
            if (!row && !column || !row && column === count - 1 || row === count - 1 && !column) return;
            for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) set(cx + dx, cy + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1);
        }));
    }
    const drawFormat = mask => {
        let rem = mask;
        for (let index = 0; index < 10; index++) rem = rem << 1 ^ (rem >>> 9) * 0x537;
        const bits = (mask << 10 | rem) ^ 0x5412;
        for (let index = 0; index <= 5; index++) set(8, index, bit(bits, index));
        set(8, 7, bit(bits, 6)); set(8, 8, bit(bits, 7)); set(7, 8, bit(bits, 8));
        for (let index = 9; index < 15; index++) set(14 - index, 8, bit(bits, index));
        for (let index = 0; index < 8; index++) set(size - 1 - index, 8, bit(bits, index));
        for (let index = 8; index < 15; index++) set(8, size - 15 + index, bit(bits, index));
        set(8, size - 8, true);
    };
    drawFormat(0);
    if (version >= 7) {
        let rem = version;
        for (let index = 0; index < 12; index++) rem = rem << 1 ^ (rem >>> 11) * 0x1f25;
        const bits = version << 12 | rem;
        for (let index = 0; index < 18; index++) { const a = size - 11 + index % 3, b = Math.floor(index / 3); set(a, b, bit(bits, index)); set(b, a, bit(bits, index)); }
    }

    const codewords = interleave(encodeData(bytes, version), version);
    let position = 0;
    for (let right = size - 1; right >= 1; right -= 2) {
        if (right === 6) right = 5;
        for (let vertical = 0; vertical < size; vertical++) for (let side = 0; side < 2; side++) {
            const x = right - side, y = (right + 1 & 2) === 0 ? size - 1 - vertical : vertical;
            if (reserved[y][x] || position >= codewords.length * 8) continue;
            modules[y][x] = bit(codewords[position >>> 3], 7 - (position & 7));
            position++;
        }
    }

    const applyMask = mask => { for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) if (!reserved[y][x] && MASKS[mask](x, y)) modules[y][x] = !modules[y][x]; };
    let best = 0, lowest = Infinity;
    for (let mask = 0; mask < 8; mask++) {
        applyMask(mask); drawFormat(mask);
        const score = penalty(modules);
        if (score < lowest) { lowest = score; best = mask; }
        applyMask(mask);
    }
    applyMask(best); drawFormat(best);
    return modules;
}

/** Dark modules on white with the required four-module quiet zone, in both themes. */
export function qrSvg(text, label) {
    const modules = qrMatrix(text);
    if (!modules) return '';
    const size = modules.length + 8;
    const path = modules.flatMap((row, y) => row.map((dark, x) => dark ? `M${x + 4} ${y + 4}h1v1h-1z` : '')).join('');
    return `<svg class="qr-code" viewBox="0 0 ${size} ${size}" role="img" aria-label="${label}" shape-rendering="crispEdges"><path fill="#fff" d="M0 0h${size}v${size}H0z"/><path fill="#15171b" d="${path}"/></svg>`;
}
