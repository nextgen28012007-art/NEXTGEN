# NEXTGEN Data Lifecycle, Events and Operational Contract

**Purpose:** shared data ownership, event, retention and operational behavior across approved User Panel domains. Exact columns/policies must be reconciled against live schema/migrations before implementation.

## 1. Domain ownership and lifecycle

| Domain | Owner / access | Create/update | Delete / retention | Export |
|---|---|---|---|---|
| Auth identity | Supabase Auth user | Auth provider; user self-service | Account deletion workflow and provider lifecycle | Include permitted profile/account data; never credentials/tokens |
| Profile | Profile owner; public fields per privacy | Owner updates own allowed fields | Account deletion policy; preserve only lawful/approved records | Own profile data |
| Feed posts/media | Author; audience policy | Author creates from Home; server enforces audience | Author deletion and account deletion cascade/retention policy | Own content and metadata where available |
| Stories | Author and permitted viewers | Create from Home; separate story lifecycle | Expiry/archive/highlight policy must match implementation | Include only where export contract supports |
| Friends/follows/blocks | Relationship participants | RPC/policy guarded transitions | Unfriend/unfollow/block effects and account deletion cleanup | Own relationship data where appropriate |
| Messages | Conversation members | Member sends; membership checked | Unsend/delete/retention semantics must be explicit before release | Export only own accessible messages, subject to policy |
| AI conversations | Conversation owner | Authenticated Edge Function and user | User deletion; provider retention disclosure must be verified | Own conversation history |
| Business records | Workspace tenant and authorized members | Membership-checked operations | Business retention and owner deletion/transfer policy required | Authorized workspace export |
| Education records | Learner; educator/institution only if implemented | Enrollment/progress/assessment workflows | Learner/account deletion and academic record policy requires Owner/legal decision | Learner's permitted records |
| Design projects | Project owner | Editor save/update | Permanently purge unexported project/assets within 48h after last activity | Exported file downloaded directly to device; no cloud export copy |
| Payments/subscriptions | User and trusted review workflow | User submits request; trusted reviewer/provider changes status | Financial record retention requires policy; never delete/alter settlement evidence casually | Own payment/subscription history |
| Notifications/activity | Recipient/actor | Trusted application events | Retention and redaction policy; no secrets | Own allowed event history |
| Workspace items | Owner | Own CRUD | User deletion lifecycle | Own items |

## 2. Data lifecycle requirements for every new table/object

Every schema proposal must specify:
- stable primary key and creation/update timestamps;
- owner/tenant foreign key and deletion behavior;
- classification (public, private, sensitive, operational);
- grants and RLS policies, including anonymous, owner, second-user and tenant-negative tests;
- allowed state transitions and server-authoritative fields;
- retention/expiry, purge mechanism, retries and auditability;
- export inclusion/exclusion and format;
- backup/recovery expectation and legal/operational hold if applicable;
- indexes justified by actual query plans and foreign-key access paths.

No schema change is complete without migration, rollback plan, RLS/grant review and test evidence.

## 3. Event and audit contract

Record business/security events where necessary, not raw secrets. Minimum event envelope:
- event type;
- actor auth UID (or explicit system actor);
- target entity type and opaque ID;
- UTC timestamp;
- outcome (success/denied/failure);
- minimal reason code;
- request/correlation ID;
- source surface (web/mobile/API) where safe.

Never record password, OTP, recovery token, access/refresh token, service-role key, provider secret, full payment credentials or private message body in generic audit logs.

Suggested event categories:
- auth: sign_in_success/failure, sign_up_requested/verified, recovery_requested/completed, password_changed, mfa_enrolled/verified/removed, session_revoked;
- social: post_created/deleted, friend_request_sent/accepted/rejected/cancelled, follow_changed, user_blocked/unblocked;
- messaging: conversation_created, message_sent/delivered/read/deleted/unsent according to supported state;
- business: workspace_created, member_changed, product_changed, order_created/status_changed/cancelled;
- education: enrollment_created, lesson_progress_changed, assessment_started/submitted/result_published;
- design: project_created/updated/exported/purged;
- payments: payment_request_submitted/reviewed/approved/rejected, subscription_activated/expired;
- privacy: export_requested/completed, deletion_requested/cancelled/completed.

These are event semantics; do not create an event table or claim a producer exists until verified against the schema and implementation.

## 4. Background jobs and expiry

- Design purge: server-side scheduled job selects projects whose last_activity_at is older than 48 hours and which are not exported; delete project rows, associated temporary assets and controlled caches. Make job idempotent; retry partial failures; emit metrics without exposing content. Verify actual scheduler/cron deployment before claiming active.
- Story expiry, notification cleanup, export link expiry and account deletion processing must each have an explicit scheduled/triggered mechanism and observable retry state before release.
- If no scheduler exists, mark the workflow blocked; a client-side timer is not a substitute.

## 5. Account export and deletion

- Export must enumerate all approved user-owned domains and document excluded provider/internal records.
- Generate a bounded export, authorize requester, deliver securely and expire temporary download artifacts.
- Deletion request must verify identity, explain effect and retention exceptions, prevent duplicate requests and expose request status.
- Processing must revoke sessions, remove or anonymize owned data per domain policy, delete storage objects, clean references/caches and preserve only explicitly required financial/security records.
- Do not promise immediate/full deletion until every domain and external provider lifecycle is verified.

## 6. Payment lifecycle

- User submission creates pending review only.
- TrxID is a reference, not settlement evidence.
- Trusted review/provider verification alone may approve and activate subscription.
- Duplicate references, wrong plan/amount/provider, replay and rate abuse are rejected.
- Record who reviewed and when; never let client write approved/paid/refunded status.
- Financial retention/deletion requirements require explicit policy; do not guess statutory duration.

## 7. Backup, restore and deployment operations

- Define backup owner, frequency, retention, encryption/access and recovery point/objective.
- Perform restore drill in non-production and verify Auth-linked rows, Storage metadata/objects, functions, secrets re-provisioning and migration state.
- Each release includes migration order, preflight, rollback, smoke tests, monitoring and post-deploy verification.
- Never include secrets in repository docs or test artifacts.
- Production deployment requires explicit Owner approval and a successful release checklist.
