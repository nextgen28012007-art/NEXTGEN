# NEXTGEN Home Page — Complete Page Architecture
**Route:** `/` and `index.html`  
**Target branch:** `design/unified-social-platform-refresh`  
**Document status:** Home-page architecture specification  
**Scope:** Architecture and developer handoff only. This document does not certify feature functionality or authorize production changes.

## 1. Purpose and product boundary

Home is the signed-in user's main social landing page. It is the place to publish a post, see permitted posts from their network, react, discuss, share, and move into related social or product areas.

Home is **not**:
- the user's full profile editor (Profile owns profile management);
- the Friends manager (Friends owns requests and relationship lists);
- the private inbox (Messaging owns conversations);
- the Community group/Q&A workspace (Community owns group-specific discussions);
- the Features directory (Features owns module discovery);
- an Admin or Owner control panel.

The Home page should make the most common social actions immediately discoverable without turning the screen into a wall of shortcuts.

## 2. Existing route/code inspected (baseline, not a test report)

The current branch contains:
- `index.html`: shared top bar, five primary navigation destinations, left network/account shortcuts, central composer and feed, right Explore/Community rail.
- `assets/js/home-feed.js`: composer with text, audience and one image picker; post list; reactions; comments/replies; edit/delete own post; copy-link sharing; pagination; realtime subscriptions.
- `assets/js/social-platform.js`: account-menu open/close behavior.
- `assets/css/social-platform.css`: three-column desktop layout, responsive rules, composer/feed/post/comment styles.

Current implementation shape is a useful starting point, but its existence is not proof of production readiness. This specification describes the intended product structure and the additional design decisions required. Functional verification remains a separate developer/release task.

## 3. Page hierarchy and layout

### 3.1 Shared header (global shell; Home does not own a duplicate header)
1. NEXTGEN logo/brand — opens Home.
2. Primary navigation: Home, Profile, Friends, Features, More.
3. Quick actions: Search, Messages, Notifications.
4. Account menu: My Profile, Account Settings, Sign out (and Switch Account only if multi-account auth is actually supported).

Active state: Home is visibly selected and marked with `aria-current="page"`.
Unread notification count must be a real count from the notifications source; hide the badge at zero. Search, Messages and Notifications must retain their own destination routes.

### 3.2 Desktop layout (three-column)
Use a centered, max-width workspace with consistent gutters:
- **Left rail (about 22–25%)** — compact signed-in profile summary; social navigation shortcuts; account/support shortcuts.
- **Center column (about 50–56%)** — Home heading/feed scope; composer; feed cards; pagination.
- **Right rail (about 22–25%)** — Explore NEXTGEN module links; Community entry; optional real-data recommendations only when available.

The center column is the visual priority. Side rails must not compete with the composer or feed. Keep side-rail cards compact and do not repeat the full primary navigation.

### 3.3 Tablet layout
- Keep the center feed as the primary column.
- Collapse the left rail into a compact shortcut panel or a collapsible drawer.
- Move Explore/Community below the feed or into a collapsible discovery panel.
- Do not squeeze three narrow columns side by side.

### 3.4 Mobile layout
- Shared header and five-destination primary navigation remain at the top.
- One-column order: Home heading/feed scope → composer → feed.
- Left and right rails become compact collapsible sections or are omitted from the initial viewport; their destinations remain reachable through primary navigation/Features/More.
- Post actions wrap cleanly; no horizontal page scrolling.
- Comment input and Send action remain touch-friendly; dialogs/sheets fit the viewport and support keyboard dismissal.
- Avoid a fixed bottom navigation bar.

## 4. Home page content order

1. **Page heading:** “Home” plus short description.
2. **Feed scope control:** recommended tabs are “For You” and “Friends”. “For You” uses only eligible content; “Friends” restricts to posts from accepted friends plus the user's own posts. Do not add a Following tab until the follow-feed product rule and query are explicitly defined.
3. **Stories tray:** Your Story/Add Story plus eligible friends' active stories.
4. **Post composer:** immediately above the feed.
5. **Feed list:** newest eligible posts first for the initial release; ranking can be introduced only with documented, explainable rules.
6. **Load more:** cursor-based pagination; preserve the current scroll position when more items append.
7. **Optional discovery rail:** Explore modules and Community links; recommendations must be real, permission-filtered data, never fabricated metrics or trending tags.

If there are no eligible posts, show a useful empty state with “Create a post” and “Find people” actions. Do not imply that no posts exist globally when the user's filters or permissions simply return no visible posts.

## 5. Composer — exact controls and behavior

### 5.1 Placement and controls
- Composer card heading: “Create a post”.
- Text area: placeholder “What's on your mind?”, accessible label, clear character counter and maximum length.
- Audience selector: Public / Friends / Only Me; display the selected audience in plain language.
- Media actions: Add Photo and Add Video, with previews and remove controls. The existing baseline remains one JPG/PNG/WebP image up to 1 MB until the photo pipeline is explicitly expanded. Video must remain unavailable/disabled until supported formats, size/duration limits, processing and protected storage are implemented.
- Selected-media preview with a Remove action.
- Primary action: Post.
- Secondary action: Clear draft (only if there is content; confirm before discarding).

Do not add live streaming, audio rooms, group calls or video-call controls to Home.

### 5.2 Publish flow
1. Signed-in user enters text, selects audience and optionally selects an image.
2. Client performs basic type/size/length validation for usability.
3. Show image preview and selected audience before submission.
4. On Post, lock the submit action and show progress; prevent duplicate submissions with an idempotency strategy at the data/API layer.
5. Upload media to private storage under a user-owned path if media is selected.
6. Create the post record with authenticated user identity, body, media reference and audience. Never trust a client-supplied owner ID or author label.
7. Backend/RLS validates ownership, audience, relationship and allowed media path.
8. On success, clear the composer, release temporary preview resources, show confirmation and refresh/insert the new post at the top.
9. On failure, preserve text and audience; if upload succeeded but post creation failed, clean up the orphan upload safely and allow retry.

### 5.3 Draft behavior
- Draft is temporary UI state until explicit publishing.
- A recoverable network/API error must not erase the draft.
- Do not persist unsent post text to public database tables.
- If local draft persistence is later added, make it private, clearly scoped to the current account/device, and provide a clear-draft action.

### 5.4 Signed-out state
- Feed visibility follows public-access policy.
- Composer is read-only/disabled with a clear Sign in to post message and a sign-in destination.
- Do not show a fake enabled composer or imply an anonymous user can publish.


## 5.5 Media publishing — photo and video posts

The composer must offer a clear media menu alongside the text field:
- **Photo:** select one or more supported images; show previews, remove/reorder controls and upload progress. The existing one-image/1 MB baseline is not silently expanded in production: multi-image support and higher limits require the media implementation to define and validate storage, processing, moderation and performance limits.
- **Video:** select a video file; show a local preview, duration/file-size validation, upload progress and a processing state. The final supported formats, maximum duration, maximum file size, transcoding/thumbnail generation and storage limits must be confirmed by the implementation owner before enabling the control. Do not display a working upload option until the backend/storage pipeline exists.
- **Text + media:** allow a caption/body with the selected media, and preserve audience selection and the same privacy checks as text-only posts.
- **Mixed media:** the architecture may support a post containing multiple images or a video, but a single post should not mix unsupported media types until the media pipeline is specified.
- **Failure/retry:** retain the draft and selected audience; show which media failed; permit retry/removal; clean up orphaned uploads securely.

Photo/video post media must be rendered responsively in the feed and post detail view. Video playback must be user-initiated, accessible, muted by default when autoplay previews are ever used, and respect reduced-motion/data-saving preferences. Do not autoplay audio. Never expose private storage objects through permanent public URLs; use access-controlled delivery.

## 5.6 Stories — Home placement, creation and viewing

Stories are a separate short-lived content type, not ordinary feed posts and not a post audience option.

### Placement and discovery
- Place a horizontal **Stories tray** near the top of Home, immediately below the Home heading/feed-scope control and above the post composer.
- The first tile is **Your Story** with the signed-in user's avatar and a clearly labelled Add Story action.
- Follow it with eligible friends' story circles/cards, ordered by the product's chosen recency rule; show an unread ring only when backed by the viewer's actual view state.
- On mobile, the tray scrolls horizontally with touch and keyboard support; on tablet/desktop it remains a compact horizontal row and must not displace the central feed.
- If there are no eligible stories, keep the Your Story entry visible and avoid fake sample stories or placeholder counts.

### Create Story flow
1. Select **Add Story** to open a dedicated story composer (mobile full-screen sheet; larger screens modal/panel).
2. Choose a photo or video, preview it, and optionally add a short text/caption or supported decorative text overlay.
3. Select a story audience using an explicitly defined privacy policy (recommended initial options: Friends and Public only if public stories are an approved product rule). Do not assume the feed's Only Me option is useful for a story; if private drafts are needed, keep them unpublished.
4. Validate supported file type and size on the client and through Storage bucket restrictions. Current development limits: images up to 1 MB; MP4/WebM videos up to 25 MB and 60 seconds. The 60-second duration check is currently client-side only; add trusted server-side media inspection/transcoding before production release.
5. Publish to the story service; show upload/publishing state and preserve the draft on recoverable failure.
6. After success, the user's Your Story tile opens their active story. Do not claim it was published until the server confirms success.

