# NEXTGEN — Page-by-Page Architecture Blueprint
**Status:** Detailed design specification; implementation status must be tracked separately.
**Branch:** design/unified-social-platform-refresh
**Companion:** PRODUCT_ARCHITECTURE_HANDOFF.md
**Rule:** Every route is reviewed as an individual page. A module landing page is not a substitute for its required dedicated subpages.

## How to read this document
For each page: purpose → recommended layout → page sections → actions and destinations → data/permission expectations → states and handoff notes. Where the current route already exists, its current presence is noted only as a starting point; this is not a claim that all behavior is complete.

## A. Shared shell rules (apply to every signed-in user page)
- Header row: NEXTGEN logo/brand; global search entry; Messages; Notifications with unread count; account menu.
- Primary navigation below header: Home, Profile, Friends, Features, More. It stays at the top on desktop and mobile. Never move it to a bottom bar.
- Main content: consistent max-width and spacing. Desktop may use contextual sidebars; mobile becomes one column with collapsible page navigation.
- Use the same button hierarchy: one primary action per page, secondary actions nearby, destructive actions in overflow menus and confirmation dialogs.
- Every list has loading, empty, error, and populated states. Every form has validation, pending, success and failure states.
- Page title and breadcrumb identify where the user is. Back navigation returns to the correct parent page, not always Home.
- All pages use the approved light sky-blue/premium blue direction with readable dark text. Do not mix legacy dark teal page skins into the signed-in user experience.
- Do not duplicate independent header/nav markup when a shared component can safely serve the route.
- Search, links, profile details, counters, previews and realtime payloads must apply the same privacy rules as the source page.

## B. Social platform pages

### 1. Home — `/` / `index.html`
**Purpose:** Main social landing page and personal feed.
**Recommended layout:** Top shared header/nav; desktop left shortcut rail, central feed, right discovery/context rail; mobile central single column.
**Sections in order:**
1. Feed heading and supported feed scope/filter.
2. Post composer.
3. Feed list.
4. Load-more/pagination.
5. Optional right-side discovery modules backed by real data.
**Composer controls:** text area; audience selector (Public/Friends/Only Me); media picker; preview/remove media; Post.
**Post card:** author/avatar/time/audience; text/media; Like; Comment; Share; comment preview; overflow menu.
**Action behavior:** Like toggles once per user; Comment opens thread; Reply attaches to selected comment; Share opens share dialog; Edit/Delete only for owner; Report for other users.
**Recommended additional placement:** Saved posts should live under Profile or More only if saved-post feature is approved; do not clutter the composer.
**Data/privacy:** Feed and all related counts, comments, media, shares and realtime events must enforce audience at database/RLS level. Only Me content never leaks into public search, public URLs, previews or counters.
**Empty/error:** First-time user sees a friendly prompt to create a post/find people; feed failure shows retry without losing a draft.
**Handoff:** Preserve composer draft on recoverable error; prevent duplicate publish; show audience clearly before submission.

### 2. Profile — `/profile/`
**Purpose:** The signed-in user's profile management and public-facing identity.
**Recommended layout:** Profile header (avatar, name, bio, friend/follow state); profile action row; tabs.
**Tabs:** Overview, Posts, Photos, About, Friends.
**Owner actions:** Edit Profile; change avatar/cover if supported; manage privacy.
**Visitor actions:** Add/Cancel Friend, Accept Request, Follow/Unfollow, Message, Report/Block depending on relationship state.
**Data/privacy:** Each profile field and tab respects field-level visibility and relationship rules. A visitor cannot see private posts/photos/friends via direct route.
**Important architecture note:** The current profile route is a “My Profile” management surface. Define the public profile route pattern separately (e.g. `/profile/:username` or an approved equivalent) so viewing another member is not confused with editing one's own profile.
**States:** signed-out; profile loading; no optional bio/avatar; save pending/success/failure; restricted profile.
**Handoff:** Separate view mode and edit mode; never allow a visitor to edit another person's profile.

