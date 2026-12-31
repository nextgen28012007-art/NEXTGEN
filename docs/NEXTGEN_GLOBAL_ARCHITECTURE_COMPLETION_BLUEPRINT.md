# NEXTGEN Global Architecture Completion Blueprint

**Document status:** Architecture handoff — proposed baseline finalized by Product Architect  
**Target branch:** `design/unified-social-platform-refresh`  
**Repository:** `nextgen28012007-art/NEXTGEN`  
**Relationship to existing blueprint:** Companion document to `docs/PROFILE_SYSTEM_MASTER_BLUEPRINT.md`; it does not replace module-specific specifications.  
**Authority boundary:** This document authorizes architecture interpretation and developer planning only. It does not authorize code changes, SQL/migrations, tests, live Supabase changes, Main merge, or production deployment.

## 1. Purpose and completion rules

This document closes cross-module architecture gaps that cannot be safely owned by an individual module document. It defines one shared app map, canonical navigation rules, role boundaries, data lifecycle, global state contract, security baseline, localization operations, integration events, observability, and release acceptance.

Status words are strict:
- **Specified:** a product/architecture rule is written here.
- **Existing in repository:** evidence exists in a reviewed repository snapshot; this is not proof of production operation.
- **Pending implementation:** developers still need to build it.
- **Pending verification:** requires tests, live Supabase, deployed app, or multi-account/device verification.
- **Owner approval required:** a product decision cannot be activated without explicit Owner approval.

No item may be called implemented merely because it is specified. Supabase remains the authoritative persistent source of truth. Browser local storage may hold temporary UI state only; it must not become a second account/data database.

## 2. Product scope and canonical module inventory

### 2.1 Approved user-facing product areas

The global navigation may expose only approved, existing product areas. The current architecture scope includes:
- Home / Feed
- Profile and My Content
- Friends & Connections
- Messages
- Notifications
- Education, including the dedicated NEXTGEN Education AI
- Designer
- Business
- Community
- General NEXTGEN AI (separate from Education AI and Messages)
- Central Settings
- Help & Support

The inventory above is a product architecture map, not proof that every page is implemented or production-ready. A module may be shown as available only when its release status is verified.

### 2.2 Explicit exclusions

Do not reintroduce the following without a later explicit Owner scope change:
- Developer system and Tools system.
- Dashboard and Subscription Management in the general More Menu.
- Groups as a separate top-level product module, Reels, Marketplace, Pages, Events, or Challenges.
- AI & Smart Messaging in Messages.
- Calling as an active first-release Messages feature.
- Admin Panel or Owner Panel in ordinary user navigation.

Admin Panel and Owner Panel remain separate, role-protected surfaces. The Owner Panel is not an ordinary user menu item. These exclusions do not remove unrelated approved modules.

## 3. Global application map and navigation contract

### 3.1 Primary navigation

The application shell has one canonical navigation model:
1. Home
2. Messages
3. Notifications
4. Profile / My Profile
5. More

On narrow screens, use a compact bottom navigation or equivalent accessible mobile navigation. On wider screens, use the approved responsive shell with a persistent navigation rail/sidebar. The exact visual layout belongs to the NEXTGEN design system; responsive adaptation must not silently relocate or delete features.

The More Menu is the canonical directory for secondary modules and account destinations. It must not become a dumping ground for duplicate routes.

### 3.2 More Menu — canonical information architecture

Recommended section order:
- **My Space:** My Profile, My Content, Saved Items (only if the feature is actually released).
- **Social & Communication:** Friends & Connections, Messages, Notifications.
- **NEXTGEN Features:** Education, Designer, Business, Community, AI.
- **Account & Preferences:** Settings, Account Center (if exposed as a separate canonical route), Help & Support, About NEXTGEN.
- **Account action:** Log Out.

Rules:
- Dashboard and Subscription Management are absent.
- Developer and Tools are absent.
- Admin Panel and Owner Panel are absent from ordinary user navigation.
- Do not add Groups, Reels, Marketplace, Pages, Events, or Challenges.
- Hide unavailable or unreleased destinations rather than showing dead links or fake disabled cards.
- Do not duplicate top-level Home, Messages, Notifications, or Profile as separate conflicting routes in More. A contextual shortcut may deep-link to the canonical route.
- Log Out is easy to find and always requires a clear, safe action state.

