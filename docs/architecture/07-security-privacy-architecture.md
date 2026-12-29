# 07 — Security & Privacy Architecture

## 1. Security principles

Least privilege, deny by default, server-side authorization, data minimization, explicit consent for sensitive processing, secure defaults, and auditable administrative actions. Security must be enforced at API, database/RLS, storage and background-job boundaries.

## 2. Identity and sessions

Use secure authentication flows, server-validated sessions, revocation, device registry, suspicious-session alerts and recovery controls. Do not log passwords, OTPs, access tokens, refresh tokens, recovery secrets or private cryptographic keys. Sensitive account changes require appropriate re-authentication.

## 3. Content authorization

Evaluate block state first, then ownership, audience, relationship, membership, field-level visibility and resource lifecycle. If any authorization dependency fails or is unknown, deny. Apply identical authorization to direct reads, search, media URLs, previews, notification taps, exports and realtime payloads.

## 4. E2EE

E2EE is optional per conversation and explicitly enabled by the user. Before activation, the product must explain device compatibility, key verification, recovery limitations and what happens when a device is added/revoked. Private keys remain under user/device control and are not stored server-side in plaintext. Do not claim E2EE unless the cryptographic protocol, key lifecycle, multi-device design and independent security review support that claim. Server-side content search/moderation/AI processing is not available for E2EE message plaintext.

## 5. Calling security

One-to-one and group voice/video calls are in first-release scope and remain within Messages. Use authenticated signaling, participant authorization, encrypted media transport, secure room/session admission, short-lived credentials and revocation on membership/session changes. Exact protocol/provider and E2EE guarantees require a security review. Recording is off by default; no silent recording.

## 6. File and media security

Private storage by default, strict size and format validation, file-signature checks, malware scanning where available, generated storage keys, short-lived access grants, no user-controlled path concatenation, and cleanup of failed uploads. Media access cannot exceed parent-resource access.

## 7. Abuse and moderation

Rate-limit messages, requests, calls, invitations and reports. Provide report workflows and scoped moderation queues. Do not create hidden permanent copies of private messages for moderators. For E2EE, server-side moderation cannot inspect plaintext; provide user-initiated reporting with clear consent and minimal evidence transfer where supported.

## 8. Administrative controls

Owner, Super Admin, Admin and Moderator permissions are scoped. All sensitive admin actions record actor, target, action, scope, timestamp and outcome without copying private content. Delegation must be revocable and cannot exceed the grantor's authority.

## 9. Security monitoring

Monitor auth anomalies, permission denials, rate-limit events, suspicious device changes, failed deletion jobs, unusual export/download activity and service health. Logs must exclude secrets and private content. Define incident severity, containment, notification and recovery responsibilities before production launch.

## 10. Acceptance

Perform authorization matrix tests, cross-user IDOR tests, RLS/storage tests, session revocation tests, file validation tests, E2EE threat-model review, call admission tests, rate-limit tests and log privacy review. No critical security issue may remain open at release.