### 3. Friends — `/friends/`
**Purpose:** Manage the social graph.
**Recommended layout:** Page header + tabs + search/filter + results list.
**Tabs:** Friends, Friend Requests, Sent Requests, Find People, Followers, Following, Blocked Accounts.
**Friend row/card:** avatar/name/mutual context where allowed; relationship status; context-specific actions.
**Actions:** Accept/Decline incoming; Cancel sent; Add Friend; Follow/Unfollow; Remove Friend; Message; Block/Unblock; Report.
**Rules:** Prevent duplicate pending requests. Unblock does not auto-restore friendship. After unblocking someone, same user cannot block that same person again for 16 hours; backend/database enforces cooldown. Block restrictions apply consistently across messaging, feed, profile discovery and notifications.
**States:** no friends; no incoming requests; no results; loading; blocked list empty; cooldown notice.
**Handoff:** Keep Friend Requests as a contextual tab, not a separate primary nav item. Counts must be real database counts.

### 4. Messaging — `/messaging/`
**Purpose:** Private one-to-one messaging.
**Recommended desktop layout:** Two-pane workspace: left inbox/search; right selected conversation. Mobile: inbox list then conversation detail route/view.
**Inbox row:** participant avatar/name; last message preview only if allowed; timestamp; unread badge.
**Conversation view:** participant header; history; date separators; composer; send.
**Actions:** search people; open/reuse conversation; send text; retry failed send; load older messages; mark read; block/report from contextual menu.
**Privacy:** Only conversation members may list/read/send. Third-party account cannot access the conversation by guessing an ID. Search must not expose private contact data. Block policy is enforced server-side.
**Deferred:** group voice/video calling stays disabled until separate security/performance verification and explicit authorization.
**States:** signed out; empty inbox; no conversation selected; sending; send failure/retry; offline/reconnecting; blocked/restricted.
**Handoff:** stable message ordering, pagination, realtime reconnect and scroll anchoring.

### 5. Search — `/search/`
**Purpose:** Global discovery, not a replacement for the Friends “Find People” tab.
**Recommended layout:** Search input at top; scoped result tabs; filters below tabs; results list.
**Result scopes:** People, Posts, Community/Groups, Business/Stores, Education/Courses, Tools/Features.
**Actions:** open result; follow/add friend where allowed; open post; open store/course.
**Rules:** Apply post audience, profile privacy, block, group membership, business tenant and role filters before returning results.
**States:** no query; loading; no results; invalid/too-short query; partial service failure.
**Handoff:** Do not show hidden post snippets, private profile fields or private business records in search results.

### 6. Notifications — `/account/notifications.html`
**Purpose:** One inbox for social and platform events.
**Layout:** Page title; filter tabs; notification list; unread state; pagination.
**Categories:** friend requests; likes; comments/replies; shares; follows; messages (metadata only); account/security; platform notices.
**Actions:** Open destination; mark read; mark all read; optional delete/dismiss if supported.
**Rules:** Recheck permission when opening a notification. A notification cannot become a side channel for private content.
**States:** no notifications; unread-only empty; loading; failed; target deleted or access revoked.
**Handoff:** Header badge and page list use the same authoritative unread count.

## C. Navigation and account pages

### 7. Features — `/features/`
**Purpose:** Directory of all major product workspaces.
**Layout:** Short introduction; grouped module directory; each module card has one-line purpose and Open action.
**Groups:** Create & Communicate (AI, Community); Learn (Education, Developer Learning); Work & Create (Business, Tools, Design, Developer Workspace).
**Actions:** Open dedicated module landing page; never run the module inside a card.
**Handoff:** Cards show availability/access state accurately; no fake usage metrics or decorative “live” labels.

### 8. More — `/more/`
**Purpose:** Secondary destinations that do not belong in primary navigation.
**Recommended sections:** Account & Dashboard; Settings; Security; Privacy; Notifications; Subscription Management; Help & Support; Legal/About; Activity.
**Avoid:** Duplicating AI/Community as generic help if dedicated routes already exist; do not use More as a catch-all for full module functionality.
**Actions:** Open a dedicated page for each destination. Keep account switching only if multi-account support is a real approved feature.
**Handoff:** Use grouped links, not a dense wall of cards. Keep Admin/Owner tools out of this user-facing page.

### 9. Account Dashboard — `/account/`
**Purpose:** Personal account hub, distinct from Home Feed.
**Layout:** Account summary; profile/security status; personal shortcuts; account activity overview; subscription summary.
**Sections:** My Profile; Security; Privacy; Notifications; Subscription; Activity; Help.
**Actions:** Manage account; open settings; review subscription; sign out.
**Rules:** No admin controls. Show only the signed-in user's own information.
**Handoff:** Do not duplicate full social feed or business dashboard here.

