// The type comes from this fixed list, never from the sender. HTML and SVG scripts cannot run:
// SVG is only shown through <img>, and anything textual is written with textContent.
const TYPES = {
    image: { png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', gif: 'image/gif', webp: 'image/webp', avif: 'image/avif', bmp: 'image/bmp', svg: 'image/svg+xml' },
    video: { mp4: 'video/mp4', m4v: 'video/mp4', webm: 'video/webm', mov: 'video/quicktime' },
    audio: { mp3: 'audio/mpeg', m4a: 'audio/mp4', wav: 'audio/wav', ogg: 'audio/ogg', oga: 'audio/ogg', flac: 'audio/flac' }
};
const TEXT = /^(txt|md|markdown|csv|tsv|json|log|xml|ya?ml|toml|ini|css|html?|m?js|ts|jsx|tsx|py|rb|go|rs|java|c|h|cpp|cs|php|sh|ps1|sql)$/;
export const PREVIEW_LIMIT = 100 * 1024 * 1024;
export const TEXT_PREVIEW_BYTES = 256 * 1024;

export function previewKind(name = '') {
    const extension = String(name).toLowerCase().match(/\.([a-z0-9]+)$/)?.[1];
    if (!extension) return null;
    for (const [kind, types] of Object.entries(TYPES)) if (Object.hasOwn(types, extension)) return { kind, type: types[extension] };
    return TEXT.test(extension) ? { kind: 'text', type: 'text/plain' } : null;
}
export function canPreview(name, size) {
    const match = previewKind(name);
    return Boolean(match && size > 0 && (match.kind === 'text' || size <= PREVIEW_LIMIT));
}
