# 08 — Data Retention, Deletion & Backup Policy

## 1. Global lifecycle

Every data class must define owner, purpose, collection, access, retention trigger, deletion method, backup TTL, restore behavior and audit evidence. Deletion must remove or render inaccessible primary data, media, cache, search indexes, queues, derived copies and controlled backups. UI hiding is not deletion.

## 2. Owner-approved fixed rules

### Messages
- Message content expires 168 hours after successful server acceptance.
- Edit window: 5 minutes from server send timestamp.
- Unsend-for-everyone window: 15 minutes.
- Photo max 25 MB; video max 100 MB; document/file max 25 MB.
- No Supervisor/Admin content copies.
- Expired content must not be sent to offline devices after later sync.
- Same content lifecycle applies to E2EE conversations.
- Retain only minimal non-content operational metadata where necessary and time-limited.

### Designer
- Exported files download directly to the user's device; do not store exports in Supabase.
- Do not store server-side Export History.
- Temporary editing data is allowed only as needed and expires no later than 48 hours after last user activity.
- Delete associated temporary project data, assets, records and controlled caches.
- No backup/history of expired temporary projects.
- Cloud Save Project is separate and requires explicit user action.

## 3. Other content classes

- Posts, albums and profile data remain until user deletion, applicable account deletion or a separately approved retention policy.
- Stories: the existing blueprint proposes 24-hour active visibility; archive is user-controlled. Confirm final retention policy before implementation if this becomes a material product/legal choice.
- Reports and safety metadata require a separately defined limited retention schedule; do not retain message body by default.
- Call history stores only permitted metadata, not audio/video content.
- Notification payloads must not become a shadow archive of source content.

## 4. Deletion workflow

1. Authenticate and authorize deletion/expiry.
2. Mark resource unavailable and block new reads.
3. Revoke signed access and invalidate cache.
4. Delete primary content and media.
5. Remove search/index entries and pending delivery payloads.
6. Reconcile offline sync cursors.
7. Apply backup TTL or cryptographic erasure where technically supported.
8. Verify deletion across controlled systems.
9. Retain minimal content-free deletion metadata only for a bounded period.

All jobs are idempotent, retryable and monitored. Failed deletion raises an operational alert.

## 5. Backup requirements

Define maximum backup TTL per data class. Restore must run an expiry/deletion reconciliation before traffic is enabled, preventing expired messages or deleted media from reappearing. RPO/RTO must be set from actual service requirements and tested infrastructure; do not invent guarantees. Immutable backup copies cannot be claimed instantly erased unless the storage and key architecture demonstrably supports it.

## 6. Limits and external copies

NEXTGEN cannot guarantee deletion of screenshots, recipient downloads, device-level backups or copies outside its control. Explain this limitation in the product before enabling ephemeral/E2EE features.

## 7. Verification

Maintain deletion job status, object counts and content-free verification evidence. Tests cover database rows, media objects, caches, indexes, queues, backups, restore, offline devices, unsend, expiry and Designer's 48-hour cleanup.
