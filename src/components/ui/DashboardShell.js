import { compactOverlay } from '../../utils/viewport.js';
import Component from '../Component.js';
import { icon } from '../../utils/icons.js';
import { wordmark, handoffArt } from '../../utils/Brand.js';
const NAV = [['dashboard', 'send', 'Send files', 'Send'], ['vault', 'download', 'Received files', 'Received'], ['transfers', 'transfer', 'Transfers', 'Transfers'], ['messages', 'chat', 'Messages', 'Messages'], ['settings', 'settings', 'Settings', 'Settings'], ['help', 'help', 'Help', 'Help']];
// The Send page shows one next step at a time.
const STAGES = {
    start: ['Files, hand to hand.', 'Send files and messages straight from this device to another. No account, and no copy left online.', 'Or pick your files first'],
    connecting: ['Send files', '', 'Pick files while you wait'],
    waiting: ['Connect your other device', 'Keep Mystic open on both devices.', 'Pick files while you wait'],
    ready: ['Send files', 'You are connected. Choose what to send.', 'Choose files to send'],
    review: ['Send files', 'Check your list, then send.', 'Add more']
};
export default class DashboardShell extends Component {
    static watch = ['ui', 'files', 'session', 'vaultState'];
    get stage() {
        const { session, ui, files } = this.props.store.state;
        if (!session.roomId) return 'start';
        if (ui.dataChannelStatus !== 'open') return ui.connectionStatus === 'connecting' ? 'connecting' : 'waiting';
        return files.length ? 'review' : 'ready';
    }
    template() {
        const nav = NAV.map(([view, name, label, short]) => `<button class="nav-item" data-view="${view}" aria-label="${label}">${icon(name)}<span class="nav-label">${label}</span><span class="nav-label-short">${short}</span></button>`).join('');
        return `<div class="app-shell">
            <header class="app-header"><button class="brand" data-view="dashboard" aria-label="Mystic home"><img class="brand-mark" src="/assets/mystic-mark.svg" alt="" width="44" height="44" />${wordmark()}</button><div class="header-actions"><div id="session-status-slot"></div><button class="icon-button header-chat" data-chat aria-label="Quick messages" title="Quick messages" aria-expanded="false" aria-controls="message-drawer" aria-describedby="unread-messages">${icon('chat')}<span class="unread-badge" aria-hidden="true" hidden></span></button><span id="unread-messages" class="sr-only" role="status"></span><div id="assistant-slot"></div></div></header>
            <p class="app-connection-note" role="status" hidden></p>
            <div class="app-body">
                <aside class="app-sidebar"><nav class="nav-list" aria-label="Main navigation">${nav}</nav><button class="sidebar-help" data-tutorial>${icon('play')}Show me how</button></aside>
                <main class="app-main" id="main-content" tabindex="-1">
                    <div class="workspace-heading"><div><h1 id="view-title"></h1><p id="view-description"></p></div>${handoffArt('hero-art is-moving')}</div>
                    <section class="panel connect-panel view-panel" data-panel="dashboard" data-guide="room" aria-label="Connection"><div id="recipients-slot"></div><div id="session-controls-slot"></div></section>
                    <section class="hero-panel view-panel" data-panel="dashboard" data-guide="add" aria-label="Add files"><div id="drop-zone-slot"></div></section>
                    <section class="panel file-panel view-panel" data-panel="dashboard" data-guide="files" aria-label="Files to send"><div id="file-tree-slot"></div></section>
                    <section class="view-panel messages-workspace" data-panel="messages" hidden><div id="messages-host"></div></section>
                    <section class="queue-panel view-panel" data-panel="transfers"><div id="queue-slot"></div></section>
                    <section class="panel received-panel view-panel" data-panel="vault" data-guide="received" hidden><div id="vault-slot"></div></section>
                    <section class="help-panel view-panel" data-panel="help" hidden><div id="help-slot"></div></section>
                    <div class="settings-panel view-panel" data-panel="settings" hidden>
                        <section class="panel"><div id="settings-slot"></div></section>
                        <section class="panel"><div id="preferences-slot"></div></section>
                        <section class="panel settings-security"><h2>Where your files are kept</h2><div id="storage-slot"></div><div id="security-slot"></div></section>
                        <section class="panel"><div id="app-slot"></div></section>
                        <details class="panel settings-details"><summary>History${icon('chevron')}</summary><div id="session-summary-slot"></div></details>
                        <details class="panel settings-details"><summary>Recent rooms${icon('chevron')}</summary><div id="connections-slot"></div></details>
                    </div>
                </main>
            </div>
            <aside id="message-drawer" class="message-drawer" role="dialog" aria-label="Messages" hidden><div class="drawer-heading"><h2>Messages</h2><button class="icon-button" data-chat aria-label="Close messages">${icon('close')}</button></div><div id="chat-slot"></div></aside>
        </div>`;
    }
    heading(view, stage) {
        const { storageKind, folderName } = this.props.store.state.vaultState;
        if (view === 'dashboard') return STAGES[stage];
        return {
            messages: ['Messages', ''],
            vault: ['Received files', storageKind === 'folder' ? `Kept encrypted in your folder "${folderName}".` : 'Kept in this browser for now. Download anything you want to keep for good.'],
            transfers: ['Transfers', 'What is moving, and what has arrived.'],
            help: ['Help', 'Short answers, and a quick tour if you want one.'],
            settings: ['Settings', 'Everything here is optional.']
        }[view] || STAGES[stage];
    }
    update() {
        if (!this.element) return;
        const find = selector => this.element.querySelector(selector);
        const { ui } = this.props.store.state, { view, chatOpen, assistantOpen } = ui, stage = this.stage;
        const note = find('.app-connection-note'); note.hidden = !ui.offline; note.textContent = ui.offline ? 'Offline. Your saved files, room messages, and help are available.' : '';
        const inMessages = view === 'messages';
        this.element.dataset.stage = stage; this.element.dataset.view = view;
        this.element.classList.toggle('messages-view', inMessages);
        const modal = compactOverlay() && ((chatOpen && !inMessages) || assistantOpen);
        find('.app-body').inert = Boolean(modal);
        find('.brand').inert = Boolean(modal);
        find('.header-chat').inert = Boolean(compactOverlay() && assistantOpen);
        find('#message-drawer').setAttribute('aria-modal', String(compactOverlay() && !inMessages));
        find('#assistant-panel')?.setAttribute('aria-modal', String(compactOverlay()));
        this.element.querySelectorAll('.nav-item').forEach(button => { const active = button.dataset.view === view; button.classList.toggle('is-active', active); if (active) button.setAttribute('aria-current', 'page'); else button.removeAttribute('aria-current'); });
        this.element.querySelectorAll('.view-panel').forEach(panel => { panel.hidden = panel.dataset.panel !== view || (panel.classList.contains('file-panel') && !this.props.store.state.files.length); });
        const [title, description] = this.heading(view, stage);
        // Screen readers announce changed text, so write only real changes.
        const write = (node, text) => { if (node && node.textContent !== text) node.textContent = text; };
        write(find('#view-title'), title); write(find('#view-description'), description);
        find('#view-description').hidden = !description;
        write(find('.drop-copy h2'), STAGES[stage][2]);
        const drawer = find('#message-drawer');
        const wasHidden = drawer.hidden;
        const host = inMessages ? find('#messages-host') : this.element;
        if (drawer.parentElement !== host) host.appendChild(drawer);
        drawer.classList.toggle('is-workspace', inMessages);
        drawer.setAttribute('role', inMessages ? 'region' : 'dialog');
        drawer.hidden = !(chatOpen || inMessages);
        if (wasHidden && (chatOpen || inMessages)) queueMicrotask(() => { (drawer.querySelector('textarea:not(:disabled)') || drawer.querySelector('button'))?.focus(); });
        else if (!wasHidden && drawer.hidden) find('.header-chat').focus();
        const unread = ui.chatUnread || 0;
        const badge = find('.unread-badge'); badge.hidden = !unread; badge.textContent = unread > 99 ? '99+' : String(unread);
        find('#unread-messages').textContent = unread ? `${unread} unread messages` : '';
        find('.header-chat').setAttribute('aria-expanded', String(Boolean(chatOpen || inMessages)));
    }
    onMount() { this.update(); }
    events() {
        return [
            { type: 'click', selector: '[data-view]', handler: event => this.props.onView(event.currentTarget.dataset.view) },
            { type: 'click', selector: '[data-chat]', handler: () => this.props.onChat() },
            { type: 'click', selector: '[data-tutorial]', handler: () => this.props.onTutorial('send') }
        ];
    }
}
