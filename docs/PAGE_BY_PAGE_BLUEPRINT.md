# NEXTGEN Page-by-Page Blueprint

**Baseline:** repository main route inventory reviewed 2026-12-29; approved target scope reconciled with Owner decisions on 2026-12-29.  
**Purpose:** distinguish current route shells from approved target behavior. A route existing in Git is not proof its workflow is complete.

## A. Global shell and navigation

| Page / route | Main purpose | Entry points / exits | State and completion notes |
|---|---|---|---|
| Home — / | Social home feed and the only feed-post composer | Global Home; links to Profile, Friends, Features, Messaging, More, Notifications | Post composer is present; verify auth gating, post/photo limits, audience visibility, realtime feed and My Content consistency. Stories remain a separate Home-created surface. |
| Profile — /profile/ | Own profile and My Content | Global Profile; Personal Details; Friends | Profile metadata form and social links exist. Published posts/photos must render under My Content; the current main markup still contains placeholder copy for posts/photos. |
| Personal Details — /profile/personal-details.html | Edit display identity details | Profile → Personal Details | Separate from interests/background/bio fields. Display name is editable; username is system-assigned and read-only, not user-editable. |
| Friends — /friends/ | Requests, friends, followers, following, blocked users and discovery | Global Friends; Friend Requests; Profile social links | Tabs/search/refresh/load-more controls exist. Verify all dynamic accept/reject/cancel/unfriend/follow/unfollow/block/unblock actions with multiple accounts. After unblocking a user, the same blocker cannot re-block that same target for 16 hours; enforce in DB/backend. |
| Features — /features/ | Approved primary workspace catalogue | Global Features | Target: show only approved active workspaces (AI, Business, Education and Design; Community only when its separately approved rollout permits). Tools and Developer are excluded. Main still advertises legacy entries; navigation correction is a release blocker. |
| Messaging — /messaging/ | Direct text conversations | Global Messaging; user search; conversation list | Current main is one-to-one text messaging. AI & Smart Messaging is disabled. Group messaging and media transfer remain separately staged work, not presumed live. |
| More — /more/ | Secondary account, support, security and notification destinations | Global More | Target: secondary account/support/security/notification destinations only. Exclude Dashboard, Subscription Management, Admin and Owner destinations. Main still contains the first two; navigation correction is a release blocker. |
| Search — /search/ | Search available NEXTGEN pages/features | Search entry point | Verify search index only includes approved active routes; no hidden Admin, Tools or Developer entries. |

## B. Product workspaces

| Page / route | Page blueprint | Main data / services | Status boundary |
|---|---|---|---|
| NEXTGEN AI — /ai/chat.html | New chat, recent conversations, prompt suggestions, composer, send, delete current conversation, account link | Supabase Auth, ai_conversations, ai_messages, nextgen-ai-chat Edge Function, per-user request limits | Chat persistence and Edge Function exist. Verify live provider secret, real response, quota behavior, timeout/error/retry and full E2E before calling complete. AI Writing/Learning/Developer/Business/Image sidebar items are preview links in current main, not separate working systems. |
| Business — /business/ | Workspace selector; overview; store/service profile; products/stock; customers; orders; team; invoices; reports | Private business workspaces/memberships; public business tables; guarded RPCs | Cloud-backed core exists. Complete browser workflows, second-account tenant isolation, membership revocation, concurrent stock/order tests and all dynamic action states. |
| Education — /education/ | Catalogue and learning for School, College, Polytechnic, University, Skills and Online Courses; My Learning; official video classes; dedicated Education AI | education_classes, education_enrollments, education_lesson_progress, education_quiz_attempts; official-channel catalogue and planned AI video lookup | Current main has a single-page course preview with sample catalogue and cloud progress. NEXTGEN Education AI is a dedicated Education capability, not a general AI sidebar or tutor; its approved scope is question generation and practice-test/exam administration. Dedicated 14-page Education routes are staged in PR #42, not main. Full assignments/exams/grading/results/certificates/teacher/institution/planner/library workflows are not complete. |
| Design — /design/ | Canvas presets; add/edit/move/delete elements; project save/open; export PNG/JPG/PDF | design_projects and Supabase Auth; temporary project/asset retention rules | Editor shell and project save/export controls exist. Verify cloud save/update/delete and mobile/export fidelity. Apply 48-hour inactivity purge to temporary projects/assets; exports download directly to device and are not stored in Supabase. |
| Community — /community/ | Feed filters, post composer, search, comments, reactions and reports | community_posts, community_comments, community_reactions, community_reports | Current main has a Supabase-backed page. Availability/navigation is subject to the separate Community disable decision and rollout PR; do not assume PR changes are live. |
| Tools — /tools/ | Legacy utility catalogue | Browser-local utilities | Out of approved active scope. Do not add new tools or advertise it as a current module. |
| Developer — /developer/ | Legacy coding/JSON/API learning workspace | developer_snippets; isolated iframe preview | Out of approved active scope. Do not add new developer features or expose it in Features. |

## C. Ordinary User Panel

