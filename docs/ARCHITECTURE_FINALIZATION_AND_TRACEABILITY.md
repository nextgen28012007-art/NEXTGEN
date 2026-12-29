# NEXTGEN Architecture Finalization & Traceability

**Scope:** Architecture-only completion record for the approved ordinary User Panel and active product modules.  
**Status:** Consolidated design contract; not implementation or release certification.  
**Baseline:** 2026-12-29 documentation set on `chore/defer-admin-panel`, reconciled with the later Owner corrections recorded in `design/unified-social-platform-refresh`.  
**Authority:** Explicit Owner decisions and the latest accepted ADRs take precedence over older draft wording. This document does not authorize code, SQL, runtime configuration, tests, merge or deployment.

## 1. Final scope freeze

### Included in the architecture baseline
- Social core: Home, Profile, Friends, Messaging and More.
- NEXTGEN AI.
- NEXTGEN Business.
- NEXTGEN Education: School, College, Polytechnic, University, Skills and Online Courses.
- NEXTGEN Design.
- Ordinary User Panel: authentication, account/profile, privacy, security, notifications, workspace, activity, data/account requests, help and settings.
- Payment request and subscription-status experience, subject to the Owner-approved manual-review model.
- Community only when its separate Owner availability/release decision permits it.

### Excluded or deferred
- Admin Panel, Owner Panel, Super Admin, Admin and Moderator screens, routes, menus, APIs and architecture: deferred. No such controls belong in the ordinary User Panel.
- Tools and Developer systems: excluded from active scope; legacy files do not imply approval.
- AI & Smart Messaging: disabled for this release. No message summarization, smart inbox, AI message search, AI notification grouping or AI processing of message content.
- Dashboard and Subscription Management: excluded from the general More menu. This does not, by itself, delete separately approved account/payment routes.
- Group voice/video calling: deferred pending a separate explicit scope and release decision.

## 2. Authority and conflict-resolution rules

Use this precedence order whenever documents disagree:

1. Latest explicit Owner instruction in the project decision history.
2. Accepted ADRs in `docs/ARCHITECTURE_DECISIONS.md`.
3. This finalization record and `docs/ARCHITECTURE_COMPLETION_SPEC.md`.
4. Current route, workflow, API, lifecycle and UI specifications.
5. Older draft blueprints, repository previews and historical implementation notes.

A later correction must be recorded in the canonical document and the superseded wording marked as superseded; do not leave two contradictory instructions active.

### Reconciled decisions
- **Calling belongs inside NEXTGEN Messages.** The later Owner correction in the Messages/Profile master blueprint supersedes earlier wording that described Calling as a separate future module. One-to-one audio/video call flows are modeled as states/actions inside an eligible Personal Chat, not as a new global module or separate bottom-navigation destination. Their activation remains gated by Core Messaging stability, provider/security review and the applicable Owner release approval. Group calling remains deferred.
- **AI Messaging stays disabled.** Calling architecture does not authorize AI processing of message content.
- **Language and Region are separate settings.** S09.5 is the canonical Language destination; S09.6 is the canonical Region, Date & Time destination. Do not duplicate either control in another settings page.
- **Education notifications use the shared notification service.** The Education Notifications page is a filtered/contextual view of the same account-scoped notification source, not a second notification store.
- **Designer remains one approved workspace.** Its internal D00–D10 screen identifiers, where used by the Designer specification, are child screens/states of the Design workspace; they do not create new global modules or More-menu entries. Preserve the approved Designer screen definitions rather than inventing replacement labels.
- **Education AI is not a tutor.** It is limited to question generation and practice-test/exam administration; lesson explanations and tutoring are outside the approved Education AI role.

## 3. Canonical navigation and route registry

The following registry is the target navigation contract. A listed route is a design destination, not proof that its workflow is implemented.

### Global shell
| Destination | Canonical route | Entry / placement | Boundary |
|---|---|---|---|
| Home | `/` | Global navigation | Only feed-post composer. Stories are a separate Home-created surface. |
| Profile | `/profile/` | Global navigation | Own profile and My Content; Photos is a filtered view. |
| Personal Details | `/profile/personal-details.html` | Profile | Display name can be edited; username is system-assigned and read-only. |
| Friends | `/friends/` | Global navigation | Requests, accepted friends, followers, following, blocked accounts and discovery. |
| Features | `/features/` | Global navigation | AI, Business, Education, Design; Community only when separately approved. Never Tools or Developer. |
| Messaging | `/messaging/` | Global navigation | Personal chats; call states remain inside an eligible chat. AI Messaging is off. |
| More | `/more/` | Global navigation | Secondary account, support, security and notification destinations only. |
| Search | `/search/` | Search entry | Index only approved, currently available destinations. |
| Notifications | `/account/notifications.html` | Global notification entry | One account-scoped inbox and preference source. |