### View Story flow
- Selecting a story opens a dedicated full-screen viewer with the owner's name, posted time, progress indicator and a single visible Close control at the top.
- Preserve both photo and video stories. Photo stories advance on a short timer; video stories autoplay muted and advance immediately when playback ends. A center tap toggles video sound.
- No visible Next or Previous buttons. Tapping the right side advances to the next permitted story; tapping the left side returns to the previous permitted story. At the first story, a left tap does nothing; after the last story, playback completion closes the viewer and returns Home.
- Keyboard left/right arrows provide equivalent navigation and Escape closes the viewer. The media tap zones must have accessible labels and focus treatment.
- A viewer may reply/react only if that interaction is enabled by the story owner's privacy settings; replies go to the private Messaging flow and must not become public comments.
- A story owner may see a viewer list only if the platform explicitly enables that feature and the list is protected to the owner. Never expose viewer identities to other viewers.
- Blocked users and users outside the selected audience must not see the story, its thumbnail, its metadata, viewer list or notification preview.

### Expiry and archive
- Recommended default story lifetime: 24 hours from successful publication, then it disappears from active story trays and viewers' story navigation.
- Expiry must be enforced by trusted backend/database time, not only by a client timer or by hiding the card in the browser.
- An optional private Story Archive may be added later, visible only to the owner; it is not required for the first release and must not make expired stories public again.
- Story deletion by the owner should revoke access promptly, including media delivery and cached previews.

### Story data and privacy contract
The following are proposed logical entities, not assertions that they already exist:
- Story: id, owner_user_id, media reference, optional caption, audience, created_at, expires_at, deleted_at/status.
- Story view: story_id, viewer_user_id, viewed_at; readable only under the explicit owner-viewer-list policy.
- Story reply/reaction: story_id, sender_user_id, type/body, created_at; route private replies to Messaging and apply block/privacy checks.
- Story media must use the same protected upload/delivery principles as post media, but story expiry/deletion must also revoke access to the underlying media.
- Apply audience and block checks before returning story records, thumbnails, media URLs, notifications or realtime events. RLS/trusted backend enforcement is mandatory.

## 6. Feed post card — standard anatomy

Each post is one semantic article and follows this order:

1. **Author row:** avatar, display name, timestamp, optional verified/role label only if backed by a real trusted field. Clicking author opens the appropriate public profile view.
2. **Audience label:** Public / Friends / Only Me; show only to viewers permitted to see the post. Never reveal a hidden audience or private post metadata to unauthorized viewers.
3. **Post content:** text with safe rendering; preserve line breaks; never inject raw HTML.
4. **Media:** image with responsive sizing, alt text and loading behavior. Clicking opens an accessible viewer if one is implemented.
5. **Engagement summary:** reaction count and comment count from authorized data. Do not show fabricated counts.
6. **Action row:** React, Comment, Share.
7. **Overflow menu:** Save post, Copy link, Report (for eligible non-owners), Edit and Delete (for owner). Hide actions the current viewer is not allowed to perform.
8. **Discussion panel:** comment list and composer; collapsed by default unless opened through Comment or a direct post link.

Avoid placing destructive actions beside the primary React/Comment actions. Use an overflow menu and confirmation for destructive actions.

## 7. Reactions — Like and reaction behavior

- Primary action is a single React control. Default reaction is Like.
- On activation, apply Like once for the current user; activating the same reaction again removes it (Unlike).
- A reaction picker may offer Like, Love, Celebrate, Support and Insightful, matching the existing reaction vocabulary. The selected reaction replaces the user's previous reaction; it must not create multiple reaction rows for one user/post.
- Display the user's selected reaction state and a real aggregate count.
- Clicking the count may open a permission-aware reaction list only if the product supports that list; otherwise keep the count non-interactive.
- Signed-out users are prompted to sign in.
- Backend unique constraint should enforce one active reaction per (post, user); RLS must enforce the authenticated identity and post visibility.
- Rapid taps must not create duplicate rows; optimistic UI must roll back on server error.

## 8. Comments and replies

### 8.1 Comment panel
- Comment action expands/collapses the discussion area and focuses the input.
- Show comments in chronological order initially; paginate older comments for long threads.
- Each comment shows author, timestamp, body and permitted actions.
- Empty state: “No comments yet. Start the conversation.”
- Comment composer supports text only for the initial Home scope, with a clear length limit (current baseline: 1,000 characters).

### 8.2 Reply behavior
- Reply action targets a specific comment and updates the input hint to identify the reply target.
- Submit stores a parent-comment reference and renders the reply indented beneath the parent.
- Recommended initial depth: one reply level. Further nesting should be a separate product decision to avoid unreadable mobile threads.
- Cancel reply clears the target and restores the normal comment placeholder.

### 8.3 Edit/delete
- Users may edit/delete only their own comments.
- Edit opens an inline editor (recommended) with Save and Cancel; validate non-empty text and length.
- Delete asks for confirmation and clearly states whether replies will also be removed or retained. Recommended policy: soft-delete the parent body while preserving thread structure, subject to retention/moderation policy; do not silently cascade-delete replies.
- Moderation removal is a distinct audited action and is not the same as user self-delete.

### 8.4 Comment privacy
- A comment inherits the visibility of its parent post.
- Comment counts, previews, notifications, search snippets and direct links must not expose a comment if the viewer cannot access the parent post.
- RLS/API must enforce access on every comment read/write.

## 9. Share behavior

The current baseline's Share link action copies a URL. The target interaction should make sharing understandable and extensible:

1. Share opens a small share sheet/dialog.
2. Options:
   - Copy link (copies a stable canonical post URL).
   - Share to my feed (only if an approved reshare record/attribution model is implemented).
   - Native device share (only when browser/device support exists).
3. A reshare must preserve original author attribution and original audience restrictions. It must not duplicate the original content into a new independent post or broaden its audience.
4. If the source post becomes private, deleted or inaccessible, the shared link must show a safe unavailable state; it must not reveal cached text/media.
5. Copy success/failure is announced accessibly. Do not claim success before clipboard/share operation succeeds.

Do not count copying a link as a new feed reshare unless analytics explicitly defines it separately.

## 10. Post ownership, edit, delete, save and report

- **Edit:** owner only; opens an inline/modal editor with existing body, audience and media state; Save/Cancel; revalidate audience on save.
- **Delete:** owner only; confirmation; soft-delete/tombstone policy and media cleanup must be defined; delete must not leave publicly accessible orphan media.
- **Save:** private bookmark owned by the viewer; does not notify the author; visible later in the user's Saved area only if that feature is approved.
- **Report:** available to non-owner viewers where policy allows; opens reason/category + optional details; creates a private moderation report; never exposes reporter identity to the reported user.
- **Block:** available from author profile/contextual menu, not as a routine primary post action. Block rules must consistently affect feed, profile, search, messaging and notifications.
- **Hide/Not interested:** optional future feed preference, not required for initial release.

All ownership and permission checks are server-side; hiding a button is only a presentation rule.

## 11. Feed eligibility and audience policy

The Home query must apply privacy before data reaches the client:
- **Public:** visible to signed-in or signed-out viewers according to the platform's public-content policy.
- **Friends:** visible only to the author and accepted friends who are not blocked/restricted.
- **Only Me:** visible only to the author.
- **Blocked relationships:** apply the approved block policy consistently; blocked users must not regain access through search, post links, comment previews, notifications or cached/realtime payloads.
- **Deleted, moderated or suspended content:** excluded or represented by a safe tombstone according to the retention policy.
- **Own feed:** always include the current user's own eligible posts, including Only Me, for that user only.

Do not rely on client-side filtering. Enforce all audience and relationship checks in database RLS and/or trusted backend queries. The Home page must never fetch unauthorized rows and then hide them in JavaScript.

## 12. Discovery and left-rail shortcuts

### Left rail
1. Profile summary: avatar, display name, “My Profile” link.
2. Your Network: Friends, Friend Requests, Followers, Following, Blocked Accounts.
3. Account & Support: Security & Privacy, Help & Support.

Counts are shown only when the corresponding authoritative count is available. Do not show placeholder numbers.

### Right rail
1. Explore NEXTGEN: Education, Business, Tools, Design, Developer, Features.
2. Community: Open Community.
3. Optional “People you may know” only if a real recommendation source and privacy-safe explanation exist.

Do not show fake Trending Topics, fake active users, made-up engagement metrics or arbitrary promotional cards.

## 13. Navigation, full-page routes and deep links

### 13.1 Navigation principle — destination pages must open completely

Use a route-based navigation model. A navigation action must resolve to the intended destination page, not merely change a heading, scroll to an unrelated section, or leave the user on a half-rendered Home shell. Each destination owns its page content, page-level loading/error/empty states, permissions and data queries.

