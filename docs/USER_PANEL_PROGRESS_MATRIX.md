# NEXTGEN User Panel — Progress & Completion Matrix
Updated: 2026-12-30
Branch: `build/new-user-panel-from-architecture`
Base commit reviewed: `5e4dd63e423208dbb1223fcf1c0149e7c843c402`

## Measurement rules
- Percentages are **implementation estimates**, not test pass rates or production-readiness scores.
- A page is not 100% merely because its route or UI exists. The percentage considers the approved user-facing actions, data flow, permission/privacy behavior, states, and known backend dependencies.
- No feature is marked 100% while known required actions remain missing or unverified.
- Tests/CI were not run during the build-first phase, as requested. These percentages must be revisited after feature implementation and owner-led one-by-one testing.
- Items explicitly excluded or deferred by the Owner are not counted as unfinished User Panel work.

## Progress by area

| Area | Implemented | Remaining | Current implementation |
|---|---:|---:|---|
| Shared User Panel shell and navigation | 70% | 30% | Header, primary nav and account menu exist across many routes; consistent shell, breadcrumbs, responsive states and notification badge integration need completion. |
| Home feed | 65% | 35% | Text posts, audience selection, feed loading, pagination, likes, comments, own-post edit/delete and share link exist; media upload, replies, report flow and stronger retry/draft states remain. |
| My Profile | 45% | 55% | Basic profile read/save and minimal public member profile exist; profile tabs, avatar/cover, field-level privacy and richer visitor actions remain. |
| Friends | 75% | 25% | Requests, Find People, Friends, Followers, Following, Blocked, follow/unfollow, message entry and backend cooldown handling exist; remaining action/state and error-path review required. |
| Messaging | 55% | 45% | Inbox, conversation open, message send, realtime inserts and read markers exist; older-message pagination, failed-send retry, conversation search and complete block/report states remain. |
| Notifications | 55% | 45% | Notification list, mark-read, mark-all-read and pagination exist; destination routing, category filters, target-deleted states and shared header unread count remain. |
| Global Search | 40% | 60% | People and Posts search exist; other approved scopes and complete result actions/privacy review remain. |
| Features directory | 90% | 10% | Education, Business, Design and Community entries exist; availability/access presentation and route/action review remain. |
| More menu | 80% | 20% | Account and support destinations exist; full grouping, destination audit and responsive/error states remain. |
| Account Settings | 75% | 25% | Verified profile/notification preferences are connected; broader account preferences and full save/error-state review remain. |
| Security | 35% | 65% | Password recovery request and authenticator-factor status display exist; full MFA enrollment/verification and active-session management remain. |
| Privacy | 30% | 70% | Discoverability and product-personalization preferences exist; post audience/profile-field controls require approved backend enforcement and privacy APIs. |
| Activity | 60% | 40% | Own account activity records load; filtering, pagination, source navigation and supported removal actions remain. |
| Subscription & payment | 50% | 50% | Plans/subscription display and payment-instructions route exist; trusted receiver configuration and verified payment workflow are blocked pending an authoritative receiver source and trusted verification. |
| Business workspace | 65% | 35% | Workspace, overview, store profile, products, inventory, orders, customers, services, team, reports and order-record invoice previews exist; dedicated issued invoices, service editing and full workflows remain. |
| Community | 60% | 40% | Feed, Topics & Q&A, Discover and My Activity use available community data; Groups/memberships and group discovery are blocked by absent verified tables. |
| Education | 30% | 70% | Published class resources, learner enrollment and results history exist; track-specific content, Education AI question generation and real test creation are blocked by missing approved schema/endpoints. |
| Designer | 35% | 65% | Local SVG editor, starter templates, local asset preview and direct device export exist; project persistence, asset management and export history depend on the required 48-hour cleanup mechanism. |
| Authentication | 75% | 25% | Sign-in/session handling and protected route redirects exist; recovery/MFA/session lifecycle and end-to-end review remain. |

## Explicitly excluded or deferred — not counted as incomplete
- Admin Panel and all Admin/Owner/Super Admin/Moderator interfaces and routes: deferred and separate from the User Panel.
- Developer and Tools modules: removed from the approved scope.
- General AI & Smart Messaging: disabled for this release.
- Education AI tutoring, lesson explanation, solving mathematics or explaining exam answers: excluded. Education AI is restricted to question generation and practice-test/exam creation/administration, with session-only context.
- Community voice/video: deferred.
- Owner Panel Android APK: separate and deferred.

## Hard blockers requiring backend capability or Owner authorization
1. Education track taxonomy, question-generation endpoint and assessment/test definition schema.
2. Community group and membership tables with appropriate RLS/policies.
3. Designer 48-hour automatic deletion job covering project records, related assets and caches.
4. Dedicated business invoice header/line-item schema and authorized issue workflow.
5. Trusted subscription receiver-number source and verified payment confirmation workflow. Never use an unverified number or treat TxID as proof.
6. Full MFA/session management requires supported Supabase Auth flows and careful verification; no database or auth configuration changes have been made.

## Release status
- Branch remains isolated: `build/new-user-panel-from-architecture`.
- PR #45 remains unmerged.
- No production deployment.
- No Supabase schema/settings changes.
- No legacy/old code intentionally modified.
- No Admin/Owner work added.
- No tests/CI run during this build-first phase.

## Next implementation order
1. Finish the unblocked User Panel page/action flows: Home, Profile, Messaging, Notifications and Search.
2. Finish Business and Community features that can be completed safely with verified existing schema.
3. Complete Education and Designer only where the approved backend capability exists; keep blocked actions clearly unavailable until then.
4. Complete Security, Privacy, Activity and Subscription only after their required authoritative backend flows are verified.
5. After feature work is complete, test each flow with the Owner one by one and update percentages from observed results.