### 10. Account Settings — proposed dedicated route under `/account/settings/`
**Purpose:** Preferences and account configuration.
**Sections:** General/language; appearance/accessibility; account details; notification preferences; connected sessions where supported.
**Actions:** Edit; Save; Cancel; confirm sensitive email/account changes.
**States:** unsaved changes; save pending; validation; server failure.
**Handoff:** Group settings by user task; avoid mixing privacy/security with visual preferences.

### 11. Security — proposed dedicated route under `/account/security/`
**Purpose:** Protect sign-in and account sessions.
**Sections:** Password/recovery; MFA/authenticator; active sessions; recent security activity.
**Actions:** Change password; configure/verify MFA; revoke session; recovery.
**Rules:** Sensitive operations require fresh authentication where appropriate; secrets never shown after initial setup.
**Handoff:** Explain MFA/recovery state in plain language. No false “secure” badge without verified state.

### 12. Privacy — proposed dedicated route under `/account/privacy/`
**Purpose:** Control profile, feed, discovery and contact visibility.
**Sections:** Default post audience; profile visibility; friends list; discoverability; blocked accounts shortcut.
**Actions:** Change visibility; save; preview as another viewer only if safe and implemented.
**Rules:** Preferences must map to actual backend policy and RLS; UI toggles alone are insufficient.
**Handoff:** Explain what each setting changes and when it takes effect.

### 13. Activity — proposed dedicated route under `/account/activity/`
**Purpose:** User's own activity history.
**Sections:** Posts and comments; likes/reactions; follows/friend changes; security/account events where user-visible.
**Actions:** Open source item; remove own activity where supported; filter by date/type.
**Rules:** Do not expose another user's private activity. Retention and deletion policy must be defined.
**Handoff:** Use pagination and avoid indefinite unbounded history queries.

## D. Module workspaces — each needs its own landing page and child pages

### 14. NEXTGEN AI — `/ai/` and existing chat route
**Landing page:** choose Chat, AI Answers, or Research; explain the difference before entry.
**Chat:** conversational thread, composer, attachment only if supported, new chat/history.
**AI Answers:** direct answer-oriented output; separate result type and history metadata.
**Research:** source-led research workflow and source/result presentation; clearly distinguish sourced facts from model synthesis.
**Actions:** select mode; send; stop/cancel if supported; regenerate; copy; provide feedback; manage history.
**Rules:** server-side provider routing and secret management; usage/plan limits; safe attachment processing.
**Education AI is not a sub-mode of this AI workspace.**
**Handoff:** Each mode needs its own input/output contract; never silently switch modes.

### 15. Education Dashboard — `/education/`
**Purpose:** Entry point to all learning tracks and the learner's progress.
**Sections:** School; College; Polytechnic; University; Skills; Online Courses; Education AI; Practice Tests & Exams; Results; Owner-curated Video Classes.
**Actions:** open each dedicated page; continue enrolled course; view results.
**Important:** This dashboard is only a directory/overview. It must not be the only page for all education systems.

### 16. Education School — proposed dedicated page
**Sections:** class/grade selector; subjects; learning resources; practice activities; enrolled/assigned work where supported.
**Actions:** choose class; open subject; start allowed practice; track progress.
**Permissions:** learner; authorized teacher/content manager; Owner-curated official content.
**States:** no class selected; no subjects; no resources; unavailable course.
**Handoff:** Do not assume a national curriculum or publish unreviewed content; curriculum structure must be configurable.

### 17. Education College — proposed dedicated page
**Sections:** level/year; group/stream if applicable; subjects; resources; practice/exams.
**Actions:** choose level; open subject; join course where supported; attempt practice.
**Handoff:** Keep this page distinct from School and Polytechnic, with its own course taxonomy and permissions.

### 18. Education Polytechnic — proposed dedicated page
**Sections:** technology/department; semester; subject list; lab/practical resources; class/video links; practice tests.
**Actions:** choose department/semester; open subject; access resources; attempt practice.
**Handoff:** Use semester/technology hierarchy. Do not mix university semester taxonomies by default.

