# 13 — Canonical Architecture Gap Closure & Detailed Handoff

**Status:** Architecture specification addendum. It is not implementation, test, or live-environment evidence.  
**Applies to:** `docs/architecture/00–12`, the current Owner decisions, and the canonical module scope recorded in the repository.  
**Purpose:** Close the documentation gaps identified in the handoff review, and explicitly supersede older conflicting drafts without deleting historical source material.

## 1. Authority and conflict resolution

Apply this order when documents disagree:

1. The latest explicit Owner instruction/decision in the current project record.
2. The canonical architecture package `docs/architecture/00–12`.
3. Current detailed module blueprints that do not conflict with items 1–2.
4. Older global/page-by-page drafts, only where they remain compatible.

The following older material is **not current release scope** and must not be reintroduced from legacy drafts:
- Developer System and Tools System.
- Dashboard and Subscription Management in the general More Menu.
- AI & Smart Messaging, including message summaries, smart inbox, AI message search, AI notification grouping, and AI processing of message content.
- Reels, Marketplace, Pages, Events, Challenges, or other unapproved modules.
- A separate top-level Groups/Channels or Calls module. Groups, channels, and calling remain inside Messages.
- Any older proposal that says first-release voice/video calling is deferred: the later Owner decision includes one-to-one and group voice/video calling in Messages.
- Any old profile Add menu that includes Friends, Reels, Albums, or other actions. The menu is exactly Story, Post, Text.
- Any old page that makes Create Post available from Profile. Create Post and Story creation start from Home; Album creation starts from Photos.

Historical documents remain in the repository as historical source records. This addendum is the current conflict-resolution layer; do not silently rewrite historical decisions.

## 2. Canonical product inventory

| Product area | Included pages/capabilities | Explicit boundary |
|---|---|---|
| Social | Home, Feed, Profile, Posts, Photos, Albums, Stories, Friends & Connections | Reels deferred; no Marketplace/Pages/Events |
| Messages | Inbox, direct chat, groups, channels, media, voice/video calling, device/privacy controls | AI & Smart Messaging disabled |
| Notifications | N01–N05 | Five canonical pages only |
| Education | E00–E09, School, College, Polytechnic, University, Skills, Online Courses | Dedicated Education AI; separate from general AI |
| Designer | D00–D10 | Export downloads to device; temporary edit data max 48h since last activity |
| Account & Settings | Account identity, profile settings, security, privacy, sessions, language, region/time, data permissions, safety, connected apps, help | No user-facing admin tools |
| Administration | Owner, Super Admin, Admin, Moderator workspaces | Separate protected surfaces; scoped grants |
| Shared platform services | Identity, access, storage, search, notifications, localization, audit, monitoring, recovery | No direct cross-module private-table writes |

## 3. Detailed page contract catalogue

Each page below must have a dedicated route/view, page title, loading/empty/error/permission-denied states, responsive layout, accessible controls, and a documented back destination. A page family is not permission to collapse multiple pages into one generic dashboard.

### 3.1 Social

| Page ID | Page | Main content/actions | Access and destination |
|---|---|---|---|
| SOC-HOME | Home | Stories rail, Create Post entry, feed, refresh, pagination | Signed-in user; entry to Story/Post creation |
| SOC-FEED | Feed | Feed filters, post cards, reactions, comments, share, report, overflow | Per-post audience and block checks |
| SOC-PROFILE | Profile | Cover/avatar, name, assigned username (display-only), bio, About, My Content, exact Add menu | Same canonical profile route in owner/visitor mode |
| SOC-PROFILE-ABOUT | About | Field groups and visibility-aware details | Owner edit; visitor read only when allowed |
| SOC-PROFILE-EDIT | Edit Profile | Edit approved profile fields, save/cancel | Owner only; sensitive fields not public |
| SOC-MY-CONTENT | My Content | All Posts and Photos tabs | Own content or authorized visitor view |
| SOC-POST-CREATE | Create Post | Text/photo/video/multiple media, caption, tags, audience, preview, publish | Entered from Home only |
| SOC-POST-DETAIL | Post Detail | Full post, comments/replies, reactions, share, edit/delete/report | Resource authorization on every operation |
| SOC-PHOTOS | Photos | Photo library, albums list, upload/select media | Owner and visitor permissions |
| SOC-ALBUM-CREATE | Create Album | Album title/details, media selection, audience, publish | Entered from Photos |
| SOC-ALBUM-DETAIL | Album Detail | Album media, order, edit, remove, share | Album audience applies to all items |
| SOC-STORY-CREATE | Create Story | Photo/video/text, preview, audience, publish | Entered from Home only |
| SOC-STORIES | Stories | Story rail/viewer, permitted reactions/replies, next/previous | Expiry and audience enforced |
| SOC-STORY-ARCHIVE | Story Archive | User-controlled archived stories and highlights | Owner only unless separately shared |
| SOC-FRIENDS | Friends | Friends, incoming/sent requests, find people, followers/following, blocked list | Each relationship type remains distinct |
| SOC-MEDIA-VIEWER | Media Viewer | Authorized image/video/file preview | Parent resource permissions and expiry |

