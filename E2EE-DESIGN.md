# End-to-end encrypted chat design

Status: design only. End-to-end encryption is not enabled by this MVP.

## Client key model

- Generate an X25519 identity key pair per account device.
- Store private key material in the platform secure store; never send it to the
  server.
- Publish public identity keys and signed prekeys through authenticated APIs.
- Use Signal/X3DH-style key agreement or an equivalent reviewed protocol.
- Use AES-GCM or ChaCha20-Poly1305 with an authenticated data key for message
  payloads, with per-message nonces and per-session ratcheting.

## Server responsibilities

The server should store encrypted ciphertext, sealed sender/recipient metadata,
key bundles, delivery records, and abuse-report references. It must not have
access to plaintext messages or decryption keys.

Group chats require a separate group ratchet or a Signal Sender Keys-style
design. Group membership changes must rotate keys and remove removed members'
ability to decrypt future messages.

## Product constraints

- Abuse reporting and legal takedowns require a documented escalation workflow;
  the server cannot inspect encrypted content.
- Backup/export must include encrypted data and must not export private keys
  unless the user explicitly confirms and the keys are re-encrypted.
- Push notifications must contain a minimum preview or no content.
- Before production rollout, complete an independent cryptography and threat
  model review, implementation review, and interoperability tests.