### 19. Education University — proposed dedicated page
**Sections:** institution/program; year/semester; departments/courses; resources; assessments.
**Actions:** select program; open course; enrol or access permitted material.
**Handoff:** Institution-specific structure must be data-driven; do not hardcode one university.

### 20. Education Skills — proposed dedicated page
**Sections:** skill categories; learning paths; project/practice activities; progress.
**Actions:** browse path; start/continue; submit project only if the course supports it.
**Handoff:** Define completion criteria for each skill path; avoid claiming certification unless credential issuance exists.

### 21. Online Courses — proposed dedicated page
**Sections:** course discovery; filters; course detail; instructor/owner; syllabus; enrolment; My Learning.
**Actions:** preview course; enrol; continue lesson; track completion.
**Handoff:** Separate public course catalogue from enrolled learner content and private course-management tools.

### 22. Education AI — proposed dedicated page
**Scope:** Generate new questions and create/administer practice tests or exams only.
**Must not:** tutor; explain lessons; solve/explain mathematics; explain exam questions or answers.
**May:** share a relevant educational video/link.
**Flow:** choose education type/topic/level; select question count/difficulty/type; generate question set; review; create practice test; configure time/attempt rules; publish/assign only where permitted; administer attempt.
**Persistence:** AI chat context is session-only and cleared on exit; do not store Education AI chat history in Supabase. Persist exam configuration and results only where required.
**Permissions:** learner can generate personal practice; only authorized educators/admin content roles can publish shared tests.
**Handoff:** Keep this feature separate from main NEXTGEN AI, with no cross-history or hidden tutoring mode.

### 23. Practice Tests & Exams — proposed dedicated page
**Sections:** available tests; filters; test detail/instructions; attempt screen; submit confirmation.
**Flow:** select test → read rules → start → answer questions → review unanswered items → submit → result.
**Permissions:** test owner/authorized educator configures; learner attempts; answer keys protected.
**Handoff:** Define timer authority, autosave, resume rules, attempt limits, randomization and result release policy before coding.

### 24. Results — proposed dedicated page
**Sections:** attempt history; score/status; date; subject/test; permitted review.
**Actions:** open result; filter; export only if approved.
**Rules:** never reveal protected answer keys or disallowed explanations. Education AI must not explain answers.
**Handoff:** distinguish pending, submitted, auto-graded and manually reviewed results.

### 25. Official Video Classes — within Education, with dedicated page/section
**Flow:** Owner enters YouTube URL → system validates/normalizes URL → safe preview/metadata → Owner confirms → publish to selected education category/course.
**Permissions:** Owner publishes official channel content; learners view external video.
**Rules:** no YouTube Data API key requirement; do not embed arbitrary unsafe HTML.
**Handoff:** preserve original video URL and attribution; show unavailable/private video state.

### 26. NEXTGEN Business — `/business/`
**Landing page:** explain business tools and open the user's own store workspace.
**Store workspace tabs:** Overview; Store Profile; Products; Inventory; Orders; Customers; Invoices; Services; Team & Access; Reports; Settings.
**Public storefront:** separate public catalogue page from private business management.
**Actions:** add/edit/archive product; adjust stock; create/update order; manage customer; issue invoice; invite staff if enabled.
**Permissions:** owner controls store; Moderator only accesses their own assigned business tenant and granted actions; no cross-store data.
**Rules:** every business row scoped to tenant; no payment marked paid without verified status.
**Handoff:** document order state machine, inventory adjustments, refunds/returns, audit events and tenant RLS before implementation.

### 27. NEXTGEN Tools — `/tools/`
**Landing layout:** left category/search rail; right tool workspace; on mobile categories collapse above tool.
**Categories:** PDF; Image; Text; Calculators/Converters; QR/Barcode; Utilities.
**Every tool page:** title/purpose; input area; options; run action; result preview; download/export; limits/privacy note.
**Actions:** choose tool; enter/select input; process; copy/download/reset.
**Rules:** browser-only tools should process locally where possible. Server file processing requires private storage, strict validation, expiry and cleanup.
**Handoff:** each tool needs an individual spec for formats, max size, output type, privacy and failure cases.

