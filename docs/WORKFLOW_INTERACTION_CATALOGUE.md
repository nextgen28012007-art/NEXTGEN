# NEXTGEN Workflow, State and Interaction Catalogue

This catalogue standardizes what each visible action must do. Exact control labels may follow the approved UI language, but behavior and state transitions must remain consistent.

## Universal interaction contract

For every control specify: visible label, location, allowed actor, preconditions, input validation, action, destination/result, persistence source, loading state, success feedback, failure feedback, retry behavior and audit/privacy impact.

- Disable duplicate submits while a request is in flight.
- Do not show success until the server confirms success.
- Preserve safe form values after recoverable errors; clear credentials and one-time codes after success or expiry.
- Confirm destructive actions and explain what is deleted, retained or recoverable.
- Back navigation must preserve safe filter/tab/page state but never restore secrets.
- Every list has loading, empty, error, retry, populated and pagination states.
- Every route enforces authorization on the server; hiding a button is not access control.

## Global navigation

| Control | Action | Destination / result | Guard |
|---|---|---|---|
| NEXTGEN logo | Return to Home | `/` | Public or signed-in |
| Home | Open feed | `/` | Public view may be limited |
| Profile | Open current user's profile | `/profile/` | Auth required for private details |
| Friends | Open social graph | `/friends/` | Auth required |
| Friend Requests | Open inbound/outbound requests | Friends request view | Auth required |
| Features | Open approved workspace catalogue | `/features/` | Exclude Tools/Developer/Admin |
| Messaging | Open direct conversations | `/messaging/` | Auth required |
| More | Open secondary destinations | `/more/` | No Dashboard/Subscription/Admin |
| Notifications | Open notification inbox | `/account/notifications.html` or approved notification surface | Own notifications only |
| Global search | Search accessible approved destinations | `/search/` | Exclude hidden/deferred routes |

## Home and Profile

| Control | Action | Result / state |
|---|---|---|
| Post composer | Open composer | Draft state; Home only |
| Publish | Validate and create post | Persist then show in Home and author's My Content |
| Add photo/video | Select supported media | Validate MIME/size before upload; show progress and retry |
| Story create | Start separate Story flow | Story surface/archive, not My Content |
| React/comment/share | Apply allowed social action | Idempotent server mutation and updated counts |
| Profile My Content | Filter to author's posts | Stable chronological pagination |
| Photos | Filter author's photo posts | Must not become a second upload composer |
| Edit Personal Details | Open identity form | `/profile/personal-details.html` |
| Save profile | Validate and persist permitted own profile fields | Username is system-assigned and read-only; no username edit or conflict flow in User Panel |

## Friends

| Control | Action | Required state handling |
|---|---|---|
| Send request | Create pending outbound request | Prevent duplicate/pending/blocked requests |
| Accept | Transition inbound pending -> accepted | Update both users' relationship views |
| Reject | Transition inbound pending -> rejected/closed | Do not expose private data |
| Cancel | Withdraw outbound pending request | Idempotent |
| Follow / Unfollow | Change follow relation | Respect block/privacy policy |
| Unfriend | Remove accepted relation | Confirm if destructive |
| Block / Unblock | Apply/remove block | Enforce effects on profile, requests, messaging, discovery and notifications. After A unblocks B, A cannot block B again for 16 hours; enforce the directional cooldown in DB/backend. |
| Search / Refresh / Load more | Query current accessible users | Debounce, bounded pagination, safe empty/error states |

## Messaging

| Control | Action | Required state handling |
|---|---|---|
| New conversation/search user | Resolve eligible recipient | Respect block/privacy restrictions |
| Conversation row | Open thread | Load ordered history and membership |
| Message composer/send | Submit text | Disable duplicate send; idempotent retry; show pending/sent/failed |
| Retry | Retry failed send | Reuse idempotency key |
| Mark read | Advance read state | Only own membership/read cursor |
| Unsend/delete | Apply approved deletion semantics | Confirm; update all devices/cache according to policy |
| Report/block | Submit safety action | No AI processing; preserve private notification previews |

AI & Smart Messaging controls are not to be added.

## Authentication

| Control | Action | Required state handling |
|---|---|---|
| Sign in | Supabase Auth password sign-in | Neutral credential errors, rate limit, MFA branch |
| Create account | Create standard member account | Never accept browser-selected role |
| Email OTP | Verify signup email | Exactly 8 digits, expiry, one-time use, resend cooldown |
| Forgot password | Request recovery email | Neutral response; enumeration resistant |
| Recovery link/code | Establish recovery session | Validate provider state, expiry and redirect allowlist |
| New password | Update password | Valid recovery session; success only after provider response |
| TOTP enroll | Begin factor enrollment | Authenticated session; QR/secret shown safely |
| TOTP verify | Verify factor challenge | Do not claim 8-digit until provider capability proven |
| Remove TOTP | Remove verified factor | Fresh verification/confirmation |
| Sign out all sessions | Revoke/sign out sessions | Verify provider semantics and confirm result |

