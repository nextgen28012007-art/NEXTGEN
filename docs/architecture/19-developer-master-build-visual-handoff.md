# 19 — NEXTGEN Developer Master Build & Visual Handoff Guide

**Status:** Architecture handoff baseline; implementation must be verified against this document and the Owner-locked decisions.  
**Audience:** Product designer, frontend, backend, database, QA, security and release engineers.  
**Repository:** `nextgen28012007-art/NEXTGEN`  
**Documentation branch:** `docs/nextgen-complete-architecture-handoff`

> This is the single execution guide. Documents 00–18 remain supporting specifications and evidence. If a legacy document or existing code conflicts with an Owner-locked decision below, the Owner decision wins. Never silently revive a removed module or infer permission from UI visibility.

## 1. Non-negotiable product scope

### Included
- Social Platform: Home/Feed, Profile, Posts, Photos/Albums, Stories, Friends/Connections, Community as separately permissioned area where already approved.
- Messages and Calling: Direct messages, groups/channels and one-to-one plus group voice/video calling are approved first-release targets.
- Notifications.
- Education for School, College, Polytechnic, University, Skills and Online Courses, with a dedicated NEXTGEN Education AI service.
- Designer, including design editor, assets, saved projects and export.
- Account, authentication, settings, safety, localization and scoped administration.
- Shared platform services: identity, authorization, media, search, notification delivery, audit, monitoring and recovery.

### Excluded / locked off
- Do not reintroduce the Developer system or Tools system.
- Do not put Dashboard or Subscription Management in the general More Menu.
- Do not implement AI & Smart Messaging: no message summaries, smart inbox, AI message search, AI notification grouping or AI message processing.
- Education AI is separate from Messages and must not access private message content.
- Do not alter Owner decisions without explicit Owner approval.

## 2. Global visual system and page construction rules

- Use the approved NEXTGEN premium sky-blue and white visual direction, with dark readable text and strong contrast. Owner Panel uses a white surface with a dark sky-blue header.
- Use the approved original NEXTGEN brand assets; do not substitute a generated logo.
- Snow effect, where enabled by the approved visual direction, is subtle, small, slow and irregular; no long vertical trails. Keep the NEXTGEN header readable.
- Responsive layouts: mobile-first, then tablet and desktop. Define breakpoints in the design system rather than hardcoding per-page guesses.
- Every canonical page needs a separate frame/specification and these states: initial/loading, populated, empty, validation error, permission denied, network/offline, retry, success, and destructive-action confirmation where relevant.
- Every control must have a name, purpose, enabled/disabled rule, click/tap result, keyboard behavior, focus state and accessibility label.
- Use consistent spacing, typography, icon family, card radius, elevation, form fields, dialogs, toasts and navigation.
- Do not use placeholder content as production data. Mark sample content as sample in mockups.
- A mockup is a visual reference, not proof that a feature is implemented. Link every mockup to its page ID and acceptance criteria.

## 3. Canonical page inventory and required page-level handoff

### Social Platform
| Page ID | Page | Required screen content and primary actions |
|---|---|---|
| S-HOME | Home / Feed | Global header, story rail, post composer, ranked feed, reaction/comment/share controls, new-post refresh indicator, bottom/side navigation. Create Post is available here only. |
| S-PROFILE | Profile | Cover/avatar, identity summary, profile actions, privacy-aware tabs, connection summary, My Content. |
| S-PROFILE-EDIT | Edit Profile | Validated profile fields, avatar/cover picker, preview, save/cancel, field-level errors. |
| S-MY-CONTENT | My Content | All Posts, Photos/Albums and published video content; owner-only management actions. |
| S-POST-CREATE | Create Post | Text and media composer, Gallery/Photo Picker, caption/tags, audience selector, preview, upload progress, publish state. Entry point: Home only. |
| S-POST-DETAIL | Post Detail | Media/text, author, audience, reactions, comments/replies, share, report, edit/delete when authorized. |
| S-PHOTOS | Photos | Permission-filtered photo grid and album entry points. |
| S-ALBUM | Album Detail | Album cover/title, media grid, audience, add/remove/edit actions for owner. |
| S-STORIES | Stories Viewer | Full-screen story, progress, next/previous, reply/react only when permitted, report, expiry behavior. |
| S-STORY-CREATE | Create Story | Media picker, preview, audience, publish; creation from Home only. |
| S-STORY-ARCHIVE | Story Archive | Owner-only archive list; retention and restore behavior follows approved policy. |
| S-HIGHLIGHTS | Highlights | Profile highlights, ordering, add/remove, access checks. |
| S-FRIENDS | Friends & Connections | Friends, incoming/outgoing requests, search, accept/reject/cancel/remove, follow/unfollow. |
| S-COMMUNITY | Community | Community feed, discovery and moderation affordances only within approved scope and permissions. |
| S-SEARCH | Global Search | People, profiles, posts, photos, albums, groups/channels and Education content; filter every result by permission. Never index private message bodies. |
| S-MORE | More Menu | Only approved destinations. Exclude Dashboard and Subscription Management. |