**Social invariants:** Posts (text/photo/video) appear in the author's My Content; Stories remain separate; albums are managed from Photos; profile Add is exactly Story, Post, Text but the Post item must route to the Home composer rather than creating a second Profile-owned composer; Friend and Follow are separate relationships; block restrictions override all other grants.

### 3.2 Messages and calling

| Page ID | Page | Main content/actions |
|---|---|---|
| M00 | Messages Home | Inbox, conversation search, requests/filters where approved, new message |
| M01 | Individual Conversation | Ordered history, composer, delivery/read states, attachments, conversation actions |
| M02 | Group Conversation | Group history, member-aware composer, group actions |
| M03 | Group Information | Group name/photo, membership, roles, invite, leave/report |
| M04 | Channel | Channel feed, publisher/subscriber permissions, follow/join state |
| M05 | Media Viewer | Authorized message attachment viewer |
| M06 | Call Interface | One-to-one/group voice or video call, participant state, mute/camera/end |
| M07 | Call History | Metadata-only call records inside Messages |
| M08 | Device Management | Authorized devices and revoke-device flow |
| M09 | Privacy & Security | Per-conversation security, optional E2EE enablement and explanation |
| M10 | Block Management | Block/unblock and group-membership consequences |
| M11 | Notification Settings | Message/call notification preferences |

**Owner-approved Messages rules:** optional E2EE per conversation, explicitly enabled; message content expiry 168 hours after successful server acceptance; no Admin/Super Admin/Moderator permanent message-content copies; authorized multi-device sync; edit for 5 minutes; unsend for everyone for 15 minutes; photo 25 MB, video 100 MB, file 25 MB; block flow presents the approved shared-group choice; first release includes one-to-one and group voice/video calling; AI & Smart Messaging remains disabled.

Call media must use encrypted transport and authenticated signaling. Exact provider/protocol, cryptographic guarantees, key lifecycle and E2EE claims require security review. Recording is off by default. Group capacity is a configurable limit selected only after measured load tests. Call history stores metadata only.

### 3.3 Notifications

| Page ID | Page | Contract |
|---|---|---|
| N01 | Notification Center | Chronological/filtered notification list, unread state, mark read |
| N02 | Notification Preferences | Category and delivery preferences; critical security notices remain protected |
| N03 | Notification Devices | Push/device endpoint management |
| N04 | Muted Sources | Manage muted sources and restore |
| N05 | Help & Status | Delivery troubleshooting and notification status |

No extra notification pages are created by this addendum. Tapping any item reauthorizes the target; payloads are pointers, not access grants.

### 3.4 Education

| Page ID | Page | Contract |
|---|---|---|
| E00 | Education Home | Entry to all six education tracks, learning overview and Education AI |
| E01 | Learning Center | Learning categories and curated pathways |
| E02 | Courses | Course discovery/detail/enrolment where enabled |
| E03 | Classes | Class/semester/program-specific learning space |
| E04 | Study Materials | Authorized notes, files, links and learning resources |
| E05 | Video Learning | Learning video catalogue/player |
| E06 | YouTube Classes | Owner-curated YouTube class links and unavailable states |
| E07 | My Learning | Enrolments, progress and continue-learning |
| E08 | Education Settings | Education-specific preferences without duplicating global settings |
| E09 | NEXTGEN Education AI | Dedicated AI experience for the Education-approved functions |

