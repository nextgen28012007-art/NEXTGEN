# 06 — API & Realtime Event Contracts

## 1. API standard

Every API contract specifies:
- Version, method, canonical route and owning module.
- Authentication and required permission.
- Request/response schema and validation.
- Server-side timestamps and identity.
- Idempotency behavior for retriable writes.
- Rate limit and abuse controls.
- Error codes and retry guidance.
- Audit requirements and data classification.

Never accept client authority for user ID, role, audience, membership, expiry time or payment/security state. Derive or validate these server-side.

## 2. Standard response and errors

Use a consistent envelope with success/result or error/code/message/retryable/correlation ID. Do not expose internal stack traces, secrets or private resource existence. Standard error categories: UNAUTHENTICATED, FORBIDDEN, NOT_FOUND_OR_UNAVAILABLE, VALIDATION_ERROR, CONFLICT, RATE_LIMITED, EXPIRED, TOO_LARGE, UNSUPPORTED_MEDIA, OFFLINE/UPSTREAM_UNAVAILABLE and INTERNAL_ERROR.

## 3. Idempotency and concurrency

- Client-generated idempotency key for retriable create/send operations.
- Unique constraint on the key within actor and operation scope.
- Repeated request returns the original result, not a duplicate object.
- Use optimistic concurrency/version fields for editable resources.
- Use atomic server-side sequence allocation for messages.
- Use transactions for friend request transitions, block cooldowns, group membership and deletion state changes.

## 4. Realtime contract

Events are notifications that a state changed; the database remains authoritative. Each event includes:
- event_id, event_type, schema_version
- producer_module, occurred_at (server time)
- resource_type, resource_id
- recipient/scope reference
- sequence/version where ordering matters
- minimal payload only

Consumers must be duplicate-safe. Use at-least-once delivery with idempotent consumers; do not promise exactly-once transport. Private payloads are fetched only after recipient authorization. Missed events are recovered by cursor-based database sync.

## 5. Message event specifics

Message send persists before delivery event publication. Delivery/read receipts are separate state transitions. Message ordering is server-assigned per conversation. Realtime events must not contain plaintext for E2EE conversations. Expired or unsent messages must not be replayed to offline devices.

## 6. Notification event specifics

Notification event payload contains resource references and safe display metadata, not private message text. Notification delivery uses event IDs to prevent duplicates. Tap-through always reauthorizes the destination.

## 7. Media API lifecycle

Create upload intent → validate user and parent-resource permission → enforce size/type policy → upload to private storage → verify signature/scanning/processing → attach media to parent → issue short-lived authorized access. Incomplete/orphan uploads are cleaned by lifecycle jobs.

## 8. Versioning and compatibility

Breaking schema/API/event changes require a version bump, compatibility plan, migration sequence, observability and rollback. Keep consumers tolerant of additive optional fields; reject unknown security-critical values safely.

## 9. Acceptance

Contract tests must cover valid/invalid payloads, unauthorized actors, duplicate requests, concurrent updates, stale versions, event replay, event loss/re-sync, expired content, revoked devices, oversized media and rate limiting.
