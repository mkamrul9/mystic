import Component from '../Component.js';
import { escapeHtml, formatBytes } from '../../utils/format.js';
import { icon } from '../../utils/icons.js';
import { transferSummary, formatDuration, isActive } from '../../utils/TransferSummary.js';
const labels = { queued: 'Waiting', sending: 'Sending', receiving: 'Receiving', complete: 'Done', failed: 'Failed', cancelled: 'Cancelled', interrupted: 'Stopped' };
const plural = (count, word) => `${count} ${word}${count === 1 ? '' : 's'}`;
const percent = transfer => Math.min(100, Math.max(0, Math.round(transfer.progress || 0)));
const moving = transfer => ['sending', 'receiving'].includes(transfer.status);
function pace(transfer) {
    if (!moving(transfer) || !(transfer.speed > 0)) return '';
    const left = Math.max(0, transfer.size - (transfer.bytes ?? transfer.size * percent(transfer) / 100));
    return [`${formatBytes(transfer.speed)}/s`, formatDuration(left / transfer.speed)].filter(Boolean).join(' · ');
}
export default class TransferQueue extends Component {
    static watch = ['transfers', 'ui'];
    summary() {
        const { transfers, archivedRun } = this.props.store.state;
        const total = transferSummary(transfers, archivedRun);
        const direction = total.sending && total.receiving ? 'Sending and receiving' : total.sending ? 'Sending' : 'Receiving';
        return {
            ...total,
            title: total.active ? `${direction}: ${total.complete} of ${plural(total.count, 'file')} done` : total.failed ? `${plural(total.failed, 'file')} did not finish` : `${plural(total.complete, 'file')} done`,
            detail: total.active ? [`${formatBytes(total.done)} of ${formatBytes(total.total)}`, total.speed > 0 ? `${formatBytes(total.speed)}/s` : '', formatDuration(total.seconds)].filter(Boolean).join(' · ') : total.failed ? `${total.complete ? `${plural(total.complete, 'file')} done. ` : ''}Resume from the sending device when both are connected.` : `${formatBytes(total.done)} moved.`
        };
    }
    // Progress arrives several times a second. Rebuilding buttons that often loses clicks
    // and keyboard focus, so only a change of state or available actions re-renders.
    signature() {
        const { transfers, ui } = this.props.store.state;
        return JSON.stringify([ui.dataChannelStatus, transfers.map(item => [item.id, item.status, item.phase, item.error, item.verified, item.name, item.peerName, item.resumedBytes, this.props.canRetry(item.id)])]);
    }
    template() {
        const { transfers, ui } = this.props.store.state;
        if (!transfers.length) return `<div class="panel queue-empty empty-state">${icon('transfer')}<p>No transfers yet.</p><button class="btn" data-queue="more">Send files</button></div>`;
        const summary = this.summary(), active = transfers.filter(isActive).length;
        const resumable = transfers.filter(item => ['failed', 'cancelled', 'interrupted'].includes(item.status) && item.direction === 'send' && this.props.canRetry(item.id)).length;
        return `<div class="transfer-queue">${summary.count ? `<section class="queue-summary ${!summary.active && summary.title.endsWith('done') ? 'is-done' : ''}" aria-label="Transfer progress"><div class="queue-summary-heading"><h2 data-summary-title>${summary.title}</h2><strong data-summary-percent>${summary.active ? `${summary.progress}%` : ''}</strong></div>${summary.active ? `<div class="transfer-progress" role="progressbar" aria-label="All files" aria-valuenow="${summary.progress}" aria-valuemin="0" aria-valuemax="100"><div class="transfer-progress-bar" style="width:${summary.progress}%"></div></div>` : ''}<p class="muted" data-summary-detail>${summary.detail}</p>${summary.active ? '' : `<button class="btn" data-queue="more">${icon('plus')}Send more files</button>`}</section>` : ''}<div class="queue-heading"><h2 class="panel-title">Recent</h2><div class="queue-actions">${resumable > 1 ? `<button class="btn btn-small" data-queue="resume" ${ui.dataChannelStatus === 'open' ? '' : 'disabled'}>${icon('refresh')}Resume all</button>` : ''}${active > 1 ? `<button class="btn btn-small" data-queue="cancel">${icon('close')}Cancel all</button>` : ''}${active < transfers.length ? `<button class="btn btn-small" data-queue="clear">${icon('trash')}Clear finished</button>` : ''}</div></div>${[...transfers].reverse().map(transfer => {
            const progress = percent(transfer), status = Object.hasOwn(labels, transfer.status) ? transfer.status : 'queued', active = moving(transfer);
            const people = `${transfer.direction === 'receive' ? 'From' : 'To'} ${escapeHtml(transfer.peerName || 'other device')} &middot; ${formatBytes(transfer.size)}`;
            // Finished files need one quiet line, not a full progress card.
            if (status === 'complete') return `<article class="transfer-card is-done" data-transfer="${transfer.id}"><span class="done-mark">${icon('check')}</span><div class="transfer-info"><div class="transfer-name">${escapeHtml(transfer.relativePath || transfer.name)}</div><div class="transfer-sub">${people}${transfer.verified ? ` &middot; <span class="verified-note">Verified${transfer.resumedBytes ? ', resumed' : ''}</span>` : ''}</div></div><span class="transfer-status status-complete">Done</span><div class="transfer-actions">${transfer.direction === 'receive' ? `<button class="icon-button" data-action="download" data-id="${transfer.id}" title="Download" aria-label="Download ${escapeHtml(transfer.name)}">${icon('download')}</button>` : ''}${transfer.verified ? `<button class="icon-button" data-action="receipt" data-id="${transfer.id}" title="Save a receipt" aria-label="Save a receipt for ${escapeHtml(transfer.name)}">${icon('files')}</button>` : ''}</div></article>`;
            return `<article class="transfer-card" data-transfer="${transfer.id}"><div class="transfer-header"><div class="transfer-info"><div class="transfer-name">${escapeHtml(transfer.name)}</div><div class="transfer-sub">${people}${transfer.relativePath && transfer.relativePath !== transfer.name ? `<br>${escapeHtml(transfer.relativePath)}` : ''}</div></div><span class="transfer-status status-${status}">${labels[status]}</span></div><div class="transfer-progress" role="progressbar" aria-label="${escapeHtml(transfer.name)} progress" aria-valuenow="${progress}" aria-valuemin="0" aria-valuemax="100"><div class="transfer-progress-bar" style="width:${progress}%"></div></div><div class="transfer-footer"><span data-percent>${progress}%</span><span data-pace>${pace(transfer)}</span></div>${transfer.phase ? `<p class="muted">${escapeHtml(transfer.phase)}</p>` : ''}${transfer.error ? `<p class="inline-error">${escapeHtml(transfer.error)}</p>` : ''}<div class="transfer-actions">${active || status === 'queued' ? `<button class="btn btn-small" data-action="cancel" data-id="${transfer.id}">${icon('close')}Cancel</button>` : ''}${['failed', 'cancelled', 'interrupted'].includes(status) && transfer.direction === 'send' && this.props.canRetry(transfer.id) ? `<button class="btn btn-small" data-action="retry" data-id="${transfer.id}" ${ui.dataChannelStatus === 'open' ? '' : 'disabled'}>${icon('refresh')}Resume</button>` : ''}</div></article>`;
        }).join('')}</div>`;
    }
    update() {
        if (!this.element) return;
        const signature = this.signature();
        if (signature !== this.rendered) { this.rendered = signature; super.update(); return; }
        const bar = (root, value) => { const node = root?.querySelector('.transfer-progress'); if (!node) return; node.setAttribute('aria-valuenow', value); node.firstElementChild.style.width = `${value}%`; };
        const header = this.element.querySelector('.queue-summary');
        if (header) {
            const summary = this.summary();
            header.querySelector('[data-summary-title]').textContent = summary.title;
            header.querySelector('[data-summary-percent]').textContent = summary.active ? `${summary.progress}%` : '';
            header.querySelector('[data-summary-detail]').textContent = summary.detail;
            bar(header, summary.progress);
        }
        for (const transfer of this.props.store.state.transfers) {
            if (!moving(transfer)) continue;
            const card = this.element.querySelector(`[data-transfer="${transfer.id}"]`);
            if (!card) continue;
            card.querySelector('[data-percent]').textContent = `${percent(transfer)}%`;
            card.querySelector('[data-pace]').textContent = pace(transfer);
            bar(card, percent(transfer));
        }
    }
    events() {
        return [
            { type: 'click', selector: '[data-action]', handler: event => this.props.onAction(event.currentTarget.dataset.action, Number(event.currentTarget.dataset.id)) },
            { type: 'click', selector: '[data-queue]', handler: event => this.props.onQueue(event.currentTarget.dataset.queue) }
        ];
    }
}
