import Component from '../Component.js';
import { escapeHtml } from '../../utils/format.js';
export default class SessionStatus extends Component {
    static watch = ['ui', 'session'];
    static steady = true;
    template() {
        const { ui, session } = this.props.store.state, status = ui.connectionStatus;
        const connected = (session.members || []).filter(peer => peer.connected);
        const label = { idle: 'Not connected', connecting: 'Connecting...', waiting: 'Waiting for your other device', connected: connected.length === 1 ? `Connected to ${connected[0].name}` : `${session.peers} devices connected`, disconnected: 'Disconnected', failed: 'Could not connect' }[status] || 'Not connected';
        return `<div class="session-status" role="status"><button class="status-pill status-${status}" data-open title="Open your connection"><span class="status-dot"></span><span>${escapeHtml(label)}</span></button></div>`;
    }
    events() { return [{ type: 'click', selector: '[data-open]', handler: () => this.props.onOpen() }]; }
}
