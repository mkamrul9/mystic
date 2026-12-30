import { browserOptions } from './browser-runtime.js';
import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import jsQR from 'jsqr';
import { createApp } from '../server.js';
const app = createApp({ iceServers: [] }); await new Promise(resolve => app.server.listen(0, '127.0.0.1', resolve));
let uploads = 0; app.server.on('request', req => { if (req.method === 'POST') uploads++; });
const base = `http://127.0.0.1:${app.server.address().port}`, browser = await chromium.launch(await browserOptions()), errors = [];
await mkdir('test-results/features', { recursive: true });
const view = (page, name) => page.locator('.nav-list').getByRole('button', { name, exact: true }).click();
const ready = page => page.waitForFunction(() => document.querySelector('[data-action="create"], [data-action="leave"]') && !document.querySelector('[data-action="create"]')?.disabled);
const shot = (page, name) => page.screenshot({ path: `test-results/features/${name}.png` });
const complete = (page, count) => page.waitForFunction(count => document.querySelectorAll('.transfer-status.status-complete').length >= count, count, { timeout: 30000 });
async function device(name, width = 1280) {
    const context = await browser.newContext({ viewport: { width, height: 900 }, permissions: ['notifications'] }); context.setDefaultTimeout(20000);
    await context.addInitScript(name => { if (name) localStorage.setItem('mystic_username', name); window.showSaveFilePicker = undefined; window.showDirectoryPicker = undefined; }, name);
    const page = await context.newPage(); page.on('pageerror', error => errors.push(error.message)); await page.goto(base); await ready(page); return page;
}
// Deliver real File objects through a native-shaped event.
const deliver = (page, type, target, files, text) => page.evaluate(({ type, target, files, text }) => {
    const transfer = new DataTransfer();
    for (const file of files) transfer.items.add(new File([file.body], file.name, { type: file.type }));
    if (text) transfer.setData('text/plain', text);
    const event = type === 'paste' ? new ClipboardEvent('paste', { bubbles: true, cancelable: true, clipboardData: transfer }) : new DragEvent(type, { bubbles: true, cancelable: true, dataTransfer: transfer });
    document.querySelector(target).dispatchEvent(event); return event.defaultPrevented;
}, { type, target, files, text });
const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8Dwn4EIwDiqEAAp6wMDk1n1WQAAAABJRU5ErkJggg==', 'base64');
try {
    const alice = await device(''), bob = await device('Bob', 390);
    assert.equal(await alice.locator('#setting-username').inputValue(), 'Chrome on Windows'.replace('Windows', process.platform === 'win32' ? 'Windows' : process.platform === 'darwin' ? 'Mac' : 'Linux'));

    await alice.getByRole('button', { name: 'Create a room', exact: true }).click(); await alice.locator('.status-waiting').waitFor();
    // The waiting page itself shows the code, so there is nothing to open first.
    const pixels = await alice.locator('.connect-qr .qr-code').evaluate(async svg => {
        const image = new Image(); const copy = svg.cloneNode(true); copy.setAttribute('xmlns', 'http://www.w3.org/2000/svg'); copy.setAttribute('width', 400); copy.setAttribute('height', 400);
        image.src = `data:image/svg+xml,${encodeURIComponent(copy.outerHTML)}`; await image.decode();
        const canvas = document.createElement('canvas'); canvas.width = canvas.height = 400; const context = canvas.getContext('2d'); context.drawImage(image, 0, 0, 400, 400);
        return [...context.getImageData(0, 0, 400, 400).data];
    });
    assert.equal(jsQR(new Uint8ClampedArray(pixels), 400, 400)?.data, alice.url());
    await shot(alice, 'waiting-desktop'); await alice.getByRole('button', { name: 'Share room', exact: true }).click(); await alice.locator('.share-qr .qr-code').waitFor();
    await shot(alice, 'share-desktop'); await alice.getByRole('button', { name: 'Close sharing' }).click();
    await bob.goto(alice.url()); await Promise.all([alice, bob].map(page => page.locator('.status-connected').waitFor()));
    console.log('PASS: readable default device name and an invite QR that decodes to this room');

    const codes = [];
    for (const [page, name] of [[alice, 'Bob'], [bob, 'Chrome on ']]) {
        await page.getByRole('button', { name: new RegExp(`^Security code for ${name}`) }).click();
        codes.push(await page.locator('.security-code').textContent()); await shot(page, `security-${codes.length}`);
        await page.getByRole('button', { name: 'Done', exact: true }).click();
    }
    assert.match(codes[0], /^(?:[0-9A-Z]{4} ){3}[0-9A-Z]{4}$/); assert.equal(codes[0], codes[1]);
    console.log('PASS: both devices show the same security code');

    // A drop away from the drop zone, on another page of the app, must keep the room.
    await view(alice, 'Help');
    assert.equal(await deliver(alice, 'dragover', '.app-header', [{ name: 'a.txt', body: 'a' }]), true);
    await shot(alice, 'drag-overlay');
    assert.equal(await deliver(alice, 'drop', '.app-header', [{ name: 'dropped.txt', body: 'dropped outside the box', type: 'text/plain' }]), true);
    await alice.getByRole('checkbox', { name: 'Select dropped.txt', exact: true }).waitFor();
    assert.equal(await alice.evaluate(() => document.body.classList.contains('is-dragging-files')), false);
    await deliver(alice, 'drop', '.drop-zone', [{ name: 'in-box.txt', body: 'in the box', type: 'text/plain' }]);
    await alice.getByRole('checkbox', { name: 'Select in-box.txt', exact: true }).waitFor();
    assert.equal(await alice.locator('.send-browser .file-row').count(), 2, 'A drop in the box is added once');
    assert.equal(await deliver(alice, 'paste', 'body', [{ name: 'image.png', body: 'x', type: 'image/png' }]), true);
    await alice.getByText(/^Pasted image \d{4}-\d\d-\d\d \d\d-\d\d-\d\d\.png/).waitFor();
    assert.equal(await deliver(alice, 'paste', '#setting-username', [{ name: 'image.png', body: 'x', type: 'image/png' }], 'copied cells'), false, 'Text pasted in a text box stays text');
    assert.equal(await alice.locator('.send-browser .file-row').count(), 3);
    await alice.getByRole('checkbox', { name: 'Select in-box.txt', exact: true }).focus(); await alice.keyboard.press('Space');
    assert.equal(await alice.evaluate(() => document.activeElement?.getAttribute('aria-label')), 'Select in-box.txt', 'Keyboard focus survives selecting a file');
    console.log('PASS: drop anywhere, paste images, single staging and preserved keyboard focus');

    // Ask first: declining stops the whole selection with one question, accepting covers the device.
    await view(bob, 'Settings'); await bob.getByRole('checkbox', { name: /^Ask before receiving files/ }).check(); await shot(bob, 'preferences-mobile');
    await alice.getByRole('checkbox', { name: 'Select all files', exact: true }).check();
    await alice.getByRole('button', { name: 'Send 3 files', exact: true }).click();
    const prompt = bob.getByRole('dialog', { name: 'Receive files?' }); await prompt.waitFor();
    await alice.getByText('Waiting for the other device to accept...', { exact: true }).waitFor(); await shot(bob, 'ask-first-mobile');
    await prompt.getByRole('button', { name: 'Decline', exact: true }).click();
    await alice.waitForFunction(() => document.querySelectorAll('.transfer-status.status-failed').length === 3);
    assert.equal(await prompt.count(), 0); await view(bob, 'Received files'); assert.equal(await bob.locator('.received-browser .file-row').count(), 0);
    await alice.getByRole('heading', { name: '3 files did not finish', exact: true }).waitFor(); await shot(alice, 'declined');
    await alice.getByRole('button', { name: 'Resume all', exact: true }).click(); await prompt.waitFor();
    await prompt.getByRole('button', { name: 'Accept', exact: true }).click(); await complete(alice, 3);
    assert.equal(await prompt.count(), 0); assert.equal(await alice.locator('.transfer-card').count(), 3, 'Resumed files replace the stopped entries');
    await alice.getByRole('heading', { name: '3 files done', exact: true }).waitFor();
    await bob.locator('.toast').filter({ hasText: '3 files received.' }).waitFor(); assert.equal(await bob.locator('.toast').filter({ hasText: 'received' }).count(), 1);
    console.log('PASS: ask before receiving, one answer per device, resume all and one summary message');

    await view(alice, 'Send files');
    const page = '<script>parent.__ran=1;window.__ran=1</script><h1>Not rendered</h1>';
    await alice.locator('#file-picker').setInputFiles([{ name: 'dot.png', mimeType: 'image/png', buffer: png }, { name: 'page.html', mimeType: 'text/html', buffer: Buffer.from(page) }, { name: 'broken.jpg', mimeType: 'image/jpeg', buffer: Buffer.from('not a photo') }, { name: 'tool.exe', mimeType: 'image/png', buffer: Buffer.from('MZ') }]);
    await alice.getByRole('button', { name: 'Send 4 files', exact: true }).click(); await complete(alice, 7);
    await bob.getByRole('button', { name: 'Preview dot.png', exact: true }).click();
    await bob.waitForFunction(() => document.querySelector('.preview-body img')?.naturalWidth === 1); await bob.keyboard.press('Escape');
    await bob.getByRole('button', { name: 'Preview page.html', exact: true }).click();
    assert.equal(await bob.locator('.preview-body pre').textContent(), page); assert.equal(await bob.evaluate(() => window.__ran), undefined); await shot(bob, 'preview-mobile');
    await bob.getByRole('button', { name: 'Close preview' }).click(); await bob.locator('dialog').waitFor({ state: 'detached' });
    await bob.getByRole('button', { name: 'Preview broken.jpg', exact: true }).click(); await bob.getByText('This browser cannot show this file. Download it to open it in another app.', { exact: true }).waitFor(); await bob.keyboard.press('Escape');
    assert.equal(await bob.getByRole('button', { name: 'Preview tool.exe', exact: true }).count(), 0);
    assert.equal(await bob.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true); await bob.screenshot({ path: 'test-results/features/received-mobile.png', fullPage: true });
    console.log('PASS: image and text previews, inert HTML, damaged and unsupported files');

    // Live progress must not replace the button someone is about to press.
    // The receiver answers slowly here, so the first file outlasts the checks on a fast computer too.
    await bob.evaluate(() => {
        const send = window.__send = RTCDataChannel.prototype.send;
        RTCDataChannel.prototype.send = function (data) { if (typeof data !== 'string') return send.call(this, data); setTimeout(() => { if (this.readyState === 'open') send.call(this, data); }, 250); };
    });
    await view(alice, 'Send files'); const body = Buffer.alloc(6 * 1024 * 1024, 7);
    await alice.locator('#file-picker').setInputFiles([1, 2, 3].map(index => ({ name: `large-${index}.bin`, mimeType: 'application/octet-stream', buffer: body })));
    await alice.getByRole('button', { name: 'Send 3 files', exact: true }).click();
    await alice.locator('.status-sending').waitFor(); await alice.waitForFunction(() => Number.parseInt(document.querySelector('.queue-summary [data-summary-percent]').textContent) >= 3);
    const stable = await alice.evaluate(async () => {
        const button = document.querySelector('[data-queue="cancel"]'), detail = () => document.querySelector('[data-summary-detail]').textContent, before = detail(), end = performance.now() + 15000; button.focus();
        while (detail() === before && performance.now() < end) await new Promise(resolve => setTimeout(resolve, 20));
        return { heading: document.querySelector('[data-summary-title]').textContent, same: button.isConnected && document.activeElement === button, moved: before !== detail(), title: document.title };
    });
    assert.deepEqual([stable.same, stable.moved], [true, true]); assert.match(stable.heading, /of 3 files done$/, 'A new send has its own total'); assert.match(stable.title, /^\d+% - Mystic$/); await shot(alice, 'progress-desktop');
    await alice.getByRole('button', { name: 'Cancel all', exact: true }).click(); await alice.getByRole('button', { name: 'Stop all', exact: true }).click();
    await alice.waitForFunction(() => !document.querySelector('.status-sending, .status-queued')); assert.equal(await alice.title(), 'Mystic - Files, hand to hand');
    await bob.evaluate(() => { RTCDataChannel.prototype.send = window.__send; });
    await alice.getByRole('button', { name: 'Clear finished', exact: true }).click(); await alice.getByText('No transfers yet.', { exact: true }).waitFor();
    await alice.reload(); await alice.locator('.status-connected').waitFor(); await view(alice, 'Transfers'); await alice.getByText('No transfers yet.', { exact: true }).waitFor();
    console.log('PASS: stable controls during progress, tab title, cancel all and lasting history clearing');

    // The look follows the device until someone picks one, and the choice survives a reload.
    const look = theme => bob.waitForFunction(theme => document.documentElement.dataset.theme === theme && document.querySelector('meta[name="theme-color"]').content === { dark: '#14131c', light: '#f5f3f8' }[theme], theme);
    await bob.emulateMedia({ colorScheme: 'dark' }); await look('dark');
    await bob.emulateMedia({ colorScheme: 'light' }); await look('light');
    await view(bob, 'Settings'); await bob.getByRole('radio', { name: 'Dark', exact: true }).check(); await look('dark');
    await bob.reload(); await bob.locator('.status-connected').waitFor(); await look('dark');
    await view(bob, 'Settings'); assert.equal(await bob.getByRole('radio', { name: 'Dark', exact: true }).isChecked(), true);
    await bob.getByRole('radio', { name: 'Match my device', exact: true }).check(); await look('light');
    console.log('PASS: light and dark follow the device, and a chosen look is remembered');

    // Alerts appear only in the background and never reveal message text.
    await view(bob, 'Settings'); await bob.getByRole('checkbox', { name: /^Alert me when Mystic/ }).check();
    await bob.evaluate(() => { window.__alerts = []; ServiceWorkerRegistration.prototype.showNotification = async function (title, options) { window.__alerts.push({ title, body: options.body }); }; });
    const message = async text => { await alice.getByLabel('Message', { exact: true }).fill(text); await alice.getByRole('button', { name: 'Send message', exact: true }).click(); await bob.getByText(text, { exact: true }).waitFor({ state: 'attached' }); };
    await view(alice, 'Messages'); await message('visible page'); assert.deepEqual(await bob.evaluate(() => window.__alerts), []);
    await bob.evaluate(() => Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'hidden' }));
    await message('secret plan'); await bob.waitForFunction(() => window.__alerts.length === 1);
    assert.deepEqual(await bob.evaluate(() => window.__alerts), [{ title: 'New message', body: 'You have a new message in your room.' }]);
    console.log('PASS: private background alerts');

    // The phone share menu posts to the service worker. Files must not reach the server.
    await alice.waitForFunction(() => Boolean(navigator.serviceWorker.controller)); const room = await alice.evaluate(() => location.hash);
    await Promise.all([alice.waitForURL(url => url.pathname === '/' && url.hash === room), alice.evaluate(() => {
        const form = document.createElement('form'), input = document.createElement('input'), transfer = new DataTransfer(); form.method = 'POST'; form.action = '/share-target'; form.enctype = 'multipart/form-data';
        transfer.items.add(new File(['from the gallery'], 'holiday & beach.jpg', { type: 'image/jpeg' })); input.type = 'file'; input.name = 'files'; input.files = transfer.files; form.append(input); document.body.append(form); form.submit();
    })]);
    await alice.getByRole('checkbox', { name: 'Select holiday & beach.jpg', exact: true }).waitFor(); await alice.locator('.status-connected').waitFor();
    assert.equal(uploads, 0); assert.equal(await alice.evaluate(() => caches.has('mystic-shared-files')), false); assert.equal(new URL(alice.url()).search, '');
    console.log('PASS: files shared from another app stay local and the room reconnects');
    assert.deepEqual(errors, []); console.log('Feature acceptance suite passed.');
} catch (error) {
    let index = 0; for (const context of browser.contexts()) for (const page of context.pages()) { await page.screenshot({ path: `test-results/features/failure-${index++}.png` }).catch(() => {}); console.error((await page.locator('body').innerText()).slice(-1500)); }
    console.error('Browser errors:', errors); throw error;
} finally { await browser.close(); await app.close(); }