### Product workspaces
| Workspace | Canonical entry | Child destinations / states |
|---|---|---|
| NEXTGEN AI | `/ai/chat.html` | Conversation list, new conversation, conversation detail, composer, loading, rate-limited, provider-unavailable and retry states. |
| Business | `/business/` | Workspace overview, store/service profile, products/stock, customers, orders, team, invoices and reports. Workspace membership is checked for every operation. |
| Education | `/education/` | Catalogue, My Learning, official classes, learner progress and Education AI. |
| Education child routes (planned target) | Under `/education/` | `courses`, `course-details`, `classes`, `assignments`, `exams`, `results`, `certificates`, `ai`, `student`, `teacher`, `institutions`, `planner`, `library`, `notifications`. Each remains subject to its own data, permission and workflow acceptance contract. |
| Design | `/design/` | Designer canvas, project list, project editor, save/open/delete and local export states. D00–D10 remain internal Designer screen identifiers, not global navigation entries. |
| Community | `/community/` | Only when the separate Community availability decision is approved. |

### Ordinary User Panel and payment
| Destination | Canonical route | Contract |
|---|---|---|
| Account landing | `/account/` | Ordinary member overview only; no administrative surface. |
| Auth | `/account/auth.html` | Registration, sign-in, email verification, recovery, password reset and configured MFA. Email OTP remains 8 digits. |
| Profile settings | `/account/profile.html` | Own permitted profile fields only. |
| Security | `/account/security.html` | Password, provider-supported MFA and session controls. |
| Privacy | `/account/privacy.html` | Canonical privacy preferences; each consumer must enforce them. |
| Notifications | `/account/notifications.html` | Shared inbox and notification preferences. |
| Workspace | `/account/workspace.html` | Canonical own tasks/notes/workspace items route; `/workspace/` is only a legacy redirect alias if retained. |
| Activity | `/account/activity.html` | Own account activity only. |
| Data & Account | `/account/data.html` | Export and account request lifecycle. |
| Subscription summary | `/account/subscription.html` | Read-only plan/payment status; no approval control. |
| Settings | `/account/settings.html` | Canonical settings index. S09.5 Language and S09.6 Region, Date & Time remain distinct child destinations. |
| Help | `/account/help.html` | Help and verified support information. |
| Payment plans | `/payments/` | Read active plans and terms. |
| Provider selection | `/payments/checkout.html` | Select a supported manual-payment provider. |
| Payment instructions | `/payments/instructions.html` | Show configured receiver details and submit a transaction reference. |

### Navigation invariants
- More must not contain Dashboard, Subscription Management, Admin or Owner destinations.
- Search, contextual links, mobile navigation and direct entry must resolve to the same canonical destination and must not re-expose excluded modules.
- No Admin/Owner/Super Admin/Admin/Moderator route or UI is part of this registry.
- No standalone Calling module or global Calls destination is created.
- No second notification inbox or second settings source is created.

## 4. Logical domain model and ownership contract

This is the architecture-level logical model. It describes entity responsibilities and invariants; it is not a claim that every field/table below exists in the live schema. Physical columns, constraints and indexes must be reconciled against the authoritative migration/schema inventory by the development team before implementation.