- **Full page:** Profile, Friends, Messages, Notifications, Search, Explore, Community, Settings and each approved product module open as their own complete page within the shared NEXTGEN application shell.
- **Full screen:** Story viewing opens a dedicated full-viewport Story Viewer. It must not be constrained to the Home feed card or a small modal. Story creation opens a dedicated editor experience (full-screen on mobile; a spacious, accessible editor page/panel on larger screens).
- **Modal or sheet:** Reserve overlays for short contextual actions such as Share, Report, confirmation and small pickers. Do not use a modal as a substitute for a destination that needs its own page, navigation history or direct URL.
- **No fake navigation:** Every visible link/button must have a real destination/action. If a destination is not implemented, do not make it look enabled; show a clearly disabled/not-yet-available state or omit it.
- **No partial-page illusion:** A destination is not complete merely because its title or outer frame appears. Its primary content, required data state, actions, error recovery and permission behavior must be implemented before it is marked complete.
- **Preserve shared shell:** Full-page navigation may retain the global header/navigation where appropriate, but the destination's main content must occupy the page's main region and must not be clipped by Home columns or Home-specific containers. Full-screen Story Viewer intentionally hides/collapses the normal shell while open and restores it on close.
- **Responsive completion:** Each destination must have its own mobile, tablet and desktop layout rules. A desktop layout squeezed into a mobile viewport does not count as a complete page.
- **Accessible transitions:** Set a meaningful page title, move focus to the new page heading/main region after navigation, expose the active navigation item with `aria-current="page"`, and support keyboard navigation.
- **Authentication/authorization:** Check session and permission before returning protected page data. Redirect signed-out users to sign-in with a safe return destination; do not briefly render protected content before redirecting.

### 13.2 Proposed route map

These are proposed canonical route patterns for the architecture. They are not a claim that the routes already exist or work in the current website. Before implementation, compare them with the repository's actual router and preserve any established canonical URLs or redirects.

| User action | Proposed route | Required destination behavior |
|---|---|---|
| Brand / Home | `/` | Complete Home feed page |
| Add Story | `/story/create` | Dedicated Story Editor |
| Open a Story | `/story/:storyId` | Full-screen Story Viewer; authorize story before media delivery |
| Open a user's profile | `/profile/:userId` | Complete public/profile page; owner-only edit controls |
| Friends | `/friends` | Complete Friends and relationship page |
| Messages | `/messages` | Messaging inbox; a conversation may use `/messages/:conversationId` |
| Notifications | `/notifications` | Complete notification inbox; links resolve to the permitted target |
| Search | `/search` | Search page with query state in URL where appropriate |
| Explore | `/explore` | Complete discovery page |
| Community | `/community` | Community landing page; group detail may use `/community/:groupId` |
| Settings | `/settings` | Settings landing page; subsections may use nested routes |
| Open a post | `/post/:postId` | Complete post detail and discussion page, after access check |

Route names and parameter shapes must be reconciled with the actual app router before coding. Never expose private data merely because a user knows or guesses an identifier.

### 13.3 Route transition and history rules

1. Use real anchors/links for navigable destinations so they support open-in-new-tab, copy-link and browser navigation. Use buttons for actions that do not navigate.
2. Update the URL when a meaningful destination opens. Directly loading, refreshing or sharing an authorized route must resolve to the same destination.
3. Browser Back returns to the previous meaningful route. Browser Forward restores the next route. Do not trap users in a modal-like history loop.
4. Opening a post/comment from Notifications should preserve a useful return path to Notifications; opening a profile from a post should return to that post when Back is used.
5. Opening a Story Viewer from Home should return to the same Home context/scroll position when closed or when browser Back is used. Next/previous Story navigation stays within the viewer's authorized story sequence.
6. A refresh on a nested route must not fall through to a generic hosting 404. Configure and verify the hosting/router fallback for the app's actual routing strategy.
7. Invalid, deleted, expired or inaccessible resources show a complete safe Not Found / Unavailable state. Do not reveal whether a private resource exists.
8. Expired sessions return the user to sign-in with a validated return path. Never replay a write action automatically after reauthentication without user confirmation.

### 13.4 Full-page completion contract

A destination page is considered structurally complete only when all applicable items below are satisfied:

- It has a stable canonical route and can be opened directly and refreshed.
- It renders its own complete page layout, not only a heading, placeholder card or Home section.
- It has defined loading, populated, empty, error, retry, not-found and permission-denied states as applicable.
- Its primary controls perform their documented actions; unavailable features are not falsely presented as working.
- It loads only data the current user is allowed to access, enforced by backend/RLS rather than client-side hiding.
- It handles narrow screens, keyboard access, focus, browser Back/Forward and long content.
- It does not lose the user's safe draft or navigation context on recoverable errors.
- Automated and manual tests cover direct URL, refresh, navigation, permissions, responsive layouts and failure states before release.

### 13.5 Home-owned navigation behavior

- Brand/Home and Home nav return to `/`.
- Author name/avatar opens the public profile route, not the signed-in user's edit form by default.
- Comment/reply notification opens the parent post and scrolls to the target comment when permitted.
- Shared post URL uses a canonical stable post identifier. Query/hash routing is acceptable as a transition, but final route semantics must not leak private post data or bypass access checks.
- Search action opens global Search; Find People remains a contextual Friends destination.
- Messages opens Messaging; Notifications opens the notifications inbox.
- Explore cards open their dedicated module landing pages.
- Browser Back returns to the previous meaningful page/state; opening a post from a notification should not unexpectedly dump the user at Home root.

## 14. Data ownership and proposed data contract

The current code references `home_feed_posts`, `home_feed_likes`, `home_feed_comments` and the `home-feed` storage bucket. The following is a logical contract, not a claim that every column, constraint or policy currently exists:

- **Post:** id, author_user_id, body, audience, media references, created_at, updated_at, deleted_at/moderation state.
- **Reaction:** id, post_id, user_id, reaction_type, created_at; unique(post_id, user_id).
- **Comment:** id, post_id, author_user_id, parent_comment_id, body, created_at, updated_at, deleted_at.
- **Share/Reshare:** id, original_post_id, sharer_user_id, optional commentary, audience, created_at; only if Share-to-feed is approved.
- **Saved Post:** user_id, post_id, created_at; private to the saver.
- **Moderation Report:** id, reporter_user_id, target_type, target_id, reason, details, status, created_at; private to authorized moderation roles.
- **Media object:** private storage path, owner, content type, byte size, created_at; access via policy-checked signed URL.

Supabase is the source of truth. Do not use localStorage as the authoritative post, reaction, comment, audience or permission store. Never trust client-provided author identity, counts, role, or audience access.

## 15. Permissions matrix

| Action | Signed out | Signed-in viewer | Post owner | Authorized moderator |
|---|---|---|---|---|
| View public post | Yes, if public policy allows | Yes | Yes | Yes, within scope |
| View Friends post | No, unless eligible relationship under policy | Accepted friend only | Yes | Only if moderation policy grants access |
| View Only Me post | No | No | Yes | Only if explicitly authorized by policy |
| Create post | No | Yes | Yes | Yes as their own account |
| React/comment | No | Yes, if post is visible and interaction allowed | Yes | Yes, if allowed |
| Edit/delete post | No | No | Own post only | Moderation action only, audited |
| Edit/delete comment | No | No | Own comment only | Moderation action only, audited |
| Report | No | Yes, where eligible | Not own content | Staff may triage, not file as user report |
| Save post | No | Yes, if visible | Yes | Yes, if visible |
| Share link | Public link only if policy allows | If visible | Yes | If visible |

Moderator access is scoped and does not automatically grant global access to private content. Admin/Owner access must follow the separate role and audit specification.


### 15.1 Role hierarchy and authority boundaries

Roles are capabilities assigned by the trusted authorization service, not labels supplied by the browser. A user may hold only the permissions explicitly granted to that account and scope.

| Role | Allowed scope | Explicit boundary |
|---|---|---|
| User | Own profile, posts, stories, comments, privacy settings, saved items, reports and sessions | Cannot moderate other users' content or access staff/Owner tools |
| Moderator | Only assigned moderation queues, content scopes or workspace tasks | No global user administration, billing control, role assignment, system settings or private-message browsing |
| Admin | Only the operational areas and actions individually assigned by Owner | No automatic access to every admin feature; cannot grant Owner/Super Admin privileges |
| Super Admin | Elevated capabilities explicitly granted by Owner, each recorded as a permission grant | No self-escalation, no transfer of Owner ownership, and no unrestricted access to private content |
| Owner | Highest platform governance and configuration authority | Sensitive actions remain authenticated, confirmed and audited; Owner status is not a reason to expose users' private messages or private media by default |

- The Owner Panel is a separate, protected workspace and must never appear inside the ordinary User Panel.
- The User Panel must not render Admin/Owner navigation or controls.
- A role is not a permission bundle that silently grants unrelated powers. Use named permissions and explicit scopes (for example, `reports.review`, `posts.moderate`, `users.suspend`, `billing.review`, `roles.assign`).
- Only the Owner may grant or revoke Super Admin authority. Owner-controlled delegation must specify the exact permission, target scope, expiry (where appropriate), reason and audit record.
- Admins and Super Admins may delegate only those narrowly scoped permissions that the Owner explicitly allows them to delegate. No one may grant themselves a permission.
- All role and permission checks must be performed by trusted backend/database policy on every read and write. UI hiding is supplementary only.

### 15.2 User privacy and content controls

Place user-facing privacy controls at **My Profile → Privacy Settings** (the dedicated Privacy Center page). Keep the controls out of the Home feed itself; Home and the account menu may provide a clear shortcut, but must not duplicate the full settings interface.

