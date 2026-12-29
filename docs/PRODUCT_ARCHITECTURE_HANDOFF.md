# NEXTGEN — Product Architecture & Developer Handoff
**Status:** Architecture specification / proposed product behavior. This document describes intended placement and behavior; it does not certify that every feature is implemented or operational.
**Branch:** design/unified-social-platform-refresh
**Purpose:** Give product, design and engineering teams one source of truth for where users go, what each screen contains, what each action does, and the expected workflow.

## 1. Product principles
1. NEXTGEN is a connected social platform and productivity ecosystem, not a collection of unrelated cards.
2. Keep primary navigation small. Put related actions in their own workspace tabs and contextual menus.
3. Every major feature has a dedicated page or workspace. Do not represent a promised module as a decorative card or an anchor section.
4. Reuse shared patterns: page header, breadcrumbs, tabs, empty/loading/error states, confirmation dialogs, toast feedback, pagination and responsive layouts.
5. UI visibility is never authorization. Backend/RLS must enforce ownership, audience, membership, role and tenant boundaries.
6. Clearly distinguish implemented, planned, placeholder and deferred items in engineering tracking.
7. Preserve existing approved product rules. Do not silently broaden a feature's scope.

## 2. Global application shell and navigation

### Desktop
- **Top header:** NEXTGEN brand/logo at left; global search; Messages; Notifications; account/avatar menu at right.
- **Primary navigation directly below header:** Home, Profile, Friends, Features, More. Keep it at the top, not fixed to the bottom.
- **Content frame:** centered responsive max-width; optional left contextual navigation and right contextual panels on wide screens; main content is the dominant column.
- Keep the global header and primary nav consistent on all signed-in user workspaces.

### Mobile and tablet
- Keep the same primary destinations at the top under the header; allow horizontal scroll or compact wrapping without hiding destinations.
- Do not introduce a bottom navigation bar.
- Search, Messages, Notifications and account controls must remain reachable without overlapping the brand.
- Collapse sidebars into page-specific drawers/sections; preserve reading order and touch-friendly controls.
- On tablet use a two-column layout where it improves the workflow; on phone use one main column.

### Global destinations
| Destination | Entry point | What opens |
|---|---|---|
| Home | Primary nav | Feed and post composer |
| Profile | Primary nav / avatar menu | Current user's profile |
| Friends | Primary nav | Social graph workspace and its tabs |
| Features | Primary nav | Module directory |
| More | Primary nav | Account, settings, help and secondary workspaces |
| Search | Header icon/input | Global search workspace with scoped result tabs |
| Messages | Header icon | Messaging inbox |
| Notifications | Header icon | Notification center |
| Account menu | Avatar | Profile shortcut, settings, subscription, sign out |
| Admin Panel | Separate protected route, not user nav | Admin operations only for authorized staff |
| Owner Panel | Separate secure Android application | Owner-only platform control; never embed in normal user panel |

## 3. Home / Feed — core social experience
**Entry:** Home in primary navigation.  
**Layout:** desktop: optional left shortcuts, central feed, right discovery/context column; mobile: single feed column.

### Feed page order
1. Page title and optional feed filters: For You / Following / Friends (only show filters supported by product policy).
2. Composer card: avatar, “What's on your mind?”, audience selector, attachment actions and Post button.
3. Feed list: newest/relevant posts with clear author, timestamp, audience and content.
4. Pagination or load-more; do not endlessly duplicate items.
5. Empty state with a clear action to create a post or find people.

### Composer behavior
- Text post: enter text, choose audience, publish.
- Image post: choose supported image(s), show local preview, allow remove/replace before publish, publish with text optionally.
- Audience choices: **Public**, **Friends**, **Only Me**. Default should be explicit and predictable; remember a user's last choice only if product policy approves.
- Before publish, show selected audience beside the Post action.
- After publish, place the post in the feed and show a success/error message; prevent accidental duplicate submission.
- Do not expose private storage paths or trust a client-supplied owner/audience value.