### 3.3 Canonical route registry

Every navigable destination must have:
- Stable route ID and URL/path.
- One canonical parent and one canonical page owner.
- Required role/permission.
- Entry points and allowed deep links.
- Back-navigation destination and preserved origin state.
- Loading, empty, error, offline, denied, and deleted states.
- Analytics/event name where applicable, without sensitive payloads.
- Release status: Planned, Partial, Available, Temporarily unavailable, or Retired.

A route ID must never be reused for a different page. If an old ID conflicts with the Master Blueprint, the Master Blueprint's established canonical ID wins until a documented migration plan is approved. In particular, Settings uses S09 General Preferences, S09.5 Language, and S09.6 Region & Date/Time; do not create a second S09 Language & Region route.

### 3.4 Deep-link and back-navigation rules

- All entry points for one object resolve to the same canonical object/page and authorization policy.
- Back returns to the actual origin where possible, preserving scroll and safe draft state.
- A deep link to deleted, private, blocked, expired, or unauthorized content must show a privacy-safe unavailable state; it must not reveal whether a hidden object exists.
- Notification links, search results, shared links, and realtime events must all pass the same backend authorization.
- Never use client-supplied IDs or route parameters as proof of permission.

## 4. Module architecture index

| Module | Canonical owner | Architecture status | Release guard |
|---|---|---|---|
| Home / Feed | Feed | Existing module specification; cross-module map completed here | Verify server-side audience checks |
| Profile / My Content | Profile | Detailed Master Blueprint exists | Verify privacy across every surface |
| Friends & Connections | Social Graph | Detailed rules exist in module documentation | Verify block/friend lifecycle |
| Messages | Messaging | Detailed architecture exists; decisions consolidated in §9 | Core messaging only; AI and calling deferred |
| Notifications | Notification Center | Canonical route and destination contract defined here | No notification may bypass target authorization |
| Education | Education | Dedicated pages E00–E09 | Separate from general AI |
| NEXTGEN Education AI | Education | E09.1–E09.7 | Educational scope and data boundaries |
| Designer | Designer | D00–D10 integrated by reference and completed in §5 | Export/storage rules mandatory |
| Business | Business | Existing module retained | Business workspace permissions remain scoped |
| Community | Community | Existing module retained | Safe rendering, moderation, privacy required |
| General AI | AI | Separate platform module | Must not silently access private Messages/Education data |
| Settings | Central Settings | S00–S13 canonical system | One source of truth; no duplicate settings |
| Help & Support | Support | Central route | No fabricated support channels or ticket states |

## 5. Designer — integrated architecture and storage policy

### 5.1 Canonical Designer pages

- **D00 Designer Home:** create, recent work, templates, entry points.
- **D01 Create New Design:** choose canvas size/type and start a new project.
- **D02 Design Templates:** original NEXTGEN templates, categories, preview and licensing metadata.
- **D03 My Designs:** user-owned saved projects and project status.
- **D04 Design Editor:** canvas, pages, objects, layers, text, images, shapes, alignment, crop, color, zoom, undo/redo, autosave and recovery.
- **D05 Asset Library:** user-authorized reusable assets and project-linked assets.
- **D06 Upload Center:** validated import and upload queue.
- **D07 Brand Studio:** user-controlled brand colors, logos, typography and reusable brand assets.
- **D08 Export Center:** format, dimensions/quality options, preview, final render and direct device download.
- **D09 Shared Designs:** explicitly shared project access, collaborators and revocation, only if sharing is released.
- **D10 Designer Settings:** editor-specific preferences only. Whole-app privacy/security remain in central Settings.

### 5.2 Project states and save/export distinction

A design project and an exported file are different objects:
- **Temporary editing session:** transient working state; it is not a durable saved project.
- **Saved Project:** created only when the user explicitly chooses Save Project or an equivalent clear action.
- **Exported File:** final rendered output delivered directly to the user's device.