Education must support School, College, Polytechnic, University, Skills and Online Courses with distinct data taxonomies. Education AI is separate from general AI and Messages. Do not infer unconfirmed E09 subpage names; use the detailed Education blueprint's approved subpage identifiers as source of truth. Do not add tutoring/lesson explanation or answer-explanation behavior contrary to the current Education AI scope.

### 3.5 Designer

| Page ID | Page | Contract |
|---|---|---|
| D00 | Designer Home | Recent projects, create design, templates entry |
| D01 | Create New Design | Canvas size/type and creation setup |
| D02 | Design Templates | Template browse/search/preview |
| D03 | My Designs | Saved projects, open/rename/duplicate/delete |
| D04 | Design Editor | Canvas, layers, text/image/shape, crop, alignment, colors, pages, zoom, undo/redo, autosave |
| D05 | Asset Library | User-authorized assets |
| D06 | Upload Center | Validate and upload source assets |
| D07 | Brand Studio | Brand assets and reusable brand settings |
| D08 | Export Center | Format/quality options and device download |
| D09 | Shared Designs | Explicitly shared projects and access management |
| D10 | Designer Settings | Designer-specific preferences |

**Designer lifecycle:** Save Project is distinct from Export. Exported files download directly to the user's device and are not stored in Supabase; no server-side export history. Temporary editing data and related assets/records/caches under NEXTGEN control must be permanently deleted no later than 48 hours after last user activity. Explicit cloud Save Project is a separate action and must be clearly labelled.

### 3.6 Account, Settings and administration

Account and settings use the canonical S00–S13 registry. At minimum, the following destinations must be represented once only: S00 Settings Home; S01 Account Center; S02 Security & Login; S03 Privacy Center; S04 Security Checkup; S05 Privacy Checkup; S06 Device & Session Manager; S07 Account Recovery Center; S08 Notification Settings; S09 General Preferences; S09.5 Language; S09.6 Region, Date & Time; S10 Data & Permissions; S11 Safety Center; S12 Connected Apps; S13 Help & Support. Reconcile this index against the full Settings Master Blueprint before implementation; never create duplicate settings stores.

Administration surfaces:
- Owner Workspace: platform governance and highest-level approved controls.
- Super Admin Workspace: explicitly delegated permission scopes only.
- Admin Workspace: assigned operational duties only.
- Moderator Workspace: only assigned moderation/business workspace and granted actions.
- User Panel: no admin panel, no admin functions, no administrative data.

## 4. Logical database catalogue (no SQL authorization)

The following are logical entities, not proposed literal table names. Before schema design, map each to existing Supabase tables and reuse compatible structures.

| Domain | Entity groups | Required relationships/invariants |
|---|---|---|
| Identity | account profile reference, auth identity, recovery state, device, session | Auth provider is identity source; sessions/devices belong to one account |
| Access | role, permission, grant, scoped assignment, grant audit | Grants have scope, issuer, expiry/revocation and cannot exceed issuer authority |
| Profile | profile, field value, field visibility, profile media | One canonical profile per account; per-field audience |
| Social content | post, post-media link, album, album item, story, story audience, comment, reaction, share | Content owner immutable; audience enforced at every read and derived surface |
| Connections | friend request, friendship, follow, block, block cooldown | Unique active relationship; friend != follow; block wins |
| Messaging | conversation, membership, message, receipt, device sync cursor, group/channel role | Conversation membership required; per-conversation sequence; message expiry |
| Calling | call session, participant, call event | Authorized participant and metadata-only history; no recording by default |
| Media | upload intent, media object metadata, processing job, access grant | Private by default; parent resource controls access; short-lived grants |
| Notifications | event, recipient delivery, preference, muted source, push endpoint | Event pointer only; deduplicate by event/recipient |
| Education | education profile, institution, program, course, class, resource, enrolment, progress, assessment, attempt, result | Education type-specific hierarchy; answer keys protected |
| Education AI | session metadata, generation request, generated question set, practice configuration | No persisted chat transcript; persist only approved assessment artifacts |
| Designer | saved project, project version if approved, project asset, share grant, temporary project, cleanup job | Temporary data shares 48h expiry; exported artifact is device-only |
| Safety | report, moderation case, moderation action, restriction | Evidence minimized; moderator scope enforced |
| Operations | audit event, outbox event, background job, deletion task, idempotency record | No secrets/private content in logs; idempotent processing |