### Post card anatomy and actions
- Header: author avatar/name, profile link, timestamp, audience indicator, overflow menu.
- Body: text with safe link handling; optional media; expand/collapse long text.
- Engagement row: Like, Comment, Share; show counts and the user's own selected state.
- Comments preview: a small set of recent comments and “View all comments”.
- Post actions menu: Edit (author only), Delete (author only), Copy link, Report; audience editing only if supported and clearly confirmed.
- Never render user text as HTML. Sanitize/validate links and media metadata.

### Like
- One Like toggle per user per post. Tap again to remove the like.
- The control immediately reflects pending state, then reconciles with server response; on error restore the prior state and explain.
- Count represents unique active likes, not number of taps.
- Optional future enhancement: reaction types (Love/Care/etc.) should be a separate approved product decision; do not assume it from a simple Like requirement.
- Like list is available from the count only if privacy policy permits; each user sees only records they are allowed to view.

### Comment and replies
- Comment opens the post detail/comments view or expands the thread in place.
- Add a text comment; Enter submits only when safe and accessible, with Shift+Enter for a newline.
- Each comment shows author, timestamp, content and permitted actions.
- Author can edit/delete own comment; post owner/moderator can moderate within assigned scope; report is available to viewers.
- Replies are nested under a comment with a clear “Reply” action and bounded depth (recommend one reply level initially to keep UI readable).
- Sort newest/oldest only if product design exposes the choice.
- Deleting a post must consistently handle its comments/replies and engagement according to retention policy; document soft-delete vs hard-delete before implementation.

### Share
- Share opens a dialog/sheet with: Copy link, share to own feed (if supported), and native share sheet where available.
- If sharing to feed, user may add a message and choose a new audience; the original post's restrictions still apply.
- Do not allow a share to widen the original content's visibility. Private/Friends-only content cannot become public through resharing.
- Record shares distinctly from likes/comments; show a count only if the product decides to expose it.
- Copy link gives a canonical URL; a viewer who lacks permission sees a safe unavailable/private state, not the content.

### Post overflow / moderation
- Own post: Edit, Delete, Copy link.
- Other user's post: Save (if supported), Report, Hide (if supported), Block user (contextual).
- Moderators can hide/remove content only within assigned moderation scope and with reason/audit trail.
- No destructive action executes without confirmation where loss is material.

### Feed visibility rules
- Public: readable by signed-in/out visitors according to platform policy.
- Friends: only the author and accepted friends.
- Only Me: only the author.
- Backend/RLS must apply the rule to feed queries, direct post lookup, comments, media access, search, shares, notifications and realtime events. Hiding a card in frontend is insufficient.
- Do not expose Only Me content through search, counts, previews, API errors or shared URLs.

## 4. Profile workspace
**Entry:** Profile primary nav, author name/avatar, or account menu.
**Profile header:** avatar, cover (if supported), display name, bio, location only if user chooses, friend/follow state, Edit Profile for owner.
**Tabs:** Overview, Posts, Photos, About, Friends.
- Overview: profile summary and selected public information.
- Posts: author's posts filtered by viewer permissions.
- Photos: media the viewer is permitted to see.
- About: user-controlled profile fields and privacy.
- Friends: visible friend list subject to privacy settings.
- Edit Profile: separate owner-only edit state/page with save/cancel and field-level privacy controls.
- Profile privacy must not be bypassed by direct URLs or cached content.

## 5. Friends workspace
**Entry:** Friends primary nav. Keep Friend Requests inside this workspace, not in global navigation.
**Workspace tabs:** Friends, Friend Requests, Sent Requests, Find People, Followers, Following, Blocked Accounts. Request History can be added only if there is a defined retention/use case.
- Friends: accepted connections, search/filter, open profile, message shortcut, remove friend.
- Friend Requests: incoming requests; Accept, Decline, optionally Block/Report; count badge in tab.
- Sent Requests: pending outgoing requests; Cancel request.
- Find People: search public discovery fields; send request or follow where permitted.
- Followers / Following: lists with privacy-aware remove/unfollow actions.
- Blocked Accounts: list, unblock with clear confirmation.
- Friend request state must be explicit: none, pending incoming, pending outgoing, accepted, declined/cancelled, blocked.
- Prevent duplicate pending requests and impossible transitions.
- After a user unblocks another user, the same user cannot block that same person again for 16 hours; enforce in trusted database/backend logic and explain the cooldown in UI.
- Block must prevent or restrict profile discovery, messaging, feed interaction and notifications according to the agreed block policy. Unblock must not silently restore friendship.

