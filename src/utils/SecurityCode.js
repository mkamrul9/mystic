const alphabet = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';

/** Only one certificate may be offered. Extra fingerprints could hide a second party. */
export function sdpFingerprint(sdp) {
    const found = new Set([...String(sdp || '').matchAll(/^a=fingerprint:(\S+)\s+([0-9A-Fa-f:]+)\s*$/gm)].map(match => `${match[1].toLowerCase()} ${match[2].toUpperCase()}`));
    return found.size === 1 ? [...found][0] : null;
}

/**
 * Both devices derive this from the two DTLS certificates they actually negotiated.
 * Someone relaying the connection must present different certificates, which changes the code.
 */
export async function securityCode(localSdp, remoteSdp) {
    const local = sdpFingerprint(localSdp), remote = sdpFingerprint(remoteSdp);
    if (!local || !remote || local === remote) return null;
    const input = new TextEncoder().encode(['Mystic security code v1', ...[local, remote].sort()].join('\n'));
    const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', input));
    let bits = 0n;
    for (const byte of digest.slice(0, 10)) bits = bits << 8n | BigInt(byte);
    const characters = Array.from({ length: 16 }, (_, index) => alphabet[Number(bits >> BigInt(75 - index * 5) & 31n)]).join('');
    return characters.match(/.{4}/g).join(' ');
}