The Privacy Center should own:
- Default post audience. The initial Home composer default is **Public**, with a per-post override for Public / Friends / Only Me. A user may change the saved default later; an explicit per-post choice applies only to that post.
- Who may comment on posts and who may reply to stories.
- Who may mention or tag the user; tag approval before an item appears on the user's profile.
- Story audience and whether story replies are allowed.
- Blocked accounts and the block/unblock controls.
- Saved Posts access (private to the saving account).
- Account discovery/search visibility and profile visibility controls, where supported by the product.
- Data export and account deletion entry points, with clear confirmation and recovery/retention explanation.

Privacy defaults must be conservative and clearly explained. A setting change affects future access checks immediately after the trusted service confirms it; cached feeds, search results, notifications, thumbnails, signed media URLs and realtime events must not preserve access that has been revoked.

Block behavior is global across feed, profile, search, comments, stories, messaging and notifications. Enforce the existing platform rule that after an unblock, the same two accounts cannot re-block each other for 16 hours; store and validate the cooldown in the trusted backend/database, never only in browser state.

### 15.3 Moderation Center — separate staff workspace

Reports and staff actions belong in a dedicated **Moderation Center**, not as extra controls on Home.

- Users can submit a report against eligible posts, comments, stories or accounts. The report is private; the reported account must not see the reporter's identity.
- Moderators see only queues and target scopes assigned to them. They can review, classify, request escalation and take only explicitly granted actions.
- Admins can manage only assigned moderation operations and cannot silently broaden their own permissions.
- Every moderation decision records actor, target, action, reason, timestamp, scope and outcome in an append-only audit trail.
- Content removal, warning, temporary restriction and suspension are distinct actions with reason, duration where relevant, confirmation and an appeal/review path.
- Emergency action must be narrowly scoped, time-bounded where possible and reviewed afterward.
- Moderation access does not grant unrestricted access to private messages or private media. Any exceptional evidence access requires a documented legal/policy basis, explicit authorization, minimum necessary scope and immutable audit logging.
- Reporters receive a status update where safe and appropriate; report details remain confidential.

### 15.4 Activity & Security Center

Place security and session controls in a dedicated **Activity & Security Center** under Account Settings.

- Show recent sign-in/session activity using trustworthy server records, with device/browser and approximate activity time only when available.
- Allow the user to revoke an individual session or all other sessions.
- Provide MFA/security-method management and security alerts, subject to the authentication system's actual supported capabilities.
- Show account-security events such as password/email changes and role changes where appropriate.
- Never expose passwords, OTPs, recovery secrets or full session tokens in the UI, logs or audit views.
- Sensitive Owner/Admin actions require fresh authentication or MFA where supported, confirmation, a reason for high-impact changes and an audit record.

### 15.5 Owner governance and sensitive-action controls

Owner-only governance belongs in the separate Owner Panel. It may include:
- Role and permission assignment/revocation with scope and reason.
- Moderation policy, report escalation and appeals configuration.
- Abuse/rate-limit policy and platform safety controls.
- Storage/media retention and expiry policy.
- Maintenance mode and service health/operational status.
- Subscription/payment configuration and financial review, isolated from ordinary moderation permissions.
- Audit-log review and security incident response.

Require a confirmation step for destructive or high-impact actions: permanent deletion, suspension/ban, role changes, permission changes, storage/retention changes, payment configuration and maintenance-mode activation. Record before/after values where safe, actor, reason, timestamp and outcome. Never put these controls on Home or expose them to ordinary users.

### 15.6 Home page permission-aware presentation

Home itself should expose only the actions relevant to the current viewer:
- User-owned actions: create/edit/delete own post, set audience, create/delete own story, manage own comment, save/unsave, hide a feed item, report eligible content and open block controls.
- Viewer actions: react/comment/share only when the content is visible and its owner permits the interaction.
- Staff actions: no moderation controls in the normal Home layout. Staff use their dedicated Moderation Center and only within assigned scope.
- Owner/Admin actions: no Owner Panel shortcut or global controls in the Home feed. Entry to staff workspaces occurs through their separate protected shell after server-side authorization.

Every denied action must fail safely at the API/database boundary even if a client manually crafts a request. Do not return hidden content, private media, report identities or permission metadata to unauthorized clients.

### 15.7 Permission and privacy acceptance tests

Before release, automated tests must prove at minimum:
- User A cannot read User B's Only Me post; a non-friend cannot read a Friends post.
- User C cannot read any private A↔B direct-message content or private media.
- A moderator cannot access unassigned queues, global Owner settings or private messages.
- Admin/Super Admin cannot perform permissions they were not explicitly granted; no role can self-escalate.
- Only Owner-authorized grants can change Super Admin permissions; every grant/revocation is audited.
- A reporter's identity and report details are not exposed to the reported user or unrelated users.
- Blocking immediately removes access across all relevant surfaces; the 16-hour re-block cooldown is enforced server-side.
- Revoked sessions stop authorizing subsequent requests.
- Removing or expiring a story revokes its media/thumbnail access, including stale links and realtime payloads.
- UI tests verify that User Panel contains no Admin/Owner controls, but security tests independently verify backend denial.


## 16. Loading, empty, error and edge states

- Initial loading: skeletons with stable card geometry; avoid layout jump.
- Empty feed: explain that no eligible posts are available; actions to create post or find people.
- Empty comments: simple prompt to start discussion.
- Composer validation: inline message; preserve draft.
- Uploading/publishing: progress state; disable duplicate submit; allow safe cancel only before commit.
- Upload failed: preserve text and allow retry.
- Post save failed: preserve draft; clean orphan media if necessary.
- Feed query failed: show retry and keep existing cards where possible.
- Partial reaction/comment failure: do not fabricate zero counts; show unavailable state or retry.
- Realtime disconnected: show unobtrusive stale/live status and retain manual refresh.
- Post deleted/private/blocked after opening: show “This post is no longer available” without exposing content.
- Permission denied: explain access is restricted; do not expose whether a hidden record exists.
- Offline: disable network-dependent actions with retry; do not lose the unsent draft.
- Session expired: ask user to sign in again; never silently post as another account.

## 17. Accessibility, safety and responsive interaction

- Semantic landmarks: header, nav, main, complementary rails, article, form.
- Every icon-only action has an accessible name.
- Keyboard users can reach all actions; dialogs trap/restore focus correctly and Escape closes non-destructive dialogs.
- Focus is returned to the initiating control after a dialog closes.
- Status messages use live regions; errors are not communicated by color alone.
- Text contrast and visible focus meet accessible contrast expectations.
- Images have meaningful alt text or empty alt for decorative media.
- Use safe text rendering; escape user content; do not use raw HTML injection.
- Add rate limits, spam controls, abuse reporting and server-side validation to the service design.
- Respect reduced-motion preference and avoid forced animation.

## 18. Recommended implementation sequence (architecture order, not test results)

1. Shared shell and responsive Home layout, including the Stories tray placement.
2. Feed query contract and server-side audience/RLS rules.
3. Composer and protected photo upload lifecycle.
4. Video processing/storage pipeline and video post publishing (before enabling Add Video).
5. Story data model, audience/RLS, protected media delivery and backend expiry (before enabling Stories).
6. Story composer, viewer, tap-zone navigation, video auto-advance, privacy and optional private replies/viewer list.
7. Post card and ownership menu.
8. Reactions and accurate counts.
9. Comment/reply thread and ownership actions.
10. Share sheet and canonical post deep links.
11. Save/report flows and moderation handoff.
12. Pagination, realtime update behavior, recovery states, accessibility and responsive polish.

Keep each stage behind the same documented contracts. Do not introduce a new Home-only data model if an existing approved social model already owns the same entity.

## 19. Acceptance criteria for architecture handoff

A developer should be able to implement Home without guessing:
- [ ] Page purpose and non-goals are clear.
- [ ] Desktop/tablet/mobile layout and content order are specified.
- [ ] Every visible button has a defined action and destination.
- [ ] Composer fields, photo/video validation, upload and publish lifecycle are specified.
- [ ] Stories tray placement, Add Story flow, viewer, privacy, 24-hour expiry and archive boundary are specified.
- [ ] Like/Unlike/reaction replacement behavior is specified.
- [ ] Comment/reply/edit/delete behavior is specified.
- [ ] Share-link vs reshare behavior is distinguished.
- [ ] Save/report/owner/moderator actions and privacy are specified.
- [ ] Public/Friends/Only Me visibility is enforced before data reaches the client.
- [ ] Data ownership, persistence, RLS and storage expectations are documented.
- [ ] Loading/empty/error/offline/permission states are specified.
- [ ] Navigation and deep links are specified.
- [ ] Accessibility and responsive behavior are specified.
- [ ] Unconfirmed schema/API decisions are labelled as proposed, not existing.
- [ ] Functional testing and production rollout remain separate release gates.

## 20. Out of scope for this Home page specification

Profile editing, Friends management, private Messaging, group management, Business tools, Education learning flows, Admin moderation console and Owner global controls remain owned by their respective pages/workspaces. Home may link to them but must not duplicate their full functionality.

**Completion boundary:** Home page architecture is complete when this specification is accepted as the implementation contract and any product decisions explicitly marked as proposed are resolved. It does not mean the implementation is complete, tested or deployed.