| Domain | Logical entities | Relationship / ownership rule | Required invariant |
|---|---|---|---|
| Identity | Auth user, profile, session, recovery/MFA factor | Auth provider owns identity; profile belongs to one Auth user | Browser cannot choose identity, role or privileged claims. |
| User Panel | Privacy preference, notification preference, notification, activity event, workspace item, account request | Every record is scoped to its owning user | A user cannot enumerate or mutate another user's private account data. |
| Social graph | Friend request, friendship/accepted relationship, follow edge, block edge, block cooldown | Relationship has explicit actor/target participants | Block restrictions take precedence; duplicate transitions are idempotent; after A unblocks B, A cannot re-block B for 16 hours; enforce directionally in DB/backend. |
| Home content | Post, media object, comment, reaction, story, audience | Post/story belongs to an author; media belongs to a domain object and owner | Audience rules apply to direct reads, feed, profile, search, counts, notifications, realtime and media URLs. |
| Messaging | Conversation, member, message, read cursor, delivery state, call session (when enabled) | Conversation membership grants access; sender is derived from Auth identity | Every read/write rechecks active membership and block policy; deterministic ordering and dedupe are required. Call session is a child of a Personal Chat, not a new module. |
| AI | AI conversation, message, usage/rate record, provider request metadata | Conversation belongs to one user | Provider secrets remain server-side; user cannot request another user's conversation; no message-content AI processing. |
| Business | Workspace, membership, capability, store/service profile, product, stock, customer, order, order item, invoice | Workspace owns its records; member capabilities determine permitted actions | Every operation is tenant-scoped; order and stock invariants are transactional. |
| Education | Course/class, institution, educator assignment, enrollment, lesson progress, assessment, question, attempt, result, certificate, notification | Learner owns progress/attempt; institution/educator access requires an explicit verified assignment | Published catalogue is distinct from private learner records; assessment state transitions are auditable. |
| Design | Project, project revision/snapshot, temporary asset, export event | Project and temporary assets belong to one user | Unexported temporary project/assets are purged within 48 hours after last activity; export downloads to device, not Supabase. |
| Payments | Plan, payment request, provider instruction configuration, subscription entitlement, review event | User owns request; trusted review/provider process owns approval | Client cannot mark paid, approve, refund or activate entitlements. TrxID is not settlement proof. |
| Community | Post, comment, reaction, report | Author owns content; report visibility is limited | Availability and moderation behavior follow separate Owner-approved scope; no admin controls in User Panel. |

### Cross-domain relationship rules
- Auth user ID is the root ownership key for personal records; do not accept a client-supplied owner ID as authority.
- Business workspace membership is a separate tenant boundary and must be revalidated on every operation.
- Education institution/educator roles must be backed by verified assignments and explicit permissions; a profile label alone grants no authority.
- Notifications are recipient-owned references to an event; a notification must not disclose content the recipient is not otherwise allowed to read.
- Storage objects inherit the authorization of their owning domain object. A path prefix or signed URL alone is not the authorization policy.
- Account deletion/export traverses all owned domains using an explicit allowlist and documented legal/financial exceptions.

## 5. API and interaction contract completion

### Request classes
1. **Read/query:** authenticated or explicitly public reads, always constrained by database grants/RLS and domain visibility.
2. **Simple own-record mutation:** direct Data API operation only where one-row ownership and state rules are sufficient.
3. **Transactional command:** narrow RPC for multi-row invariants, stock/order transitions, social state transitions, payment submission and other duplicate-sensitive actions.
4. **Provider orchestration:** authenticated Edge Function for AI/email/payment/media providers; secrets remain server-side.
5. **Realtime notification:** signal that state may have changed; client reconciles by fetching authoritative rows.

### Required command contract
Every command must document: command name/purpose, authenticated actor, resource ownership predicate, membership/permission predicate, validated input, allowed state transition, idempotency key or duplicate guard, transaction boundary, durable result, audit event, error categories, retry behavior and privacy impact.

### Required query contract
Every query must document: visibility predicate, deterministic sort and unique tie-breaker, cursor/page limit, selected fields, cache lifetime, realtime invalidation behavior and forbidden information.

### Domain commands
- **Profile/social:** update own profile; send/accept/reject/cancel request; follow/unfollow; block/unblock; list own connections. Block/cooldown enforcement is server-side.
- **Home:** create/edit/delete own post; comment/reply; react/unreact; read feed; read author My Content; read Photos as a filtered view; create/read/expire Stories according to the separately approved retention rule.
- **Messaging:** create/open Personal Chat; send/edit/delete/unsend only where policy supports it; update read cursor; list messages; reconcile delivery. Call commands, if enabled, create/end a call session scoped to the existing chat. Group call commands are not in scope.
- **AI:** create/list/delete own conversation; submit user message through authenticated AI Edge Function; consume rate quota; persist provider response. No message-content AI commands.
- **Business:** create workspace; manage membership within granted capability; CRUD catalogue/customer records; create/update/cancel order through transactional commands; produce invoice/report from authorized workspace data.
- **Education:** browse published catalogue; enroll/withdraw where allowed; update own progress; create assessment attempt; submit answers; grade/result publication through the authorized educator/institution workflow; request/read certificates only where approved. Education AI may generate questions and administer practice tests/exams, not tutor or explain lessons.
- **Design:** create/open/update/delete own project; save snapshot; export file to device; register activity timestamp; purge expired unexported project/assets.
- **Payments:** list plans; create pending payment request; read own request/subscription state. Approval/refund/entitlement activation is restricted to the trusted review/provider process, never the ordinary browser.
- **Notifications:** list own inbox; mark own item read; update own preferences; producer events are generated by the owning domain and fan out only to authorized recipients.

