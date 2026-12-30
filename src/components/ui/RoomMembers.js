import Component from '../Component.js';
import { escapeHtml } from '../../utils/format.js';
import { icon } from '../../utils/icons.js';
export default class RoomMembers extends Component {
    static watch=['session'];
    template() {
        const {members=[],recipientIds=[]}=this.props.store.state.session;
        if(!members.length)return '<div hidden></div>';
        // Default names repeat on similar devices; add a short ID so people can tell them apart.
        const label=peer=>members.filter(other=>other.name===peer.name).length>1 && peer.deviceId?`${peer.name} (${peer.deviceId.slice(0,4)})`:peer.name;
        return `<div class="room-recipients"><h2 class="panel-title">Send to</h2><div class="recipient-options">${members.map(peer=>`<div class="recipient-entry"><label class="recipient-option"><input type="checkbox" data-recipient="${escapeHtml(peer.id)}" aria-label="Send to ${escapeHtml(label(peer))}" ${recipientIds.includes(peer.id)?'checked':''} ${peer.connected?'':'disabled'} />${icon('device')}<span>${escapeHtml(label(peer))}${peer.connected?'':'<small>Connecting...</small>'}</span></label>${peer.connected?`<button class="icon-button" data-verify="${escapeHtml(peer.id)}" aria-label="Security code for ${escapeHtml(label(peer))}" title="Check security code">${icon('shield')}</button>`:''}</div>`).join('')}</div>${members.length>1?'<p class="muted">Tick everyone who should get your files. Each device gets its own copy.</p>':''}</div>`;
    }
    events(){return [{type:'change',selector:'[data-recipient]',handler:event=>{const selected=new Set(this.props.store.state.session.recipientIds || []);event.target.checked?selected.add(event.target.dataset.recipient):selected.delete(event.target.dataset.recipient);this.props.onSelect([...selected]);}},{type:'click',selector:'[data-verify]',handler:event=>this.props.onVerify(event.currentTarget.dataset.verify)}];}
}