## 21. Product experience strategy — why users choose NEXTGEN

The goal is not to copy Facebook's interface or maximize compulsive screen time. NEXTGEN should earn repeat visits by combining useful social connection, meaningful discovery, creator ownership, learning and trusted community in one coherent experience. Every return loop must provide user value and remain under user control.

### 21.1 Product promise

**“Your people, your interests, your opportunities — together in NEXTGEN.”**

The Home page should answer five questions immediately:
1. What has happened with people and communities I care about?
2. Is there something worth responding to?
3. Can I share something easily and control who sees it?
4. Can I discover a useful person, community, learning resource or tool?
5. Can I continue an activity I intentionally started earlier?

### 21.2 Home information architecture — exact placement

**Global header (persistent):**
- Left: NEXTGEN logo → Home.
- Center/primary: Home, Friends, Features, More.
- Right: Search, Messages, Notifications, account menu.
- Header must remain compact; unread badges only show authoritative non-zero counts.

**Left rail (desktop only; collapsible on tablet):**
1. Profile identity card → Profile page.
2. Friends and requests → Friends page.
3. Saved Posts → Saved page.
4. Groups/Communities → Community page.
5. Recently visited NEXTGEN modules → destinations the user has actually opened; never fabricated.
6. Privacy & Security shortcut → relevant account settings.

**Center column (all devices; primary focus):**
1. Home heading and feed scope.
2. Stories tray.
3. Composer.
4. Optional “Continue where you left off” card, only when there is a real unfinished user-initiated activity (draft, saved item, or opted-in course/task); dismissible.
5. Feed cards.
6. Contextual discovery card inserted at a restrained interval, only when relevant and permission-safe.
7. Cursor-based “Load more”; never infinite-scroll in a way that removes the user's sense of position or control.

**Right rail (desktop only; below center content on tablet; hidden behind a Discover entry on mobile):**
1. NEXTGEN Discover: relevant people, communities and modules.
2. Community highlights from sources the user can access.
3. Useful upcoming events or learning opportunities only when backed by real data.
4. “Your week on NEXTGEN” only as an optional, privacy-respecting summary based on real activity and with clear controls.

Do not fill empty space with advertisements, fake trending lists, fake active-user counts or repetitive promotional cards.

### 21.3 Feed modes and relevance

- **For You:** explainable relevance ranking using followed/friend relationships, declared interests and explicit feedback. Include freshness and diversity; do not let one creator or topic dominate.
- **Friends:** chronological or clearly explained friend-network feed, including the user's own eligible posts.
- **Latest:** strictly chronological from the selected eligible audience; no ranking or hidden boosts.
- A user can understand why a post appears (for example: “Because you are friends” or “Because you follow this topic”).
- Interested / Not Interested changes future recommendations; it never silently subscribes the user, sends a notification, or repeats a dismissed item.
- Provide “Why am I seeing this?”, “Show less like this”, “Hide”, and “Reset feed preferences”.
- Keep Public/Friends/Only Me eligibility and block exclusions upstream of ranking. Ranking must never reveal an otherwise inaccessible post.

### 21.4 Story experience

- Stories tray sits directly below feed scope and above the composer.
- “Your Story” is always the first tile for signed-in users; then eligible friends' stories, ordered by unviewed-first and recency, with a clear viewed state.
- Photo and video story cards use the same visual frame and show a subtle video indicator.
- Viewer: full-screen media, progress at top, author identity, Close at top-right; right-side tap advances, left-side tap goes back, video end advances automatically. No visible Next/Previous buttons.
- Close returns to the originating Home scroll position. It stops playback immediately.
- Sound state is obvious and user-controlled; autoplay starts muted where browser policy requires it.
- Story owner can see permitted viewer information; viewer identity is not exposed to other viewers.
- Expiry, archive, audience, block and deletion rules must be consistent between tray, viewer, storage and database.

### 21.5 Composer and creator experience

- Composer is immediately after Stories, with a clear prompt (“What would you like to share?”).
- Primary actions: Text, Photo, Video, Feeling/Activity, Audience.
- Drafts are visibly labelled and user-controlled; never publish automatically.
- Before publish, audience is visible and easy to change.
- Post-publish confirmation offers “View post” and “Share link”; do not force a follow-up action.
- Creator controls remain discoverable on every own post: edit, audience, save, delete.
- Media upload progress, retry and cancellation are explicit. Do not claim a post is published until the server confirms it.

### 21.6 Meaningful repeat-use loops (user-benefit based)

1. **Connection loop:** relevant update → thoughtful response → reply/notification → return to the conversation.
2. **Creator loop:** publish → audience feedback → useful insights → optional next post.
3. **Discovery loop:** discover a person/topic/community → inspect context → follow/join only with consent → see relevant updates.
4. **Learning/opportunity loop:** optional learning or event card → open dedicated module → resume only if the user chooses.
5. **Save-and-return loop:** save an item → find it in Saved → resume or remove it.

For every loop:
- Give the user a clear reason to return and a clear way to stop.
- Notifications are opt-in by category, batched where appropriate, quiet-hour aware and easy to mute.
- No deceptive red badges, artificial urgency, forced streaks, infinite autoplay outside an explicitly opened viewer, or guilt-based “you are missing out” copy.
- Provide session controls, notification controls and a chronological feed option.

### 21.7 Trust, safety and user control

- Visibility is determined by server-side permissions before content is delivered.
- Block means no unintended profile, story, post, comment, recommendation or interaction exposure across the platform.
- Report flow is private, gives a confirmation and provides a status path without exposing reporter identity to the reported user.
- Recommendation explanations and preference reset are available.
- Provide accessible content controls: mute/unmute, reduce motion, hide media previews, alt text and captions where supported.
- Never invent engagement counts, online presence, testimonials or popularity indicators.
- User data export, account controls and notification preferences remain accessible without searching through the feed.

### 21.8 Visual design system direction

- Premium, calm sky-blue and white foundation; readable dark text and consistent contrast.
- One clear primary action per surface; secondary actions use quiet text/icon controls.
- Cards share consistent radius, spacing, border and elevation; avoid excessive gradients and decorative effects.
- Feed content remains visually dominant; rails and promotions stay secondary.
- Story tiles, post media and composer controls use consistent proportions and predictable responsive behavior.
- Motion is brief, purposeful, reduced when the user requests reduced motion, and never used to delay access to content.

### 21.9 Success measures (quality, not addiction)

Measure:
- Meaningful conversations started and replies received.
- User-rated relevance and usefulness of the feed.
- Successful creator publishing and upload reliability.
- Saves that users later revisit.
- Discovery that results in voluntary follows, joins or module visits.
- Report handling quality, privacy incidents and unwanted-notification rates.
- Accessibility, load performance and error-free sessions.

Do not optimize solely for minutes watched, scroll depth, notification opens or raw daily visits. A shorter session that helps someone accomplish their goal is a successful experience.

## 22. Developer handoff boundary

This document is the product and UX architecture contract. The implementing developer owns:
- all frontend/backend code and database changes;
- API and schema design details not yet approved;
- security review, automated and manual testing;
- accessibility verification and device/browser testing;
- deployment, monitoring, rollback and production readiness.

The architect's role is to define page hierarchy, user journeys, interaction rules, states, permissions intent, design principles and acceptance expectations. No implementation or test completion is implied by this document.


## 23. Advanced Post System — product and UX architecture

**Purpose:** Make publishing on NEXTGEN expressive, accessible and useful while keeping the composer understandable. This section extends the Home architecture; it does not assert that the proposed post types or supporting backend services are implemented.

### 23.1 Post type taxonomy

The composer should present a small, scannable set of primary choices. Advanced types open a focused creation flow rather than placing every field in the default composer.

**Core post types**
1. **Text post:** plain text, optional supported background/style treatment, links and line breaks. Text remains readable and selectable; decorative backgrounds must not reduce contrast.
2. **Photo / album post:** one or multiple images, caption, accessible alt-text entry, preview, reorder and remove. Multi-image publishing remains gated until storage, limits, processing and moderation are implemented.
3. **Video post:** caption, preview, processing status, captions/subtitles where available and accessible playback controls. Keep disabled until trusted server-side validation, processing/transcoding, protected storage, limits and moderation are ready.
4. **Poll post:** question plus 2–6 answer options, optional close time, one vote per account by default, change-vote policy disclosed before voting, results visibility policy disclosed before voting, and closed/results state.
5. **Feeling / Activity post:** optional structured feeling/activity label attached to a normal text/media post. The user can remove it; do not infer or publish sensitive personal attributes.
6. **Event post (lightweight):** title, description, date/time with timezone, optional location or online link, host and visibility. Full RSVP, ticketing or event management belongs to a dedicated Events module if approved; Home only previews and links to it.
7. **Link preview post:** user-provided URL, safe fetched title/description/image preview, editable accompanying text and clear remove-preview control. Treat remote metadata as untrusted; do not execute embedded scripts or expose private URLs.