## 6. Messaging workspace
**Entry:** Header Messages icon; contextual Message button on permitted profiles.
**Pages/views:** Inbox, Conversation, Message Requests (only if enabled), Archived (only if enabled).
- Inbox: conversation list, participant, last message preview, timestamp, unread indicator, search.
- Conversation: header with participant/profile shortcut; message history; composer; send; attachment only after secure upload rules are specified.
- Sending: validate length, show pending state, prevent duplicate send, reconcile server result.
- Realtime: new messages and read/unread state update without leaking content to non-members.
- History: paginated chronological messages; loading older messages must not jump the scroll unexpectedly.
- Privacy: only conversation members can list/read/send. A third account must not read A↔B messages. Do not expose private email/phone in user search.
- Blocked users cannot initiate or continue prohibited interactions. Show a neutral explanation rather than leaking hidden account details.
- Group voice/video calling remains OFF/deferred until security and performance are verified and the user explicitly authorizes enabling it.

## 7. Notifications and global search
### Notifications
- Header bell opens dedicated Notifications page.
- Categories: friend requests, likes, comments/replies, shares, messages, follows, platform/account notices.
- Each item links to a destination only if the viewer still has permission to view it.
- Mark read individually and mark all read; unread count badge; pagination.
- Do not include private post/message body text in notification payload previews unless access is rechecked at read time.

### Search
- Header search opens dedicated Search page.
- Search tabs: People, Posts, Groups/Community, Business/Stores, Education content, Help/Tools (only relevant indexed types).
- Search must honor visibility, block, tenant and role policies. No hidden posts, private profiles or private business data in results.
- Provide clear empty state, recent searches only if retention is approved, and filter/sort controls relevant to each tab.

## 8. Features directory and module workspaces
**Features page:** concise directory grouped by purpose; each item opens its own dedicated module landing page. Avoid placing all module functionality on one long Features page.

### NEXTGEN AI
- Dedicated AI workspace with distinct modes: Chat, AI Answers, Research. Do not blend mode outputs.
- Mode selection is visible before sending; each mode has its own description and result presentation.
- Conversation list/history is separate from composer; new chat, rename, archive/delete only if supported.
- Provider credentials and model routing stay server-side.
- Education AI is not the same as NEXTGEN AI and follows the narrower rules below.

### NEXTGEN Education
Dedicated Education dashboard and separate dedicated pages for:
1. School
2. College
3. Polytechnic
4. University
5. Skills
6. Online Courses
7. Education AI
8. Practice Tests & Exams
9. Results
- Education dashboard is a directory/progress overview, not a substitute for the dedicated pages.
- School/College/Polytechnic/University pages organize their relevant subjects, class/semester, resources and learning activities.
- Skills page organizes practical skill paths and projects.
- Online Courses page organizes course catalogue, enrolment and learning progress.
- Education AI: only generate new questions and create/administer practice tests or exams. It must not tutor, explain lessons, solve/explain mathematics, or explain exam questions/answers. At most it may share a relevant educational video/link. It is separate from main NEXTGEN AI; chat context is session-only, cleared on exit, and must not be stored in Supabase. Persist test results only where the product requires them.
- Practice Tests & Exams: choose course/topic/difficulty/format, configure timed or untimed attempt, instructions, start, answer, submit, result state. Question banks and answer keys are protected from unauthorized exposure.
- Results: attempts, scores, dates and allowed review. Do not expose explanations/solutions through Education AI.
- Owner-curated YouTube classes: Owner pastes a video URL, sees a preview/metadata, confirms and publishes. No YouTube Data API key requirement. Clearly label external video links.
- Course/class management permissions must be explicit; never imply every user can publish official course content.

### NEXTGEN Business
- Business landing page → user's own Business Workspace / store dashboard.
- Recommended workspace tabs: Overview, Store Profile, Products, Inventory, Orders, Customers, Invoices, Services, Team & Access, Reports, Settings.
- Moderator role exists only inside their own Business Tools workspace and only for explicitly granted business records/actions.
- Every record belongs to a business/store tenant; cross-tenant access is denied.
- Storefront/public catalogue is separate from private management workspace.
- Order lifecycle should be explicit: draft/cart → placed → accepted/processing → fulfilled/delivered → cancelled/returned (only supported transitions).
- No payment status should be marked paid without trusted verification.

