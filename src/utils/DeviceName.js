/** A readable default such as "Chrome on Windows", so recipients are not all called Guest. */
export function deviceName(nav = globalThis.navigator) {
    const agent = nav?.userAgent || '';
    const touchMac = /Macintosh/.test(agent) && nav?.maxTouchPoints > 1;
    const system = /iPhone/.test(agent) ? 'iPhone' : /iPad/.test(agent) || touchMac ? 'iPad' : /Android/.test(agent) ? 'Android' : /CrOS/.test(agent) ? 'Chromebook' : /Windows/.test(agent) ? 'Windows' : /Macintosh/.test(agent) ? 'Mac' : /Linux/.test(agent) ? 'Linux' : '';
    // Order matters: most browsers also claim to be Chrome or Safari.
    const browser = /Edg(?:e|A|iOS)?\//.test(agent) ? 'Edge' : /OPR\/|OPT\//.test(agent) ? 'Opera' : /SamsungBrowser\//.test(agent) ? 'Samsung Internet' : /Firefox\/|FxiOS\//.test(agent) ? 'Firefox' : /Chrome\/|CriOS\//.test(agent) ? 'Chrome' : /Safari\//.test(agent) ? 'Safari' : '';
    if (browser && system) return `${browser} on ${system}`;
    return browser || system || 'My device';
}