Do not silently convert temporary editing state into a permanent project. Clearly label Save Project and Export as different actions. The user must know whether a project is cloud-saved and whether an export has completed.

### 5.3 Mandatory Designer retention/export policy

- Exported files must download directly to the user's device and must never be stored in Supabase.
- Export history must not be stored server-side. Do not create server-side export backups, export archives, or hidden copies.
- A user's local downloaded file remains on their device; NEXTGEN must not delete it.
- Temporary editing data/assets may be stored in Supabase only when needed to support the active editing session.
- Delete temporary project data no later than 48 hours after the user's last edit/activity if the user has not explicitly saved a durable project.
- Expiry cleanup must permanently remove the temporary project data, associated temporary assets, related temporary records and caches under NEXTGEN's control. Expired temporary data must not be restored from an application-controlled backup/history.
- The expiry clock resets only on qualifying user editing activity, not background polling or automated heartbeats.
- Give a clear in-product warning before expiry where practical.
- Explicitly saved projects follow the user's saved-project lifecycle and deletion controls; they are not subject to the temporary 48-hour rule unless the user converts/deletes them.
- Deletion and expiry must be enforced by trusted backend processes, not only by hiding a UI item. Record minimal operational deletion evidence without retaining the deleted content itself.

### 5.4 Designer security and acceptance

Validate file type using content inspection, size limits, safe image/document decoding, malware scanning where supported, and safe SVG handling. Treat filenames, metadata, fonts, SVG, imported templates and user assets as untrusted. Use private object storage for private assets, scoped authorization, short-lived access URLs and revocation. Avoid public buckets for private projects. Prevent one user's project or asset from being addressable by another user through guessed IDs.

Acceptance: D00–D10 routes resolve; editor recovery works after interruption; save/export distinction is clear; export download is device-directed; no export artifact or history is stored in Supabase; temporary-data cleanup is verified at the 48-hour boundary; shared access revocation invalidates stale access; mobile and desktop editor behavior is tested.

## 6. Roles, permissions and administrative boundaries

### 6.1 Roles

- **Owner:** ultimate product owner; can authorize high-impact product, policy, release and administrative actions.
- **Super Admin:** only explicitly assigned elevated permissions; no automatic Owner-equivalent authority.
- **Admin:** limited to assigned operational capabilities.
- **Moderator:** limited to assigned moderation tools and their own Business Tools workspace; no global account/security administration.
- **Regular User:** own account, content and permitted social actions only.

### 6.2 Permission design

Use deny-by-default, least privilege and server-side authorization. Permissions are action-specific, not merely page-specific. A user may be allowed to view a page but not perform every action on it.

Permission tuple:
- actor ID and current role/claims;
- resource type and resource owner;
- action (read/create/update/delete/export/share/moderate/manage permissions);
- relationship/context (friend, member, collaborator, blocked, assigned workspace);
- policy result and reason code;
- timestamp and authorization version.

### 6.3 Role matrix baseline

| Capability | Owner | Super Admin | Admin | Moderator | User |
|---|---|---|---|---|---|
| Product-wide policy changes | Allow | Explicit grant only | Deny | Deny | Deny |
| Role/permission assignment | Allow | Explicit scoped grant | Deny by default | Deny | Deny |
| User support/moderation | Allow | Assigned scope | Assigned scope | Assigned scope | Own reports only |
| Business workspace moderation | Allow | Assigned scope | Assigned scope | Own assigned workspace only | Own permitted workspace actions |
| View private user messages | Deny by default; exceptional audited process only | Deny | Deny | Deny | Own conversations only |
| Change another user's security settings | Deny by default | Deny | Deny | Deny | Deny |
| Deploy/merge/live migration | Separate explicit Owner authorization | Deny | Deny | Deny | Deny |

No administrative role receives silent access to private messages, passwords, recovery secrets, MFA secrets, or private user files. Exceptional access, if ever introduced, requires a separate Owner-approved break-glass policy, narrow purpose, time limit, user/privacy safeguards, and immutable audit record.

### 6.4 Sensitive action controls

