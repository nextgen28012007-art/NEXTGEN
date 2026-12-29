# Document 23 — Profile and My Content Blueprint

Status: Developer handoff specification; implementation verification remains open
Branch: docs/nextgen-complete-architecture-handoff
Repository: nextgen28012007-art/NEXTGEN

## 1. Scope and separation

This document covers only user Profile, profile editing, privacy controls directly belonging to Profile, and My Content. It does not define Admin, Moderator, Super Admin, Owner Panel, or any administrative page. Those must have a separate Administration Blueprint.

Owner-approved invariants:
- Published posts, photo posts, video posts, and text posts appear on the author's own Profile under My Content.
- My Content includes All Posts and Photos; Stories remain in a separate Stories area with Story Archive and Highlights.
- Create Post is available from Home only. Do not add Create Post to the Profile Add menu.
- The Profile Add menu must not become an alternate post-publishing entry point.
- Persistent profile and content data use Supabase as source of truth. localStorage is temporary UI state only.
- Profile privacy and audience rules must be enforced server-side, not only by hiding controls.

## 2. Page inventory and entry points

### 2.1 Own Profile
Entry points: global account/profile entry and links to the signed-in user's profile from other in-app pages.
Page regions, in order:
1. Global app shell and navigation.
2. Profile identity header: avatar, display name, username/handle, and approved public profile details.
3. Profile actions: Edit Profile and the approved profile-specific action menu.
4. Profile information sections, subject to the user's privacy settings.
5. My Content navigation: All Posts and Photos.
6. Content list/grid with loading, empty, and retry states.

### 2.2 Other user's Profile
Entry points: author links from feed, comments, search, friends, and messages where allowed.
Render only fields and content the viewer is authorized to see. Apply block, privacy, relationship, and account-availability rules before returning profile data. Do not reveal hidden profile fields through page source, API payloads, thumbnails, or cached responses.

### 2.3 Edit Profile
Entry: Edit Profile control on own Profile only.
Editable fields must match the approved profile data model. Repository inspection has shown fields for Interests & Lifestyle, Personal Background, Bio, and preferred language; confirm exact field schema and privacy treatment before treating this list as exhaustive.

### 2.4 My Content — All Posts
Shows the signed-in user's published text, photo, and video posts that remain visible to that user. Each item links to its post detail or media viewer as appropriate. Drafts are not published content and must not appear here unless a separately approved Drafts feature is specified.

### 2.5 My Content — Photos
Shows photo content and albums according to the final album model. Do not mix Stories into this list. An album list opens an album detail page; an individual photo opens the approved media viewer or post detail while preserving audience checks.

## 3. Own Profile controls

| Control | Action | Required result | Error / edge behavior |
|---|---|---|---|
| Profile entry/avatar | Open own Profile | Load own profile and mark relevant navigation context | If data unavailable, show retryable profile error |
| Edit Profile | Open Edit Profile | Load editable fields and current values | If unauthorized/session expired, block access and offer sign-in recovery |
| Profile action menu | Open menu | Show only approved user-level profile actions | Never show administrative controls here |
| My Content: All Posts | Select tab | Show published post types | Empty state explains no published posts yet |
| My Content: Photos | Select tab | Show photo posts/albums only | Empty state explains no photo content yet |
| Content card | Tap/click | Open the corresponding post detail or media viewer | Deleted/private/unavailable item shows safe unavailable state |
| Album card | Tap/click | Open album detail | Re-check album and item-level visibility |
| Back | Navigate back | Return to previous in-app context | If no prior in-app page, use platform/browser back behavior |

Important: there is no Create Post control on Profile. Publishing starts from Home as defined in Document 21.

## 4. Edit Profile interaction flow

1. User opens own Profile.
2. User selects Edit Profile.
3. System loads the latest profile values from the server.
4. User edits permitted fields and any supported avatar/profile media.
5. User selects Save.
6. Client validates required fields and formats; server validates authorization and constraints again.
7. While saving, disable repeated submission and show a pending state.
8. On server-confirmed success, update the Profile view with canonical server values and show a success result.
9. On failure, keep the user's unsaved input in the current form when safe, explain the error, and allow retry.

### Edit Profile controls
| Control | Required behavior |
|---|---|
| Text field | Accept only the field's defined input; show field-specific validation |
| Avatar/photo selector | Open device picker only if avatar upload is supported by the finalized contract |
| Remove/change photo | Confirm destructive or replacement action where appropriate |
| Save | Validate and persist once; prevent duplicate requests |
| Cancel/Back | If values changed, ask whether to discard; otherwise return to Profile |
| Privacy selector (if present) | Open only the privacy choices defined in the privacy blueprint |

OPEN: Final editable fields, field lengths, avatar limits, supported formats, username-change rules, and exact privacy choices must be matched to schema and API evidence.

## 5. Profile Add menu

