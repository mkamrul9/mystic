import Component from '../Component.js';
import { alertsSupported } from '../../utils/Alerts.js';
export default class PreferencesPanel extends Component {
    static watch = ['ui'];
    template() {
        const { askFirst, alerts, theme } = this.props.store.state.ui;
        const option = (key, checked, title, detail, disabled = false) => `<label class="preference"><input type="checkbox" class="switch" data-preference="${key}" ${checked ? 'checked' : ''} ${disabled ? 'disabled' : ''} /><span><strong>${title}</strong><small>${detail}</small></span></label>`;
        const looks = [['auto', 'Match my device'], ['light', 'Light'], ['dark', 'Dark']].map(([value, label]) => `<label><input type="radio" name="theme" value="${value}" ${theme === value ? 'checked' : ''} /><span>${label}</span></label>`).join('');
        return `<section class="settings-preferences"><h2>How Mystic behaves</h2><fieldset class="segmented"><legend>Look</legend><div>${looks}</div></fieldset>${option('askFirst', askFirst, 'Ask before receiving files', 'You accept or decline each device the first time it sends something.')}${option('alerts', alerts, 'Alert me when Mystic is in the background', alertsSupported() ? 'A small notice when files or messages arrive. It never shows names or contents.' : 'This browser does not offer alerts. On iPhone or iPad, install Mystic first.', !alertsSupported())}</section>`;
    }
    update() {
        // Settings change rarely, but connection updates are frequent.
        const { askFirst, alerts, theme } = this.props.store.state.ui, next = `${askFirst} ${alerts} ${theme}`;
        if (next === this.rendered) return;
        this.rendered = next; super.update();
    }
    events() { return [{ type: 'change', selector: '[name="theme"]', handler: event => this.props.onTheme(event.target.value) }, { type: 'change', selector: '[data-preference]', handler: event => this.props.onChange(event.target.dataset.preference, event.target.checked, event.target) }]; }
}