### Universal state/error behavior
- Every data-backed page has loading, populated, empty, error, retry and permission-denied states.
- Mutations show pending until server confirmation; network timeout is “outcome unknown” until reconciliation, not success or automatic failure.
- Use stable error categories: validation, unauthenticated, forbidden, not-found, conflict, duplicate, rate-limited, unavailable and internal.
- Retryable writes use idempotency/duplicate guards. Lists use deterministic cursor pagination.
- Realtime events are hints; reconnect/resume reconciles against PostgreSQL.
- Never log passwords, OTPs, access/refresh tokens, provider secrets, private message bodies or unnecessary payment details.

## 6. Authorization matrix for the ordinary product

| Actor | Permitted scope | Explicitly denied |
|---|---|---|
| Anonymous visitor | Public landing and explicitly public content only | Private profile fields, private posts, account data, messages, workspace, payment records |
| Signed-in member | Own profile/account/content; public content; content shared with them; own notifications and requests | Other users' private data, arbitrary owner IDs, other workspace records |
| Friend / approved audience member | Content allowed by the author's selected audience and privacy settings | Fields/content excluded by field-level audience, block or restriction |
| Conversation member | Messages and permitted conversation metadata for conversations they currently belong to | Non-member history, removed-member future access, blocked/prohibited actions |
| Business workspace member | Only the workspace resources/actions granted by their verified membership capability | Other workspaces and capabilities not granted |
| Learner | Published catalogue and own enrollment/progress/attempt/result records | Other learners' private records and educator-only actions |
| Verified educator/institution actor | Only assigned institution/course/learner/assessment actions explicitly granted | Unassigned institutions, arbitrary grade/certificate issuance, global admin controls |
| Design project owner | Own active project and temporary assets | Other users' projects and expired/purged assets |
| Payment requester | Own request and subscription status | Approval, refund, settlement attestation or entitlement mutation |

No platform Admin/Owner/Super Admin/Admin/Moderator actor is specified here because administrative architecture is deferred. Do not invent or expose an administrative permission matrix in the User Panel.

## 7. Privacy, lifecycle and localization closure

- Supabase PostgreSQL is the durable source of truth. Browser localStorage/sessionStorage is limited to transient UI state and safe, short-lived drafts where separately approved.
- Every data domain declares owner, purpose, classification, visibility, retention trigger, export rule, deletion rule, provider sharing and audit requirements.
- Designer temporary data/assets: permanent purge no later than 48 hours after last activity when not exported. Exported deliverables download directly to the user's device and are not stored in Supabase.
- Account export is server-generated from a user-owned allowlist; no secrets, internal risk data or other users' private records.
- Account deletion is asynchronous, re-authenticated, auditable and status-tracked. Legal/financial retention exceptions and exact periods remain explicit Owner/legal decisions, not guessed architecture values.
- Notification previews and device lock-screen payloads must not reveal private content.
- Language selection uses a central locale registry with BCP 47 identifiers, native names, script/direction, translation coverage, fallback, reviewer/version and formatting metadata. Language is independent of country/region.
- S09.5 Language: search/browse, native-name display, truthful translation-availability state, preview, confirm/apply and safe fallback. Persist per account.
- S09.6 Region, Date & Time: region, date/time formatting and time-zone preferences; do not merge into the language picker.
- RTL means full bidirectional layout, navigation, input and mixed-script handling, not merely right-aligned text.
- No locale may be called fully translated until all critical UI, security, privacy, recovery, payment, safety and policy strings are human-reviewed and released.

## 8. Reliability, operations and release design