**Special / advanced post types**
8. **Featured post:** author-controlled highlight or pin on their own profile/page where that surface supports it. Clearly label it as Featured; never sell ranking or silently boost it in other people's feeds. The user can unfeature/unpin it.
9. **Question post:** a clear question prompt with optional topic tag; responses use the standard comment thread initially. Do not create a separate Q&A product inside Home.
10. **Collaboration post:** proposed co-author workflow. The initiating author invites another eligible account; the invitee must accept before their name appears as co-author. Both co-authors' permissions and edit/removal consequences must be explained. If the collaboration service is not ready, hide this option.
11. **Achievement post:** user-authored milestone or accomplishment with optional media. It is not a platform-verified credential unless a separate trusted verification process exists; never display an unearned verification badge.
12. **Interactive post:** a controlled umbrella for supported participation formats such as polls or a question prompt, not a vague button. Each interactive format must disclose what participation records, who can see results and when it closes.

### 23.2 Composer information architecture

**Default composer (Home):**
- Prompt: “What would you like to share?”
- Text field.
- Audience selector visibly set to the user's last explicitly chosen audience, with the current value always shown and easy to change.
- Compact primary shortcuts: Photo, Video (only when enabled), Poll, Feeling/Activity.
- “More” opens Question, Event, Link and any enabled advanced type.
- Preview of selected media or structured content.
- Primary Publish button; secondary Save draft / Discard controls only where draft support exists.

**Creation flow:**
1. Choose a type or start with text.
2. Enter content and required fields; show inline guidance and limits.
3. Add optional media/metadata.
4. Select audience and interaction permissions.
5. Review a preview that reflects the actual audience and layout.
6. Publish explicitly; show progress and prevent duplicate submissions.
7. Confirm only after the server reports success; offer View post and Copy link without forcing either.

The user must be able to go back to edit without losing entered content. Switching post type must warn before discarding incompatible fields and preserve compatible text/media where safe. No type may publish automatically.

### 23.3 Feed card anatomy and visual hierarchy

Use one consistent post-card shell for every type:
1. Author identity, timestamp and permitted audience label.
2. Optional type marker (Poll, Question, Event, Featured, Collaboration, Achievement) with restrained styling.
3. Main content and media.
4. Type-specific interaction block, if any.
5. Real engagement summary, subject to visibility rules.
6. Standard actions: React, Comment, Share; Save and Report in overflow where applicable.

Type-specific presentation:
- Text: comfortable line length and readable typography.
- Photo/album: responsive image grid; tapping opens an accessible viewer; show album count only when true.
- Video: stable thumbnail/aspect ratio, explicit play control, captions and playback controls; never force audio autoplay.
- Poll: options as clear selectable rows, visible selected/voted state, submit/confirmation state, then results according to the declared policy. Do not reveal interim results when the poll owner selected results-after-vote/close.
- Feeling/activity: small contextual label, subordinate to the author's actual message.
- Event: concise date/time and location/online indicator; CTA opens the event destination, not an invented RSVP action.
- Link: preview domain and title, safe thumbnail, open-link affordance; avoid misleading preview metadata.
- Featured: subtle “Featured by author” marker; pinning changes only the owner's supported profile ordering, not global feed ranking.
- Question: visually emphasize the question sentence; responses remain in the comment thread.
- Collaboration: show accepted co-authors only; pending invitations are private to invitees and initiator.
- Achievement: show user-provided context; no false “verified” language.
- Interactive: clearly state the action and what happens after participation.

### 23.4 Audience, interaction and permission rules

- Every post type inherits the platform's Public / Friends / Only Me audience policy unless a dedicated, explicitly approved policy is documented.
- Audience eligibility is checked in the trusted backend/database before returning post content, media, previews, poll results, comments, counts, search results, notifications or realtime events.
- A post's owner may edit or delete it. Co-author controls apply only after accepted collaboration and must be explicitly defined; an invited user cannot edit before acceptance.
- Poll participation is one account per poll by default; enforce uniqueness server-side. Do not expose voter identities publicly by default. If a poll is anonymous, no public or ordinary owner-facing UI may reveal individual voters.
- Only the owner can pin/feature their own content on a supported surface. No paid or hidden feed boost is implied.
- Reports are private; reporter identity is never exposed to the reported user.
- Block and audience restrictions apply consistently to every type, including link previews, album images, poll results and event details.
- Reshares preserve original attribution and never broaden the source audience.

### 23.5 Draft, edit, delete and lifecycle

- Drafts are private to their author and are never visible in feeds, search, notifications or public APIs.
- Publishing is always an explicit user action.
- Editing a structured post revalidates required fields and permissions; show an edited marker only if the product's policy defines it.
- Deleting a post immediately revokes ordinary viewer access to content and media; backend retention/moderation rules govern any restricted audit copy.
- Expired or closed interactive content must display an accurate closed state and must not accept further participation.
- If upload or publish fails, preserve recoverable content and explain the failed step; do not create duplicate posts on retry.

### 23.6 Accessibility and content safety

- All controls have accessible names, keyboard operation, visible focus and touch-friendly targets.
- Poll choices expose selected state and results in screen-reader-readable text; charts are not the only way to communicate results.
- Media supports alt text and captions/subtitles where applicable.
- Do not rely on color alone for audience, selected, closed or error states.
- Render user text safely; sanitize link previews and validate media server-side.
- Provide report, hide and block paths without exposing sensitive reporter information.
- Respect reduced motion, data-saving preferences and user-controlled playback.
- Do not use fake engagement, false scarcity, forced streaks, misleading verification or guilt-based prompts to increase posting.

### 23.7 Recommended release order and feature gates

**Stage A — reliable core:** Text, single-photo post, audience selection, preview, publish/edit/delete, standard feed card and safe link copy. Preserve the existing verified baseline; implementation owner must inspect current code and tests before changing it.

**Stage B — media expansion:** Multi-photo albums and video only after protected storage, trusted validation, processing, limits, moderation, accessibility and recovery behavior are ready.

**Stage C — participation:** Poll and Question, including server-side vote uniqueness, result visibility, close state and abuse controls.

**Stage D — contextual publishing:** Feeling/Activity, safe Link Preview and lightweight Event preview with clear ownership boundaries.

**Stage E — advanced creator formats:** Featured, Collaboration and Achievement only after permissions, attribution, invitation/acceptance, removal and verification rules are approved and tested.

A feature that has not passed its backend/security and UX release gates must remain hidden or clearly disabled; a visual control alone is not an implemented feature.

### 23.8 Developer handoff and acceptance criteria

The implementing developer must produce the code, data/API design, security review and automated/manual tests. Before release, verify:
- [ ] Every enabled post type has a complete create, preview, publish, read, edit and delete lifecycle as applicable.
- [ ] Unavailable types are not presented as working controls.
- [ ] Public / Friends / Only Me and block rules are enforced server-side for every post type and its derived data.
- [ ] Poll voting cannot be duplicated or altered by crafted client requests; anonymous poll rules are respected.
- [ ] Collaboration names appear only after explicit acceptance; permissions and attribution are correct.
- [ ] Featured content does not receive hidden global ranking boosts.
- [ ] Link previews and uploaded media cannot execute untrusted content or bypass access controls.
- [ ] Failed uploads/publishing preserve recoverable drafts and retries do not duplicate posts.
- [ ] Keyboard, screen-reader, reduced-motion, responsive and data-saving behavior is verified.
- [ ] Feed cards show only genuine counts and authorized metadata.
- [ ] Privacy, block, report and deletion behavior is tested across feed, profile, search, notifications and realtime delivery.

**Status boundary:** Section 23 is an architecture proposal for developer handoff. It does not mean these post types are coded, tested, merged into Main or deployed.


## 24. Final product direction — Creative & Interactive Publishing System

**Approved product direction:** NEXTGEN Post System is to be designed as a **Creative & Interactive Publishing System**, not merely a Facebook-style status-posting feature.

The system should let people publish ideas, stories, media, questions, polls, events and creator work; participate meaningfully; and discover the real people and accounts behind content. Creative formats must remain easy to understand, accessible, privacy-aware and user-controlled. The product must earn repeat use through genuine usefulness rather than manipulative engagement mechanics.

This direction is the product-level north star for Sections 23 and all future Post System UX decisions. It does not itself certify implementation, testing, Main-branch merge or production release.

## 24.1 Post author identity and profile navigation — required behavior

Every feed post and post-detail view must clearly identify the account that published it.

**Author row:**
- Show the publishing account's current permitted profile photo/avatar and display name at the top of the post.
- The display name and avatar are both interactive profile links.
- Selecting either opens that exact account's profile page, not a search result, a similarly named account, or the post author's own profile by mistake.
- The destination must use the stable account/user identity from the trusted post record; never resolve the destination using display-name text alone.
- Show the post timestamp and permitted audience indicator alongside the author identity.
- If the author is a Page/Organization/Community identity rather than an individual account, route to that identity's correct profile/page destination and label it accurately. Do not imply an individual authored it when a publishing Page did.

**Identity and attribution rules:**
- The displayed author must be the account that actually published the post, based on the authenticated server-side author identity.
- Never trust a client-supplied author name, avatar URL, user ID or role as proof of authorship.
- If co-authoring is enabled, show the primary publisher and accepted co-authors distinctly; each displayed identity links to its own profile. Pending invitations must not appear as co-authors.
- If a post is edited, preserve its original author attribution unless an explicitly approved ownership-transfer feature exists. Editing must not silently change the author.
- If the account changes its display name or profile photo, use the current permitted profile identity in the author row while preserving the stable account identity and original post attribution.
- Deleted, suspended, blocked or unavailable accounts must resolve to a safe unavailable/restricted profile state according to platform policy; do not leak private profile fields.
- Clicking the author identity must not bypass profile privacy, block rules, account restrictions or post visibility checks.

