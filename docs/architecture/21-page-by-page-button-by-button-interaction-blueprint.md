# Document 21 — Page-by-Page and Button-by-Button Interaction Blueprint
Status: Initial interaction contract; Home and shared navigation scope
Branch: docs/nextgen-complete-architecture-handoff
Repository: nextgen28012007-art/NEXTGEN

## 1. Purpose and authority

This document converts the approved product decisions into explicit page-entry, control-action, destination, state, and acceptance contracts. It is a developer handoff specification, not proof that the current application already implements every flow.

Priority order:
1. Owner-approved decisions recorded in the architecture handoff.
2. Existing repository behavior, only where inspected and evidenced.
3. Target behavior specified here.
4. Any unresolved item remains OPEN and must not be silently guessed by implementation.

Do not merge to main, deploy production, or mutate live Supabase schema/data/auth/storage under this document's authorization. Those actions require separate approval.

## 2. Global navigation contract

### 2.1 Primary navigation
The currently inspected root navigation exposes these destinations:
- Home
- Friends
- Messages
- Explore
- More

Each destination must open its own top-level page and preserve the signed-in session. The exact responsive presentation (bottom navigation on narrow screens versus sidebar/header on wide screens) must follow the approved visual handoff; do not create a second navigation model.

### 2.2 More menu exclusions
The general More menu MUST NOT contain:
- Dashboard / Account Dashboard
- Subscription Management

A repository inspection found links to `../account/` and `../payments/` in `more/index.html`. This is a documented implementation contradiction, not an approved behavior. Remove those entries from the general More menu in a separately authorized code change; do not infer that the current code is already compliant. Account settings/profile access must use the approved account entry point, not reintroduce a Dashboard item into More.

### 2.3 Navigation behavior shared by all pages
For every page:
- Opening a primary destination loads that page's content and selected navigation state.
- Selecting the current destination must not create duplicate navigation history entries.
- Back returns to the immediately previous in-app page where a history entry exists; otherwise it follows the platform/browser back behavior.
- A form with unsaved edits must ask the user to confirm before discarding them.
- Loading, empty, success, validation-error, permission-denied, offline, and retry states must be designed and implemented.
- A failed route or missing record must show a recoverable not-found state with a safe route back; never a blank page.
- Deep links must verify authentication and authorization before rendering private content.
- Persistent business data comes from Supabase; localStorage may hold temporary UI state only.

OPEN: The final route strings, responsive breakpoints, and exact navigation history policy must be reconciled with the repository router and Document 19 before implementation.

## 3. Home page — page contract