- PostgreSQL commit is the durable success boundary. Optimistic UI is reversible.
- Use constraints for uniqueness, foreign keys and valid state; transactional RPCs for multi-row invariants.
- Use at-least-once delivery assumptions with deduplication; do not promise exactly-once network delivery.
- Reconcile after network timeout, app resume, realtime gap or ambiguous event order.
- Define operational owner, structured logs, correlation IDs, latency/error/queue/purge metrics and alert escalation before release. Do not invent SLO or RPO/RTO numbers without Owner/operations approval.
- Separate dev/test/staging/production environments. Automated tests must never target production destructively.
- Each database change requires schema inventory, migration plan, RLS/grant/function review, compatibility, backfill, rollback/forward-fix, staging verification and negative authorization coverage.
- Each release candidate requires immutable commit, approved PR, migration/config diff, CI and E2E evidence, accessibility/security evidence, backup/restore readiness, monitoring owner, rollback plan and explicit Owner authorization.
- Rollback must not destroy user data or reverse irreversible financial state. Production deployment always remains an Owner-authorized developer operation.

## 9. Explicit Owner / provider decision register

These are not architecture-document omissions. They are decisions that must remain visible and must not be guessed by the Architect:

| Decision | Current safe baseline | Decision owner / gate |
|---|---|---|
| Community availability | Conditional; do not expose unless separately approved | Owner release decision |
| TOTP 8-digit code length | Requested target; provider capability is unverified. Email OTP remains 8 digits. | Owner after provider capability evidence |
| One-to-one audio/video calls | Defined as a Messages feature inside Personal Chat; activation gated by core stability, provider/security review and release approval | Owner release approval |
| Group calling | Deferred / excluded | Separate explicit Owner decision |
| Education educator/institution authority | Only verified assignment-based permissions; exact institutional policy not invented | Owner policy approval |
| Certificates and academic record retention | No legal validity or retention period assumed | Owner/legal policy approval |
| Story expiry/archive/highlights | Separate lifecycle must be explicitly approved and matched to actual product policy | Owner decision |
| Message media/group conversation scope | Do not infer from one-to-one text baseline; require separate capability and privacy decisions | Owner decision |
| TOTP/provider capability and AI fallback | Do not fake unsupported provider behavior or silently change provider policy | Provider evidence + Owner decision |
| Payment settlement integration | Manual review unless a real verified provider integration and signed callback flow exist | Owner/provider approval |
| Financial retention and account-deletion exceptions | No duration invented | Owner/legal approval |
| SLO, alert thresholds, backup RPO/RTO | Define before production, but do not fabricate numeric targets | Owner/operations approval |

## 10. Architecture traceability and acceptance

| Requirement | Canonical design reference | Architecture acceptance evidence |
|---|---|---|
| Product scope and exclusions | `ARCHITECTURE_DECISIONS.md` | No conflicting module/role/navigation instruction remains active. |
| System/trust/security boundaries | `ARCHITECTURE.md`, `ARCHITECTURE_COMPLETION_SPEC.md` | Client, database, RPC, Edge Function, storage and provider boundaries are explicit. |
| Page and route responsibilities | `PAGE_BY_PAGE_BLUEPRINT.md`, Section 3 here | Every approved destination has one purpose, owner and navigation placement. |
| Button/workflow/state behavior | `BUTTON_NAVIGATION_MAP.md`, `WORKFLOW_INTERACTION_CATALOGUE.md` | Every action has actor, precondition, result, persistence, feedback and retry semantics. |
| Data ownership/lifecycle | `DATA_LIFECYCLE_AND_OPERATIONS.md`, Section 4 and 7 here | Each domain has owner, access, retention, export and deletion rules. |
| API and transactional behavior | `backend/API_CONTRACT.md`, Section 5 here | Queries, commands, idempotency, authorization and error states are defined. |
| UI/accessibility/responsive | `UI_SYSTEM_AND_SCREEN_STATE_SPEC.md` | Responsive, keyboard, contrast, reduced-motion and screen-state requirements are explicit. |
| Release and operations | `ARCHITECTURE_COMPLETION_SPEC.md`, Section 8 here | Release evidence and Owner approval boundary are explicit. |
| Owner-only decisions | Section 9 here | Unresolved decisions are assigned, not silently guessed. |

### Final architecture completion rule
The architecture baseline is complete when all design rows above have a canonical owner and contract, contradictions are resolved or explicitly superseded, and every remaining undecided item is recorded in Section 9 with an owner/gate. Runtime implementation, schema reconciliation, test execution, provider configuration, merge and deployment are separate developer/Owner gates and must never be counted as Architect work.

**This document completes and consolidates the remaining cross-document architecture specification. It does not certify implementation, runtime behavior, testing, security posture or production readiness.**