| Page / route | Page blueprint | Primary controls / data | Status boundary |
|---|---|---|---|
| Account landing — /account/ | Signed-in overview, plan summary, recent activity and account links | Auth session; profile; user_subscriptions; account_activity | Ordinary account landing page, not a general More-menu Dashboard destination. It must contain no Admin Panel, Owner Panel, Super Admin, Admin or Moderator UI or links. |
| Auth — /account/auth.html | Register, sign in, forgot password, email OTP verification, recovery OTP, new password and MFA challenge | Supabase Auth; account activity | UI and Auth integration exist. Verify actual email delivery, fresh-account signup, recovery, OTP expiry/replay, and MFA challenge in real accounts. Email OTP policy remains 8 digits. |
| Profile — /account/profile.html | Edit permitted display name, email display, phone and bio; show system-assigned username read-only | user_profiles | Verify field-level grants, username immutability, validation and save feedback. |
| Security — /account/security.html | Change password, enroll/verify/remove TOTP, global sign-out | Supabase Auth MFA/session APIs | Controls exist. TOTP enrollment/removal and session invalidation need real account tests. Do not confuse TOTP digit length with email OTP length. |
| Privacy — /account/privacy.html | Profile discoverability and personalization preferences | user_privacy_preferences | Defaults are opt-out. Verify that every consumer actually enforces these preferences before enabling dependent features. |
| Notifications — /account/notifications.html | Notification preferences, inbox, refresh and mark all read | user_notification_preferences, user_notifications, Realtime | Preferences and inbox schema exist. Verify event producers, unread counts, realtime, delivery and per-user isolation. |
| Workspace — /account/workspace.html | Personal tasks/notes and workspace items | user_workspace_items | Verify CRUD, ownership, empty/error states and persistence. |
| Activity — /account/activity.html | Account activity history | account_activity | Verify only own activity is readable and events avoid secrets. |
| Data & Account — /account/data.html | Export account data; submit/cancel account deactivation/deletion requests; view request status | user_profiles, account_activity, user_workspace_items, preferences, user_account_requests | Export and request submission exist. Verify full export coverage, deletion lifecycle, identity re-check and permanent deletion policy before claiming complete. |
| Subscription — /account/subscription.html | View plan, active subscription and payment review status | user_subscriptions, payment_requests, payment_plans | Read-only account summary; payment approval is not a User Panel action. |
| Settings — /account/settings.html | Ordinary preferences and account settings | Auth/profile/preferences | Verify every visible setting persists and has an explicit behavior. |
| Help — /account/help.html | Help content and support contact | Static content/contact | Verify contact details and that no nonfunctional ticket form is represented as live. |

## D. Payment routes

| Page / route | Page blueprint | Main controls | Status boundary |
|---|---|---|---|
| Payment plans — /payments/ | Read active plans, choose term and continue to provider selection/instructions | Plan cards, payment history | Manual review flow. Never describe a submitted TrxID as automatic verification or immediate activation. |
| Provider selection — /payments/checkout.html | Choose bKash, Nagad or Rocket | Provider links | Must carry the selected plan/amount safely and avoid arbitrary client-set prices. |
| Payment instructions — /payments/instructions.html | Show receiver details, copy number, enter transaction reference and submit request | Copy, transaction reference, submit | Verify receiver data, server-side price guard, duplicate/rate guards, safe error handling and Owner review path. |
| Payment state | Pending/reviewed/approved/rejected and subscription lifecycle | Authenticated RPCs and DB state | No official provider settlement API is documented as connected. Manual verification remains the truthful status. |

## E. Shared and auxiliary pages

| Route | Purpose | Required behavior |
|---|---|---|
| /workspace/ | Legacy alias only; redirect to `/account/workspace.html` if retained for compatibility | Do not create a second workspace page or separate data source. Canonical Tasks & Notes workspace is `/account/workspace.html`. |
| /account/notifications.html | Also serves global notification destination | Same signed-in inbox; no duplicate notification source. |
| /features/ | Approved workspace directory | Hide excluded legacy modules and all admin destinations. |
| /more/ | Secondary destinations | Do not list Dashboard, Subscription Management or Admin/Owner links. |
| /owner-android/ | Separate Android artifact in repository | Not part of ordinary User Panel navigation; no changes in this architecture documentation task. |

## F. Education target subroutes (staged, not in current main)

PR #42 describes dedicated route shells. Treat these as target pages only until that PR is reviewed, merged and validated:

- /education/courses/
- /education/course-details/
- /education/classes/
- /education/assignments/
- /education/exams/
- /education/results/
- /education/certificates/
- /education/ai/
- /education/student/
- /education/teacher/
- /education/institutions/
- /education/planner/
- /education/library/
- /education/notifications/

Each page needs its own data contract, forms, authorization/RLS, loading/empty/error states, accessibility and end-to-end tests. A route shell alone is not workflow completion.

## G. Approved navigation and scope invariants

- Global navigation: Home, Profile, Friends, Friend Requests, Features, Messaging, More and Notifications.
- Features: AI, Business, Education and Design; Community only according to its separately approved availability decision. Do not expose Tools or Developer.
- More: account/support/security/notification destinations only. Do not include Dashboard, Subscription Management, Admin or Owner destinations.
- Dashboard and Subscription Management may not be reintroduced into More through a route alias, card, search result or mobile menu.
- Feed posts (text/photo/video) are created only from Home and appear on the author's Profile under My Content; Photos is a filtered view. Stories are created from Home but remain separate from My Content.
- Admin/Owner/Super Admin/Admin/Moderator interfaces and routes are deferred; no such surface belongs in the ordinary User Panel.
- Messaging AI & Smart Messaging remains disabled for this release.
- Design temporary project data and associated assets are purged within 48 hours after last activity if not exported; exported deliverables download directly to the user's device and are not stored in Supabase.

## H. Global acceptance criteria for every page

- Works at narrow mobile, tablet and desktop widths.
- Has a single clear page purpose and predictable back/navigation path.
- All controls are keyboard-operable and labelled.
- Every action reports success/failure honestly.
- No hidden admin/owner surface or unauthorized route.
- Authenticated data is protected by database authorization, not only client-side filtering.
- No placeholder/demo content is presented as real user data.
- Tests include signed-out, ordinary signed-in, second-user and denied-access cases where relevant.
