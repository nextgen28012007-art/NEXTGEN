# 05 — Database & Data Relationship Specification

**This is a logical data model, not SQL or a migration.** Developers must inspect existing Supabase tables, constraints, RLS, functions and storage before proposing schema changes. Reuse compatible existing structures; do not duplicate tables merely to match these logical names.

## 1. Domain ownership

| Domain | Logical entities |
|---|---|
| Identity | users, auth references, devices, sessions |
| Access | roles, permission grants, scoped assignments |
| Profile | profiles, profile fields, field audiences, exclusions |
| Social Content | posts, post media, albums, album items, stories, story audiences, comments, replies, reactions, shares |
| Connections | friend requests, friendships, follows, custom lists |
| Messaging | conversations, memberships, messages, delivery receipts, read receipts, group/channel roles |
| Calling | call sessions, participants, call events (metadata only) |
| Media | upload intents, media metadata, access grants, processing state |
| Notifications | events, recipient deliveries, preferences, muted sources, device endpoints |
| Education | institutions/organizations where needed, courses, classes, resources, enrollments, progress, Education AI session metadata |
| Designer | saved projects, project versions where permitted, assets, sharing grants, temporary project records |
| Safety | blocks, cooldown state, reports, moderation decisions |
| Operations | audit metadata, job state, deletion state, service health |

## 2. Relationship rules

- Every user-owned resource has an immutable owner reference.
- Conversation membership is separate from friendship.
- Friendship and follow are distinct relationships.
- Post, Album and Story each own their audience policy.
- Comment/reply has a parent resource and author.
- Media is linked to a parent resource and inherits or tightens its access; it cannot be more public than its parent.
- Call participant membership is tied to an authorized call session.
- Notification events reference source resources but do not copy private content into notification payloads.
- Designer temporary assets are linked to a temporary project and share its expiry.
- Reports reference target resources and retain only policy-approved evidence.

## 3. Integrity and indexing

Use primary keys, foreign keys, unique constraints, check constraints, transaction boundaries and indexes appropriate to query paths. Require unique idempotency keys for retriable writes. Conversation sequence allocation must be atomic per conversation. Index expiry timestamps and cleanup state. Index access paths without leaking private fields into public search.

## 4. RLS and server authorization

RLS must enforce tenant/user/resource boundaries for direct database access. Security-sensitive operations may use server functions only with explicit authorization and safe service-role handling. Never rely on a client-supplied owner ID, role, audience or timestamp.

## 5. Data lifecycle fields

For expiring resources, model server-created `created_at`, `expires_at`, lifecycle state and deletion job state. A deletion tombstone may retain a minimal non-content identifier/state only when necessary for idempotency and must have its own retention limit. Do not retain message bodies or media copies in audit rows.

## 6. Backup and restore

Backups have a defined TTL. Restore must reconcile expired/deleted resources before making the restored system available. RPO/RTO must be selected based on infrastructure evidence and service objectives, not invented in this document.

## 7. Developer discovery deliverable

Before migrations, provide a schema inventory, existing-to-logical mapping, RLS matrix, storage bucket inventory, function/RPC inventory, index plan, migration sequence, rollback plan and data-retention impact assessment. No schema changes are authorized by this document.