Require re-authentication or step-up verification for role changes, account deletion, recovery-factor changes, session revocation, data export, ownership transfer, connected-app revocation, and other high-impact actions. Use clear impact previews, explicit confirmation, idempotent execution and server-confirmed result.

## 7. Data ownership, lifecycle and deletion

### 7.1 Data domains and authoritative owners

| Data domain | Canonical owner | Core rule |
|---|---|---|
| Identity, account, preferences | Account service / Supabase | Authenticated user owns their account data |
| Profile and privacy policies | Profile service | Field-level and object-level authorization |
| Friend/follow/block edges | Social Graph | Canonical relationship source |
| Posts, photos, stories, comments | Content service | Audience and lifecycle apply to media and metadata |
| Messages and memberships | Messaging service | Conversation membership and message policy govern access |
| Notification records | Notification service | Store minimal delivery metadata; re-check target authorization |
| Education progress/materials | Education | Separate from general AI and Messages |
| Designer projects/assets | Designer | Explicit saved-project vs temporary-session distinction |
| Exports | User device | No server-side export storage/history |
| Locale preferences | Account preferences | Persisted per authenticated account |
| Security/session records | Auth/Security | Secret values never exposed to UI or ordinary admins |

### 7.2 Lifecycle stages

Every persistent data type must define:
1. Creation authority and validation.
2. Owner and permitted readers.
3. Update/edit policy and conflict behavior.
4. Retention period and expiry trigger.
5. Soft-delete vs permanent-delete behavior.
6. Backup/restore treatment.
7. Cache, search index, CDN and realtime invalidation.
8. Audit metadata and its own retention.
9. User-visible status and recovery path.

### 7.3 Deletion guarantees

A deletion workflow is not complete when a row is hidden. It must address primary records, dependent records, object storage, thumbnails/previews, search indexes, notification payloads, caches, signed URLs, realtime subscriptions, and application-controlled backups. If immediate physical erasure is impossible for a documented technical/legal reason, show the actual state and deadline; never claim immediate permanent deletion inaccurately.

### 7.4 Data minimization

Collect only what is required for a stated feature. Do not place secrets or private message bodies in logs, analytics, crash reports, push notification previews, or support tickets. Keep operational telemetry pseudonymous where feasible and apply retention limits.

## 8. Global UX state and interaction contract

Every page and action must implement consistent states:
- Initial loading / refresh loading.
- First-use empty state with a meaningful next action.
- No-results state.
- Offline / connection lost.
- Permission denied / sign-in required.
- Rate limited with safe retry guidance.
- Validation error with field-level explanation.
- Conflict / stale version.
- Partial success with completed and failed items separated.
- Server error / maintenance.
- Deleted, expired, blocked, or unavailable object.
- Recoverable interruption and retry.
- Success only after authoritative confirmation.

Rules:
- Do not show success before the server confirms a mutation.
- Retry must be safe and idempotent for payments, messages, uploads, exports, requests and destructive actions.
- Preserve user-entered drafts when safe; never preserve secrets in local storage.
- Use optimistic UI only when rollback/conflict behavior is defined.
- Distinguish unsaved, saving, saved, failed and conflicted states.
- Avoid duplicate submissions by using request IDs/idempotency keys for mutation flows.
- All controls need keyboard, screen-reader, focus, touch and visible state support.

## 9. Messages — consolidated architecture defaults and release boundary

### 9.1 Core delivery

Use a durable server-authoritative message record and conversation membership as the source of truth. Realtime is a delivery accelerator, not the only persistence mechanism. Provide:
- Stable message IDs and client-generated idempotency keys.
- Server-assigned ordering within each conversation.
- Explicit queued/sending/sent/delivered/read/failed states with accurate semantics.
- Reconnect catch-up and cursor-based history sync.
- Duplicate suppression and safe retry.
- Membership checks at send, fetch, attachment access and realtime subscription.
- Revocation of access after block, removal, deletion or membership change.

### 9.2 History and retention default