### 28. NEXTGEN Design — `/design/`
**Recommended pages:** Design Dashboard; Template Gallery; Editor; My Projects; Assets; Export History.
**Editor layout:** top bar (back, project title, undo/redo, save status, export); left tools/assets; central canvas; right selected-element properties.
**Actions:** New Design; choose preset; add text/shape/image; select/edit/delete element; save; export.
**Rules:** user projects are private by default; licensed/original assets only; no unlicensed logo/template reuse.
**Handoff:** autosave conflict handling, canvas scaling, export resolution, asset licensing and project ownership must be specified.

### 29. NEXTGEN Developer — `/developer/`
**Recommended pages/tabs:** Learning; Code Workspace; JSON Formatter; Practice Lab; Code Library; API Tester; SQL Learning; Documentation.
**Code workspace layout:** language/file tabs; editor; Run Preview; isolated preview; console/output; save project.
**Actions:** create/open project; edit; run preview; reset; save; duplicate; export.
**Rules:** user code never executes on main application server. Any runner needs separate isolated sandbox, resource/time/network limits and security review. API Tester must protect secrets and restrict unsafe targets.
**Handoff:** define supported languages, persistence, execution boundary and quotas before enabling execution.

### 30. NEXTGEN Community — `/community/`
**Recommended tabs/pages:** Community Feed; Groups; Topics/Q&A; Discover; My Activity; Moderation (authorized only).
**Feed:** create discussion/question/study/project post; like; comment/reply; report; search/filter.
**Groups:** group profile; posts; members; membership requests; group settings; group roles.
**Permissions:** public/private group visibility; owner/moderator actions scoped to group; platform moderation separate.
**Rules:** block, privacy, report and membership rules apply to every view and API. Voice/video calling remains deferred.
**Handoff:** avoid duplicating the global Home Feed unless the product explicitly defines how Community Feed differs.

## E. Subscription and payments

### 31. Subscription Management — `/payments/`
**Purpose:** All plan selection, renewal and payment status management.
**Layout:** current plan/status; plan comparison; duration selection; payment method; transaction history; support note.
**Plan rules:** Free; Pro ৳186/month; Business ৳378/month; duration options 1 month, 6 months, 1 year where offered.
**Flow:** select plan → select duration → select bKash/Nagad/Rocket → continue to separate payment-instructions page → display receiver number, amount and reference → user pays externally → enter TxID → submit → pending verification → verified/rejected status.
**Actions:** choose plan; continue; copy receiver; submit TxID; refresh status; view transaction details.
**Rules:** TxID submission is not proof of payment. Only trusted verification changes payment to paid/active. Do not expose provider credentials or allow client-side status changes.
**Handoff:** payment instruction page must visibly show receiver number and amount; missing receiver configuration must block checkout with a clear message.

### 32. Payment Instructions — dedicated child page under Subscription Management
**Sections:** selected plan/duration/amount; selected provider; receiver number; copy button; payment instructions; TxID form; submit status.
**Rules:** receiver number is fetched from trusted configuration; never hardcode or invent it in frontend. Avoid leaking another provider's receiver number.
**States:** provider unavailable; receiver missing; TxID invalid; pending verification; confirmed; rejected.
**Handoff:** persist a unique payment request/reference and bind TxID to that request.

### 33. Transactions / Billing History — dedicated child page
**Sections:** transaction list; date; plan; provider; amount; TxID masked where appropriate; status; details.
**Actions:** open details; copy reference; contact support.
**Rules:** user sees only their own transactions; admin/payment reviewers see only assigned scope.
**Handoff:** statuses have documented transitions and audit records.

## F. Admin and Owner

### 34. Admin Panel — `/admin/` (web)
**Purpose:** Restricted staff operations; never show in normal user primary nav or More page.
**Recommended dashboard:** assigned operational metrics only; pending moderation/review queue; recent permitted actions.
**Sections (permission-gated):** User Management; Reports/Moderation; Business Oversight; Education Content Oversight; Subscription/Payment Review; Roles & Permissions; Audit Logs; System Settings.
**Rules:** Admin and Super Admin only receive explicitly granted permissions. No self-elevation. Every sensitive action is audited. Business Moderator is not a platform Admin.
**Important route distinction:** Existing admin route currently presents itself as an Owner dashboard. Architecture must separate web Admin Panel from Owner-only controls. Do not expose Owner authority through the web Admin route.
**Handoff:** each section requires a permission matrix and backend enforcement; UI hiding is not sufficient.

