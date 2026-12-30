import { deviceName } from './DeviceName.js';
let fallback;
export function deviceIdentity() {
    try {
        let id = localStorage.getItem('mystic_device_id');
        if (!/^[0-9a-f-]{36}$/i.test(id || '')) { id = crypto.randomUUID(); localStorage.setItem('mystic_device_id', id); }
        return { id, name: (localStorage.getItem('mystic_username') || localStorage.getItem('ghostlink_username') || deviceName()).slice(0, 40) };
    } catch { return fallback ||= { id: crypto.randomUUID(), name: deviceName() }; }
}