Default policy: retain ordinary conversation history until a user deletes it or an approved account/data lifecycle event applies. Offer optional disappearing-message mode only as a clearly labelled conversation setting with visible expiry semantics. Expiry must be enforced server-side and cover message content, attachments, previews, caches and notifications under NEXTGEN control. Do not silently apply expiry to all conversations.

### 9.3 Edit, delete and unsend

- Editing updates the message with an edit timestamp and an explicit edited indicator.
- Do not expose a public edit-history panel by default; retain only the minimum internal audit metadata needed for abuse/security and conflict handling.
- Delete for me removes the message from that user's view and devices; it does not imply deletion for other participants.
- Unsend for everyone is a separate action with a defined product window, server enforcement and a neutral tombstone/placeholder where conversation continuity requires it.
- Proposed default unsend window: 15 minutes after send. Any legal, safety or abuse preservation exception must be narrowly scoped and disclosed in policy; do not expose hidden copies to ordinary users or moderators.
- A failed or expired unsend must state clearly that it did not remove the message for everyone.

### 9.4 Multi-device

Multi-device sync is part of the core architecture. Each device has a revocable device/session identity. New devices must authenticate and satisfy account security checks. Revoking a device invalidates future access and refresh credentials, removes its realtime subscriptions and prevents future media access. Do not claim remote deletion of files already downloaded to a user's device.

### 9.5 Media and attachment handling

Use private storage, authenticated upload intents, content-based MIME detection, safe decoding, size/duration limits configured by product operations, malware scanning where supported, metadata stripping where appropriate, short-lived authorized download URLs, and cache revocation. Never trust file extensions or client-supplied MIME. Numeric upload limits must be a centrally versioned configuration and must be published in UI before upload; developers must not invent separate per-screen limits.

### 9.6 Blocking and group membership

A block prevents new direct contact and access to each other's restricted profile/content according to the canonical Block System. If both users are members of a shared conversation/group-like context that is already approved, do not disclose private messages to the blocked party through indirect previews or notifications. The current approved product scope does not create a new Groups module. Shared-context behavior must use a privacy-safe rule: suppress direct private content and direct-contact actions; retain only content that the viewer is independently authorized to see in that context; provide a clear leave/mute/report option where supported. Membership changes must revoke access to future private content and media.

### 9.7 Encryption and AI/calling release guard

Design message storage and transport boundaries so end-to-end encryption can be introduced without claiming that the current system is E2EE. Before E2EE release, complete threat modeling, key lifecycle/recovery design, multi-device key synchronization, attachment encryption, backup implications, abuse/reporting compatibility, independent security review and recovery UX. Until those gates pass, describe the system accurately as transport/storage protection as actually implemented.

AI & Smart Messaging remains disabled: no AI summaries, smart inbox, AI message search, notification grouping or AI processing of private message content. Calling remains deferred and is not part of the current release. No calling screens, provider, permissions or notifications may be presented as active until separately approved.

### 9.8 Messaging release acceptance

Verify with isolated synthetic accounts A/B/C that only conversation members can read messages; non-members cannot read A↔B, A↔C or B↔C conversations; block state is enforced on direct send/fetch/media/realtime; duplicate retries create one message; ordering remains stable across reconnects; revoked devices lose future access; delete/unsend semantics match the UI; expiry removes controlled copies; notification previews obey privacy; no AI processing occurs; calling remains absent/deferred.

## 10. Notifications, search and event architecture

### 10.1 Notification contract

A notification is a pointer to an event, not an authorization grant. Store minimal event metadata and target references. On open, re-check current authorization, privacy, block state, deletion, membership and expiry. If access is gone, show a generic unavailable state.

Notification categories must map only to released features. Critical security alerts cannot be silently disabled. Push previews should default to privacy-preserving content; users can choose supported preview detail. Do not include private message bodies in lock-screen payloads by default.

### 10.2 Global search

Search must:
- Search only approved content types.
- Enforce the same backend authorization as direct reads.
- Exclude blocked/private/deleted/expired objects and unauthorized people.
- Avoid leaking hidden objects through counts, autocomplete, snippets, facets or ranking.
- Return canonical destination routes.
- Apply rate limits and abuse controls.
- Respect user visibility preferences and indexing opt-outs.
- Clearly distinguish no results from unavailable content without confirming hidden-object existence.