### Messages & Calling
| Page ID | Page | Required screen content and primary actions |
|---|---|---|
| M-INBOX | Inbox | Conversation list, unread state, search metadata only, filters and new conversation. No AI inbox features. |
| M-CHAT | Direct Chat | Message timeline, composer, attachment picker, delivery/read state, reply/edit/unsend actions under approved time windows. |
| M-GROUPS | Groups | Group list, membership, create/join flows, group details and member permissions. |
| M-GROUP-CHAT | Group Chat | Ordered messages, member list, role-governed actions, group-block policy. |
| M-CHANNELS | Channels | Channel list, details, membership and posting permissions. |
| M-CALL-OUT | Outgoing Call | Permission prompt, ringing/connecting state, mute/speaker/camera controls, end call. |
| M-CALL-IN | Incoming Call | Caller identity, accept/decline, block/report affordances subject to policy. |
| M-CALL-ACTIVE | Active Call | Participant tiles, connection state, mute/camera/speaker, participant management, reconnect state. |
| M-CALL-HISTORY | Call History | Metadata only; no call recording by default. |

**Messaging Owner-locked limits:** message expiry 7 days; edit window 5 minutes; unsend window 15 minutes; photo 25 MB; video 100 MB; document/file 25 MB; authorized-device sync; E2EE user-enabled per conversation; no admin/supervisor message-content copy; call recording off by default. Enforce all limits server-side. Group-call participant capacity must be set from load-test evidence, not guessed.

### Notifications
| Page ID | Page | Required screen content and primary actions |
|---|---|---|
| N-ACTIVITY | Activity | Reactions, comments, replies and mentions; deep links re-check permission. |
| N-CONNECTIONS | Connections | Friend/follow request events and actions. |
| N-MESSAGES | Messages | Private message notification metadata; private preview off by default. |
| N-GROUPS | Groups & Channels | Membership, group and channel events. |
| N-SYSTEM | System & Security | Education, account and security notices with preference controls. |

Preserve the existing canonical five notification routes if their exact route names differ; map these page IDs to the existing canonical IDs rather than creating duplicate routes.

### Education
| Page ID | Page | Required screen content and primary actions |
|---|---|---|
| E00 | Education Home | Education category selector and personalized learning entry points. |
| E01 | Learning Center | School, College, Polytechnic, University, Skills and Online Courses discovery. |
| E02 | Courses | Search/filter, course details, enrollment and course progress. |
| E03 | Classes | Class list, schedule, enrollment and class details. |
| E04 | Study Materials | Permission-controlled documents, notes and resources. |
| E05 | Video Learning | Video lesson catalog, player, progress and resume. |
| E06 | YouTube Classes | Curated/Owner-managed class links, safe external opening and attribution. |
| E07 | My Learning | Enrolled courses/classes, progress and completion records. |
| E08 | Education Settings | Learning preferences, privacy and accessibility. |
| E09 | NEXTGEN Education AI | Separate learning assistant, scoped course context, consent and privacy controls. |

Education AI must not read Messages, private social content or unrelated account data. Use explicit user consent and course/resource permissions.

### Designer
| Page ID | Page | Required screen content and primary actions |
|---|---|---|
| D00 | Designer Home | Create, recent saved projects, templates and asset entry points. |
| D01 | Create New Design | Canvas size/type, blank/template choice. |
| D02 | Templates | Search, category filters, preview and use-template. |
| D03 | My Designs | Saved projects, rename/duplicate/delete/open. |
| D04 | Design Editor | Canvas, layers, text, image, shapes, crop, alignment, color, pages, zoom, undo/redo, autosave and recovery. |
| D05 | Asset Library | User-owned/authorized assets and search. |
| D06 | Upload Center | File picker, validation, progress and upload errors. |
| D07 | Brand Studio | Brand assets and reusable styles. |
| D08 | Export Center | Format/settings, preview, export progress and direct device download. |
| D09 | Shared Designs | Explicitly shared project access and revocation. |
| D10 | Designer Settings | Editor preferences, autosave and privacy controls. |

**Designer data lifecycle:** exported files download directly to the user's device and are not stored in Supabase; no server export history. Saved Projects are distinct from Export. Temporary editing data and associated assets/records/cache under NEXTGEN control expire no later than 48 hours after last activity and must be permanently purged. Reminder before expiry. Never retain expired temporary project backups/history.