### NEXTGEN Tools
- Tools landing page groups tools: PDF, Image, Text, Calculators/Converters, QR/Barcode, Utilities.
- Every tool has a dedicated tool page with input, options, output/preview, download/export and clear limits.
- Browser-only tools should not upload data unnecessarily. Server-processed files require private storage, validation, expiry and cleanup.
- Show file size/type limits before upload.

### NEXTGEN Design
- Design dashboard → Templates, My Projects, Create New, Assets, Exports.
- Editor has canvas/work area, left asset/tool panel, contextual properties panel, top actions (undo/redo, save, export).
- Projects save to the signed-in user's workspace; autosave status must be visible.
- Export options and resolution limits are explicit; only use original or properly licensed assets.

### NEXTGEN Developer
- Developer landing page → Learning, Code Workspace, Projects, JSON, API, SQL Learning, Documentation.
- User code must never execute on the main application server. Any future runner requires a separate isolated sandbox with resource/time/network limits and review.
- Keep learning examples separate from production credentials/data. Never expose secrets in snippets.
- Project list and editor are distinct pages; preview is isolated from the platform shell.

### NEXTGEN Community
- Community landing page → Feed, Groups, Topics/Q&A, Discover, My Activity, Moderation (only authorized roles).
- Community posts/groups use clear audience and membership states.
- Group membership and group roles are scoped to each group.
- Group voice/video calling stays disabled/deferred pending security/performance verification and explicit approval.
- Reporting, mute/hide/block and moderator actions must be clear and auditable.

## 9. More, Account, Settings and billing
**More page:** organized directory of secondary destinations, not a duplicate feature marketplace.
- Account & Dashboard
- Settings
- Security
- Privacy
- Activity
- Notifications
- Subscription Management
- Help & Support
- Legal / About

### Account & Dashboard
- Overview: account status, shortcuts and relevant personal activity.
- My Profile: profile information and privacy.
- My Activity: user's own activity history, subject to retention policy.
- Files/Projects/Courses/Orders: show only the domains relevant to the user and only when those modules are enabled.

### Settings
- General: language, appearance, accessibility preferences.
- Account: email and account lifecycle.
- Security: password, MFA, active sessions, recovery.
- Privacy: audience defaults, profile visibility, discovery, blocked users.
- Notification preferences: categories and delivery preferences.
- Provide save/cancel feedback and explain security-sensitive changes.

### Subscription Management
- Keep plans and payment flows only under Subscription Management / Account; do not scatter checkout buttons across unrelated workspaces.
- Plan catalogue: Free, Pro ৳186/month, Business ৳378/month; duration choices 1 month, 6 months, 1 year where offered.
- Payment method flow: select bKash/Nagad/Rocket → dedicated payment-instructions page with the correct receiver number and amount/reference → user sends payment externally → enters TxID → submit request → show pending state and reference.
- Store payment request and TxID in database; never mark paid solely because a user entered a TxID. Verification is a trusted server-side step and may be automated later.
- Show history, status, expiry and renewal/cancellation actions. Do not imply a gateway integration exists until provider verification is actually implemented.

## 10. Admin and Owner separation
### Admin Panel
- Separate protected route, absent from normal user navigation and ordinary user dashboard.
- Suggested sections: Overview, User Management, Reports/Moderation, Business Oversight (only if granted), Education Content Oversight (only if granted), Subscription/Payment Review (only if granted), Roles & Permissions (only within delegation), Audit Logs, System Settings (restricted).
- Admin sees only assigned modules and records. No self-elevation.

### Owner Panel
- Separate secure Android APK, not a normal web user-panel section.
- Owner-only actions: platform-wide configuration, role delegation, security controls, payment configuration, global audit and emergency operations.
- Owner identity and access must be protected independently; avoid exposing Owner controls through ordinary web navigation.
- Super Admin and Admin are not equivalent to Owner.

