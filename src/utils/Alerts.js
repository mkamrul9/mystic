const enabled = () => { try { return localStorage.getItem('mystic_alerts') === 'on'; } catch { return false; } };
export const alertsSupported = () => typeof Notification !== 'undefined';
export const alertsAllowed = () => alertsSupported() && Notification.permission === 'granted';
export async function allowAlerts() {
    if (!alertsSupported()) return false;
    return (Notification.permission === 'default' ? await Notification.requestPermission() : Notification.permission) === 'granted';
}

/** Alerts can appear on a lock screen, so they never include names, file names or message text. */
export async function showAlert(title, body, view) {
    if (!enabled() || !alertsAllowed() || document.visibilityState === 'visible') return false;
    const options = { body, tag: `mystic-${view}`, icon: '/assets/mystic-192.png', data: { view } };
    const registration = await navigator.serviceWorker?.getRegistration?.();
    if (registration?.active) { await registration.showNotification(title, options); return true; }
    try { new Notification(title, options); return true; } catch { return false; }
}