**Mandatory data controls:** UUID/opaque identifiers where appropriate; server timestamps; foreign keys; unique constraints for relationship/idempotency rules; check constraints for enums/limits; transactional state transitions; indexed expiry and query paths; explicit retention class per entity. Do not store private content in audit or notification payloads.

### 4.1 RLS policy design matrix

| Data class | Read | Insert | Update/Delete |
|---|---|---|---|
| Own profile/private settings | Owner; public fields only to permitted viewers | Authenticated owner | Owner, with field validation |
| Posts/albums/stories | Owner or audience-authorized viewer | Authenticated owner | Owner; moderator only approved metadata/action, never private content copy |
| Friend/follow requests | Participants only | Requesting user | Participants through valid state transition |
| Messages/membership/receipts | Current authorized members/devices only | Authorized sender/member | Sender/member under time window and policy |
| Call session metadata | Authorized participants; scoped operations | Authorized caller/session service | State transitions by participants/service |
| Education private records | Learner and assigned authorized educator | Authorized learner/educator | Owner/assigned educator within scope |
| Designer saved projects | Owner and explicit share grantees | Owner | Owner; grantee only permitted collaboration operations |
| Designer temporary assets | Active project owner/service cleanup | Project owner via upload intent | Owner/service until 48h expiry; cleanup service after expiry |
| Admin audit | Explicitly authorized admin roles by scope | Trusted server/service only | Append-only except governed retention process |

RLS is required on exposed user-data tables. Authorization metadata must come from trusted server-controlled claims/grants, not user-editable profile metadata. Every UPDATE policy requires both row visibility and a WITH CHECK invariant. Views must not accidentally bypass RLS. Service-role credentials never enter browser clients. Exact SQL policies are implementation work and are not included here.

## 5. API and realtime operation catalogue

The following are logical operations; actual paths/methods must be mapped to the existing router and Supabase Edge Functions/RPC before implementation.

| Domain | Operation family | Required behavior |
|---|---|---|
| Identity | register, verify, login, recover, refresh, logout, list/revoke sessions | Rate-limited; fresh auth for sensitive changes; no secret logging |
| Profile | get profile, update profile, update field visibility, update avatar/cover | Field-level access; owner derived server-side |
| Social feed | fetch feed, refresh cursor, create post, edit/delete post | Cursor pagination; audience authorization; idempotent publish |
| Media | create upload intent, complete upload, attach/detach media, get short-lived access | Type/size/signature checks; private storage; cleanup |
| Comments/reactions | create/edit/delete comment, reply, toggle reaction, share | Unique reaction; parent access; idempotent retry |
| Albums/stories | create/update/delete album, add/remove album item, create/delete story, archive | Separate resource lifecycle and audience |
| Connections | send/accept/reject/cancel request, unfriend, follow/unfollow, block/unblock | Transactional transitions; duplicate prevention; 16h cooldown |
| Messages | create/open conversation, send/edit/unsend, list history, receipts, sync cursor | Member-only; stable sequence; idempotency; 5/15-minute windows; 168h expiry |
| Groups/channels | create/update group, invite/remove/leave, role change, channel publish/subscribe | Membership checks; no retroactive history by default |
| Calling | create call, join, leave, end, participant state, call history | Short-lived authenticated signaling; encrypted media; metadata-only history |
| Notifications | list, mark read, preferences, devices, mute/unmute | Minimal payload; dedupe; reauthorize destination |
| Education | browse courses, enrol, access resources, progress, submit attempt, fetch result | Learner/educator scope; server-side timer/attempt controls where used |
| Education AI | generate question set, validate, create practice, start/submit attempt | Only approved question/test creation scope; no tutoring or answer explanations |
| Designer | create/save/open/rename/delete project, upload asset, share/revoke share, cleanup temporary project | Explicit Save Project; 48h temporary expiry; export not stored server-side |
| Administration | read scoped queue, review report, apply moderation action, manage scoped grants | Role+resource+action+scope; audit every sensitive operation |
| Localization | get locale catalogue, set preference, load versioned strings | BCP 47 locale; module coverage; user content unchanged |