**Navigation behavior:**
1. User sees a post in Home, a profile feed, a saved-post view or a permitted shared-post destination.
2. User taps/clicks the author's avatar or display name.
3. NEXTGEN opens that exact author's profile route.
4. The profile page independently checks whether the viewer may see profile details and posts.
5. Browser Back returns the viewer to the originating surface and, where practical, restores the previous scroll position.

The post itself remains independently clickable only through its intended content/detail affordance; tapping the author identity must not accidentally trigger the post's media viewer or another card action. Provide keyboard focus, accessible link names and touch-friendly hit areas.

## 24.2 Author identity acceptance criteria for developer verification

- [ ] Every post type displays the correct publishing identity.
- [ ] Both avatar and display name navigate to the same exact account profile.
- [ ] Navigation is based on a stable trusted account identifier, never a display-name lookup.
- [ ] Page/Organization/Community publishers route to the correct identity type.
- [ ] Accepted co-authors are shown and linked accurately; pending invitees are not shown.
- [ ] Editing a post does not change its author attribution.
- [ ] Profile privacy, block, suspension and account restrictions remain enforced after navigation.
- [ ] Author links work by keyboard, touch and assistive technology.
- [ ] Returning from the profile preserves the originating feed/post context where practical.

**Developer boundary:** The developer owns implementation and tests for these behaviors. This section is architecture only; it does not mean the behavior is currently implemented or verified.


## 25. Progressive Home Feed Loading — incremental, user-controlled delivery

**Approved direction:** Home must not load the entire feed and all media at once. Feed entries are delivered in small sequential batches as the user approaches the end of the currently rendered content. This is progressive pagination, not an uncontrolled infinite feed. The user's reading position and control take priority over automatic content insertion.

### 25.1 Initial load and subsequent batches
- On first entry, request a modest initial batch of eligible posts; the exact batch size is an implementation/performance decision to be validated on real devices and network conditions.
- As the user scrolls near the end of the currently rendered batch, request the next batch using a server-issued cursor.
- Append newly fetched posts after the existing list. Never replace the current list merely because another page arrived.
- Preserve already rendered posts and the user's current reading position while appending.
- Do not issue overlapping duplicate page requests for the same feed cursor. Guard concurrent automatic fetches so the same cursor cannot be requested repeatedly while a request is in progress.
- Loading is automatic as the user scrolls; do not add a manual **Load More** button or require the user to tap to continue the feed.
- When the server confirms there are no more eligible posts, show a calm end-of-feed state; do not keep requesting empty pages.

### 25.2 Stable pagination and duplicate prevention
- Use server-side cursor/keyset pagination, not offset pagination for an actively changing feed.
- The cursor must represent a deterministic ordering and include a stable unique tie-breaker (for example, publication timestamp plus post ID); the exact query/index design belongs to the developer.
- Apply the active feed scope, audience eligibility, block rules and ranking/order consistently to every page request.
- Deduplicate by stable post ID across the current session, including overlap caused by newly published posts or realtime updates.
- When the user changes feed scope or a filter, reset the cursor and load the new feed from its beginning; do not reuse a cursor from a different query.
- Expired, deleted, hidden or newly inaccessible posts must be revalidated according to the platform's privacy policy and must not remain visible merely because they were previously loaded.

### 25.3 New posts while the user is reading
- A newly published post must not be inserted above or inside the user's current reading position without their action.
- If realtime updates identify new posts while the user is away from the top, show a restrained **New posts available** notice or indicator.
- Selecting that notice may refresh/reconcile the top of the feed while preserving a clear route back to the previous reading position. Do not silently jump the page to the top.
- If the user is already at the top and has not begun reading, the product may offer a refresh affordance; still avoid disruptive layout shifts.
- Keep existing posts in place when new batches are appended. Do not reorder already rendered cards mid-session unless the user explicitly refreshes or changes the feed scope.

### 25.4 Media loading and performance
- Load post text and essential author/permission metadata first; defer off-screen image/video media until it approaches the viewport.
- Use responsive image variants and reserve the media's aspect-ratio/space before it loads to reduce layout shift.
- Do not download every video in the feed. Show a thumbnail/poster first and require an explicit play action; no audio autoplay.
- Respect data-saving and reduced-motion preferences. Any optional near-viewport prefetch must be bounded, cancellable and must not fetch the whole feed.
- Use accessible loading placeholders/skeletons that match the eventual card dimensions. Avoid flashing or shifting the reading position when media resolves.

### 25.5 Loading, slow network and failure states
- Show a small, non-blocking loading indicator while the next batch is being requested; keep existing posts readable and interactive.
- If a request fails or times out, retain all previously loaded posts and show a clear **Retry** action for that page.
- Retry the same logical cursor safely; the server/client request must be idempotent with respect to feed display so a retry cannot duplicate cards.
- Distinguish loading, retryable error, empty feed, and end-of-feed states. Do not show an endless spinner.
- If the user goes offline, preserve the rendered content and explain that more posts require a connection; resume only through a controlled retry when connectivity returns.

### 25.6 Accessibility and interaction
- Infinite/progressive loading must not steal keyboard or screen-reader focus when new posts append.
- Announce that more posts have loaded in a restrained accessible status message without reading every post aloud.
- Automatic loading must remain understandable to keyboard and screen-reader users; announce newly appended content without moving focus or requiring a manual pagination control.
- Maintain stable post identity and interaction state when appending; a reaction/comment in one card must not jump to another card after new data arrives.

### 25.7 Developer acceptance criteria
- [ ] Initial Home request returns only a bounded first batch, not the entire feed.
- [ ] Approaching the end loads the next cursor page and appends it without removing earlier posts.
- [ ] Scrolling near the end automatically requests the next cursor page; no manual Load More button is displayed.
- [ ] Cursor ordering is deterministic and remains correct when new posts are published concurrently.
- [ ] Duplicate post IDs are not rendered twice across page boundaries or realtime updates.
- [ ] Changing feed scope/filter resets pagination correctly.
- [ ] New posts do not force-insert into the user's current reading position; a clear refresh/new-post affordance is provided.
- [ ] Off-screen media is deferred; video is not downloaded/played indiscriminately.
- [ ] Slow network and failed requests preserve existing content and expose a working Retry path.
- [ ] End-of-feed, empty, loading, offline and error states are distinguishable.
- [ ] Keyboard, screen-reader, reduced-motion and data-saving behavior is verified.
- [ ] Feed permissions, RLS/backend visibility, block rules and deletion/expiry checks apply to every page and media request.

**Status boundary:** This section records the requested Home Feed architecture only. It is not an implementation or test report. The developer owns code, query/index design, performance measurements, security verification and tests. Main-branch merge and production release remain separate approval steps.


## 26. Home Page / News Feed — prioritized architecture completion roadmap

**Purpose:** Organize the remaining Home and News Feed work into a dependency-aware sequence so the developer can inspect the current implementation, preserve working behavior, and complete the highest-value foundations before expanding features. This roadmap is an architecture and handoff plan only. It does not authorize code changes, database migrations, tests, Main-branch merges or production deployment.

### 26.1 Product boundary and page composition

Keep Home focused on the social activities users come to do most often:
1. Shared global header and primary navigation (owned by the global application shell).
2. Home heading and feed-scope controls.
3. Stories tray.
4. Post composer.
5. News Feed cards and discussion entry points.
6. Progressive loading states.

Do not turn Home into a directory of every NEXTGEN module. Profile, Friends, Messaging, Community, Education, Events, Saved, Creator tools and other substantial experiences retain their own dedicated destinations. Home may link to them through the global navigation or a compact discovery rail, but must not duplicate their full workflows.

### 26.2 Work status vocabulary

Every developer handoff and progress report must classify each requirement as one of:
- **Existing — verified:** present in the current target branch and supported by a reproducible test or evidence.
- **Existing — unverified:** code or UI appears to exist, but behavior/security has not been demonstrated.
- **Needs improvement:** a working baseline exists but does not meet the target behavior or quality bar.
- **Missing:** no adequate implementation exists.
- **Blocked:** cannot safely proceed until a dependency, product decision or backend capability is resolved.

Do not describe a planned feature as implemented. Do not infer production readiness from the presence of a UI control or code file.

### 26.3 Phase 0 — baseline audit and preservation

**Goal:** Establish the actual state before implementation planning is converted into code tasks.

Developer deliverables:
- Inspect the latest intended Main and Development branch versions and identify the exact commit being audited.
- Map Home routes, shared shell, composer, feed query, post card, comments/replies, reactions, sharing, saved/report actions, stories and media storage to their actual files and backend objects.
- Inspect the complete relevant build, test, browser and server logs before proposing fixes.
- Record which existing flows work, fail, are partial, or are not covered by tests.
- Identify duplicate components, stale routes, dead controls, insecure client-only checks and performance bottlenecks.
- Preserve verified working behavior; propose the smallest safe change for each gap.

