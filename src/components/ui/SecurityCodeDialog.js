import { escapeHtml } from '../../utils/format.js';
export default function showSecurityCode(name, code) {
    const dialog = document.createElement('dialog');
    dialog.className = 'app-dialog'; dialog.setAttribute('aria-label', 'Security code');
    dialog.innerHTML = `<h2>Security code</h2>${code ? `<p>Open this on both devices and compare the code for <strong>${escapeHtml(name)}</strong>. Do it in person or on a call, not in Mystic messages.</p><output class="security-code" aria-label="Security code">${escapeHtml(code)}</output><p class="muted"><strong>Same code:</strong> nobody is intercepting this connection.<br><strong>Different code:</strong> leave the room and create a new one.</p><p class="muted">The code changes every time you connect.</p>` : '<p>A code is not available for this connection. Reconnect the device and try again.</p>'}<form method="dialog" class="dialog-actions"><button class="btn btn-primary">Done</button></form>`;
    dialog.addEventListener('close', () => dialog.remove(), { once: true });
    document.body.appendChild(dialog); dialog.showModal();
}
