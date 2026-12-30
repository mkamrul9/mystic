const CACHE = 'mystic-shared-files';

/** Collect files handed over by the phone's share menu, then delete the temporary copies. */
export async function takeSharedFiles() {
    if (!globalThis.caches || !await caches.has(CACHE)) return [];
    const cache = await caches.open(CACHE), files = [];
    try {
        for (const request of await cache.keys()) {
            const response = await cache.match(request), details = new URL(request.url).searchParams;
            const name = (details.get('name') || 'Shared file').replace(/[\\/\x00-\x1f]/g, '_').slice(0, 255);
            files.push(new File([await response.blob()], name, { type: response.headers.get('Content-Type') || '', lastModified: Number(details.get('modified')) || Date.now() }));
        }
    } finally { await caches.delete(CACHE); }
    return files;
}
