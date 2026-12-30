import test from 'node:test';
import assert from 'node:assert/strict';
import jsQR from 'jsqr';
import { qrMatrix, qrSvg } from '../src/utils/QrCode.js';

// jsQR is an independent reader, so encoder mistakes cannot cancel out.
function read(modules, scale = 4) {
    const size = (modules.length + 8) * scale, pixels = new Uint8ClampedArray(size * size * 4).fill(255);
    modules.forEach((row, y) => row.forEach((dark, x) => {
        if (!dark) return;
        for (let dy = 0; dy < scale; dy++) for (let dx = 0; dx < scale; dx++) pixels.fill(0, (((y + 4) * scale + dy) * size + (x + 4) * scale + dx) * 4, (((y + 4) * scale + dy) * size + (x + 4) * scale + dx) * 4 + 3);
    }));
    return jsQR(pixels, size, size)?.data;
}

test('invite QR codes decode with an independent reader', () => {
    for (const text of ['https://mystic-hgyb.onrender.com/#room=ABCD-EFGH-JKMN-PQRS', 'http://localhost:8080/#room=0123-4567-89AB-CDEF', `https://files.example.org/#room=${'a_-Z'.repeat(16)}`]) assert.equal(read(qrMatrix(text)), text);
});

test('every supported QR size decodes and longer text is declined', () => {
    const sizes = new Set();
    for (let length = 1; length <= 213; length += 4) {
        const text = Array.from({ length }, (_, index) => String.fromCharCode(33 + (index * 7 + length) % 90)).join('');
        const modules = qrMatrix(text);
        sizes.add(modules.length);
        assert.equal(read(modules), text, `length ${length}`);
    }
    assert.deepEqual([...sizes], [21, 25, 29, 33, 37, 41, 45, 49, 53, 57]);
    assert.equal(qrMatrix('x'.repeat(214)), null);
    assert.equal(qrMatrix(''), null);
    assert.equal(qrSvg('x'.repeat(214), 'Too long'), '');
});
