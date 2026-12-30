import { escapeHtml } from './format.js';
import { icon } from './icons.js';
/** A labelled list of everything you can do with one file. Resolves to the chosen action, or null. */
export function fileOptions({ name, detail, actions }) {
    return new Promise(resolve => {
        const dialog = document.createElement('dialog');
        dialog.className = 'app-dialog options-dialog'; dialog.setAttribute('aria-label', `Options for ${name}`);
        dialog.innerHTML = `<div class="drawer-heading"><div><h2>${escapeHtml(name)}</h2><span class="muted">${escapeHtml(detail)}</span></div><button class="icon-button" data-close aria-label="Close options">${icon('close')}</button></div><div class="options-list">${actions.map(item => `<button class="option-item ${item.danger ? 'is-danger' : ''}" data-choice="${item.id}">${icon(item.icon)}${escapeHtml(item.label)}</button>`).join('')}</div>`;
        let choice = null;
        dialog.addEventListener('close', () => { dialog.remove(); resolve(choice); }, { once: true });
        dialog.addEventListener('click', event => { if (event.target === dialog) dialog.close(); });
        dialog.querySelector('[data-close]').onclick = () => dialog.close();
        dialog.querySelectorAll('[data-choice]').forEach(button => { button.onclick = () => { choice = button.dataset.choice; dialog.close(); }; });
        document.body.appendChild(dialog); dialog.showModal();
    });
}
