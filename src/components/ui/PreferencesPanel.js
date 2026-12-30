import Component from '../Component.js';
import { alertsSupported } from '../../utils/Alerts.js';
export default class PreferencesPanel extends Component {
    static watch = ['ui'];
    template() {
        const { askFirst, alerts } = this.props.store.state.ui;
        const option = (key, checked, title, detail, disabled = false) => `<label class="preference"><input type="checkbox" data-preference="${key}" ${checked ? 'checked' : ''} ${disabled ? 'disabled' : ''} /><span><strong>${title}</strong><small>${detail}</small></span></label>`;
        return `<section class="settings-preferences"><h2>Receiving and alerts</h2>${option('askFirst', askFirst, 'Ask before receiving files', 'Accept or decline each device the first time it sends you something.')}${option('alerts', alerts, 'Alert me when Mystic is in the background', alertsSupported() ? 'Shows when files or messages arrive. Alerts never include names or contents.' : 'This browser does not offer alerts. On iPhone or iPad, install Mystic first.', !alertsSupported())}</section>`;
    }
    update() {
        // Settings change rarely, but connection updates are frequent.
        const { askFirst, alerts } = this.props.store.state.ui, next = `${askFirst} ${alerts}`;
        if (next === this.rendered) return;
        this.rendered = next; super.update();
    }
    events() { return [{ type: 'change', selector: '[data-preference]', handler: event => this.props.onChange(event.target.dataset.preference, event.target.checked, event.target) }]; }
}
