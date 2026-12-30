import { icon } from '../../utils/icons.js';
import { escapeHtml, formatBytes } from '../../utils/format.js';
import { previewKind, TEXT_PREVIEW_BYTES } from '../../utils/Preview.js';

async function readText(source) {
    const parts = []; let size = 0;
    for await (const chunk of source()) { parts.push(chunk); size += chunk.byteLength; if (size >= TEXT_PREVIEW_BYTES) break; }
    return new Blob(parts).slice(0, TEXT_PREVIEW_BYTES).text();
}
export default function showPreview({ name, size, source, getBlob, onDownload }) {
    const match = previewKind(name);
    if (!match) return;
    const dialog = document.createElement('dialog');
    dialog.className = 'app-dialog preview-dialog'; dialog.setAttribute('aria-label', `Preview ${name}`);
    dialog.innerHTML = `<div class="drawer-heading"><div><h2>${escapeHtml(name)}</h2><span class="muted">${formatBytes(size)}</span></div><button class="icon-button" data-close aria-label="Close preview">${icon('close')}</button></div><div class="preview-body" aria-live="polite"><p class="muted">Opening your file...</p></div><div class="dialog-actions"><button class="btn btn-primary" data-save>${icon('download')}Download</button></div>`;
    const body = dialog.querySelector('.preview-body');
    let url, closed = false;
    const message = text => { const note = document.createElement('p'); note.className = 'muted'; note.textContent = text; body.replaceChildren(note); };
    dialog.addEventListener('close', () => { closed = true; body.replaceChildren(); if (url) URL.revokeObjectURL(url); dialog.remove(); }, { once: true });
    dialog.querySelector('[data-close]').onclick = () => dialog.close();
    dialog.querySelector('[data-save]').onclick = () => onDownload();
    document.body.appendChild(dialog); dialog.showModal();
    (async () => {
        if (match.kind === 'text') {
            const text = await readText(source);
            if (closed) return;
            const content = document.createElement('pre'); content.tabIndex = 0; content.textContent = text; body.replaceChildren(content);
            if (size > TEXT_PREVIEW_BYTES) { const note = document.createElement('p'); note.className = 'muted'; note.textContent = `Showing the first ${formatBytes(TEXT_PREVIEW_BYTES)}. Download the file to see the rest.`; body.append(note); }
            return;
        }
        const blob = await getBlob();
        if (closed) return;
        url = URL.createObjectURL(new Blob([blob], { type: match.type }));
        const media = document.createElement(match.kind === 'image' ? 'img' : match.kind);
        media.addEventListener('error', () => { if (!closed) message('This browser cannot show this file. Download it to open it in another app.'); });
        if (match.kind === 'image') media.alt = name; else { media.controls = true; media.playsInline = true; }
        media.src = url; body.replaceChildren(media);
    })().catch(error => { if (!closed) message(error.message || 'This file could not be opened.'); });
}
