const ACTIVE = new Set(['queued', 'sending', 'receiving']);
const GAP = 5000;
export const isActive = transfer => ACTIVE.has(transfer.status);

/**
 * Transfers that belong together. Files arrive one at a time with short gaps, so receiving
 * continues a recent run. A new send with nothing active is always its own run.
 */
export function nextRun(transfers, direction, now = Date.now()) {
    const latest = transfers.reduce((run, item) => Math.max(run, item.run || 0), 0);
    if (!latest) return now;
    const current = transfers.filter(item => item.run === latest);
    const open = current.some(isActive) || direction === 'receive' && current.some(item => now - (item.endedAt || 0) < GAP);
    return open ? latest : now;
}

/** History keeps a bounded list. Remember totals for files of this run that dropped off it. */
export function archiveDropped(before, after, archive) {
    if (before.length === after.length) return archive;
    const kept = new Set(after.map(item => item.id));
    for (const item of before) {
        if (!item.run || kept.has(item.id) || item.status === 'cancelled' || archive && item.run < archive.run) continue;
        if (!archive || item.run > archive.run) archive = { run: item.run, complete: 0, failed: 0, bytes: 0, doneBytes: 0 };
        const complete = item.status === 'complete';
        archive = { ...archive, complete: archive.complete + (complete ? 1 : 0), failed: archive.failed + (complete ? 0 : 1), bytes: archive.bytes + (item.size || 0), doneBytes: archive.doneBytes + (complete ? item.size || 0 : 0) };
    }
    return archive;
}

export function transferSummary(transfers, archive = null) {
    const latest = transfers.reduce((run, item) => Math.max(run, item.run || 0), 0);
    const older = archive && archive.run === latest ? archive : { complete: 0, failed: 0, bytes: 0, doneBytes: 0 };
    const items = latest ? transfers.filter(item => item.run === latest) : [];
    const active = items.filter(isActive);
    // Cancelled files are no longer expected, so they do not hold the total back.
    const expected = items.filter(item => item.status !== 'cancelled');
    const bytesOf = item => item.status === 'complete' ? item.size : Math.min(item.size, item.bytes ?? item.size * (item.progress || 0) / 100);
    const total = expected.reduce((sum, item) => sum + (item.size || 0), older.bytes);
    const done = expected.reduce((sum, item) => sum + (bytesOf(item) || 0), older.doneBytes);
    const speed = active.reduce((sum, item) => sum + (item.status === 'queued' ? 0 : item.speed || 0), 0);
    const remaining = active.reduce((sum, item) => sum + Math.max(0, (item.size || 0) - (bytesOf(item) || 0)), 0);
    const complete = items.filter(item => item.status === 'complete').length + older.complete, count = expected.length + older.complete + older.failed;
    return {
        active: active.length, complete, count,
        failed: items.filter(item => ['failed', 'interrupted'].includes(item.status)).length + older.failed,
        total, done, speed, seconds: active.length && speed > 0 ? remaining / speed : null,
        progress: total ? Math.min(100, Math.floor(done / total * 100)) : count ? Math.floor(complete / count * 100) : 0,
        sending: active.some(item => item.direction === 'send'), receiving: active.some(item => item.direction === 'receive')
    };
}

export function formatDuration(seconds) {
    if (!Number.isFinite(seconds) || seconds < 0) return '';
    if (seconds < 10) return 'a few seconds left';
    if (seconds < 60) return `about ${Math.ceil(seconds / 10) * 10} seconds left`;
    const minutes = Math.round(seconds / 60);
    if (minutes < 60) return `about ${minutes} minute${minutes === 1 ? '' : 's'} left`;
    const hours = Math.floor(minutes / 60), rest = minutes % 60;
    if (hours >= 48) return 'more than 2 days left';
    return `about ${hours} hour${hours === 1 ? '' : 's'}${rest ? ` ${rest} min` : ''} left`;
}