**Exit gate:** A baseline matrix with evidence, affected files/services, risks and test coverage is reviewed before feature implementation begins.

### 26.4 Phase 1 — secure feed foundation and reliable reading

**Goal:** Make the core feed trustworthy before adding more engagement formats.

Scope:
- Verify Public / Friends / Only Me visibility and block rules on every feed query, direct post route, media request, comment, count, preview, notification and realtime event.
- Verify that one user's private post or conversation-derived content cannot be exposed to another unauthorized account.
- Complete Section 25 progressive cursor loading: bounded first batch, automatic next-page loading, append-only behavior, deduplication, stable cursor ordering, retry and no forced insertion into the current reading position.
- Ensure filter/scope changes reset pagination and cannot reuse a cursor from a different query.
- Define empty, offline, loading, retry, end-of-feed, hidden/deleted and inaccessible states.
- Verify that new posts do not shift the user's current reading position.

**Exit gate:** Permission tests across multiple accounts and feed scopes pass; pagination has no duplicates or missing-page behavior under concurrent publishing; existing content remains stable during loading and retry.

### 26.5 Phase 2 — consistent post identity, card and core actions

**Goal:** Make every post understandable and every standard action predictable.

Scope:
- Apply Section 24 author identity rules to all enabled post types: correct publisher identity, avatar/name profile navigation, stable account identifiers, Page/Organization/Community identity handling and accepted co-author attribution.
- Standardize the post card shell and responsive hierarchy from Section 6 and Section 23.
- Verify React/Unlike and reaction replacement, real counts, Comment entry, Copy Link, Save, Report, Hide, Edit and Delete according to each viewer's permissions.
- Ensure overflow actions are separated from primary actions; destructive actions require confirmation.
- Preserve original author attribution after edits and preserve source audience restrictions on reshares.
- Restore the originating feed context and scroll position after profile/post navigation where practical.

**Exit gate:** Each visible action has a complete supported flow, correct authorization and a failure state; no decorative or nonfunctional controls are shown as active.

### 26.6 Phase 3 — composer and dependable publishing lifecycle

**Goal:** Make creating a post simple, recoverable and safe.

Scope:
- Keep the composer immediately above the feed and make the selected audience visible before publishing.
- Verify text-only and currently supported single-photo publishing first.
- Define a complete draft, preview, validation, submit, success, failure and retry lifecycle.
- Prevent duplicate publishing on rapid taps or retry; derive author identity from trusted authentication, never client-supplied labels/IDs.
- Preserve recoverable text/audience/media selections on failure and safely clean up orphan uploads.
- Keep unsupported media controls hidden or clearly disabled until their backend pipeline and release gates are met.

**Exit gate:** Text and supported photo flows pass create/read/edit/delete, privacy, retry, duplicate-submit and storage-access checks.

### 26.7 Phase 4 — Stories as a separate short-lived experience

**Goal:** Deliver Stories without confusing them with ordinary feed posts.

Scope:
- Implement the dedicated tray and the approved story creation/viewing journeys in Section 5.6.
- Retain the agreed viewer interaction: no visible Next/Previous buttons; tap the right/left side to move between stories; automatic advance after media ends; one clear Close control to exit.
- Enforce story audience, block, deletion and expiry on the trusted backend; never rely on a client timer to enforce expiry.
- Keep story replies private through Messaging when enabled.
- Defer optional archive and viewer-list expansion until privacy and retention policies are explicitly approved.

**Exit gate:** Unauthorized users cannot retrieve story records, thumbnails, media, metadata or notifications; expiry/deletion revokes access; navigation and accessibility work across supported devices.

### 26.8 Phase 5 — media expansion

**Goal:** Expand media only when the storage and delivery path is ready.

Recommended order:
1. Improve supported photo handling: multiple images/album, ordering, responsive variants, alt text, upload progress and safe removal.
2. Add video publishing only after server-side type/size/duration validation, protected storage, processing/transcoding, thumbnail generation, playback delivery, moderation and cleanup are specified and tested.
3. Add accessible media viewer and player controls; explicit user-initiated playback, captions where available, no audio autoplay, reduced-motion and data-saving support.

Do not silently raise the existing photo limits or enable the current video control based only on client-side validation. Final file limits and supported formats must be confirmed by the implementation owner against storage, processing and operational capacity.

**Exit gate:** Media permissions match post permissions; malformed or oversized media is rejected server-side; upload interruption/retry and deletion are safe; off-screen media is not eagerly downloaded.

### 26.9 Phase 6 — conversation and participation quality

**Goal:** Improve meaningful discussion after the core feed and identity are reliable.

Scope:
- Complete comment/reply behavior: chronological thread, one-level reply depth initially, edit/delete own comment, cancel reply, clear empty/error states and pagination for long discussions.
- Ensure comments inherit parent-post visibility and never leak through counts, previews, search, notifications or realtime.
- Add comment reactions or mentions only when their abuse controls, notification preferences and permission rules are defined.
- For Poll and Question posts, enforce one eligible vote per account, clear open/closed/result visibility rules and server-side participation checks.
- Keep report and moderation actions private and auditable.

**Exit gate:** Cross-account tests prove no comment, reply, poll result or notification bypasses parent visibility or block rules.

### 26.10 Phase 7 — feed relevance and personal controls

**Goal:** Improve relevance without opaque ranking or manipulative engagement design.

Scope:
- Launch with a transparent chronological baseline where applicable.
- Provide clear feed scopes (For You and Friends) and define Latest only if its exact ordering and eligibility rules are documented.
- Add user controls such as Hide Post, Show Less of This, Mute/Block and “Why am I seeing this?” only when each control changes a real persisted preference or has a clearly explained session-only effect.
- Explain ranking signals at a high level and provide a way to reset feed preferences.
- Do not use fake engagement, hidden paid ranking, forced streaks, false urgency, guilt-based notifications or compulsive autoplay.
- Do not fabricate trending topics, recommendations, counts or social proof.

**Exit gate:** Feed controls have understandable effects, can be reversed/reset where appropriate, and never override privacy or block rules.

### 26.11 Phase 8 — dedicated destinations and restrained discovery

**Goal:** Connect Home to the wider NEXTGEN platform without overcrowding it.

Scope:
- Keep Friends, Messaging, Community, Profile, Saved, Events, Education and Creator experiences on their own routes/pages.
- Use the global navigation and a compact optional Explore rail for discovery.
- Show recommendations only when based on real eligible data and a documented reason; do not show sample/fake counts.
- Ensure each destination preserves the correct account, permissions and return-to-feed context.

**Exit gate:** Navigation destinations are real and responsive; Home does not duplicate or embed full workflows belonging to other modules.

### 26.12 Phase 9 — accessibility, responsiveness, performance and release readiness

**Goal:** Verify the complete experience under realistic usage conditions.

Required checks:
- Mobile, tablet and desktop layouts; keyboard-only operation; screen-reader names/status announcements; visible focus; touch target sizing.
- Reduced-motion and data-saving preferences; no horizontal page overflow; no unexpected scroll jumps.
- Slow, intermittent and offline network behavior; upload cancellation/retry; loading and error recovery.
- Feed query performance, cursor/index suitability, media transfer size, layout shift and memory use on lower-capability devices.
- Security tests for RLS/backend authorization, IDOR attempts, private media URLs, XSS-safe text/link previews, block enforcement, deletion/expiry and realtime authorization.
- Automated tests for critical flows plus documented manual cross-account/device verification.
- Review complete CI/build/test logs and record unresolved failures rather than suppressing or bypassing them.

**Exit gate:** Developer provides test evidence, performance observations, security findings, known limitations and rollback/recovery notes. Only then may a separate release proposal be prepared.

### 26.13 Priority summary and dependency order

| Priority | Workstream | Depends on |
|---|---|---|
| P0 | Baseline audit and preservation | None |
| P1 | Secure feed foundation and progressive loading | P0 |
| P2 | Author identity, post cards and core actions | P0–P1 |
| P3 | Composer and reliable publishing | P1–P2 |
| P4 | Stories | P1; protected media and expiry rules |
| P5 | Photo/video media expansion | P3; protected media pipeline |
| P6 | Comments, replies and participation | P1–P2 |
| P7 | Feed relevance and personal controls | P1; real preference model |
| P8 | Dedicated destinations and restrained discovery | Global route/permission contracts |
| P9 | Full accessibility, performance, security and release verification | All enabled workstreams |

This is a dependency-aware order, not a demand to build every feature at once. If the baseline audit finds a secure, tested implementation already exists, preserve it and mark it verified rather than rebuilding it. If a prerequisite fails, pause the dependent feature and report the blocker.

### 26.14 Required developer progress report

For every phase, report:
1. What was inspected and the exact branch/commit.
2. Existing behavior preserved.
3. Items implemented versus merely planned.
4. Files/services changed and why.
5. Tests run, full relevant results and failures.
6. Security/privacy evidence and unresolved risks.
7. Performance/accessibility observations.
8. Remaining work and the next dependency.
9. Whether the work is Development Branch only, merged to Main, or deployed.

**Final authority boundary:** This roadmap is architecture only. The developer owns all code, schema, migrations, tests and implementation. No Main-branch merge, production deployment or live Supabase change is authorized by this document; each requires the user's separate explicit approval.