### Role summary
| Role | Scope |
|---|---|
| User | Own account/content plus content explicitly shared with them |
| Moderator | Only assigned moderation or own Business Tools workspace scope; no global admin |
| Admin | Narrow, explicitly assigned platform operational permissions |
| Super Admin | Broader but still explicitly Owner-granted permissions |
| Owner | Full platform authority through separate Owner Panel |

## 11. Shared interaction and state conventions
Every page and action should define:
- Entry point and breadcrumb/back behavior.
- Page title, purpose and primary action.
- Loading, empty, error, success and permission-denied states.
- Form validation, disabled/pending states and duplicate-submit prevention.
- Confirmation for destructive or irreversible actions.
- Pagination and refresh/realtime behavior where appropriate.
- Keyboard and screen-reader labels; touch target sizing.
- Mobile/tablet/desktop layout.
- Permission requirements and ownership scope.
- Data lifecycle: create, read, update, delete/archive, retention.
- Audit requirements for administrative/sensitive actions.

## 12. Suggested route and folder map
Use the existing static HTML route structure as the current delivery baseline; do not replace the stack with an unapproved Laravel/MySQL proposal. Align future routes with these logical workspaces:
- `/` Home Feed
- `/profile/` and profile subviews
- `/friends/` with tabs/views
- `/messaging/` inbox and conversation
- `/search/`
- `/account/notifications.html`
- `/features/`
- `/ai/`
- `/education/` plus dedicated School, College, Polytechnic, University, Skills, Online Courses, Education AI, Exams and Results pages
- `/business/` plus store workspace subpages
- `/tools/` plus dedicated tool pages
- `/design/` plus editor/projects pages
- `/developer/` plus learning/workspace pages
- `/community/` plus groups/topics pages
- `/account/` profile settings/security/privacy/subscription
- `/admin/` protected staff workspace
- Owner Android app maintained separately under `/owner-android/`
Keep shared UI assets/components in `assets/css` and `assets/js`; keep feature-specific code within its module folder. Do not create duplicate global navigation implementations when a shared component can be used.

## 13. Developer handoff checklist per feature
Before implementation, create/update a feature spec with:
1. Purpose and non-goals.
2. Entry point and route.
3. Page layout and component inventory.
4. User journey step-by-step.
5. Actions and expected outcomes (including Like/Unlike, Comment/Reply, Share, Edit/Delete, etc.).
6. Role and audience matrix.
7. Data entities and ownership rules.
8. Backend/API/RPC responsibilities.
9. RLS/authorization and privacy rules.
10. Loading/empty/error/success states.
11. Responsive behavior and accessibility.
12. Analytics/audit/retention needs.
13. Acceptance criteria and implementation status.
Do not mark the feature complete based only on a designed screen.

## 14. Recommended implementation sequence
1. Global shell, header, top navigation, responsive design tokens and shared page patterns.
2. Social core: Home Feed composer/posts/Like/Comment/Reply/Share; Profile; Friends; Messaging.
3. Privacy, block rules, audience enforcement, notifications and search.
4. Account, settings, security and subscription management.
5. Features directory and module landing pages.
6. Education dedicated page map and exam workflows.
7. Business workspace and tenant-scoped moderator experience.
8. Tools, Design and Developer workspaces.
9. Community groups, topics and moderation.
10. Admin web panel and separately secured Owner Android app.
11. Visual polish and developer handoff consolidation.

## 15. Page-by-page implementation blueprint
For exact per-route placement, page sections, tabs, action behavior, data/privacy expectations, responsive layout, empty/error states and developer handoff, follow **[PAGE_BY_PAGE_ARCHITECTURE.md](PAGE_BY_PAGE_ARCHITECTURE.md)**. That document is the page-level companion and must be completed/reviewed alongside this master handoff.

## 16. Scope and release guardrails
- This document is an intended product/UX/architecture contract, not proof that all screens, APIs, policies or workflows already exist.
- Keep changes on the development branch until the user explicitly approves merge/deployment.
- No live Supabase migration or settings changes without explicit approval.
- Do not enable deferred group voice/video calling without explicit approval.
- Do not weaken privacy or existing role restrictions to simplify UI.
- The future developer owns implementation verification; this architecture work should make the intended placement and behavior unambiguous.