### 5.1 Common API envelope and errors

Every mutation carries a client idempotency key where retry can duplicate work. Server owns actor identity, timestamps, audience, membership and expiry. Return a correlation ID. Standard error categories: UNAUTHENTICATED, FORBIDDEN, NOT_FOUND_OR_UNAVAILABLE, VALIDATION_ERROR, CONFLICT, RATE_LIMITED, EXPIRED, TOO_LARGE, UNSUPPORTED_MEDIA, UPSTREAM_UNAVAILABLE and INTERNAL_ERROR. Do not disclose hidden-resource existence or stack traces.

### 5.2 Realtime events

Use versioned minimal events: `event_id`, `event_type`, `schema_version`, `producer`, `occurred_at`, `resource_type`, `resource_id`, authorized recipient/scope, and ordering version/sequence if required. At-least-once delivery with idempotent consumers; database remains authoritative. Reconnect by cursor and reauthorize. Never publish E2EE plaintext, private message bodies, secrets, or unauthorized content.

## 6. Canonical user journeys and state transitions

### 6.1 Social publishing
Home → choose Post or Story → pick media from device → preview/edit → choose audience → server validates upload → publish confirmation → Feed/Profile My Content for posts; Stories surface for stories. Album flow is Photos → Create Album → select media → audience → publish. A retry must not create duplicates.

### 6.2 Profile editing
Open canonical Profile → owner mode check → Edit Profile → field validation and visibility selection → save → refresh canonical profile. Visitor mode never displays edit controls. Profile Add contains only Story/Post/Text and does not become a second publishing surface.

### 6.3 Messages
Open Messages → select/create conversation → server confirms membership → send with idempotency key → persist with server sequence → publish minimal event → authorized recipients sync → receipt state. Expiry is based on server acceptance timestamp. Revoked devices and removed members cannot fetch future content.

### 6.4 Calling
Open a direct/group conversation → initiate call → server verifies participant and membership → issue short-lived signaling credentials → authorized participants join encrypted media session → call state events → end → metadata-only history. No standalone Calls module.

### 6.5 Education
Education Home → select School/College/Polytechnic/University/Skills/Online Courses → browse dedicated catalogue/class/material/video → continue learning. Education AI → generate approved question set → review → create personal practice or authorized shared test → attempt → result. Do not store Education AI chat transcripts.

### 6.6 Designer
Designer Home → Create New Design or open saved project → edit/autosave temporary data → explicit Save Project if user chooses cloud persistence → Export Center → render → download directly to device. Temporary editing data cleanup is due at 48h after last activity. Export must not create server-side export history.

### 6.7 Account and administration
Account/Settings routes require authentication and re-authentication for sensitive actions. Admin workspaces require explicit server-verified scoped grants. User panel never includes admin controls. Every admin action is audited without storing private message content.

## 7. Shared UI design system and screen-by-screen visual inventory

### 7.1 Global visual language
- Signed-in user experience: premium very-light sky-blue surfaces, darker highly readable text, clear contrast, consistent spacing and rounded controls.
- Header: dark sky-blue treatment; NEXTGEN wordmark/approved original logo.
- Owner Panel: pure white workspace; retain a dark sky-blue header accent.
- Mobile-first adaptive layouts; tablet split views where useful; desktop multi-column layouts where appropriate.
- Clear loading, empty, error, offline, permission, expired, conflict, rate-limit and partial-success states.
- Reduced motion, keyboard focus, screen-reader labels, RTL and long-string resilience.
- Do not copy Canva or other platform trade dress or use unlicensed logos/assets.
- If the approved official logo asset is not available to the designer, use a text-only NEXTGEN wordmark placeholder; do not invent an “official” mark.