The Profile Add menu must not include Create Post, photo-post publishing, video-post publishing, or text-post publishing. Those are Home publishing flows. The approved content-placement rule keeps Story creation on Home and Story Archive/Highlights separate. If the Profile Add menu is retained for other approved profile-specific actions, each action needs a separate explicit product decision and its own destination contract. Do not invent menu items.

## 6. My Content item actions

Every content item must expose only actions the current user is authorized to perform. The exact action menu is OPEN until the post API and product decisions are verified.

| Potential action | Contract |
|---|---|
| Open | Open post detail/media viewer for the selected item |
| Edit | Show only if editing is supported for that content type and owner; define edit window and validation separately |
| Delete | Require confirmation; server must verify ownership; remove item from lists only after confirmed success |
| Audience/privacy | Show current audience and allow changes only if the privacy model permits |
| Share | Use the approved share flow and never bypass audience restrictions |

Do not assume Edit, Delete, Share, or audience modification is implemented merely because a menu could be drawn. Verify handlers, API/RPC, RLS, and tests.

## 7. Privacy and access rules

- Own Profile: user may edit only their own profile fields, subject to server validation.
- Other Profile: expose only fields permitted by the profile visibility policy.
- My Content: return only items the viewer is allowed to view; owner access does not imply that every other user can view the item.
- Blocked relationships must be applied consistently to profile lookup, content lists, detail routes, media delivery, search results, and notifications.
- Hidden content must not leak through counts, previews, thumbnails, cached API responses, or direct object URLs.
- Every write must verify the authenticated user and resource ownership on the server.
- RLS and storage policies must be tested with owner, permitted viewer, unrelated user, blocked user, and signed-out contexts.

OPEN: Exact public/friends/private audience definitions, block behavior, field-level visibility, and relationship-dependent visibility must be aligned with the central privacy model.

## 8. Data and API contract — evidence required

Likely data domains include user profile records, published posts, post media, photo albums, album items, and relationship/privacy records. This list is conceptual only; it does not assert exact table names or columns.

Before implementation is marked verified, document:
- Exact table and column mapping for each Profile field.
- Exact query/RPC used to load own and other-user profiles.
- Exact query/RPC used by All Posts and Photos.
- Insert/update/delete pathways and server-side ownership checks.
- Storage buckets, object naming, signed/public URL policy, upload limits, and deletion cleanup.
- RLS policies and storage policies for each relevant resource.
- Pagination, ordering, and cache invalidation rules.
- Realtime behavior, if any; do not add subscriptions without a defined need.

## 9. Required UI states

Each Profile page and content list must define:
- Initial loading and skeleton state.
- Loaded state.
- Empty state.
- Offline/network error and retry.
- Session expired.
- Access denied.
- Deleted or unavailable profile/content.
- Partial media failure.
- Save/delete pending and confirmed result.
- Unsaved changes and discard confirmation.

## 10. Acceptance tests

1. Signed-in user can open their own Profile.
2. A permitted viewer can open another user's Profile and sees only permitted fields.
3. A blocked or unauthorized viewer cannot retrieve hidden profile data through UI or API.
4. Edit Profile loads canonical server values.
5. Valid profile edits save once and show server-confirmed values.
6. Invalid edits show field-specific errors and do not persist.
7. Back/Cancel with unsaved edits asks for discard confirmation.
8. All published text/photo/video post types appear under the author's All Posts view.
9. Photos view shows only photo content/albums defined by the product model.
10. Stories do not appear as ordinary My Content posts; Archive/Highlights remain separate.
11. Create Post is not available from Profile or Profile Add.
12. Deleted or newly private content is not accessible from stale links, thumbnails, or cached responses.
13. Delete/edit controls, if implemented, verify ownership and handle failure without false success.
14. Mobile and desktop layouts pass visual, keyboard, screen-reader, and touch-target checks.

## 11. Evidence and completion checklist

- [ ] Canonical own-profile and other-profile routes verified.
- [ ] All profile entry points and return paths mapped.
- [ ] Exact profile fields and schema verified.
- [ ] Profile edit handlers and API/RPC verified.
- [ ] All Posts and Photos queries verified.
- [ ] Album model and album detail route verified.
- [ ] Profile Add menu checked against Owner decision.
- [ ] No Create Post entry exists on Profile.
- [ ] Privacy/RLS/storage rules tested with positive and negative roles.
- [ ] Loading, empty, error, retry, and unsaved-change states implemented.
- [ ] Mobile and desktop visual evidence approved.
- [ ] Automated E2E and manual acceptance tests pass.

Do not mark this blueprint complete until each applicable item has repository, schema, policy, screenshot, or test evidence.

## 12. Separate Administration Blueprint

Administration is intentionally excluded from this document. A separate Administration Blueprint must define Owner Panel, Super Admin, Admin, and Moderator pages, routes, permission assignment, moderation workflows, audit visibility, and access-denied states. Administrative controls must not be embedded in ordinary user Profile pages.