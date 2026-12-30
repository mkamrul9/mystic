import test from 'node:test';
import assert from 'node:assert/strict';
import { archiveDropped, nextRun, transferSummary, formatDuration } from '../src/utils/TransferSummary.js';
import { deviceName } from '../src/utils/DeviceName.js';
import { sdpFingerprint, securityCode } from '../src/utils/SecurityCode.js';
import { previewKind, canPreview, PREVIEW_LIMIT } from '../src/utils/Preview.js';

const print = letter => `a=fingerprint:sha-256 ${Array(32).fill(letter + letter).join(':')}`;
const sdp = (...letters) => ['v=0', ...letters.map(print), 'a=setup:actpass', ''].join('\r\n');

test('progress totals cover the current run and exclude cancelled and older files', () => {
    const summary = transferSummary([
        { run: 1, status: 'failed', size: 999, direction: 'send' },
        { run: 2, status: 'complete', size: 100, direction: 'send' },
        { run: 2, status: 'sending', size: 100, bytes: 50, speed: 25, direction: 'send' },
        { run: 2, status: 'queued', size: 200, progress: 0, speed: 0, direction: 'send' },
        { run: 2, status: 'cancelled', size: 5000, direction: 'send' }
    ]);
    assert.deepEqual([summary.count, summary.complete, summary.active, summary.failed, summary.total, summary.done, summary.progress, summary.seconds], [3, 1, 2, 0, 400, 150, 37, 10]);
    assert.equal(transferSummary([]).progress, 0);
    assert.equal(transferSummary([{ run: 1, status: 'complete', size: 0 }]).progress, 100);
    assert.equal(transferSummary([{ run: 1, status: 'sending', size: 10, speed: 0 }]).seconds, null);
});

test('files received one after another stay in one run; a later handoff starts a new one', () => {
    assert.equal(nextRun([], 'send', 1000), 1000);
    assert.equal(nextRun([{ run: 1000, status: 'sending' }], 'send', 90000), 1000);
    assert.equal(nextRun([{ run: 1000, status: 'complete', endedAt: 88000 }], 'receive', 90000), 1000);
    assert.equal(nextRun([{ run: 1000, status: 'complete', endedAt: 50000 }], 'receive', 90000), 90000);
    assert.equal(nextRun([{ run: 1000, status: 'complete', endedAt: 89999 }], 'send', 90000), 90000);
});

test('time remaining reads naturally', () => {
    assert.deepEqual([3, 41, 60, 600, 3600, 5400, 1e9, Infinity, null, -1].map(formatDuration), ['a few seconds left', 'about 50 seconds left', 'about 1 minute left', 'about 10 minutes left', 'about 1 hour left', 'about 1 hour 30 min left', 'more than 2 days left', '', '', '']);
});

test('devices get a recognizable default name', () => {
    const cases = {
        'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36': 'Chrome on Windows',
        'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36 Edg/140.0.0.0': 'Edge on Windows',
        'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1': 'Safari on iPhone',
        'Mozilla/5.0 (Linux; Android 15; Pixel 9) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Mobile Safari/537.36': 'Chrome on Android',
        'Mozilla/5.0 (X11; Linux x86_64; rv:140.0) Gecko/20100101 Firefox/140.0': 'Firefox on Linux'
    };
    for (const [userAgent, name] of Object.entries(cases)) assert.equal(deviceName({ userAgent }), name);
    assert.equal(deviceName({ userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 Version/18.0 Safari/605.1.15', maxTouchPoints: 5 }), 'Safari on iPad');
    assert.equal(deviceName({}), 'My device');
});

test('security codes match for a direct connection and differ when someone relays it', async () => {
    const alice = await securityCode(sdp('A'), sdp('B')), bob = await securityCode(sdp('B'), sdp('A'));
    assert.match(alice, /^(?:[0-9A-HJKMNP-TV-Z]{4} ){3}[0-9A-HJKMNP-TV-Z]{4}$/);
    assert.equal(alice, bob);
    assert.notEqual(await securityCode(sdp('A'), sdp('C')), await securityCode(sdp('B'), sdp('C')));
});

test('extra certificate fingerprints cannot be used to forge a matching security code', async () => {
    // Merging every fingerprint would make both sides agree while C sits in the middle.
    assert.equal(await securityCode(sdp('A'), sdp('B', 'C')), null);
    assert.equal(await securityCode(sdp('B'), sdp('A', 'C')), null);
    assert.equal(await securityCode(sdp('A'), sdp('A')), null);
    assert.equal(await securityCode(sdp('A'), ''), null);
    assert.equal(sdpFingerprint(sdp('A', 'A')), sdpFingerprint(sdp('A')));
});

test('previews use a fixed type list and never render HTML', () => {
    assert.deepEqual(previewKind('Photo.JPG'), { kind: 'image', type: 'image/jpeg' });
    assert.deepEqual(previewKind('page.html'), { kind: 'text', type: 'text/plain' });
    for (const name of ['setup.exe', 'archive.zip', 'README', 'x.constructor', 'photo.jpg.exe', '']) assert.equal(previewKind(name), null, name);
    assert.equal(canPreview('clip.mp4', PREVIEW_LIMIT), true);
    assert.equal(canPreview('clip.mp4', PREVIEW_LIMIT + 1), false);
    assert.equal(canPreview('huge.log', PREVIEW_LIMIT * 10), true);
    assert.equal(canPreview('empty.txt', 0), false);
});

test('totals stay correct after older finished files leave the bounded list', () => {
    const items = Array.from({ length: 5 }, (_, id) => ({ id, run: 7, status: id === 1 ? 'failed' : 'complete', size: 10, direction: 'send' }));
    const kept = [...items.slice(3), { id: 9, run: 7, status: 'sending', size: 50, bytes: 0, speed: 5, direction: 'send' }];
    const archive = archiveDropped([...items, kept[2]], kept, null);
    const summary = transferSummary(kept, archive);
    assert.deepEqual([summary.count, summary.complete, summary.failed, summary.total, summary.done], [6, 4, 1, 100, 40]);
    assert.equal(transferSummary([{ id: 1, run: 8, status: 'complete', size: 1 }], archive).count, 1);
});