### Account, settings, safety and administration
| Page ID | Page | Required screen content and primary actions |
|---|---|---|
| A-AUTH | Sign In / Registration | Email/password, eight-digit email OTP verification, clear errors and secure session establishment. |
| A-RECOVERY | Account Recovery | Verified recovery flow, rate limits, session/device revocation. |
| A-SESSIONS | Sessions & Devices | Authorized device list, last activity metadata, revoke device/session. |
| A-SECURITY | Security Settings | MFA, recovery options, security events and safe guidance. |
| A-PRIVACY | Privacy Settings | Profile/content audiences, blocks, notification preview and consent. |
| A-LANGUAGE | Language | Canonical language selection and persistent preference. |
| A-REGION | Region & Date/Time | Country/region, locale, timezone, date/number formats. |
| A-ACCESSIBILITY | Accessibility | Text scaling, contrast, reduced motion, keyboard and screen-reader support. |
| A-OWNER | Owner Panel | Separate secure governance workspace; full Owner authority. |
| A-SUPERADMIN | Super Admin | Only Owner-granted permissions. |
| A-ADMIN | Admin | Narrow assigned administrative scope. |
| A-MODERATOR | Moderator Workspace | Scoped moderation workspace only; no broad admin or private message access. |
| A-REPORTS | Reports | Report queues, evidence access only when authorized, moderation decision and audit trail. |
| A-AUDIT | Audit Events | Metadata-only actor/action/target/time/result; no passwords, tokens, private keys, message bodies or private media. |

**Role model:** Owner; Super Admin with Owner-assigned permissions; Admin with explicitly assigned permissions; Moderator with scoped moderation permissions; Normal User with own/authorized resources. Enforce server-side. Hiding a button is not authorization.

## 4. Every-page design deliverable template

Create one design file/frame per page ID, not one collage standing in for all pages. Each page package must contain:

1. Desktop, tablet and mobile layout.
2. Header/navigation and content hierarchy.
3. Component inventory with labels and dimensions/tokens.
4. Primary and secondary actions with click/tap outcomes.
5. Modal, drawer, menu, form and confirmation designs.
6. Loading, empty, populated, error, offline, denied and success states.
7. Field validation and destructive-action confirmation.
8. Keyboard/focus/screen-reader behavior.
9. Permission visibility and server enforcement note.
10. Linked data entity/API contract and acceptance test IDs.

Name assets `<PAGE-ID>__mobile`, `<PAGE-ID>__tablet`, `<PAGE-ID>__desktop`. Keep design tokens in one shared library. The existing Home/Feed image is an initial visual direction only; it is not final approval and does not replace the page-by-page package.

## 5. Data, API and authorization contract

- Supabase is the source of truth. Client storage is limited to transient UI state and approved cache.
- Every domain has a clear owning service/table boundary. A module must not directly mutate another module's tables; use documented service/API/RPC contracts.
- All writes validate identity, resource ownership, audience, role, action and scope on the server.
- Use foreign keys, unique constraints, check constraints, transactions and server timestamps where appropriate.
- Use cursor pagination for feeds and long lists. Use idempotency keys for retryable create/send/payment/notification actions.
- API contract per operation: version, method/path or RPC name, auth, permission, request schema, response schema, error codes, rate limit, idempotency, audit requirement and retry semantics.
- Realtime contract per event: event ID, aggregate/resource ID, actor, sequence/version, timestamp, authorized recipients, payload minimization, dedupe and reconnect/backfill behavior.
- Private message content must not enter global search, analytics, notification previews, admin audit logs or Education AI context.
- Media must use private access-controlled storage, validated content type/size, upload-intent lifecycle, signed/authorized reads and deletion propagation.
- Expiry/deletion must be server-authoritative and cover dependent media, caches, search records and derived references.

## 6. Database/RLS verification requirements

The read-only catalog audit documented 39 public and 8 private tables, all with RLS enabled; it also found private-schema tables with zero table policies and `public.user_block_cooldowns` with zero policies. This is not a certification of safety.

Before implementation acceptance:
1. Export schema, columns, PK/FK/unique/check constraints, indexes, triggers and functions.
2. For every table, record intended access matrix and actual policies.
3. Inspect schema USAGE, table privileges, function EXECUTE grants, SECURITY DEFINER ownership and fixed search_path.
4. Verify Storage bucket/object policies and public/private status.
5. Test as anonymous, normal user A, normal user B, moderator, admin, super admin and Owner.
6. Include negative tests: cross-user reads/writes, guessed IDs, revoked device, blocked users, expired media and stale signed links.
7. Verify private-schema access only through intended privileged server/RPC boundaries.
8. Never “fix” RLS by making a table broadly accessible. No live changes without separate explicit approval.

