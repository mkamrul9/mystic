import Component from '../Component.js';
import { escapeHtml } from '../../utils/format.js';
import { icon } from '../../utils/icons.js';
import { handoffArt } from '../../utils/Brand.js';
import { inviteUrl } from '../../utils/ShareRoom.js';
import { qrSvg } from '../../utils/QrCode.js';
const LOCAL = ['localhost', '127.0.0.1', '[::1]'];
export default class SessionControls extends Component {
    static watch = ['session', 'ui'];
    static steady = true;
    initialState() { return { roomInput: '' }; }
    // Status changes redraw this panel often; the code only changes with the room.
    qr(room) {
        if (this.qrRoom !== room) { this.qrRoom = room; this.qrImage = qrSvg(inviteUrl(room), 'QR code for the invite link'); }
        return this.qrImage;
    }
    template() {
        const { session, ui } = this.props.store.state, room = session.roomId;
        const problem = ui.error ? `<div class="connect-problem"><p class="inline-error" role="alert">${escapeHtml(ui.error)}</p>${room ? `<button class="btn btn-small" data-action="retry">${icon('refresh')}Try again</button>` : ''}</div>` : '';
        const leave = `<button class="btn btn-small btn-quiet" data-action="leave">${icon('leave')}Leave room</button>`;
        if (!room) return this.start(ui.booting || ui.connectionStatus === 'connecting', problem);
        if (ui.dataChannelStatus === 'open') return `<div class="connect connect-ready"><button class="btn btn-small" data-action="share">${icon('plus')}Share room</button>${leave}${problem}</div>`;
        if (ui.connectionStatus === 'connecting') return `<div class="connect connect-joining">${handoffArt('is-moving')}<h2>Connecting your devices</h2><p>This usually takes a few seconds.</p>${leave}${problem}</div>`;
        return `<div class="connect connect-waiting"><div class="connect-qr">${this.qr(room)}</div><div class="connect-steps"><h2>Scan this with your other device</h2><p>Open its camera, point it at the code, and tap the link that appears.</p><div class="connect-code"><label for="active-room-code">Or type this room code</label><div class="room-code-row"><input id="active-room-code" readonly value="${escapeHtml(room)}" aria-label="Your room code" /><button class="icon-button" data-action="copyCode" aria-label="Copy room code" title="Copy room code">${icon('copy')}</button></div></div><div class="connect-actions"><button class="btn" data-action="copy">${icon('link')}Copy invite link</button><button class="btn" data-action="share">${icon('share')}Share room</button>${leave}</div>${LOCAL.includes(location.hostname) ? '<p class="muted">You are on a local preview, so this link only opens on this computer.</p>' : ''}${problem}</div></div>`;
    }
    start(busy, problem) {
        return `<div class="connect connect-start"><div class="connect-option"><h2>Start here</h2><p>Make a private room. You get a code to scan with your other device.</p><button class="btn btn-primary btn-large" data-action="create" ${busy ? 'disabled' : ''}>${icon('plus')}Create a room</button></div><div class="connect-option"><h2>Got an invite?</h2><label for="room-code">Paste the link or room code</label><div class="join-row"><input id="room-code" type="text" value="${escapeHtml(this.state.roomInput)}" placeholder="ABCD-EFGH-JKMN-PQRS" autocomplete="off" spellcheck="false" data-preserve="room" /><button class="btn" data-action="join" ${busy ? 'disabled' : ''}>Join room</button></div></div>${problem}</div>`;
    }
    events() {
        return [
            { type: 'input', selector: '#room-code', handler: event => { this.state.roomInput = event.target.value; } },
            { type: 'keydown', selector: '#room-code', handler: event => { if (event.key === 'Enter' && !this.props.store.state.ui.booting) this.props.onJoin(this.state.roomInput); } },
            ...['create', 'join', 'copy', 'copyCode', 'share', 'leave', 'retry'].map(action => ({ type: 'click', selector: `[data-action="${action}"]`, handler: () => {
                if (action === 'join') this.props.onJoin(this.state.roomInput);
                else this.props[`on${action[0].toUpperCase() + action.slice(1)}`]?.();
            } }))
        ];
    }
}