## AI

| Control | Action | Required state handling |
|---|---|---|
| New chat | Create conversation | Persist owner-scoped conversation |
| Prompt suggestions | Populate composer | Does not send automatically |
| Send | Call authenticated Edge Function | Enforce payload/rate limits; persist only confirmed flow |
| Conversation history | List own conversations | Pagination and ownership |
| Delete conversation | Delete own conversation/messages per retention policy | Confirm; no false success |
| Retry response | Retry safe request | Duplicate guard and clear error state |

## Business

| Control | Action | Required state handling |
|---|---|---|
| Workspace selector | Switch active workspace | Re-check membership and clear previous tenant cache |
| Store/service profile save | Update own workspace profile | Tenant authorization |
| Product create/edit/delete | Mutate product | Validate stock/prices; audit destructive action |
| Customer create/edit/delete | Manage customer record | Workspace isolation |
| Create order | Create order and items | Transactional stock lock/deduction; idempotency |
| Change order status | Guarded transition | Validate current state; audit |
| Cancel order | Cancel eligible unshipped order | Atomic stock restoration; reject shipped order |
| Team invite/remove | Manage membership | Only permitted workspace owner/member; no platform admin roles |
| Invoice print | Generate printable invoice | Do not claim persistent storage unless implemented |
| Reports | Read workspace aggregates | Tenant scoped; empty/error states |

## Education

| Control | Action | Required state handling |
|---|---|---|
| Education type selector | Filter School/College/Polytechnic/University/Skills/Online | Preserve selection and accessible label |
| Course search/filter | Search catalogue | Debounce, pagination, empty state |
| Course details | Open course detail | Show verified metadata and prerequisites |
| Enroll | Create enrollment | Prevent duplicate enrollment; show confirmed status |
| Lesson open | Load authorized lesson | Update progress only on supported completion action |
| Mark complete | Persist progress | Idempotent per learner/lesson |
| Practice test | Start assessment | Define attempt limits/time rules where applicable |
| Submit test | Persist answers and calculate result | Server-authoritative scoring; duplicate-submit protection |
| Education AI question generation | Generate question set | Only approved question-generation scope |
| Education AI exam administration | Manage practice-test/exam setup where enabled | No tutor or lesson/answer explanation feature |
| Official video class | Open verified catalogue item | No arbitrary user-pasted URL |

## Design

| Control | Action | Required state handling |
|---|---|---|
| New project/preset | Create temporary project | Define dimensions and defaults |
| Add/edit/move/delete element | Change canvas document | Update last_activity_at |
| Save | Persist temporary project | Server confirms; update expiry timestamp |
| Open project | Load own active project | Reject expired/deleted project |
| Export | Generate PNG/JPG/PDF | Download to device; do not store exported deliverable in Supabase |
| Inactivity purge | Server-side scheduled deletion | Permanently delete project/assets within 48 hours of last activity if not exported |

## Account, privacy, notifications and data

| Control | Action | Required state handling |
|---|---|---|
| Update profile | Save own allowed fields | Validate uniqueness and ownership |
| Privacy toggle | Persist preference | All downstream readers must enforce it |
| Notification preference | Update channel/category preference | Persist per user |
| Mark read | Mark own notification read | Idempotent; unread count refresh |
| Workspace item CRUD | Manage own item | RLS ownership |
| Activity filter | Query own events | Redact secrets |
| Export data | Create user-accessible export | Verify coverage, secure delivery and expiry |
| Request deletion | Create account request | Identity re-check, clear timeline and status |
| Cancel request | Cancel eligible pending request | Only own request; audit |
| Help/support | Open approved support destination | Do not expose admin tools |

## State machine baseline

- Auth: signed_out -> credentials_submitted -> authenticated OR email_verification_required OR mfa_required -> user_panel; recovery_requested -> recovery_session_verified -> password_updated.
- Friend request: none -> pending -> accepted OR rejected OR cancelled; block overrides relationship actions according to explicit block policy.
- Message: draft -> sending -> sent OR failed -> retrying; read cursor advances monotonically.
- Order: draft/cart -> submitted -> confirmed/processing -> shipped -> completed; eligible pre-shipment cancellation is a separate terminal transition. Exact supported states must match database constraints/RPCs.
- Education enrollment: not_enrolled -> enrolled -> in_progress -> completed; assessment attempt: created -> submitted -> graded/result_available.
- Design project: active -> exported OR expired/purged; every edit resets inactivity deadline; export downloads locally.
- Payment request: submitted -> pending_review -> approved OR rejected/refunded according to verified process; TrxID alone never activates a subscription.

If actual database enum/constraints differ, update the contract only after verifying live schema and obtaining Owner approval for product behavior.