Known physical gaps from Document 18 must remain visible: dedicated story/archive/highlight, albums/media grants, group/channel/call persistence, full Education taxonomy/AI separation, Designer temporary-asset lifecycle, localization registry and permission-aware search were not evidenced in the inspected inventory. Do not claim they exist until migrations/functions/storage or external service evidence proves them.

## 7. Owner-locked policy acceptance matrix

| Policy | Required enforcement |
|---|---|
| Create Post from Home only | No Profile Add-menu create-post entry. |
| Stories created from Home only | Separate Stories area; 24-hour visibility is a proposed default unless Owner policy supersedes it. |
| Posts on own Profile > My Content | All Posts, Photos/Albums and published video content. |
| Messages AI disabled | No message AI processing/features. |
| Calling first release | One-to-one and group voice/video; prove signaling, permissions, encryption and capacity. |
| Email OTP | Eight digits. |
| More Menu | No Dashboard or Subscription Management. |
| Developer/Tools systems | Excluded from product scope. |
| Designer temporary data | Hard maximum 48 hours after last activity; purge NEXTGEN-controlled copies. |
| Designer exports | Direct device download; no Supabase storage or export history. |
| Admin privacy | No private message content access by admin/moderator. |
| Message limits/windows | Enforce the exact values listed in Section 3 on server and UI. |

Where a prior Owner decision and a proposed default differ, the Owner decision wins. Any unresolved legal retention requirement must be flagged for Owner/legal review; developers must not invent a retention period.

## 8. Build sequence for the developer

**Phase 0 — Discovery (no feature changes):** map current routes, components, migrations, tables, RLS, functions, Storage, Realtime, tests and deployment config. Produce evidence links and classify each item as existing, partial, missing, conflicting or unverified.

**Phase 1 — Foundation:** design tokens, canonical route registry, identity/session, server authorization, error/telemetry conventions and shared component library.

**Phase 2 — Core Social:** profile, Home/feed, create post, post detail, photos/albums, stories, friends/connections, block/report and permission-aware search.

**Phase 3 — Messaging & Calling:** direct messaging, groups/channels, device sync, E2EE design review, call signaling/media encryption, reconnect and abuse controls. Do not enable AI messaging.

**Phase 4 — Notifications:** event-driven, deduplicated notifications and five canonical routes/preferences.

**Phase 5 — Education:** all education categories, learning pages, progress and separately permissioned Education AI.

**Phase 6 — Designer:** D00–D10, saved project lifecycle, temporary 48-hour cleanup and direct-device export.

**Phase 7 — Account/Admin/Localization:** auth, eight-digit OTP, sessions, roles, scoped moderation, privacy, accessibility and verified locale registry.

**Phase 8 — Hardening & release:** security, load, recovery, deletion, accessibility, regression and release acceptance. Deploy only under the Owner's release authorization.

Each phase must produce: implementation PR, migration/API notes, UI references, automated tests, manual test evidence, security review and rollback plan.

## 9. Definition of Done — no exceptions

A page/module is complete only when:
- Canonical page ID, route and navigation are registered.
- Approved design references exist for mobile/tablet/desktop and all relevant states.
- All controls have behavior and acceptance criteria.
- API, database, realtime and media dependencies are documented and mapped.
- RLS/authorization positive and negative tests pass.
- Accessibility and responsive tests pass.
- Loading/error/empty/offline/retry states work.
- Data expiry/deletion and recovery are tested.
- Unit, integration, E2E and regression tests pass with recorded logs.
- Monitoring, incident response and rollback are documented.
- Owner-locked policies are checked by automated tests where feasible.

## 10. Final handoff checklist

The developer must deliver:
- [ ] Current-state discovery report with file paths and migration identifiers.
- [ ] Canonical route registry mapped to actual router definitions.
- [ ] Database catalog and per-table RLS/privilege matrix.
- [ ] API and Realtime event catalog.
- [ ] Role × resource × action × scope matrix.
- [ ] Page-by-page design package linked to every Page ID.
- [ ] Data lifecycle and deletion proof.
- [ ] Security and accessibility test evidence.
- [ ] CI build, unit, integration and E2E logs.
- [ ] Deployment plan, environment checklist, rollback and monitoring.
- [ ] Owner review of unresolved policy/legal decisions.

## 11. Current truth and boundaries

- Documents 00–18 and this guide are documentation artifacts on the documentation branch, not a claim that the application has been implemented.
- The live catalog audit was read-only. RLS being enabled does not mean policies are correct.
- Route/API/Realtime mapping, full per-page visual design package, full permission testing and final acceptance still require evidence.
- No merge to main, live schema/data/auth/storage changes or production deployment is authorized by this document.
- Do not describe NEXTGEN as production-ready until every Definition of Done and final Owner acceptance gate passes.

**Developer instruction:** Start with Phase 0. Do not guess, silently change Owner policy, build excluded systems, or treat a documentation statement as proof of runtime implementation.