### 7.2 Required separate visual mockup list
Each entry is a separate screen image/mockup, not a combined collage. The list is an output checklist, not proof that the images have already been generated.

1. Shared shell: Home header/navigation; mobile navigation state; desktop navigation state.
2. Social: Home, Feed, Profile owner, Profile visitor, About, Edit Profile, My Content, Create Post, Post Detail, Photos, Create Album, Album Detail, Create Story, Story Viewer, Story Archive/Highlights, Friends, Friend Requests, Find People, Followers/Following, Blocked Accounts, Media Viewer.
3. Messages: M00–M11, each as a separate screen.
4. Notifications: N01–N05, each as a separate screen.
5. Education: E00–E09, each as a separate screen; any E09 subpages only when their exact approved titles are verified from the Education blueprint.
6. Designer: D00–D10, each as a separate screen.
7. Account & Settings: S00–S13 plus S09.5 and S09.6, each as a separate screen, after exact route/title reconciliation.
8. Administration: Owner Workspace, Super Admin Workspace, Admin Workspace, Moderator Workspace, each separate and permission-scoped.

Images must show the actual page layout, navigation context, primary action, important content hierarchy and at least one relevant state where needed. Do not place unrelated screens into one image. Do not claim a mockup is implemented UI.

## 8. Localization registry completion rules

Do not hardcode an unverified list of 195 country/language mappings. Maintain separate canonical country and language/locale records. Each mapping must include ISO country ID, ISO 639 language ID, BCP 47 locale tag where applicable, classification (official/national/principal/supported), evidence source, verification date and reviewer. One language may map to many countries. Official-language claims require authoritative source review. UI translations are versioned per module and reviewed by humans for security/legal/account-critical text. User-generated content is not automatically translated.

## 9. Required implementation discovery outputs

Before implementation or schema changes, developers must produce:
1. Runtime route export mapped to every page ID above.
2. Existing Supabase schema inventory mapped to logical entities.
3. RLS policy inventory and test matrix per data class.
4. Storage bucket/object policy inventory and lifecycle map.
5. Edge Function/RPC/API inventory mapped to operation families.
6. Realtime publication/subscription inventory and event-version map.
7. Existing component/design-token inventory mapped to shared UI requirements.
8. Dependency and third-party provider inventory (including calling).
9. Country/locale evidence dataset and translation coverage report.
10. Current code/test evidence for each feature, with status Existing, Partial, Missing, Conflicting or Pending Verification.

These are evidence deliverables, not architecture guesses. If the runtime route, schema or API differs from the logical design, report the difference and propose a migration plan; do not silently change production.

## 10. Acceptance checklist

A documentation package is architecture-complete only when:
- Every approved module and page has an owner and canonical page ID.
- Every page has purpose, content, actions, access rules, destinations and state behavior.
- Every data domain has logical entities, relationships, access and lifecycle rules.
- Every API/event family has auth, validation, idempotency, error and privacy contracts.
- Every role has scoped allowed/denied actions.
- Every cross-module flow has an authorization re-check.
- Every retention class has expiry/deletion/backup handling.
- Every responsive/accessibility requirement has testable criteria.
- All legacy conflicts and unapproved features are explicitly excluded.
- Required visual mockup images are produced and reviewed as a separate design deliverable.
- Repository/runtime mapping and implementation tests are completed before any feature is labelled Implemented/Verified.

## 11. Current completion labels

- **Specified by this addendum:** canonical module scope, page catalogue, logical data catalogue, RLS design matrix, API/event operation catalogue, core journeys, UI design system and separate mockup inventory.
- **Owner-approved:** only decisions explicitly recorded as Owner decisions; proposed defaults remain labelled as such.
- **Pending verification:** runtime route mapping, actual Supabase schema/RLS/storage/functions, actual provider choices, locale evidence dataset, generated/reviewed visual mockup images, implementation and test results.
- **Not authorized:** source-code implementation, SQL migrations, live Supabase changes, security-setting changes, Main merge, production deployment.

This addendum closes documentation-level gaps without pretending that unverified repository or live-service facts are known.
