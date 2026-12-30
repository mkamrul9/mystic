import Component from '../Component.js';
import { escapeHtml } from '../../utils/format.js';
import { icon } from '../../utils/icons.js';
export default class StoragePanel extends Component {
    static watch=['vaultState','transfers'];
    template() {
        const state=this.props.store.state.vaultState,folder=state.storageKind==='folder',busy=state.busy||state.saving||this.props.store.state.transfers.some(item=>['queued','sending','receiving'].includes(item.status));
        return `<div class="storage-panel"><p class="storage-place">${icon(folder?'folder':'device')}<strong>${folder?escapeHtml(state.folderName):'This browser'}</strong>${state.needsFolder?' Reconnect your saved folder to receive files.':''}</p><div class="security-actions">${state.needsFolder?`<button class="btn btn-primary" data-storage="reconnect-folder" ${busy?'disabled':''}>Reconnect saved folder</button>`:''}${window.showDirectoryPicker?`<button class="btn" data-storage="folder" ${busy?'disabled':''}>${icon('folder')}${folder?'Open another local folder':'Choose local folder'}</button>`:''}${folder||state.needsFolder?`<button class="btn btn-small" data-storage="browser-storage" ${busy?'disabled':''}>Use browser storage</button>`:''}</div><p class="muted">${folder?'Your files stay in this folder, encrypted, even if you clear your browser. Open the folder again with its passphrase. Older files stay in the browser.':`Clearing your browser data deletes these files. To keep them safe, ${window.showDirectoryPicker?'choose a folder on this computer, or save a backup':'download them or save a backup'}.`}</p></div>`;
    }
    events(){return [{type:'click',selector:'[data-storage]',handler:event=>this.props.onAction(event.currentTarget.dataset.storage)}];}
}