### 10.3 Event integration

Use a versioned internal event contract. Each event has event ID, type/version, actor, target/resource reference, occurred-at timestamp, correlation ID, and minimal non-sensitive metadata. Consumers must be idempotent. Events must not contain secrets or unnecessary private content. Replayed events must not recreate deleted access or duplicate notifications.

## 11. Security and privacy baseline

- Supabase is the persistent source of truth; RLS is required for exposed user data.
- Verify identity and role from trusted auth context; never trust a client-supplied user/owner ID.
- Deny by default; fail closed when authorization or relationship checks fail.
- Use least-privilege grants and narrowly scoped privileged functions with fixed search paths.
- Validate and normalize all user inputs server-side; encode output by context.
- Treat uploaded media, SVG, URLs, filenames, rich text, imports and third-party responses as untrusted.
- Apply rate limits to auth, recovery, friend requests, messages, comments, uploads, search, reports and sensitive mutations.
- Protect against IDOR, XSS, CSRF where applicable, replay, duplicate mutation, session fixation, token leakage and abuse automation.
- Keep secrets out of browser code, logs, analytics and error messages.
- Use secure session rotation/revocation, MFA support, recovery codes and login alerts according to the central Settings architecture.
- Apply privacy decisions consistently to REST/RPC, storage, search, notifications, realtime, exports and caches.
- Maintain a security event audit trail with actor, action, target class, timestamp, result and correlation ID; never log passwords, MFA secrets, recovery codes or private message bodies.
- Run threat modeling for each new high-risk module and review third-party dependencies/licenses.

## 12. International language and localization operations

The existing international language architecture remains the source for locale catalogue and UI behavior. This section adds governance:
- Maintain one canonical locale registry using BCP 47 identifiers and explicit script/region metadata.
- Maintain a country-to-language mapping dataset separately from the locale catalogue. Each country mapping must be verified against authoritative sources; countries with multiple official languages must list all applicable official languages and distinguish national, regional and widely used languages.
- Reuse one canonical language record across multiple countries; do not duplicate a language merely because it is used in several countries.
- Do not infer a person's nationality or ethnicity from language or region.
- Assign translation owner, source string version, translator/reviewer, review date, release version and coverage status per module/locale.
- Critical security, privacy, safety, legal, account recovery and destructive-action strings require qualified human review.
- Provide missing-string reports, module coverage dashboards, stale-translation detection and rollback to a previous approved translation version.
- A locale is not Released merely because it is listed. Publish accurate per-module coverage.
- UI language switching applies to NEXTGEN-owned interface strings across supported modules; user-generated posts/messages remain in their original language unless the user explicitly invokes a separately approved translation feature.
- RTL means full layout/direction behavior, not text alignment alone.

## 13. Accessibility and responsive design system

Create a shared accessibility baseline:
- Semantic headings, labels, landmarks and control names.
- Full keyboard navigation and visible focus.
- Screen-reader announcements for status changes and errors.
- Minimum comfortable touch targets and spacing.
- Text scaling and zoom without clipping critical controls.
- Reduced-motion preference and no essential information conveyed only by animation.
- Sufficient contrast in all themes and states.
- RTL and mixed-script testing.
- Captions/transcripts or equivalent accessible alternatives for supported media where applicable.
- Mobile, tablet and desktop layouts with preserved information hierarchy.
- Consistent design tokens for color, typography, spacing, elevation, radius and motion.
- No copied third-party trade dress, proprietary assets, icons, text or exact screen layouts; use original NEXTGEN design language and review third-party license obligations.

## 14. Observability, abuse operations and incident response

Operational readiness must include:
- Service health and dependency health.
- Structured, privacy-minimized logs with correlation IDs.
- Error rates, latency, queue backlog, realtime disconnects and storage failures.
- Auth abuse, rate-limit triggers, spam/report volume and moderation queue age.
- Message delivery delay/duplicate indicators.
- Upload validation failures and suspicious file activity.
- Designer temporary-data expiry cleanup success/failure and deletion backlog.
- Notification delivery and invalid-target rates.
- Locale coverage and missing-string counts.
- Alert ownership, severity, escalation, incident timeline and post-incident review.
- Documented recovery, backup restore, key rotation, session revocation and cache invalidation procedures.

