# 01 — Global Product & Module Architecture

## 1. Product architecture

NEXTGEN is a modular platform with shared identity, access control, data, notification, search, localization, security, and observability services. Product modules own their domain data and workflows. Cross-module access occurs only through versioned APIs or documented events; modules must not write directly into another module's private tables.

## 2. Approved module scope

| Area | Scope |
|---|---|
| Social | Home, Feed, Profile, Posts, Photos, Albums, Stories, Friends & Connections |
| Communication | Messages, Groups/Channels within Messages, One-to-one and Group Voice/Video Calling |
| Notifications | Central Notification & Activity Center |
| Education | School, College, Polytechnic, University, Skills, Online Courses; dedicated NEXTGEN Education AI |
| Designer | D00–D10 design workspace and project lifecycle |
| Administration | Separate Owner, Super Admin, Admin and Moderator workspaces with scoped permissions |
| Shared services | Identity, access, storage, search, localization, security, monitoring, recovery |

Explicit exclusions: Developer System and Tools System are removed from the current scope. Dashboard and Subscription Management are not in the general More Menu. Do not add Groups as a separate top-level social module; Groups/Channels belong to Messages as already scoped. Reels, Marketplace, Pages, Events and Challenges remain unapproved/deferred. AI & Smart Messaging is disabled.

## 3. Platform layering

1. **Experience layer:** responsive pages, navigation, forms, media viewers and interaction states.
2. **Domain layer:** module business rules and ownership.
3. **Application/API layer:** authentication, authorization, validation, transactions and idempotency.
4. **Data layer:** Supabase/Postgres as system of record, private object storage, indexes and queues.
5. **Shared operations:** background jobs, notifications, audit, monitoring, backups and recovery.

Client local storage is limited to temporary UI state and explicitly approved local cache; it is not the authoritative store for business data.

## 4. Domain boundaries

- Identity owns account identity and authentication references.
- Profile owns profile fields and field-level visibility.
- Social Content owns posts, albums, stories, comments, reactions and shares.
- Connections owns friend/follow relationships and requests.
- Messaging owns conversations, messages, group/channel membership and delivery state.
- Calling is a capability within Messages, not a separate module.
- Notifications owns notification events, preferences and delivery state.
- Education owns learning records, courses, classes and Education AI context.
- Designer owns saved design projects and editing assets subject to its special retention policy.
- Access Control owns roles, grants and administrative scope.
- Safety owns blocks, reports and moderation workflow metadata.

## 5. Global invariants

- Server-side authorization is authoritative; UI hiding is not security.
- Deny by default when identity, relationship or permission cannot be established.
- Every write has an authenticated actor and server timestamp.
- Retention and deletion rules apply across primary data, media, cache, search, events and backup lifecycle.
- User-generated content is not automatically translated.
- Private content is never exposed through search, previews, notifications, media URLs or realtime payloads to an unauthorized viewer.
- No AI processing of Messages in the current release.
- No feature is called implemented solely because it appears in an architecture document.

## 6. Platform-wide state contract

Every module must support Loading, Empty, Offline, Error, Retry, Permission Denied, Rate Limited, Deleted, Expired, Conflict, Partial Success and Maintenance states. State labels and recovery actions must be consistent.

## 7. Source reconciliation

The Profile Master Blueprint is retained as a module-level baseline. This document is the platform-wide architecture layer. Where older wording conflicts with explicit later Owner decisions, the later Owner decision register wins. The route and module ownership rules in this package are canonical for new handoff work.

## 8. Pending evidence

Before implementation, developers must map these logical boundaries to actual repository files, Supabase tables, policies, storage buckets, functions, routes and deployed behavior. This document does not assert that any such mapping has been implemented or verified.