### 35. Owner Panel — separate Android APK
**Purpose:** Owner-only global control, separate from web user/admin surfaces.
**Sections:** platform overview; role delegation; global security; payment configuration; global settings; audit; emergency controls.
**Rules:** Owner-only authentication and authorization; secure session/device handling; high-risk action confirmation; immutable audit trail.
**Handoff:** APK is a separate application and release track. No Owner-only controls are added to ordinary user dashboard.

## G. Other existing pages

### 36. Workspace — `/workspace/`
**Purpose:** Personal Tasks & Notes, not a general-purpose substitute for module workspaces.
**Layout:** two sections/cards: My Tasks and My Notes; mobile stacks vertically.
**Tasks:** add, complete, edit/delete if supported, filter status.
**Notes:** create, edit, save, delete if supported.
**Rules:** all records private to signed-in user; database is source of truth; localStorage may only hold temporary unsaved UI state.
**Handoff:** define task status and note retention; show save state and conflict/error feedback.

### 37. Public information pages — proposed
**Routes:** About, Help/Support, Pricing (if not fully represented by Subscription Management), Terms, Privacy.
**Purpose:** public explanation and legal disclosures.
**Rules:** no authenticated-only data; keep policy text versioned and reviewed.
**Handoff:** links in footer and relevant settings/help locations.

## H. Recommended information architecture summary
- Primary nav: Home | Profile | Friends | Features | More.
- Header actions: Search | Messages | Notifications | Account.
- Home: social feed and composer.
- Profile: identity and user posts.
- Friends: relationship management.
- Messaging: private conversations.
- Features: directory only; every module opens its own workspace.
- More: account/settings/security/privacy/activity/subscription/help.
- Admin: separate protected web workspace.
- Owner: separate secure Android app.

## I. Cross-page action placement index
| User task | Best location | Primary action |
|---|---|---|
| Create a social post | Home | Post |
| Like/unlike | Feed post card | Like toggle |
| Comment/reply | Feed post thread | Comment / Reply |
| Share a post | Feed post overflow/action row | Share |
| Edit/delete own post | Own post overflow | Edit / Delete |
| View own profile | Profile | Edit Profile |
| Add/accept/remove friend | Friends or profile context | Relationship action |
| Block/unblock | Profile/Friends contextual action | Block / Unblock |
| Send private message | Messages or permitted profile | Send |
| View unread activity | Header bell / Notifications | Open / Mark read |
| Find people/posts/modules | Header Search / Search page | Search |
| Open a module | Features | Open workspace |
| Change privacy | Account → Privacy | Save settings |
| Protect account | Account → Security | Configure security |
| Buy/renew plan | Account → Subscription Management | Choose plan |
| Submit payment TxID | Payment Instructions page | Submit TxID |
| Manage own business | Business workspace | Store action |
| Moderate platform content | Admin Panel, assigned role only | Moderation action |
| Change global platform controls | Owner Android Panel | Owner action |

## J. Per-page review and release checklist
Before a page's architecture is considered complete, verify:
- [ ] Purpose and non-goals are clear.
- [ ] Page location, parent and breadcrumb are defined.
- [ ] Desktop, tablet and mobile layout are defined.
- [ ] Sections, tabs, panels and cards are placed in a deliberate order.
- [ ] Every button/action has a precise outcome.
- [ ] Every form field, validation and output is specified.
- [ ] Role, ownership, audience and privacy requirements are defined.
- [ ] Data source and persistence/retention are identified.
- [ ] Loading, empty, error, success, denied and offline states are specified.
- [ ] Navigation to/from related pages is defined.
- [ ] Accessibility and keyboard/touch behavior are covered.
- [ ] Acceptance criteria and implementation status are recorded.
- [ ] Functional verification remains a separate developer/release gate.

## K. Architecture completion boundary
Architecture work is complete only after every existing and planned route has a page-level specification, the navigation map is consistent, all core user journeys are connected, and unresolved product decisions are explicitly listed. The remaining deployment gate is developer verification that the features work, security/privacy controls hold, required tests pass, and the user explicitly approves production rollout.
