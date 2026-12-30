# Security and privacy model

## Trust boundaries

The Node service serves the app and relays WebRTC offers, answers and ICE candidates. File payloads, file names, messages and AES file keys are not accepted as signaling messages. Rooms use random invite codes and bounded membership.

WebRTC protects transport with DTLS. File packets additionally use per-file AES-256-GCM. The signaling server is trusted for negotiation, and the site serves the JavaScript that handles files. There is no automatic peer identity authentication, and no protection against a malicious replacement client served by a compromised host. A matching checksum confirms bytes, not identity.

**Security code.** Each connected device has a code derived from the DTLS certificate fingerprints that both browsers used. If the signaling service swapped in its own connection, the two screens would show different codes. Compare them in person or on a call; a code sent through Mystic messages could be changed by the same attacker. The code is 80 bits, changes with every connection, and is not shown when a side offers more than one fingerprint. It does not prove who is holding the other device, and a compromised website could display a false code.

**Receive approval.** With **Ask before receiving files** on, nothing from a device is saved until you accept it. Acceptance covers that connection only and ends when the device disconnects. It is off by default. It limits unwanted files; it does not check whether a file is safe to open.

TURN, when configured, forwards encrypted WebRTC packets. It does not store files, but its operator can observe network metadata and bandwidth. Use expiring credentials and allocation/bandwidth quotas. Never publish the relay's shared secret.

## Local copies

Unprotected browser metadata contains the keys needed to decrypt saved packets. Anyone with access to that browser profile can use those copies. Optional browser protection seals metadata and keys under a passphrase-derived wrapping key.

External libraries always require a passphrase. They use a random master key wrapped by PBKDF2-SHA-256 / AES-256-GCM, encrypted records bound to their identifiers, and the existing encrypted chunk format. Local files survive clearing website data because they live in the granted external directory. Loss of the directory or passphrase still loses access.

Protected storage starts locked after reload and locks after ten minutes of inactivity when no transfer, download or storage operation is active. Locking drops application key references; it does not protect against malware or another process reading an already unlocked browser's memory.

Chat and transfer history are separate from file protection. They can reveal names, file names or messages until cleared. Do not treat an exported history file or a downloaded plaintext file as an encrypted backup.

Previews of received files are decrypted in memory and discarded when the preview closes or storage locks. The type comes from a fixed list of file extensions, never from the sender. Text and web pages are shown as plain text, and SVG only as an image, so their scripts do not run.

Files sent from a phone's share menu wait **unencrypted** in a temporary browser cache on that device until Mystic opens and reads them, and are then deleted. If the installed app has no active service worker, the browser posts the files to the server instead. The server redirects without reading or storing the body, and Mystic asks the person to add the files again. In that case, part of the data may already have crossed the HTTPS connection to the host.

## Transfer and export integrity

The receiver acknowledges data after durable storage commits. Resume compares the entire saved prefix, then completion compares a full-file SHA-256. Verified exports calculate the checksum again before completing. File sizes, indices, archive paths and key formats are validated. Conflicting export paths fail before writing an archive or destination files.

Encrypted backups use authenticated records, ordering, complete-file verification and an authenticated footer. Failed restores remove staged imports and do not replace existing files. Store backups and passphrases separately.

## Operational limits

No accounts, cloud delivery, password reset or remote deletion is provided. Browsers, disks and networks can reject work; a free hosting tier is not a production availability guarantee. The current room map is in one process and needs shared coordination before horizontal scaling.

No independent security audit has been completed. Tests exercise corruption, key handling, resume, protected reload, backup rollback and storage conflicts, but tests cannot prove the absence of vulnerabilities. Report findings through [SECURITY.md](../SECURITY.md).
