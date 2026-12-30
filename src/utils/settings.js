import { deviceName } from './DeviceName.js';
export function defaultSignalUrl() {
    return `${location.protocol === 'https:' ? 'wss:' : 'ws:'}//${location.host}/signal`;
}
export function loadSettings() {
    try {
        return {
            username: localStorage.getItem('mystic_username') || localStorage.getItem('ghostlink_username') || deviceName(),
            signalUrl: localStorage.getItem('mystic_signalUrl') || defaultSignalUrl(),
            askFirst: localStorage.getItem('mystic_ask_first') === 'on',
            alerts: localStorage.getItem('mystic_alerts') === 'on',
            theme: globalThis.mysticThemeChoice || 'auto'
        };
    } catch { return { username: deviceName(), signalUrl: defaultSignalUrl(), askFirst: false, alerts: false, theme: globalThis.mysticThemeChoice || 'auto' }; }
}
export function validateSignalUrl(value) {
    const url = new URL(value);
    if (!['ws:', 'wss:'].includes(url.protocol) || url.username || url.password || url.hash) throw new Error('Enter a valid WebSocket URL.');
    if (location.protocol === 'https:' && url.protocol !== 'wss:') throw new Error('Use a secure wss:// URL with HTTPS.');
    return url.href;
}