### 3.1 Entry
Route target: the authenticated Home route (use the repository's canonical route; do not invent a new URL).
Entry conditions:
- Signed-in user: render Home.
- Signed-out user: redirect to the approved sign-in flow, preserving a safe return destination.
- Expired/invalid session: show session recovery and do not expose cached private content.

### 3.2 Page regions and order
1. Global app header and primary navigation.
2. Stories strip, including the user's Create Story entry.
3. Create Post composer.
4. Home feed, ordered by the approved feed query contract.
5. Loading / empty / retry states in the corresponding region.

The exact visual dimensions, spacing, typography, and responsive breakpoints are governed by the visual handoff and must be verified against approved reference screens. This document defines behavior, not pixel measurements.

### 3.3 Home controls and outcomes

| Control | User action | Required result | Failure / edge behavior |
|---|---|---|---|
| Home navigation item | Tap/click | Open Home and mark Home selected | Route error shows recoverable error state |
| Create Story | Tap/click | Open Story creation flow | If media permission is unavailable, explain and allow cancellation |
| Story avatar/card | Tap/click | Open that story's viewer at the selected story | Expired/deleted/unavailable story is skipped or shown as unavailable; never expose private media |
| Create Post composer | Tap/click | Expand/open Post composer | Preserve existing draft only in approved temporary state; do not publish |
| Feed post author/profile link | Tap/click | Open author's Profile | Deleted/blocked/private profile follows privacy rules |
| Feed post media | Tap/click | Open media viewer/detail for that post | Missing media shows fallback; no broken blank viewer |
| Feed post comments action | Tap/click | Open comments/replies for that post | Respect block, audience, and comment permissions |
| Feed post share action | Tap/click | Open approved share destination/flow | Do not share content the user cannot view or redistribute |
| Feed refresh/retry | Tap/click or pull-to-refresh | Reload feed using canonical query | Keep existing content visible while refreshing when safe |

OPEN: Exact feed ranking, pagination size, reaction menu, report flow, and share target list must be specified in the Social blueprint and API contract.

## 4. Create Post flow — Home only

Owner decision: Create Post (photo, video, and text posts) is available from Home only. Do not add Create Post to the Profile Add menu. Reels are disabled/deferred.

### 4.1 Step sequence
1. User activates the Home composer.
2. Composer opens with text input and media-selection entry points.
3. User may create a text-only post, select photo(s), select video(s), or combine text with supported media.
4. Selected media appears in a preview/edit step before publishing.
5. User enters caption/text and selects audience/privacy using the approved audience model.
6. User reviews the composed post.
7. User activates Publish.
8. System validates content, media, audience, and authorization.
9. System persists the post and media metadata through approved Supabase flows.
10. On confirmed success, close the composer and show the new post in Home feed; the same published post must appear on the author's Profile under My Content.
11. On failure, preserve the draft safely and show a retryable error; never display success before the server confirms publication.

### 4.2 Composer controls

| Control | Required behavior |
|---|---|
| Text field | Accept post text; show validation and length feedback based on the final shared limit contract |
| Add Photo | Open device Gallery/Photo Picker for supported image selection |
| Add Video | Open device Gallery/Photo Picker for supported video selection |
| Selected media thumbnail | Open preview/edit or remove action |
| Remove media | Remove the selected item from the draft after user action |
| Audience selector | Open audience choices supported by the privacy model; default must be explicit and safe |
| Cancel / Close | If draft changed, confirm discard; otherwise close composer |
| Publish | Validate then submit once; disable duplicate submission while request is pending |
| Retry | Retry the same logical publish operation with idempotency protection |

OPEN: Exact media count, file formats, size/duration limits, text limits, audience options, tagging rules, and idempotency key contract must be finalized in the Social/API blueprint. Do not copy Story limits into Post; Story and Post are separate content types.

## 5. Story creation and viewing flow

Owner decision: Stories are created from Home and remain in a separate Stories area. Story Archive and Highlights are separate from ordinary Posts/My Content.

### 5.1 Creation sequence
1. User activates Create Story from Home.
2. Device Gallery/Photo Picker opens.
3. User selects supported photo/video media.
4. Story editor opens with preview and supported edit controls.
5. User selects audience/privacy.
6. User reviews and publishes.
7. Server-confirmed success returns to Home and the new Story becomes visible in the Stories strip for its permitted audience.
8. A failed upload/publish remains retryable and must not create duplicate stories.

### 5.2 Story controls

| Control | Required behavior |
|---|---|
| Create Story | Start the story selection flow from Home |
| Gallery/Photo Picker | Return selected media to editor |
| Preview | Show the selected media before publishing |
| Edit controls | Apply only supported, reversible edits; preserve original until publish |
| Audience selector | Set story visibility according to the privacy model |
| Cancel | Confirm discard if the story draft has changed |
| Publish | Validate and submit once with duplicate protection |
| Story card/avatar | Open Story Viewer at the selected story |
| Viewer close/back | Return to the prior page/context |
| Next/Previous | Navigate only among stories visible to the viewer |
| Archive entry | Open the user's Story Archive, not My Content Posts |
| Highlight entry | Open or manage the separate Highlights area |

OPEN: Story expiry duration, archive eligibility, highlight management controls, viewer list policy, reply/reaction behavior, and server cleanup schedule require a dedicated Story data/API contract. Current code evidence of media limits or storage location does not establish that expiry cleanup is implemented.

## 6. Profile and My Content invariant

Every successfully published Post, photo post, video post, and text post must appear on its author's Profile under My Content.
- All Posts: all supported published post types.
- Photos: photo content/albums only, according to the finalized album model.
- Stories do not appear as ordinary Posts; Story Archive and Highlights remain separate.
- Create Post must not be added to Profile's Add menu.
- Profile Add menu must follow the Owner-approved content-entry decision and must not introduce an alternate post publishing route.

OPEN: The exact Profile tabs, Add menu labels, empty states, sorting, pagination, and edit/delete controls are specified in the dedicated Profile blueprint. Existing Profile placeholders are not proof of completion.

## 7. Shared interaction state requirements

Every interactive control must define:
- Default state
- Focus/pressed/selected state
- Disabled state and reason
- Loading/pending state
- Success result
- Validation error
- Server/network error and retry behavior
- Permission-denied behavior
- Empty or unavailable state, where applicable

All write operations must prevent accidental duplicate submission. The server remains authoritative. Optimistic UI may be used only if it can be safely rolled back and does not falsely imply server-confirmed success.

## 8. Security and privacy invariants
- Enforce authorization server-side; hiding a button is not authorization.
- Respect audience/privacy and block rules on reads, writes, search, notifications, and media URLs.
- Never expose private content through previews, caches, deep links, or error messages.
- Use Supabase as source of truth for persistent business data.
- Do not use localStorage for persistent posts, stories, profile data, or permissions.
- Do not introduce AI processing into Messages; Messages AI & Smart Messaging remains disabled.
- No admin role may access private message content under the approved messaging policy.

## 9. Acceptance tests — Home and content entry
1. Signed-out visitor cannot open authenticated Home content.
2. Signed-in user can open Home from primary navigation.
3. Create Post is reachable from Home and not from Profile Add.
4. Text-only post can be reviewed and published.
5. Photo/video post can be selected, previewed, reviewed, and published within finalized media rules.
6. Double-tapping Publish does not create duplicate posts.
7. A server failure does not show a false success state and preserves a safe retry path.
8. Confirmed published content appears in Home and the author's Profile/My Content.
9. Create Story is reachable from Home and opens the Story editor after media selection.
10. Story publishing is duplicate-safe and audience-restricted.
11. Story Viewer only exposes stories the viewer is authorized to see.
12. Story Archive/Highlights remain separate from Posts/My Content.
13. Back/cancel with unsaved changes asks for discard confirmation.
14. Keyboard, screen reader labels, touch targets, and narrow/wide layouts meet the accessibility and visual handoff requirements.

## 10. Evidence and closure checklist
- [ ] Canonical route names verified against router.
- [ ] Every Home control mapped to an actual component and handler.
- [ ] Every destination mapped to a real page or explicit planned page.
- [ ] Post API/RPC, tables, RLS, media storage, and idempotency verified.
- [ ] Story API/RPC, tables, RLS, media storage, expiry, and archive cleanup verified.
- [ ] Profile/My Content query and privacy enforcement verified.
- [ ] Mobile and desktop screenshots approved.
- [ ] Automated navigation and end-to-end tests pass.
- [ ] Manual permission-negative and failure-state tests pass.

A checkbox may be marked complete only with a repository path, test result, or other concrete evidence. This initial document does not claim those checks are complete.
