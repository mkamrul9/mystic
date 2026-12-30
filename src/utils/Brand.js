// The letter m is two arches: two people side by side, with a spark passing between them.
// The word uses the same arch, so the logo and the lettering belong together.
const SPARK = 'M0-1C.12-.24.24-.12 1 0C.24.12.12.24 0 1C-.12.24-.24.12-1 0C-.24-.12-.12-.24 0-1Z';
export const spark = (x, y, size, attributes = '') => `<path ${attributes} transform="translate(${x} ${y}) scale(${size})" d="${SPARK}"/>`;

export function markShapes() {
    return `<rect width="80" height="80" rx="22" fill="#ff9b59"/><g fill="none" stroke-width="11" stroke-linecap="round"><path d="M17 62V44.500a11.500 11.500 0 0 1 23 0V62" stroke="#2a1a2e"/><path d="M40 62V44.500a11.500 11.500 0 0 1 23 0V62" stroke="#fff6ea"/></g>${spark(40, 17, 9, 'fill="#2a1a2e"')}`;
}
export function wordShapes(letters = 'currentColor', dot = 'var(--accent)') {
    return `<g fill="none" stroke="${letters}" stroke-width="6.400" stroke-linecap="round" stroke-linejoin="round"><path d="M4 46V30a8.500 8.500 0 0 1 17 0V46M21 30a8.500 8.500 0 0 1 17 0V46"/><path d="M50 22V33a8.500 8.500 0 0 0 17 0V22M67 33V47a8.500 8.500 0 0 1-15.500 4.800"/><path d="M93.500 26.500C92 23.500 89.300 21.700 86 21.700C81.700 21.700 78.700 24 78.700 27.500C78.700 35.500 94.300 31.500 94.300 39.800C94.300 43.700 91 46.300 86.300 46.300C82.500 46.300 79.500 44.500 78 41.300"/><path d="M107 12V37.500a8.500 8.500 0 0 0 8.500 8.500h1.500M101 22h15"/><path d="M127.500 24V46"/><path d="M158 27.500A12 12 0 1 0 158 40.500"/></g>${spark(127.5, 10.5, 7, `fill="${dot}"`)}`;
}
export function wordmark() {
    return `<svg class="wordmark" viewBox="0 2 163 57" width="114" height="40" aria-hidden="true" focusable="false">${wordShapes()}</svg>`;
}
/** Two doorways with a spark hopping from one to the other. Shown before and while connecting. */
export function handoffArt(className = '') {
    return `<svg class="handoff-art ${className}" viewBox="0 0 240 150" aria-hidden="true" focusable="false"><g fill="none" stroke-width="17" stroke-linecap="round"><path class="art-near" d="M36 140V96a30 30 0 0 1 60 0v44"/><path class="art-far" d="M144 140V96a30 30 0 0 1 60 0v44"/></g><path class="art-path" d="M66 46C84 6 156 6 174 46" fill="none"/><g class="art-spark">${spark(0, 0, 13)}</g></svg>`;
}