Never use analytics to collect private content when event metadata is sufficient. Access to operational dashboards must follow the role matrix.

## 15. Canonical Settings ownership and route conflict resolution

Central Settings remains the only owner of account-wide settings. Module pages may link to canonical settings but must not create duplicate preference stores.

Canonical route references:
- S00 Settings Home
- S01 Account Center
- S02 Security & Login
- S03 Privacy Center
- S04 Security Checkup
- S05 Privacy Checkup
- S06 Device & Session Manager
- S07 Account Recovery Center
- S08 Notification Settings
- S09 General Preferences
- S09.5 Language
- S09.6 Region & Date/Time
- S10 Data & Permissions
- S11 Safety Center
- S12 Connected Apps
- S13 Help & Support

Use the current Master Blueprint as canonical if an older standalone document uses conflicting IDs. Do not create duplicate route IDs or two competing pages for the same setting. Confirm any S-number mapping against the full Settings section before implementation; this table is the architecture index, not permission to rename already implemented routes without a migration plan.

## 16. Priority completion plan

### P0 — Architecture blockers
1. Adopt this Global Architecture Completion Blueprint as the cross-module reference.
2. Link Designer D00–D10 and its 48-hour/export policy to the module index.
3. Publish the canonical More Menu inventory and exclusions.
4. Adopt the global role/permission matrix and sensitive-action rules.
5. Consolidate Messages defaults and explicitly keep AI/calling deferred.
6. Create the canonical route registry and resolve duplicate route IDs.
7. Complete a data lifecycle map for every persistent domain.

### P1 — Product readiness
8. Verify country-to-language mappings and translation coverage.
9. Complete notification, search, event and deep-link contracts.
10. Complete global error/state and responsive/accessibility standards.
11. Complete security threat models and abuse-operation runbooks.
12. Produce per-module implementation/verification evidence without changing the approved architecture.

### P2 — Operational maturity
13. Establish service SLOs and alert thresholds based on measured baseline, not guessed targets.
14. Establish translation coverage and accessibility regression reporting.
15. Establish data-retention/deletion evidence and periodic access review.
16. Establish incident exercises and recovery drills.

## 17. Developer handoff package and acceptance evidence

Before implementation, developers must receive:
- This document plus each module's detailed blueprint.
- Canonical route registry and module ownership map.
- Role/action/resource permission matrix.
- Data domain ownership and lifecycle matrix.
- API/event contract and state/error contract.
- Privacy/security threat model and abuse cases.
- Localization registry and coverage report.
- Responsive/accessibility acceptance checklist.
- Release scope and explicit exclusions.

For each feature, developers must report:
- Architecture reference and route ID.
- Status: Missing / Partial / Implemented / Verified / Blocked.
- Evidence: changed files, migration identifiers, test names/results, environment and timestamp.
- Known limitations and rollback/recovery plan.
- Whether live Supabase or production was touched (must be No unless separately authorized).

Acceptance is not complete until functional, security, privacy, accessibility, multi-account, multi-device and lifecycle tests pass in a non-production environment, and Owner approval is obtained for any live change.

## 18. Explicit non-authorization and current status

This companion blueprint is architecture documentation only. It does not:
- Write or change application source code.
- Write or apply SQL migrations.
- Run tests or alter developer branches beyond documentation.
- Change live Supabase, Cloudflare, authentication or production settings.
- Merge to Main, publish a release or deploy.
- Claim any newly specified capability is implemented or verified.

**Architecture status:** Cross-module architecture rules and proposed defaults are specified in this document.  
**Implementation status:** Not changed or verified by this document.  
**Testing status:** Not run by this document.  
**Live status:** Not inspected or changed by this document.  
**Owner decision status:** The defaults here are the architecture baseline under the Owner's delegated architecture authority. Any later Owner instruction supersedes them. High-impact release activation still requires the established explicit approval process.
