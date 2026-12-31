# NEXTGEN Profile System — Master Architecture Blueprint

**Status:** Architecture baseline prepared; implementation status is separately classified below.  
**Product area:** Profile, profile privacy, social graph visibility, and account-level discovery controls.  
**Source branch audited:** `main` at `40852c4bc416963285102a3ec74b025343523505`.  
**Blueprint branch:** `design/unified-social-platform-refresh`.  
**Scope boundary:** Product/UX architecture and developer acceptance criteria only. This document does not authorize code changes, SQL migrations, live database changes, merge, or deployment.

## 1. Source-of-truth and status labels

Use these labels in all future progress reports:

- **Existing in Main code/migrations:** found in the audited Main branch. This does not prove the feature is active in production.
- **Partial / placeholder:** a UI, data field, or partial workflow exists, but the agreed user experience is incomplete.
- **Planned:** architecture is specified but no implementation was found in the reviewed Main files.
- **Pending verification:** requires live Supabase, deployed app, or real multi-account testing.

Do not count a migration file as proof that it has been applied to live Supabase. Do not count a UI control as proof of server-side authorization.

## 2. Main-branch baseline discovered

The following evidence was inspected on Main:

- `profile/index.html` and `profile/profile.js`: the current main profile management page edits Interests & Lifestyle, Personal Background, Bio, and Preferred Language. It contains Posts, Photos, About and social-connection placeholder cards. It describes the current profile editor as private to the signed-in owner.
- `profile/personal-details.html` and its script: a separate Personal Details screen exists for Display Name.
- `account/profile.html` and `account/profile.js`: a second account-profile editor exists. It edits Display Name, Username, Phone Number and Bio. The editable Username input conflicts with the product rule that usernames are automatically assigned uniquely and are not edited from the Profile page.
- `account/privacy.html` and `account/privacy.js`: current controls are Profile Discoverability and Product Personalization. They do not provide per-field profile audiences, Friends of Friends, selected-person exclusions, or a Friends-list audience selector.
- `supabase/migrations/20261228153000_friends_social_graph.sql`: migration source defines friend requests, follows, blocks, RLS policies, and social-edge cleanup. The associated rollout documentation describes a 16-hour re-block cooldown.
- `supabase/migrations/20261228190000_social_platform_completion.sql`: feed post audience is constrained to `public`, `friends`, and `only_me`; database functions/policies enforce feed visibility and block-aware access. It does not add Friends of Friends or selected-person hide rules for profile fields.
- `supabase/tests/social_platform_rls_test.sql`: SQL test source covers friend/public/owner feed visibility, block behavior, direct-message block prevention, and the 16-hour re-block cooldown.
- `docs/friends-social-graph-rollout.md`: records the social feature branch's implemented scope and explicitly says live rollout requires migration review/Owner approval; it reports the Friends/Follow/Block enhancements as not yet present in live Supabase at the time of that document.
- `docs/social-backend-rollout.md`: records the base Home Feed/Messaging migration history and distinguishes live verification from branch-only work.

### Baseline classification

| Capability | Main-branch evidence | Classification |
|---|---|---|
| Main Profile editor | Bio, Interests & Lifestyle, Personal Background, Language | Partial |
| Separate Display Name editor | Personal Details page | Existing, limited |
| Duplicate account Profile editor | Display Name, Username, Phone, Bio | Existing; consolidation required |
| Automatic unique Username | Not proven by reviewed signup/profile files; editable username field exists | Pending verification / conflicting UI |
| Profile Photo / Cover Photo management | No complete dedicated flow found in reviewed files | Planned |
| Education / Work / Location editors | Not found in reviewed profile files | Planned |
| Skills & Interests | Interests & Lifestyle field exists | Partial |
| Website & Social Links | Not found in reviewed profile files | Planned |
| Profile field-level audience | Not found | Planned |
| Account discoverability toggle | Present in account privacy page | Existing, narrow scope |
| Product personalization toggle | Present in account privacy page | Existing, unrelated to profile audience |
| Feed audience Public / Friends / Only Me | Migration and RLS test source present | Existing in repository; live state pending verification |
| Friends / Follows / Blocks | Migration and rollout documentation present | Existing in repository; live state pending verification |
| Friends of Friends | No implementation found in inspected migration/UI | Planned |
| Hide selected people | No implementation found in inspected migration/UI | Planned |
| Custom audience / allow-list | No implementation found | Planned |
| Friends-list visibility | No field-level control found | Planned |
| Stories / Reels | No complete profile publishing flow found in reviewed profile files | Story planned; Reels deferred |

## 3. Product decisions — canonical profile experience

### Main Profile page

One canonical Main Profile page displays all saved information. Editing is done through dedicated editor pages. Avoid maintaining two competing profile editors.

Display order:

1. Cover Photo.
2. Profile Picture overlapping the lower cover area.
3. Full Name.
4. Existing automatically generated unique Username / ID (display only on Profile).
5. Bio.
6. Add menu with exactly **Story**, **Post**, and **Text**.
7. About information.
8. My Content tabs.

The Add menu must not contain Friends or Reels.

### About sections and dedicated editors

1. Personal Details: Date of Birth, Gender, Relationship Status.
2. Location: Hometown, general Current City/Area, Country. Never expose an exact home address or live location.
3. Education: School, College, Polytechnic, University, Skills training, Online Courses; allow multiple records and currently-studying status.
4. Work & Profession: Student, Employee, Business Owner, Freelancer, Self-employed, Other; allow multiple roles.
5. Skills & Interests: skills, hobbies, languages and interests.
6. Website & Social Links: website, portfolio and approved social URLs.

Also provide dedicated Profile Photo, Cover Photo and Bio editors. All saved data must appear on the single Main Profile page subject to each field's privacy rule.

### Content tabs

- **All Posts:** active; all supported published content types.
- **Photos:** active; photos and albums only.
- **Reels:** reserved for future; disabled. No create, upload, playback, or activation until separately approved.

Creation pages: Create Story, Create Post, Write Text.

## 4. Canonical privacy model

Privacy must be enforced in trusted backend/database authorization, not only by hiding UI elements. Each profile field and each content item has its own audience policy.

### Audience options

- **Public:** any non-blocked viewer, subject to platform sign-in policy.
- **Friends:** accepted friends only.
- **Friends of Friends:** the owner's accepted friends and accounts that are accepted friends of at least one of those friends (two relationship edges from the owner). Do not recursively expand beyond two edges.
- **Only Me:** owner only.
- **Custom:** explicit include list, optionally combined with an exclude list.
- **Hide from Selected People:** an exclusion rule layered over Public, Friends, Friends of Friends, or Custom. It is not a way to override Only Me or grant access.

### Access evaluation order

For a viewer other than the owner:

1. If either account has blocked the other, deny access.
2. If the field/content audience is Only Me, deny access.
3. If the viewer is in the applicable hide/exclusion list, deny access.
4. Evaluate the selected audience (Public, Friends, Friends of Friends, or Custom).
5. Deny by default if relationship, identity, or policy evaluation is uncertain or errors.

The owner can always view their own data. A block is bilateral for platform access and takes precedence over all audience grants. Hide lists must never reveal to the excluded person that they were added to a list.

### Recommended default audience

These are proposed defaults, not forced values. The user can change them:

| Field | Initial default |
|---|---|
| Full Name, Username | Public (username is display-only on Profile) |
| Bio | Public |
| Date of Birth | Only Me |
| Gender | Only Me |
| Relationship Status | Only Me |
| Hometown / Current Area | Only Me |
| Education | Friends |
| Work & Profession | Friends |
| Skills & Interests | Friends |
| Website & Social Links | Friends |
| Friends List | Only Me |
| New posts | Friends, with audience clearly visible before publish |
| New Stories | Friends, with separate Story audience selector |

Do not publish email, phone number, exact address, live location, private account metadata, or security details as public profile fields.

### Hide-list behavior

- A user can select one or more accounts from their eligible people/friends list.
- Support a global profile exclusion list and optional per-post/per-story exclusions.
- Owner can review and remove entries at any time.
- The excluded person cannot read the hide list or infer it from a special error message.
- Removing someone from a hide list restores only the access allowed by the current audience; it does not automatically make private content public.
- Block and hide are separate controls. Blocking has stronger platform-wide effects; hiding is content visibility only.

### Friends of Friends behavior

- Use accepted, active friendship edges only; pending requests and follows do not count as friendship.
- Compute a bounded two-hop relationship, exclude the owner, and apply block and hide exclusions after relationship calculation.
- A user who has no mutual friend does not qualify.
- Do not disclose private friend-list data merely to explain why a post is visible.
- Apply the same rule to direct post reads, media URLs, profile fields, search results, previews, counts, notifications, shares, and realtime payloads.

### Friends-list privacy

The visibility of a user's friend list is a separate field-level setting: Public, Friends, Friends of Friends, Only Me, or Custom. Hiding the list must not remove actual friendship edges or change friend-request functionality. Mutual-friend indicators may be shown only when both the relevant relationship and display policy permit it.

## 5. Other privacy and account controls

Keep these controls under the existing global Settings / Privacy experience rather than creating duplicate settings systems:

- Profile discoverability and search indexing.
- Who can send friend requests.
- Who can follow.
- Who can message.
- Friends-list visibility.
- Story audience and story exclusions.
- Post audience and post exclusions.
- Tag review before a tagged item appears on the profile.
- Profile review for items others add.
- Online status and Last Active visibility.
- Search by email/phone: off by default; do not expose contact details in results.
- Preview as Public / Friends / Friends of Friends / selected test viewer.
- Privacy change history.
- Active sessions and account security controls.

Do not claim that these controls exist until their UI, persistence, server-side authorization and tests are complete.

## 6. Data and authorization architecture for Developer

This is a logical model, not a ready-to-run SQL migration. Reconcile it with the existing schema before implementation.

Required concepts:

- Profile fields linked to the authenticated owner ID.
- A field-privacy record keyed by owner ID and field key, containing audience mode and timestamps.
- Reusable audience policy for each post/photo/story.
- Private audience include/exclude membership records keyed by policy ID and target user ID.
- Separate Friends-list audience policy.
- Hide-list records with owner, excluded user, scope (profile-wide or content-specific), and creation timestamp.
- Existing accepted friendship graph and block graph remain the relationship source of truth.
- Indexes for owner/policy lookups and relationship evaluation; avoid exposing private tables directly to browser roles.

Security requirements:

- RLS enabled on every exposed table.
- Revoke broad direct table access where writes/reads must go through narrowly scoped RPCs.
- Verify owner identity from the authenticated session; never trust a client-supplied owner ID.
- Use fixed search paths and minimal grants for privileged database functions.
- Apply audience checks consistently to text, images, media, comments, reactions, counts, previews, shares, search, notifications, and realtime.
- Storage objects must be private when they contain restricted media; issue short-lived signed URLs only after authorization.
- Avoid caching private responses across users; do not put private content in public CDN caches.
- Fail closed if relationship or privacy evaluation cannot be completed.
- Log security-relevant privacy changes without logging private field values.
- Do not expose excluded-user lists, private relationship details, email, phone, or exact location through RPC output.

## 7. Required verification scenarios

Use dedicated synthetic test accounts A, B, C, D and E in a disposable/development environment. Do not use personal production accounts.

### Audience tests

- Owner sees own Public, Friends, Friends of Friends, Custom and Only Me content.
- Unrelated signed-in user sees Public only.
- Accepted friend sees Friends content.
- Two-hop friend sees Friends of Friends content, but a three-hop account does not.
- Pending request and follower-only relationship do not qualify as Friends.
- Custom allow-list permits only included accounts; excluded accounts remain denied.
- Hide-from-selected overrides Public/Friends/Friends of Friends/Custom for the selected viewer.
- Hide does not grant access to Only Me.
- Friends-list visibility is enforced independently from profile visibility.

### Cross-surface tests

For every test viewer, verify the same decision through:
- Profile page and direct profile URL.
- Direct post/story/photo URL.
- Search and autocomplete.
- Feed cards, previews, counts and pagination.
- Comments, reactions, shares and notifications.
- Realtime subscriptions and media/signed URLs.
- Direct API/RPC queries that bypass the UI.

### Block and lifecycle tests

- Either-direction block denies access regardless of audience.
- Block removes or invalidates existing social edges as current product policy specifies.
- Unblock does not automatically restore friendships/follows.
- Existing 16-hour re-block cooldown remains enforced by the database.
- Removing a friend immediately removes Friends access and may also remove Friends-of-Friends access if no other qualifying path remains.
- Removing a hide-list entry restores only audience-permitted access.
- Deleted accounts and deleted content no longer resolve through stale URLs or cached records.

## 8. Developer acceptance checklist

- [ ] Consolidate duplicate profile editors into one canonical Main Profile + dedicated editors.
- [ ] Preserve existing working profile fields and data during migration.
- [ ] Verify the existing automatic unique Username generation in backend; remove Profile-page username editing. Do not build a second username generator.
- [ ] Implement Profile Photo, Cover Photo and Bio editor flows.
- [ ] Implement Personal Details, Location, Education, Work, Skills & Interests, and Website & Social Links editors.
- [ ] Implement per-field audience settings and persisted defaults.
- [ ] Implement Public, Friends, Friends of Friends, Only Me and Custom.
- [ ] Implement global and content-specific Hide from Selected People.
- [ ] Implement Friends-list visibility separately.
- [ ] Implement Story, Post and Text creation; keep Reels disabled.
- [ ] Enforce every privacy decision in database/RLS/RPC and Storage.
- [ ] Apply privacy to search, previews, counts, comments, reactions, shares, notifications and realtime.
- [ ] Add automated SQL/RLS and multi-account browser tests for the scenarios above.
- [ ] Verify on mobile, tablet and desktop.
- [ ] Run migration review and test on a disposable database before requesting Owner approval for live migration.
- [ ] Do not merge to Main or deploy without separate explicit Owner approval.

## 9. Delivery status at blueprint creation

- **Architecture:** specified in this document.
- **Existing code:** partial Profile editors, narrow account privacy toggles, Friends/Follow/Block migration source, and feed Public/Friends/Only Me migration source are present in Main.
- **Missing from inspected Main implementation:** field-level privacy, Friends of Friends, Hide from Selected People, Custom audience, Friends-list privacy, complete About editors, Profile media editors, and full Story publishing flow.
- **Live Supabase:** not checked during this blueprint update. Migration files and repository tests do not establish live migration state.
- **Developer implementation:** pending for the planned items.
- **Testing:** existing SQL test source covers the current feed audience/block/cooldown scope only; the new profile privacy matrix remains untested.
- **Merge/deployment:** not performed or authorized by this document.


## 11. Other-user Profile Viewing (Profile Visit from Feed, Comments, Stories and Search)

### Entry points and navigation

Tapping another user's name, username, or profile picture in a feed post, comment, reply, story viewer, messaging header, notification, search result, or community member list opens that account's canonical Main Profile page. All entry points must resolve to the same profile identity and privacy evaluation; do not create separate weaker profile views.

Preserve the originating screen and scroll position so Back returns the viewer to the previous feed/comment/story context. Prevent accidental self-profile duplication: tapping one's own identity opens their own Main Profile in owner mode.

### Viewer-mode profile layout

The profile page is a viewer-specific rendering of the same canonical profile, not a second profile product. Recommended order:

1. Cover image, only if its audience allows this viewer.
2. Profile picture, only if its audience allows this viewer; use a neutral default avatar if not available.
3. Display name and username/ID, subject to identity visibility rules.
4. Bio, only if allowed.
5. Relationship context: mutual-friend indicators only when both relationship and Friends-list privacy permit it.
6. Contextual actions: Add Friend / requested / friends, Follow / following, Message, and overflow menu, each shown only when permitted by account settings, block state, and relationship state.
7. About summary, containing only individually authorized fields.
8. Content tabs: All Posts and Photos only when there is viewable content. Reels remains absent/disabled until separately approved.
9. Friends list only when its separate audience policy permits it.

Do not render locked-field placeholders that disclose the existence or value of private information. Do not expose exact home address, live location, private contact details, private account metadata, or security details.

### Viewer-state matrix

| Viewer relationship/state | Expected profile behavior |
|---|---|
| Owner viewing own profile | Full owner view and edit controls; privacy previews available |
| Public/non-friend, not blocked | Public fields and Public content only |
| Accepted friend, not blocked | Public + Friends + qualifying Friends-of-Friends content, each evaluated independently |
| Friends of Friends, not direct friend | Public + qualifying Friends-of-Friends content; Friends-only and Only Me remain hidden |
| Custom allow-listed viewer | Only the specific fields/content whose Custom policy includes this viewer |
| Excluded by Hide list | Deny the applicable profile field/content even if its base audience otherwise allows it |
| Blocked in either direction | Deny profile/content access and suppress follow, friend, and message actions according to platform block policy |
| Deactivated/deleted/unavailable account | Show a neutral unavailable state; do not leak prior private profile data |

### Relationship action rules

- Add Friend appears only if friend requests are allowed and neither side is blocked; show Pending or Friends state where applicable.
- Follow appears only if following is permitted and neither side is blocked; reflect current follow state.
- Message appears only if messaging privacy and block rules allow it. Do not reveal message capability through a failed send that leaks private settings.
- Mutual Friends are computed from accepted friendship edges only and displayed only when the relevant Friends-list and mutual-visibility rules allow them.
- The profile owner must not receive a notification simply because someone viewed their profile unless a separately approved profile-view feature is introduced.
- Never expose a Hide-list entry, the reason a viewer cannot see a field, or a private relationship edge.

### Content visibility and consistency

Apply the same authorization decision to the profile page and every way of reaching the underlying data: direct post/story/photo URL, feed card, comments, reactions, counts, shares, search/autocomplete, notifications, realtime payloads, media object and signed URL. A hidden item must not leak through counts, thumbnails, cached responses, metadata, or direct API requests.

If a profile has no content visible to the viewer, show a neutral empty state such as “No posts to show” without confirming that hidden posts exist. If all profile fields other than permitted identity are hidden, show only the permitted identity and available actions; do not reveal which privacy setting caused the limited view.

### Required viewer-mode tests

- Tap profile name/avatar from feed, comment, reply, story, notification, search, community and messaging header; each opens the same canonical profile and returns correctly on Back.
- Test owner, stranger, friend, friend-of-friend, custom-included viewer, hide-excluded viewer, and blocked viewer.
- Confirm each field is independently filtered and each post/photo/story is independently authorized.
- Confirm no private content leaks through direct URLs, counts, previews, search, notifications, realtime, media URLs, or browser cache.
- Confirm actions (Add Friend, Follow, Message) reflect actual permissions and current relationship state.
- Confirm private fields are omitted rather than shown as blank/locked clues.
- Confirm a profile-view visit alone does not notify the owner.
- Confirm deleted/deactivated/blocked profiles produce safe, non-leaking states.

## 12. Change-control rule

This blueprint is the working product specification for the Profile System. Update its implementation matrix only after inspecting the relevant Main-branch code and migration history. Mark a feature as verified only when code, backend authorization, persistence and relevant tests support that status. Architecture approval does not authorize implementation, live migration, merge, or deployment.

## 10. Change-control rule

This blueprint is the working product specification for the Profile System. Update its implementation matrix only after inspecting the relevant Main-branch code and migration history. Mark a feature as verified only when code, backend authorization, persistence and relevant tests support that status. Architecture approval does not authorize implementation, live migration, merge, or deployment.

## 13. Profile Connection Mode — Add Friend OR Follow, with Message Independent

### Product decision

A profile owner (B) chooses one primary connection mode. A visitor (A) must not be offered Add Friend and Follow as simultaneously active ways to connect to B.

- **Friend mode (default):** show Add Friend when requests are permitted. Do not show Follow.
- **Follow mode (opt-in by B):** show Follow when following is permitted. Do not show Add Friend.
- **Message:** an independent action, shown only when B's messaging policy, the visitor's relationship state, and block rules permit it. Message availability does not depend on whether B chose Friend mode or Follow mode.

The normal combinations are:
1. Friend mode: Add Friend + Message, if messaging is allowed.
2. Follow mode: Follow + Message, if messaging is allowed.

This is the intended two-action-at-most profile pattern. If Message is not permitted, show only the applicable primary connection action.

### Owner setting and behavior

Add one setting under the existing Settings / Privacy or Connections area: **Who can connect with me / Connection mode**.

- Default value: **Friend requests**.
- Alternative value: **Followers**.
- The selected mode determines which primary connection action is available to other users.
- Changing from Friend mode to Follow mode disables new friend requests to that owner and enables Follow, subject to follower eligibility settings.
- Changing from Follow mode to Friend mode disables new follows and enables friend requests, subject to request eligibility settings.
- Do not create separate duplicate toggles that can accidentally enable both modes.
- A “both” mode is not included; it would require a separate product decision and approval.

### Visitor-facing states

**Friend mode**
- No relationship: Add Friend.
- Request sent: Requested (with cancel option only if supported by the existing request lifecycle).
- Accepted: Friends.
- Incoming request: show accept/decline controls in the appropriate request surface; do not show Add Friend as if no request exists.

**Follow mode**
- Not following: Follow.
- Following: Following (with Unfollow action where supported).
- Follow must not create a friend request or friendship edge.
- Following alone does not grant Friends, Friends-of-Friends, or Friends-only content access.

**Message**
- Display only when messaging policy allows the viewer and no block restriction applies.
- A successful Follow must not automatically enable Message.
- A successful friendship must not bypass the separate Message privacy policy.

### Mode-change and existing-relationship rules

- The mode controls new connection actions; changing the mode must not silently convert followers into friends, friend requests into follows, or friends into followers.
- Existing accepted friendships remain friendships if B switches to Follow mode, unless either party separately removes the friendship or blocks the other.
- Existing followers remain followers if B switches to Friend mode, unless unfollowed or removed under a separately defined moderation rule.
- Pending friend requests when switching to Follow mode must be safely resolved: stop accepting new requests immediately and close/cancel existing pending requests with a clear status; do not auto-convert them to follows.
- Pending follow requests, if private-account follow approval is later introduced, must not be auto-converted into friend requests.
- Re-check the current mode and permissions on the server when an action is submitted; stale UI must not allow a disallowed action.
- Blocking overrides both modes and all Message permissions. Preserve the database-enforced 16-hour re-block cooldown.

### Backend and security acceptance criteria

- Persist one authoritative connection-mode value per account; do not trust a client-only toggle.
- Enforce mode in the backend/database for friend-request creation and follow creation, not only by hiding buttons.
- Ensure race-safe behavior if the owner changes mode while a request/follow action is in flight.
- Keep friend edges and follow edges distinct; never treat a follower as a friend for privacy, mutual-friend, Friends-of-Friends, or Friends-only access calculations.
- Keep Message authorization independent and enforce it server-side.
- Apply block checks before all three actions.
- Avoid leaking the owner's hidden mode or privacy settings through error messages; return neutral unavailable/not-allowed responses.
- Audit mode changes and relationship actions without logging private message contents.

### Required tests

- Default Friend mode displays Add Friend and never Follow.
- Follow mode displays Follow and never Add Friend.
- Message appears or is absent independently according to Message privacy.
- A cannot create a friend request while B is in Follow mode, including through direct API/RPC calls.
- A cannot create a follow while B is in Friend mode, including through direct API/RPC calls.
- Following does not grant Friends or Friends-of-Friends access.
- Existing accepted friendships remain intact when B changes mode; existing follows remain distinct.
- Pending friend requests are safely closed when B switches to Follow mode; no automatic conversion occurs.
- A stale client cannot submit an action after B changes mode.
- Either-direction block suppresses Add Friend, Follow, and Message; the 16-hour re-block cooldown remains enforced.
- Test all action states from the canonical other-user profile, notifications, search, and alternate entry points.

### Status

- **Architecture:** specified here.
- **Main implementation:** not audited for an account-level mutually exclusive connection-mode setting; do not claim implemented.
- **Database enforcement and tests:** pending developer implementation/review.
- **Live Supabase:** not verified.
- **Authorization:** this specification does not authorize code, SQL, live settings, merge, or deployment changes.


## 14. Profile Lock — Private Profile Mode

### Product decision

Add an owner-controlled **Profile Lock** setting. When B enables Profile Lock, B's profile becomes private to non-friends. A stranger must not be able to browse B's profile content. The stranger-facing profile shows only the minimum identity information needed to identify the account (subject to platform identity rules) and these two actions only:

- **Add Friend** — send a friend request, if requests are permitted.
- **Message** — only if B's separate Message privacy policy permits it and neither account has blocked the other.

Do not show Follow, Following, public post previews, Photos, private About fields, Friends list, or other profile-content navigation to a non-friend while Profile Lock is active. Do not show locked-content placeholders or counts that reveal hidden content.

### What happens after a friend request is accepted

- A sends B a friend request.
- B accepts it.
- The relationship becomes an accepted friendship (not merely a follower relationship).
- A can then view B's profile content whose audience is Friends or otherwise permits A.
- Friends-only posts become visible to A. Posts set to Only Me, hidden from A, or otherwise not authorized remain hidden.
- If the friendship is later removed or either account blocks the other, friend-only access is revoked immediately.

### Mode interaction

- Profile Lock and Follow mode are mutually exclusive. Enabling Profile Lock automatically selects Friend Requests as the connection mode and disables new Follow actions for that profile.
- While Profile Lock is active, the stranger-facing primary connection action is Add Friend; Follow must never appear.
- Existing accepted friendships remain friendships and can view content according to each field/post's audience policy.
- Existing followers are not automatically converted into friends. They do not gain Friends-only access by following. Follow creation is disabled while Profile Lock is active.
- If the owner disables Profile Lock, the owner may separately choose Friend Requests or Followers connection mode again. Do not silently convert existing relationships.
- Message remains an independent permission and can be disabled even while Profile Lock is active.

### Owner controls and safe defaults

- Provide a clear Profile Lock on/off control in the existing Privacy settings area.
- Explain before enabling that non-friends will no longer see profile content and Follow will be disabled.
- Do not change the audience of existing posts or fields when locking/unlocking. Profile Lock is an additional profile-level restriction for non-friends; the underlying per-field and per-content audience still applies.
- Unlocking the profile must not automatically make Friends-only or Only Me content public.
- Block remains stronger than Profile Lock and denies profile access and all connection/message actions.

### Backend and privacy enforcement

- Persist Profile Lock as an authoritative account-level setting.
- Enforce it in database/RLS/backend authorization, not only in profile UI.
- Apply the restriction consistently to profile routes, direct post/photo/story URLs, feed previews, search, comments, reactions, counts, shares, notifications, realtime payloads, media storage and signed URLs.
- A non-friend must not bypass the lock by guessing IDs or calling APIs directly.
- Evaluate block first; then Profile Lock for non-friends; then each field/content audience. Fail closed on errors.
- Do not leak whether hidden posts, photos, friends, or About fields exist.
- Re-check current friendship and lock state on every protected read/action; do not rely on stale client state or cached authorization.

### Required tests

- With Profile Lock on, a stranger sees only permitted basic identity and Add Friend + Message (if Message is allowed); Follow and all content tabs are absent.
- A stranger cannot read profile fields/posts/photos through direct URLs, API/RPC, search, feed previews, realtime, or media URLs.
- A can send a friend request; before acceptance A cannot see Friends-only content.
- After B accepts, A becomes a friend and can see Friends-audience posts/fields, but not Only Me or excluded content.
- If B declines or the request remains pending, A remains a non-friend and sees no protected content.
- Removing the friendship or blocking either direction revokes Friends-only access immediately.
- Existing followers are not treated as friends and do not see Friends-only content.
- Profile Lock prevents new Follow actions even through direct API/RPC calls.
- Enabling Profile Lock switches connection mode to Friend Requests without converting existing followers or accepted friendships.
- Disabling Profile Lock does not silently publish private fields/posts or convert relationship edges.
- Message visibility and send permission remain independently controlled.
- Verify no leaks through counts, thumbnails, cache, notifications, comments, reactions, shares, and signed media URLs.

### Status

- **Architecture:** specified here.
- **Main implementation:** Profile Lock behavior has not been verified in the audited Main files.
- **Database enforcement and tests:** pending developer implementation/review.
- **Live Supabase:** not verified.
- **Authorization:** this specification does not authorize code, SQL, live settings, merge, or deployment changes.


## 15. User-selectable Public Profile or Locked Profile

### Product decision

Profile Lock is optional. Every account owner can choose either **Public Profile** or **Locked Profile** from the existing Privacy settings. The owner may switch between these states at any time.

- **Public Profile:** non-friends may view profile fields and content whose individual audience policy permits Public access. The profile's primary connection action follows the owner's selected Connection Mode: Add Friend in Friend Requests mode, or Follow in Followers mode. Message remains independently controlled.
- **Locked Profile:** non-friends cannot browse profile content. They see only permitted basic identity and Add Friend, plus Message only when separately permitted. Follow is disabled. Accepted friends continue to see only fields and content whose audience policy permits them.
- **Friends:** accepted friends retain access to Friends-audience fields and posts in either profile mode, subject to Only Me, Custom exclusions, Hide lists, and Block rules.

### Public/Locked switching rules

- The default profile mode for new accounts is Public unless the product owner later approves a different default.
- Switching Public to Locked does not delete, rewrite, or change the audience value of existing fields or posts. It adds the Locked Profile restriction for non-friends.
- Switching Locked to Public removes only the profile-level lock restriction. It does not turn Friends, Friends-of-Friends, Custom, or Only Me fields/posts into Public content.
- After unlocking, the owner's Connection Mode determines whether non-friends see Add Friend or Follow. Do not silently change the chosen mode except when enabling Profile Lock requires Friend Requests mode as specified in Section 14.
- Existing friend and follow edges are not converted when switching profile visibility.
- Re-evaluate authorization immediately after each setting change and invalidate any cached/private profile responses or media access that could otherwise outlive the permission change.
- Block always overrides Public and Locked settings. Per-field and per-content audiences remain independently enforced in both modes.

### Required tests

- A Public profile exposes only Public-authorized fields/content to a non-friend.
- A Locked profile hides profile content from non-friends and exposes only permitted basic identity and allowed actions.
- Switching Public to Locked immediately denies non-friend access through UI, direct URLs, APIs, search, realtime and media URLs.
- Switching Locked to Public exposes only fields/posts whose own audience is Public; Friends/Only Me/Custom-restricted content stays protected.
- Accepted friends retain only audience-authorized access in both modes.
- Switching modes never converts followers into friends or friends into followers.
- Connection Mode and Profile Lock produce the correct mutually exclusive Add Friend/Follow action.
- Message remains independently authorized.
- Either-direction Block denies access in both Public and Locked modes.
- Verify stale caches, signed media URLs, counts, previews and notifications cannot leak newly restricted content.

### Status

- **Architecture:** Public and Locked are both supported as user-selectable profile visibility modes.
- **Main implementation:** not verified in the audited Main files.
- **Database enforcement and tests:** pending developer implementation/review.
- **Live Supabase:** not verified.


## 16. Simplified Profile Details Privacy — Public / Only Friends / Only Me

### Product decision

For each actual profile detail, the owner can independently choose exactly one of these three audience options:

1. **Public:** anyone who can access the profile may view this specific detail, including non-friends when the profile is Public.
2. **Only Friends:** only accepted friends may view this specific detail.
3. **Only Me:** only the profile owner may view this specific detail.

Do not show Friends of Friends, Custom, or Hide-from-Selected as choices in the individual Profile Details privacy selector. This three-option selector is intentionally simple and consistent across profile detail fields.

### Fields covered

Provide the same three-option selector beside each applicable field or record:

- Date of Birth
- Gender
- Relationship Status
- Hometown
- Current City / Area
- Country
- Education records (each school/course/qualification record can have its own audience)
- Work & Profession records (each role/employment record can have its own audience)
- Skills
- Interests and hobbies
- Languages
- Website, portfolio and social links (each link can have its own audience)
- Profile Picture
- Cover Photo
- Bio

For multi-record sections such as Education and Work, each record should have its own privacy value, with an optional section-level default used only when creating a new record. Changing the default must not silently rewrite existing records.

### Separation of three privacy layers

Keep these controls distinct; they must not override one another:

1. **Profile Visibility:** Public Profile or Locked Profile. This is the outer gate for non-friends.
2. **Individual Profile Detail Privacy:** Public / Only Friends / Only Me, selected separately for each profile field or record.
3. **Post / Story / Photo Content Audience:** controlled on each published content item using its own content audience selector. Do not assume that making the profile Public changes a post's audience.

Effective access is the intersection of all applicable restrictions:
- A Locked Profile blocks non-friends from browsing profile content, even if a detail is marked Public.
- A Public Profile allows a non-friend to see a detail only when that detail is marked Public.
- Only Friends details require an accepted friendship; a Follow or pending friend request does not qualify.
- Only Me details remain owner-only in both Public and Locked modes.
- A content item must independently pass its own audience rule as well as profile-level, block, and other applicable restrictions.

### Owner experience and editing flow

- On the Main Profile, show saved details in their agreed sections; do not overload the profile with privacy controls.
- Each dedicated editor page contains the field editor and a clearly labelled privacy selector adjacent to the relevant field/record.
- Provide a concise explanation of each option and show the currently selected value.
- Save the field value and its privacy choice together as one logical operation; show a clear saved/error state.
- Provide a privacy preview for Public and Friends views, without exposing hidden values to test viewers.
- Use safe defaults for sensitive details: Date of Birth, Gender, Relationship Status, and Location default to Only Me; other profile details default to Only Friends unless the owner chooses otherwise. These are initial defaults, not immutable restrictions.
- Never make email, phone number, exact home address, live location, account security data, or private account metadata available as ordinary public profile details.

### Authorization and data model guidance

Logical architecture only; this is not an implementation-ready migration.

- Each profile field or multi-record profile item must have an authoritative audience value constrained to the three allowed values: `public`, `friends`, or `only_me`.
- Validate allowed values server-side; do not trust client-provided audience strings.
- Resolve owner identity from the authenticated session.
- For a non-owner viewer, evaluate block first, then Profile Lock, then the individual field audience. Fail closed if the friendship or policy check fails.
- Accepted friendship edges alone satisfy `friends`; follows and pending requests never do.
- Apply the same field-level authorization to profile page responses, dedicated profile APIs/RPCs, search results, previews, caches, and any media URL for profile photos/cover images.
- Do not return hidden field values and then rely on the UI to conceal them.
- Changing a field's audience must take effect immediately and invalidate stale cached or signed access as applicable.
- Keep the existing Supabase source-of-truth requirement; do not use localStorage as authoritative privacy storage.

### Required tests

- Public Profile + Public detail: stranger can see that detail.
- Public Profile + Only Friends detail: stranger cannot see it; accepted friend can.
- Public Profile + Only Me detail: only owner can see it.
- Locked Profile + Public detail: stranger cannot see it; accepted friend sees it only if the field's own audience permits it.
- Locked Profile + Only Friends detail: accepted friend can see it; stranger cannot.
- Locked Profile + Only Me detail: owner only.
- A follower and a pending friend-request sender are not treated as accepted friends.
- Changing one field's audience does not alter other fields or published post audiences.
- Multi-record Education and Work entries enforce their own audience independently.
- Verify direct API/RPC, search, preview, cached response, and media URL access; hidden values must never be delivered to unauthorized viewers.
- Verify Block overrides every combination and revokes access immediately.

### Status

- **Architecture:** specified in this section.
- **Main implementation:** not verified; this is a new product specification, not a claim of existing functionality.
- **Database enforcement and tests:** pending developer implementation/review.
- **Live Supabase:** not checked or changed.
- **Code, SQL, merge, deployment:** not changed or authorized by this architecture update.


## 17. Post, Photo / Album, and Story — Publishing Architecture

**Status:** Product architecture proposal recorded for developer handoff. The requirements explicitly stated by the Owner are distinguished from proposed feature details below. This section does not claim that these systems are implemented.

### 17.1 Shared publishing entry and device Gallery integration

Provide a consistent publishing experience for Post, Photo / Album, and Story while keeping their content models and destination surfaces distinct.

- From the relevant Create flow, the user can open the device's native Photo Picker / system file picker and select the photos or videos they choose to share.
- Support direct selection from the device Gallery for publishing as a Post, adding to a Photo Album, or creating a Story.
- Prefer the platform's user-mediated Photo Picker / file picker and selected-item access. Do not request broad or persistent access to the entire device Gallery when selected-item access is sufficient.
- After selection, show a preview before publication. Let the user remove selected items, add a caption or supported text, choose the destination, review audience/privacy, and explicitly publish.
- Show upload progress and clear success/failure states. A failed or incomplete upload must not be represented as successfully published.
- Keep Post, Photo / Album, and Story as distinct destinations. Selecting media from Gallery must not silently publish it or create duplicate content in another destination.
- Reuse a consistent picker/preview/upload experience where practical, but enforce each destination's own validation, audience, lifecycle, and display rules.

### 17.2 Post System

A Post may contain supported text and/or media, with its own content audience independent of profile visibility and profile-detail privacy.

Planned capabilities:
- Text-only post.
- Photo post and video post.
- Mixed or multiple-media post, subject to the explicit per-post image cap below.
- Caption/text, supported tagging, optional location only when deliberately selected by the user.
- Preview, publish, edit, and delete.
- Post-specific audience selection and clear audience indication before publishing.
- Home Feed and the author's All Posts profile tab.
- Reactions, comments, replies, and sharing, each subject to the original content's visibility and applicable account/block rules.

**Owner-specified image limit — mandatory requirement:**
- One Post may contain **no more than 7 images**.
- A user may add up to 7 images to one Post; an eighth image must not be accepted into that same Post.
- Enforce the limit in the client experience and independently in trusted backend/upload/publish validation. UI-only enforcement is insufficient.
- Show a clear message when the limit is reached or an attempt is made to add an eighth image.
- The limit is per Post, not a daily/account-wide upload limit.
- This 7-image limit applies to Post only. Do not automatically apply it to Photo Albums or Stories; their limits require a separate product decision.
- If video is supported in a Post, define and validate video-count, file-size, duration, and format limits separately before implementation; the 7-image rule must not be misinterpreted as a complete media quota.

### 17.3 Photo and Album System

Provide a dedicated Photos area for photo collections rather than treating every photo as only a feed post.

Proposed capabilities:
- Select one or multiple photos from the device Gallery using the system picker.
- Create an Album with name, optional description, and cover photo.
- Add photos to an existing album, subject to ownership and permission checks.
- Per-photo caption and supported tags.
- Photo viewer / full-screen preview.
- Separate audience/privacy for each Album and, where required, each individual Photo. A change to an Album's default must not silently rewrite existing photo-level choices.
- Edit metadata and delete an owned photo or album.
- Show authorized photos/albums in the Profile Photos tab.
- Re-check access for thumbnails, originals, direct URLs, and signed media links.

The Post-specific 7-image maximum does not define the Photo Album selection limit. Album batch-size and total album limits remain to be decided separately.

### 17.4 Story System

Provide a time-limited publishing surface distinct from permanent Posts and Photo Albums.

Proposed capabilities:
- Photo Story, Video Story, and Text Story.
- Select media from the device Gallery through the system picker.
- Preview and supported basic editing before publishing.
- Story-specific audience/privacy, independent from profile visibility and Post audience.
- Story viewer list, reactions, and replies, subject to privacy and block rules.
- Owner can delete a Story before expiry.
- Proposed default lifecycle: Story expires from active viewing after 24 hours.
- Story Archive and optional Highlights, with clear owner controls and audience enforcement.
- Expiry/archive behavior must not accidentally make content public or preserve access through stale media URLs.

Story media count, video duration, file-size, and format limits remain to be decided separately. Do not infer that the Post's 7-image limit applies to Stories.

### 17.5 Cross-system publishing and display rules

- The Create menu on the Main Profile remains exactly Story, Post, and Text as already specified in Section 3. Gallery selection is available inside the relevant creation flow; it does not add extra items to the Add menu.
- All Posts tab contains authorized published posts; Photos tab contains authorized photos/albums. Reels remains deferred and disabled.
- Active Story may be shown in the profile/story surface only when the viewer is authorized.
- A media item selected from Gallery is published only to the destination explicitly chosen by the user.
- Each Post, Album/Photo, and Story has its own audience policy. Public Profile does not override a content item's Friends/Only Me restriction; Locked Profile adds its outer restriction for non-friends as specified in Sections 14–16.
- Block rules override all publishing visibility and interaction permissions.
- Do not expose hidden content through counts, thumbnails, previews, search, comments, reactions, shares, notifications, realtime events, or media URLs.

### 17.6 Security, storage, and developer acceptance criteria

- Use authenticated ownership checks and server-side validation for upload initiation, media association, publish, edit, delete, and read.
- Keep private media in protected storage; authorize access before issuing short-lived signed URLs. A guessed or previously copied URL must not bypass current privacy.
- Enforce audience rules consistently in database/RLS/backend and storage access, not only in the UI.
- Validate file type, size, media count, and any duration constraints server-side. Reject unsupported or malformed media safely.
- Enforce the Post maximum of 7 images server-side, including concurrent upload/publish attempts and direct API/RPC calls.
- Ensure the same media is not accidentally attached to multiple destinations without an explicit user action.
- Apply deletion, expiry, privacy changes, and block changes to feed/profile/search/realtime/cache/media access. Invalidate stale cached responses and signed access as appropriate.
- Provide clear upload progress, retry/error states, and duplicate-submit protection.
- Test with separate synthetic accounts and unauthorized direct API/media requests; verify mobile, tablet, and desktop behavior.

### 17.7 Decisions and open items

| Item | Recorded direction |
|---|---|
| Publish from device Gallery | Required direction: user can select media for Post, Photo/Album, or Story |
| Gallery permission | Prefer system Photo Picker / selected-item access; avoid unnecessary broad access |
| Maximum images in one Post | **7 images maximum**, explicitly specified by Owner |
| Eighth image in same Post | Reject; explain the limit |
| 7-image cap for Albums | Not specified; do not assume |
| 7-image cap for Stories | Not specified; do not assume |
| Story expiry | 24 hours proposed |
| Story Archive / Highlights | Proposed |
| Album batch/total limits | Pending product decision |
| Video size, duration, format limits | Pending product decision |
| Final page layouts and detailed interaction states | Pending UX specification |
| Main implementation, database enforcement, and tests | Not verified; developer work pending |

### 17.8 Delivery status

- **Architecture:** shared Gallery publishing direction, distinct Post/Photo/Story responsibilities, and the Post-specific 7-image maximum are now documented as developer handoff requirements/proposals.
- **Main implementation:** not audited for these complete workflows; do not claim implemented.
- **Backend/RLS/storage enforcement:** pending developer review and implementation.
- **Automated and multi-account tests:** pending.
- **Live Supabase:** not checked or changed.
- **Code, SQL, tests, Main branch, merge, deployment:** not changed or authorized by this architecture update.
- **Approval boundary:** this documentation preserves the requirements for future developers. It is not authorization to implement, migrate, merge, or deploy. Items marked proposed/open still require Owner review where a product decision is needed.


## 18. Complete Profile UX Layout, Page Map, Navigation, and Developer Handoff

**Status:** UX architecture and page inventory specified for developer handoff. This section completes the planned page structure and interaction design; it does not claim the UI has been implemented or visually tested.

### 18.1 Navigation and canonical route model

Use one canonical profile route for both the owner and visitors. Example route pattern: `/profile/:username` (or the repository's established canonical route if one already exists). Resolve the signed-in owner's own profile and other users' profiles through the same profile identity and authorization service. Do not create separate public-profile and owner-profile data implementations.

Recommended information architecture:

- **User Panel > Profile:** opens the signed-in user's Main Profile.
- **Other-user identity links:** name, username, avatar, feed author, comment/reply author, story viewer, message header, notification, search result, and community member row all open the same canonical profile route.
- **Profile owner actions:** Edit Profile, profile photo/cover controls, and owner-only content management are visible only to the owner.
- **Visitor actions:** Add Friend or Follow (mutually exclusive according to Connection Mode), Message if separately allowed, and a restrained overflow menu. Never show owner edit controls to visitors.
- **Settings > Privacy > Profile & Connections:** contains profile visibility, connection mode, message permissions, and the entry to field/content privacy management. Avoid creating a second competing privacy settings area.

Preserve origin route and scroll position when navigating from Feed, Comments, Stories, Search, Notifications, or Messages. Back returns to the origin.

### 18.2 Main Profile page — final component order

The Main Profile is a single vertically scrollable responsive page. Keep the page uncluttered; editing belongs on dedicated pages.

1. **Cover Photo area:** full-width responsive cover with a consistent crop. Owner sees a small edit/change control; visitors see only an authorized image or a neutral fallback.
2. **Profile Picture:** overlaps the lower edge of the cover. Owner can open the dedicated Profile Photo Editor. Do not distort the image.
3. **Identity block:** Full Name first; automatically generated unique Username/ID below it. Username is display-only here and must not be editable.
4. **Bio:** concise text with an expand/collapse treatment when long. Owner gets an Edit Bio action.
5. **Owner action row:** Edit Profile and a clearly discoverable overflow/settings shortcut. Visitors instead get the allowed connection action and Message, subject to policy.
6. **Add menu:** exactly three creation choices — Story, Post, Text. Do not add Friends, Reels, Photo Album, or other actions to this menu. Gallery selection happens inside the relevant Post/Story creation flow; Photo Album creation is entered through the Photos area.
7. **About section:** compact summary of saved profile details, showing only fields authorized for the current viewer. Owner sees an Edit About entry.
8. **My Content tabs:** All Posts and Photos. Reels remains hidden/disabled until separately approved. Each tab shows only content the viewer is authorized to access.
9. **Empty/loading/error states:** use neutral empty states, skeleton/loading indicators, and retryable errors. Do not reveal the existence, count, or type of hidden content.

Desktop may use a centered content column with a restrained secondary information area only if it does not duplicate private data. Mobile uses a single-column layout. Tablet adapts between the two. The same content order and permissions apply at every breakpoint.

### 18.3 Profile page inventory and dedicated editor routes

The following is the required page inventory. Route names are illustrative; developers must align them with the existing router without duplicating functionality.

| # | Page / route concept | Purpose and required content |
|---|---|---|
| 1 | Main Profile — `/profile/:username` | Canonical owner/visitor profile, cover, avatar, identity, bio, Add menu, About, All Posts and Photos |
| 2 | Edit Profile hub — `/profile/edit` | Owner-only index of editable profile areas, current saved-value summaries, and links to dedicated editors |
| 3 | Profile Photo Editor — `/profile/edit/photo` | Choose/upload from device picker, preview, crop/position, replace/remove, privacy selector, save/cancel |
| 4 | Cover Photo Editor — `/profile/edit/cover` | Choose/upload, preview responsive crop/position, replace/remove, privacy selector, save/cancel |
| 5 | Bio Editor — `/profile/edit/bio` | Edit bio, show length guidance, preview, Public/Only Friends/Only Me selector, save/cancel |
| 6 | Personal Details Editor — `/profile/edit/personal` | Date of Birth, Gender, Relationship Status; each field has its own privacy selector |
| 7 | Location Editor — `/profile/edit/location` | Hometown, general Current City/Area, Country; each field has its own privacy selector; no exact home address/live location |
| 8 | Education Manager — `/profile/edit/education` | List existing education records; add, edit, reorder, archive/remove; per-record privacy |
| 9 | Education Add/Edit — `/profile/edit/education/:recordId` | Institution, education type, qualification/program, field/subject where relevant, start/end dates, currently studying, description, per-record privacy |
| 10 | Work & Profession Manager — `/profile/edit/work` | List roles; add/edit/reorder/remove; support multiple concurrent or past roles; per-record privacy |
| 11 | Work Add/Edit — `/profile/edit/work/:recordId` | Role type, title/position, organization/business (optional), employment type, dates, currently working, description, per-record privacy |
| 12 | Skills & Interests Editor — `/profile/edit/interests` | Manage skills, hobbies/interests, languages as distinct lists; privacy per item or clearly defined field group; save/cancel |
| 13 | Website & Social Links Manager — `/profile/edit/links` | Add/edit/remove website, portfolio and supported social URLs; validate URL; privacy per link; safe external-link behavior |
| 14 | Profile Privacy Settings — `/settings/privacy/profile` | Public/Locked profile switch, field privacy overview, preview entry, link to connection controls |
| 15 | Connection & Contact Settings — `/settings/privacy/connections` | Friend Requests or Followers mode, who can request/follow/message, Message independent permission; Lock forces Friend Requests mode |
| 16 | Privacy Preview — owner-only preview state | Preview as Public or accepted Friend using synthetic/view-only rendering; never return hidden values to the preview client |
| 17 | Other User Profile — same canonical route | Viewer-specific version of Page 1; no duplicate route-level authorization logic |
| 18 | Create Post — `/create/post` | Text/media composer, Gallery picker, maximum 7 images per Post, preview, audience, publish |
| 19 | Write Text — `/create/text` | Dedicated text composer; audience, preview, publish; must not create a second Post type with conflicting behavior |
| 20 | Create Story — `/create/story` | Gallery picker, photo/video/text story composer, preview, audience, publish |
| 21 | Photos & Albums — `/profile/:username/photos` | Authorized photo/album grid and album entry; owner sees create/manage controls |
| 22 | Album Create/Edit — `/photos/albums/new` and `/photos/albums/:albumId/edit` | Album title, description, cover, photo selection, per-album and per-photo audience handling |
| 23 | Photo Viewer — `/photos/:photoId` | Authorized full-screen/photo detail view, caption, permitted reactions/comments, owner controls |
| 24 | Story Viewer — established story viewer route | Authorized story playback/view, viewer/reaction/reply controls as permitted; no hidden story metadata |
| 25 | Story Archive — `/stories/archive` | Owner-only archived stories, restore/highlight/delete actions and audience handling |
| 26 | Story Highlights Manager — `/stories/highlights` | Owner creates/reorders/removes highlights; each highlight and contained story must preserve audience restrictions |

Do not create 26 unrelated top-level navigation entries. Most are nested owner-only editor pages, content routes, or viewer states. Keep the main app navigation small; pages are reached contextually from Profile, Settings, Photos, or the relevant content.

### 18.4 Edit Profile hub layout

The Edit Profile hub is a directory, not a second form containing every field. Display compact rows/cards in this order:

1. Profile Picture
2. Cover Photo
3. Bio
4. Personal Details
5. Location
6. Education
7. Work & Profession
8. Skills & Interests
9. Website & Social Links

Each row shows a short saved-value summary only to the owner, an Edit action, and a completion indicator only if useful. Tapping a row opens its dedicated editor. Do not expose private field values in public profile responses merely because the owner hub can see them.

### 18.5 Common editor page layout and behavior

All dedicated editors share a predictable structure:

- Header with Back and clear page title.
- Short explanation of what the information is used for.
- Field controls with labels and accessible help text.
- Privacy selector immediately beside/below the field or record it governs, with exactly **Public / Only Friends / Only Me** for profile details.
- Save and Cancel actions; unsaved-change confirmation when navigating away.
- Loading, validation, save-success, and retryable error states.
- Save the field value and its audience as one logical operation. Do not show success until the server confirms.
- Never silently overwrite another field's audience when saving one field.
- Multi-record Education, Work and Links use per-record/per-link privacy. Section defaults, if offered, affect only newly created records.
- Do not put email, phone, exact address, live location, or security metadata into these ordinary profile editors.

### 18.6 Profile Photo and Cover Photo editor details

**Profile Photo Editor**
- Select a photo using the system Photo Picker.
- Preview avatar crop at profile and small identity sizes.
- Allow reposition/crop within supported limits; do not promise unsupported image-editing tools.
- Set profile-photo audience: Public / Only Friends / Only Me.
- Replace or remove with confirmation; preserve a safe default avatar when removed.
- Confirm server upload and media authorization before showing the new photo.

**Cover Photo Editor**
- Select a photo using the system Photo Picker.
- Preview desktop, tablet and mobile crop positions.
- Provide reposition/crop and a clear safe-area preview.
- Set cover audience: Public / Only Friends / Only Me.
- Replace/remove with confirmation and a neutral fallback.
- Ensure thumbnail, full-resolution and signed URL access use the same privacy rule.

### 18.7 Education, Work, Skills, Interests, Languages and Links data-entry behavior

- Education supports School, College, Polytechnic, University, Skills Training and Online Courses. Each record supports institution/provider, program/qualification, relevant dates, currently studying, optional description and its own audience.
- Work supports Student, Employee, Business Owner, Freelancer, Self-employed and Other. Each role supports title, organization if applicable, dates, current status, optional description and its own audience. Do not require an employer for Student or Self-employed records.
- Skills and Interests remain distinct concepts. Users can add/remove entries without forcing a ranking or public endorsement. Languages should be stored/displayed separately from hobbies/interests.
- Website and Social Links support a label, URL and per-link audience. Validate and safely render external links; do not expose private links in previews, search snippets or metadata.
- Avoid collecting unnecessary personal details. Location remains broad area/city/country only.

### 18.8 Content tab and profile-content rules

- **All Posts** is the default content tab and displays the owner's authorized published posts in a clear chronological feed/grid according to the final visual system.
- **Photos** displays authorized albums/photos, with album navigation and a photo viewer.
- **Reels** is not a working tab and must not appear as an enabled feature until separately approved.
- The Story surface is separate from permanent content tabs; show an active story ring/entry only when the viewer is allowed to view it.
- The profile owner can manage their own content from the relevant item menu. Visitors see only permitted interactions.
- Hidden posts/photos/stories must not leave revealing placeholders, counts, thumbnails, or pagination gaps that expose private metadata.

### 18.9 Visitor profile layout and action states

Render the same canonical profile components, filtered by viewer permissions. The action area follows this matrix:

- Friend Requests mode: Add Friend → Requested → Friends.
- Followers mode: Follow → Following → Unfollow.
- Profile Lock ON: Followers mode is unavailable; show Add Friend only if friend requests are permitted.
- Message is independent and appears only when message policy permits it.
- Block in either direction: hide/disable connection and message actions and deny profile/content access according to the platform's block policy.
- Do not display Follow and Add Friend together.
- Do not show Follow as a way to gain Friends-only access.
- If no authorized posts exist, show a neutral “No posts to show” state.

### 18.10 Responsive layout requirements

**Mobile**
- Single-column profile.
- Cover image full width; avatar overlaps cover.
- Identity and actions wrap without horizontal overflow.
- Add menu uses a compact, accessible menu or sheet.
- Tabs remain usable without clipping.
- Editor forms use full-width controls and a clear bottom/action area without obscuring fields.
- Gallery selection uses the native system picker where supported.

**Tablet**
- Centered profile content with balanced spacing.
- Keep cover/avatar/identity relationship consistent with mobile.
- Editors may use a readable two-column arrangement only for independent fields; privacy controls remain adjacent to their fields.

**Desktop**
- Centered max-width profile content.
- Cover and avatar remain visually aligned.
- Optional secondary column may show only authorized About summaries; do not duplicate the main content or expose private values.
- Editor forms use a readable content width and clear save/cancel controls.

At every size: keyboard navigation, visible focus, accessible labels, sufficient contrast, loading/empty/error states, and no horizontal overflow are required.

### 18.11 Profile and editor state/interaction checklist

Developers must define and verify these states for each relevant page:

- Owner viewing own profile.
- Non-friend viewing Public Profile.
- Non-friend viewing Locked Profile.
- Accepted friend viewing profile.
- Follower who is not an accepted friend.
- Pending friend-request sender.
- Either-direction blocked user.
- Owner with no bio/photo/cover/about records.
- Owner with many Education/Work records and long Bio.
- Upload in progress, upload failure, retry, duplicate submit, and cancel.
- Save in progress, validation failure, save failure, and successful persisted save.
- Privacy changed while a viewer has an old page/cache/media URL open.
- Deleted/expired content accessed through an old link.
- Slow network and interrupted navigation.

### 18.12 Consolidation and migration safeguards

- Make the canonical Main Profile the single source of profile presentation.
- Retire duplicate editing experiences only after mapping and preserving all existing data; do not abruptly remove a working editor before its replacement is verified.
- Verify automatic unique Username generation before removing conflicting edit controls; do not create a second username generator.
- Preserve existing Bio, Interests & Lifestyle, Personal Background, Preferred Language, Display Name and other valid saved data. Map fields deliberately; do not silently discard or overwrite.
- Keep account/security contact fields in their proper secure account settings, not ordinary public profile fields.
- Reconcile this page map with the actual router, component structure, database schema and existing migration history before implementation.

### 18.13 Developer acceptance checklist — Profile UX completion

- [ ] One canonical Main Profile route works for owner and visitor modes.
- [ ] All identity entry points open the same profile and Back preserves origin/scroll.
- [ ] Main Profile follows the component order in 18.2.
- [ ] Edit Profile hub links to all dedicated editors in 18.3/18.4.
- [ ] Profile Photo, Cover Photo and Bio have separate editor flows.
- [ ] Personal Details and Location have separate editor pages and per-field privacy.
- [ ] Education and Work have manager and add/edit record flows with independent record privacy.
- [ ] Skills, Interests and Languages have clear separate data handling.
- [ ] Website/Social Links have per-link privacy and safe URL handling.
- [ ] Profile Visibility, Connection Mode and Message permissions are in the existing Settings/Privacy structure.
- [ ] Visitor layout and Add Friend/Follow/Message states obey connection and block rules.
- [ ] All Posts and Photos tabs show only authorized content; Reels remains disabled.
- [ ] Post, Text, Story, Album, Photo Viewer, Story Viewer, Archive and Highlights routes connect to the Profile without adding extra Add-menu choices.
- [ ] Gallery access uses selected-item system picker permissions where supported.
- [ ] Profile field selector offers exactly Public / Only Friends / Only Me.
- [ ] Existing profile data is preserved and duplicate editors are safely consolidated.
- [ ] Backend/RLS/storage authorization, direct URL protection, cache invalidation and fail-closed behavior are verified.
- [ ] Mobile, tablet and desktop layouts pass responsive/accessibility checks.
- [ ] Automated and synthetic multi-account tests pass before release.
- [ ] Live migration, Main merge and production deployment receive separate explicit Owner approval.

### 18.14 Final architecture delivery status

- **Profile UX page map and layout architecture:** specified in this section.
- **Profile product rules and privacy model:** specified across Sections 3–16; Section 16's three-option field privacy selector remains authoritative for individual profile details.
- **Post / Photo / Story publishing architecture:** specified in Section 17, with open limits clearly identified.
- **Main application implementation:** not changed and not claimed complete.
- **Main branch implementation audit:** the earlier audit was limited to selected files; this new page map has not been reconciled against every route/component in the repository.
- **Visual mockups / pixel-level design:** not produced by this text blueprint; developers/designers must create and review visual screens against this structure.
- **Backend, database, RLS, storage and tests:** not changed; implementation and verification remain developer work.
- **Live Supabase:** not checked or changed.
- **Main merge / deployment:** not performed.
- **Next developer task:** inspect the current Development Branch and Main router/components, map this page inventory to existing files, report conflicts and implementation gaps, then propose an implementation sequence without removing working functionality.


## 19. Binding Layout & Behavior Contract — Developer Must Follow

**Purpose:** Remove ambiguity for implementation. This section is the binding placement and behavior contract for the Profile experience. Sections 3–18 define product decisions and page inventory; this section defines where each visible control belongs, what it does, where it navigates, and which changes require Owner approval.

### 19.1 Authority, precedence, and change control

- Treat the approved page order, page inventory, component placement, navigation, and interaction rules in Sections 18 and 19 as the canonical Profile UX specification.
- Developers must not independently move a feature to another page, change the order of major Profile sections, remove a specified control, add an unapproved top-level navigation item, or replace a dedicated editor with an unrelated combined page.
- Do not redesign, simplify away, rename, regroup, or relocate specified UI elements merely because a different arrangement is easier to code.
- If the existing application architecture conflicts with this specification, first document the exact conflict, affected route/component, existing behavior/data, proposed smallest safe reconciliation, and migration risk. Do not silently change the approved UX.
- Any proposed change to page placement, major layout, navigation, user flow, privacy control location, or interaction semantics requires explicit Owner approval before implementation.
- Routine implementation details that do not change the approved visible layout or behavior (for example internal component decomposition, accessible markup, performance improvements, or responsive CSS mechanics) may be chosen by the developer, provided all acceptance criteria remain satisfied.
- Preserve working features and existing user data. Do not delete or replace a current working route/editor until its replacement is implemented, data-mapped, tested, and approved for cutover.
- This is a product/UX contract, not permission to merge to Main, modify live Supabase, or deploy.

### 19.2 Global placement rules

- Main Profile is the canonical profile presentation for both the owner and visitors. Do not create competing profile layouts or duplicate profile data sources.
- Edit Profile is a hub that links to dedicated editors; it is not a second Main Profile and must not display every editable field as one giant form.
- Profile visibility, connection mode, and message permissions belong under Settings > Privacy > Profile & Connections (the canonical settings area in Section 18). Do not scatter duplicate controls across unrelated pages.
- Individual profile field privacy selectors appear beside the field or record being edited, not in a detached global panel where users cannot tell which data they govern.
- Content audience controls belong in the relevant content creation/edit flow: Post audience in Create Post, Story audience in Create Story, Album/Photo audience in the relevant Album/Photo flow.
- Gallery access is an action inside the relevant creation flow. It is not a new main navigation destination and does not add a fourth item to the Profile Add menu.
- All pages must show only data authorized for the current viewer. A hidden field must not be sent to the client and merely hidden with CSS.

### 19.3 Main Profile — exact placement and behavior contract

Render the following sections in this exact vertical order on the single canonical Profile page:

| Order | Component | Exact placement | Owner action | Visitor behavior |
|---|---|---|---|---|
| 1 | Cover Photo | Top of Profile, full content width | Edit control opens Cover Photo Editor | Show only authorized cover or neutral fallback |
| 2 | Profile Picture | Overlap lower edge of Cover Photo | Tap/edit control opens Profile Photo Editor | Show only authorized avatar or neutral fallback |
| 3 | Identity | Immediately below/alongside avatar according to breakpoint: Full Name, then generated Username | No username editing here | Read-only authorized identity |
| 4 | Bio | Directly below Identity | Edit opens Bio Editor | Show only if field audience permits |
| 5 | Main action row | Directly after Bio | Edit Profile; overflow/settings shortcut | Add Friend OR Follow (never both), plus Message only if separately allowed |
| 6 | Add menu | Immediately after owner action row | Exactly Story, Post, Text; each opens its dedicated creation route | Not shown to visitors |
| 7 | About summary | Below Add menu | Edit About opens Edit Profile hub or relevant editor | Show only individually authorized fields; omit hidden fields without placeholders/counts |
| 8 | My Content tabs | Below About | All Posts and Photos | Same tabs, authorized content only; Reels remains disabled/hidden |
| 9 | Tab content | Directly below selected tab | Owner sees permitted management actions | Visitor sees only content authorized by profile, content audience, and block rules |

Additional fixed rules:
- Do not move About above the identity/action region or place the content tabs before About.
- Do not put Friends, Reels, Photo Album, or Gallery as Add-menu entries.
- Photo Album creation is reached from the Photos area, not by expanding the Add menu.
- Story creation is reached from Add > Story; Post creation from Add > Post; text composition from Add > Text.
- The owner-only Edit Profile entry must not appear in visitor mode.
- Keep empty/loading/error states within the section they belong to; do not let them reorder the page.

### 19.4 Edit Profile hub — exact row order and destinations

The Edit Profile hub contains only navigation rows/cards in this exact order:

| Order | Row label | Opens | What the destination edits |
|---|---|---|---|
| 1 | Profile Picture | Profile Photo Editor | Avatar media, crop/position, field audience |
| 2 | Cover Photo | Cover Photo Editor | Cover media, crop/position, field audience |
| 3 | Bio | Bio Editor | Bio text and its audience |
| 4 | Personal Details | Personal Details Editor | DOB, Gender, Relationship Status; independent audience per field |
| 5 | Location | Location Editor | Hometown, general Current City/Area, Country; independent audience per field |
| 6 | Education | Education Manager | List and manage multiple education records |
| 7 | Work & Profession | Work Manager | List and manage multiple work records |
| 8 | Skills & Interests | Skills & Interests Editor | Skills, hobbies/interests, languages according to their defined privacy granularity |
| 9 | Website & Social Links | Links Manager | Add/edit/remove each supported URL and set audience per link |

Each row:
- Shows an owner-only summary of saved values, if a summary is useful.
- Has one clear Edit/open affordance and a visible destination.
- Must not expose private values to visitors or public API responses.
- Returns to the Edit Profile hub on Save/Cancel where appropriate; the user can then return to Main Profile.
- Do not duplicate field editing controls in the hub itself.

### 19.5 Dedicated editor — standard page anatomy

Every dedicated editor follows this consistent top-to-bottom structure unless a page-specific section below specifies otherwise:

1. Back navigation with the exact source page preserved.
2. Page title that names the data being edited.
3. Short explanation of what the data is used for.
4. Field label and input/control.
5. The privacy selector adjacent to the relevant field or record, with exactly Public / Only Friends / Only Me.
6. Inline validation/error message beside the invalid control.
7. Save and Cancel actions at the bottom of the form; on mobile, actions may use a safe sticky footer only if it does not cover fields or keyboard content.
8. Saving, success, and failure states; never show success until the server confirms persistence.

Field behavior:
- Save the field/record and its audience as one logical operation. If either fails, do not leave a misleading partial success state.
- Do not silently reset privacy to a default when editing an existing value.
- For multi-record Education and Work, each existing record retains its own audience. A section default, if implemented, applies only to newly created records.
- Never include email, phone, exact home address, live location, or account/security metadata in ordinary profile editors.

### 19.6 Page-specific editor placement and controls

**A. Profile Photo Editor**
- Top: page title and current avatar preview.
- Main area: Choose Photo action opens system Photo Picker; selected image appears in preview.
- Below preview: supported crop/position adjustment; Replace and Remove actions.
- Below media controls: privacy selector for Profile Picture.
- Bottom: Save and Cancel.
- No broad persistent Gallery permission request where selected-item picker access is sufficient.

**B. Cover Photo Editor**
- Top: title and current cover preview using the same crop frame as the Profile.
- Main area: Choose Photo opens system picker; preview shows responsive crop.
- Below: reposition/crop and Replace/Remove.
- Then cover privacy selector.
- Bottom: Save and Cancel.
- Do not change the Profile's cover/avatar order or overlap relationship.

**C. Bio Editor**
- Top: title and brief character guidance.
- Main: Bio text area and live length guidance.
- Directly below text area: Public / Only Friends / Only Me selector.
- Optional preview of how the bio appears in the Profile.
- Bottom: Save and Cancel.

**D. Personal Details Editor**
- Render three clearly separated field groups in this order: Date of Birth; Gender; Relationship Status.
- Each field group contains its own input and its own adjacent privacy selector.
- Do not use one shared privacy selector for all three fields.
- Explain that Only Me is the initial default for these fields unless the owner changes it.

**E. Location Editor**
- Render Hometown; Current City/Area; Country in that order.
- Each has its own input and adjacent privacy selector.
- Current City/Area means general area/city only. Do not request or publish exact street address, building, live GPS, or real-time location.

**F. Education Manager**
- Top: title, short explanation, Add Education button.
- Main: owner's education records as separate rows/cards, newest/currently studying record appropriately identified without changing privacy.
- Each record row: institution/program summary, its own privacy indication visible only to owner, Edit and Remove/Archive actions.
- Add Education opens Education Add/Edit page in create mode.
- Edit opens the same dedicated page in edit mode for that record.
- Removing a record requires confirmation and clear outcome; preserve recoverable data according to the platform's deletion policy.

**G. Education Add/Edit page**
- Form order: Education Type; Institution; Qualification/Program; Field/Subject where relevant; Start Date; End Date or Currently Studying; optional Description; record privacy selector.
- Save and Cancel at bottom.
- The record's audience is independent from other education records.

**H. Work & Profession Manager**
- Top: title, explanation, Add Work/Profession button.
- Main: separate rows/cards for each current or past role.
- Each row: role/position and organization summary, owner-only privacy indication, Edit and Remove/Archive actions.
- Add opens Work Add/Edit in create mode; Edit opens that record in edit mode.
- Support multiple concurrent and past roles without merging them into one text field.

**I. Work Add/Edit page**
- Form order: Role Type; Title/Position; Organization/Business (optional); Employment Type; Start Date; End Date or Currently Working; optional Description; record privacy selector.
- Save and Cancel at bottom.
- Each work record has independent privacy.

**J. Skills & Interests Editor**
- Keep three visually distinct groups in this order: Skills; Hobbies & Interests; Languages.
- Each group has a clear Add action and removable/editable individual entries.
- Apply privacy at the approved item or group granularity and label it clearly; never imply a privacy selector applies to more items than it actually does.
- Save and Cancel; preserve existing values during migration.

**K. Website & Social Links Manager**
- Top: title, explanation, Add Link action.
- Each link row shows link type/label and URL summary to owner, plus Edit and Remove.
- Add/Edit form: Link Type; Display Label; URL; per-link privacy selector.
- Validate and safely render external URLs. Do not execute arbitrary schemes or treat user text as trusted HTML.
- Save and Cancel.

### 19.7 Settings — canonical location and responsibilities

All account-wide profile and connection policy settings live in the existing Settings > Privacy area. Do not create duplicate settings pages in Profile.

**Profile & Connections page layout:**
1. Profile Visibility section: Public Profile / Locked Profile switch with clear explanation and current state.
2. Connection Mode section: Friend Requests OR Followers; never Both. When Locked Profile is ON, Follow mode is unavailable and Friend Requests mode is enforced as defined in Sections 13–15.
3. Message Permissions section: independent who-can-message control; do not infer Message permission from Friend/Follow mode.
4. Profile Details Privacy entry: opens the field privacy overview or relevant dedicated field editor; the actual field selectors remain adjacent to fields in their editors.
5. Privacy Preview entry: owner-only preview as Public or accepted Friend; preview must use the same authorization logic and must not fetch hidden field values to the client.
6. Short explanations and clear saved/error states for each setting.

Do not put per-post or per-story audience controls on this account-wide page. Those controls belong in their creation/edit pages.

### 19.8 Content creation and Profile placement contract

**Create Post**
- Opened only from Profile Add > Post or another explicitly approved Post entry point.
- Page order: composer/text area; Add Media action; selected-media preview/reorder/remove; caption/tag controls as supported; Post audience selector; final preview; Publish.
- Gallery picker is opened from Add Media.
- Enforce a maximum of 7 images in one Post. Eighth image is rejected with a clear message. Backend validation is mandatory.
- Video limits are separate product decisions and must not be guessed from the image limit.

**Write Text**
- Opened from Profile Add > Text.
- Dedicated text composer with audience selector, preview, Publish, and Cancel.
- It must publish through the canonical Post/content service without creating inconsistent duplicate content models.

**Create Story**
- Opened from Profile Add > Story or an approved Story entry point.
- Page order: choose Photo / Video / Text; Gallery picker for media; preview/basic supported editing; Story audience selector; Publish.
- Story count, file size, video duration, and format constraints remain separately configurable only after product approval.
- Proposed 24-hour active expiry, Archive, and Highlights remain subject to the product decision/status in Section 17; do not silently treat a proposal as implemented.

**Photos & Albums**
- Opened from Profile > Photos tab.
- Owner sees Create Album and album management controls; visitors see only authorized albums/photos.
- Album Create/Edit page order: Album Name; Description; Choose Photos from Gallery; selected photo preview/reorder/remove; Cover Photo selection; audience/privacy; Save/Publish.
- Album and individual photo privacy must be represented accurately. Do not apply the Post's 7-image cap to Albums.
- Photo Viewer opens by selecting an authorized photo from the Photos grid/album. Show only permitted caption, reactions/comments, and owner actions.

**Story viewing and management**
- Story Viewer is opened from an authorized active Story surface/avatar.
- Viewer controls are limited to permitted navigation, reaction/reply, and owner management.
- Story Archive and Highlights are owner-managed destinations; they must not appear as extra Main Profile Add-menu choices.
- Story viewer list is owner-only; never expose viewer identities or hidden story metadata to unauthorized people.

### 19.9 Navigation map — exact entry and return behavior

| Starting location/action | Destination | Back/return behavior |
|---|---|---|
| User Panel > Profile | Main Profile (owner mode) | Return to prior User Panel context |
| Tap another user's name/avatar anywhere | Canonical Main Profile (visitor mode) | Return to exact originating surface and scroll position |
| Main Profile > Edit Profile | Edit Profile hub | Back to Main Profile |
| Edit Profile hub > a row | Corresponding dedicated editor/manager | Back to Edit Profile hub |
| Education Manager > Add/Edit | Education Add/Edit | Save/Cancel returns to Education Manager |
| Work Manager > Add/Edit | Work Add/Edit | Save/Cancel returns to Work Manager |
| Main Profile > Add > Post | Create Post | Cancel returns to Main Profile; successful publish opens/returns to the resulting post context |
| Main Profile > Add > Text | Write Text | Cancel returns to Main Profile; successful publish opens/returns to the resulting post context |
| Main Profile > Add > Story | Create Story | Cancel returns to Main Profile; successful publish returns to authorized Story/Profile context |
| Main Profile > Photos tab | Photos & Albums | Back to Main Profile with Photos tab selected |
| Photos & Albums > Create/Edit Album | Album Create/Edit | Save/Cancel returns to Photos & Albums |
| Photos grid/album > select photo | Photo Viewer | Back to same grid/album and scroll position |
| Active Story surface > select Story | Story Viewer | Close returns to originating surface |
| Settings > Privacy > Profile & Connections | Profile & Connections | Back to existing Privacy settings |
| Profile & Connections > Privacy Preview | Owner-only preview | Close returns to Profile & Connections |

All navigation must preserve authentication, viewer identity, origin context, and authorization. Do not create a new route if an equivalent canonical route already exists; map the existing route to this contract.

### 19.10 Responsive layout is adaptation, not permission to relocate features

- Mobile: single column, same section order; compact action row may wrap; Add menu may use a sheet; editor controls stack vertically; sticky save controls must not obscure content.
- Tablet: same semantic order; independent form fields may use two columns only when labels and adjacent privacy controls remain clear.
- Desktop: centered readable profile width; optional authorized About summary column only if it does not duplicate or reveal data; same primary order and same control destinations.
- Responsive adaptation may change widths, spacing, wrapping, and grid column count. It must not change feature ownership, move a control to another page, change the order of major Profile sections, or introduce a different user flow.
- Accessibility, keyboard/focus, contrast, screen-reader labels, and no horizontal overflow are required at all breakpoints.

### 19.11 Developer implementation handoff template — required for every page

Before implementing each page, developer must be able to fill in and review this checklist:

- Page name and canonical route:
- Entry point(s):
- Exit/back destination(s):
- Owner or visitor mode:
- Exact component order:
- Each button/control and its action:
- Data fields read and written:
- Privacy selector scope:
- Server/RLS/storage authorization:
- Loading, empty, error, success, retry, and cancel states:
- Responsive behavior:
- Existing component/route/data being reused:
- Existing behavior/data that must be preserved:
- Automated and multi-account acceptance tests:
- Any conflict with this Blueprint and Owner decision required:

If any of these are unknown, mark the page as not ready for implementation and ask for clarification rather than inventing behavior.

### 19.12 Layout change request process

A developer who believes a placement or flow must change must submit:
1. Exact section/page/control affected.
2. Why the specified design cannot be implemented safely or compatibly.
3. Evidence from the existing router, component, data model, accessibility, or security constraints.
4. At least one smallest-change alternative that preserves the user experience.
5. Impact on existing users, saved data, routes, privacy, and tests.
6. Explicit Owner approval before changing the canonical UX.

No silent layout drift. No unapproved relocation. No removal of specified functionality. No implementation shortcut that weakens privacy/security.

### 19.13 Final status of this contract

- **Placement and behavior contract:** specified in this section.
- **Canonical page inventory and route concepts:** specified in Section 18.3 and detailed in Section 19.
- **Developer freedom:** limited to implementation mechanics that preserve the approved visible UX, behavior, accessibility, and security.
- **Visual mockups/pixel-level screen designs:** not created by this text contract.
- **Application code, database, RLS, storage, tests, Main branch, and live Supabase:** not changed or verified by adding this architecture section.
- **Implementation status:** pending developer audit and implementation.
- **Change authority:** any material UX/layout/navigation change requires explicit Owner approval.


## 20. Post System — Create Post Architecture (Owner decisions recorded)

**Scope:** Product/UX architecture only. This section does not authorize application code, SQL, migrations, tests, Main-branch changes, live Supabase changes, merge, or deployment.

### 20.1 Approved page entry and layout

- The canonical Create Post page is opened from Main Profile > Add > Post and from any separately approved Post entry point.
- Main Profile > Add must continue to contain exactly Story, Post, and Text. Do not add Album, Gallery, Friends, or Reels to this menu.
- Create Post is a dedicated page, not a modal that replaces the approved page flow.
- Page order:
  1. Page header and Back/Cancel navigation.
  2. Owner identity row (profile image and display name).
  3. Post text composer.
  4. Add Media actions (Photo and Video).
  5. Selected media preview with remove and reorder controls.
  6. Caption and supported tagging/location controls.
  7. Post audience selector.
  8. Final Post preview.
  9. Publish action.
- Preserve the approved layout order across mobile, tablet, and desktop. Responsive changes may adapt widths, wrapping, and grid columns only; do not relocate controls or change the flow.

### 20.2 Owner decisions

The latest explicit Owner response is authoritative where successive responses conflict:

- **Layout:** Approved.
- **Save Draft:** No. Do not add a Save Draft action or draft-saving workflow to this Create Post design.
- **Tag Approval:** Yes. A tagged person must approve the tag before the tag becomes publicly/externally visible as an accepted tag. The exact notification and pending-tag management UX must be specified in the Tagging architecture.
- An earlier response selected Save Draft = Yes, but the Owner's later correction selected Save Draft = No; use No.

### 20.3 Composer and media behavior

- Text composer accepts the Post's written content and provides clear empty, input, validation, and error states.
- Photo and Video are separate selection actions that open the device's system Photo Picker.
- Request selected-item access; do not request broad persistent Gallery access when the system picker is sufficient.
- Selected media must appear in a preview before publishing. The owner can remove selected items and reorder them.
- Selecting media does not publish or upload it silently. Upload begins only as part of the explicit Publish flow, with visible progress and retry/failure handling.
- Maximum **7 images per Post**. The eighth image must be rejected with a clear explanation. Enforce this in the UI and trusted backend/publish validation, including concurrent or direct API/RPC attempts.
- The 7-image limit is per Post. It is not an account-wide or daily limit.
- The Post image limit does not define video limits. Video count, file size, duration, and format remain undecided and require Owner approval before implementation.
- Mixed photo/video ordering should follow the preview order selected by the owner, subject to separately approved media constraints.

### 20.4 Caption, tagging, and location

- Caption/text belongs in the composer; do not create a second conflicting text field that changes the Post body model.
- Tag People is optional and user-initiated. Search/select only eligible platform accounts; do not auto-tag contacts or infer people from media.
- A new tag remains pending until the tagged person approves it. Pending tags must not be represented as accepted tags on the tagged person's profile or in public tag surfaces.
- The Post owner can remove a tag they added. The tagged person can reject/remove their pending or accepted tag according to the approved tag-management rules.
- Add Location is optional. Use a user-selected general place only; do not request or expose an exact home address or live location.
- Tag and location controls must not bypass Post audience or block rules.

### 20.5 Audience and privacy

- The Post audience selector is visible before Publish and clearly shows the current choice.
- Supported audience modes follow the broader content privacy architecture: Public, Friends, Friends of Friends, Only Me, and Custom where the Custom audience workflow is available and approved.
- Hide-from-selected exclusions may be applied where the platform's content privacy settings support them; they cannot grant access to Only Me.
- Block is strongest and overrides all audience grants.
- Profile Lock adds an outer restriction for nonfriends; it does not rewrite the Post's saved audience.
- Follow-only status does not qualify as Friends.
- The server/database must authorize Post text, media, tags, previews, counts, and direct URLs consistently. Never send unauthorized Post or media data to a client and rely on CSS/UI hiding.
- Audience changes must not silently make existing Posts more public.

### 20.6 Publish, cancel, and failure states

- Publish is the only action that submits the Post for publication; do not auto-publish on picker close or navigation.
- Before submission, validate required content, selected media, the 7-image cap, tag state, audience, and supported file constraints.
- Show a clear publishing/uploading state and prevent accidental duplicate submissions.
- Show success only after the trusted service confirms publication.
- On failure, explain the issue and provide a safe retry path without creating duplicate Posts or losing the user's current composition unexpectedly.
- Cancel/Back returns to the originating Profile or approved entry point. Because Save Draft is not approved, do not promise that an abandoned composition will be saved. Warn before discarding a non-empty composition.
- Do not add an automatic draft persistence system without a new Owner decision.

### 20.7 Explicitly out of scope / not to invent

- No Save Draft feature in the approved Create Post flow.
- No Reels creation or playback.
- No fourth Add-menu entry.
- No automatic publication, automatic tagging, or inferred location.
- No exact home address/live GPS.
- No guessed video count, size, duration, or format limits.
- No assumption that album limits equal Post limits.
- No assumption that a pending tag is an accepted tag.
- No change to existing Post/feed data model without a separate technical review and Owner approval.

### 20.8 Status

- **Create Post UX architecture:** page order and primary behavior specified; layout approved.
- **Owner decisions:** Layout approved; Save Draft explicitly not approved; Tag Approval required.
- **Open product decisions:** video constraints and detailed tag notification/management flow.
- **Application implementation, database/RLS/storage, tests, and live Supabase:** not verified or changed by this section.
- **Main branch, merge, and deployment:** not changed or authorized.


## 21. Post System — Home Feed Architecture (Owner decisions recorded)

**Scope:** Product/UX architecture and acceptance criteria only. This section does not authorize application code, SQL, migrations, tests, Main-branch changes, live Supabase changes, merge, or deployment.

### 21.1 Owner-approved Home Feed decisions

- **Sorting:** Newest First. Newest eligible Posts appear first.
- **Stories placement:** Stories row appears directly below the Home Feed header and above the Post composer.
- **Loading:** Infinite Scroll with paginated loading.
- **Video playback:** Muted Auto-play when a video enters the active visible Feed area, subject to the safety and usability rules in 21.6.
- These are the latest explicit Owner decisions and supersede any earlier illustrative layout ordering.

### 21.2 Canonical page structure and exact order

The Home Feed page must render the following vertical structure:

1. Global NEXTGEN header/navigation, reusing the existing platform shell.
2. Home Feed page heading/context.
3. Stories row.
4. Post composer entry card.
5. Feed Post list, ordered Newest First.
6. Infinite-scroll loading indicator / end-of-feed state.

Do not move Stories below the composer: Owner explicitly approved Stories above. Do not add Reels or a separate Gallery destination to the Home Feed as part of this design.

### 21.3 Header and composer placement

- Reuse the existing global header; do not create a competing second header or duplicate navigation controls.
- Home Feed heading appears below the global header.
- Stories row is the first content module below the heading.
- The Post composer is directly below Stories and above the first Feed Post.
- Composer shows the signed-in user's own profile image and a concise "What's on your mind?" action.
- Composer shortcuts may expose Photo, Video, and Text only if each routes to the already-defined canonical Create Post or Write Text flow. Do not create a second publishing workflow.
- Tapping the composer opens the canonical Create Post flow; Text opens the canonical Write Text flow. Media shortcuts open the same Create Post flow with the relevant media picker action selected.
- Composer does not publish directly and does not bypass the Post audience selector or Publish confirmation flow.

### 21.4 Stories row

- Show only active Stories the current viewer is authorized to see.
- Owner's own Story entry appears first as the create/view-own-story affordance, followed by eligible Stories according to the approved Story ordering policy; exact ranking among other users' Stories remains a separate decision if needed.
- Each Story item opens the canonical Story Viewer, preserving the originating Feed context and scroll position on return.
- Do not show hidden, expired, blocked, or unauthorized Stories, viewer lists, or private metadata.
- Do not expose hidden Story counts or placeholders that reveal a private Story exists.
- The Story row must remain horizontally navigable on narrow screens without causing page-level horizontal overflow.
- Story creation continues to use Profile Add > Story or another explicitly approved entry point; this Feed row must not silently create a separate Story publishing system.

### 21.5 Feed ordering and Post card structure

- Sort eligible Posts by publication/creation timestamp descending (Newest First).
- Use a stable deterministic tie-breaker for equal timestamps so pagination does not reorder or duplicate Posts.
- Apply viewer authorization before returning Post content to the client. Filtering unauthorized records only after client retrieval is prohibited.
- Each Post card follows this order:
  1. Author avatar, display name, and authorized identity link.
  2. Timestamp and audience indicator only where safe and appropriate to show.
  3. Post overflow menu with viewer-authorized actions.
  4. Post body text/caption.
  5. Authorized photo/video media area in the owner's selected media order.
  6. Permitted tag and general location context, if present.
  7. Reaction and comment/share summary counts only when those counts are authorized.
  8. Action row: Reaction, Comment, Share.
  9. Comment preview/entry affordance only if permitted by the Comment system rules.
- Tapping the author's name/avatar opens the canonical visitor-mode Profile and Back returns to the same Feed position.
- Tapping the Post body/media opens the canonical Post detail/viewer only if that destination is part of the approved route map; do not create a weaker direct-media route.
- Owner-only actions (Edit/Delete/Archive if later approved) must not appear for visitors. Visitor actions such as Report must follow the platform's approved safety/reporting flow.
- Reaction, Comment, Share, and Tag interactions must use their own approved subsystem rules; this section defines placement, not their complete behavior.

### 21.6 Muted video auto-play behavior

- Muted Auto-play is the approved default behavior for eligible Feed videos.
- Auto-play may start only when a video is sufficiently visible in the active Feed viewport and the user has not disabled auto-play or enabled a relevant reduced-data/accessibility preference.
- At most one Feed video may auto-play at a time. When another eligible video becomes active, pause the previous one.
- Pause when the video leaves the active viewport, the Feed is backgrounded, the user navigates away, or the device/browser indicates playback should stop.
- Start muted. Never auto-enable sound. Sound requires an explicit user action.
- Show persistent, accessible playback controls, including Play/Pause and an explicit sound control. Respect system reduced-motion and data-saving preferences where available.
- If auto-play is unavailable, blocked by the platform, or fails, show a stable poster/thumbnail and a user-initiated Play control; do not repeatedly retry in a disruptive loop.
- Do not auto-play Stories as a consequence of this Feed video decision; Story playback follows the separate Story Viewer design.
- Avoid preloading/downloading every Feed video. Use bounded, near-viewport media loading and release resources for off-screen items.
- Do not allow muted auto-play to bypass Post audience, Block, Profile Lock, signed-media authorization, or storage access checks.

### 21.7 Infinite Scroll and pagination

- Load the first authorized page of Posts when Home Feed opens.
- Load the next page when the viewer approaches the end of the currently rendered list, using a bounded prefetch threshold.
- Use cursor/keyset pagination based on the stable ordering fields; do not rely on offset pagination where new Posts can cause skipped or duplicated records.
- Keep a stable ordering snapshot or cursor boundary during a Feed session so newly published Posts do not reshuffle already-rendered items unexpectedly.
- Provide a non-disruptive indication while the next page loads.
- Prevent duplicate concurrent page requests and deduplicate Posts by canonical Post identity.
- If a page request fails, preserve already-loaded Posts and show a Retry action for the next page.
- When no more eligible Posts remain, show a clear end-of-feed state; do not keep requesting empty pages.
- If new Posts arrive while the viewer is reading, do not forcibly jump the Feed to the top. A new-content affordance may be shown; its exact design can be specified in the Feed interaction details.
- Ensure accessibility: keyboard/screen-reader users need a predictable way to reach newly loaded content and loading/end announcements.

### 21.8 Privacy, security, and data handling

- Feed results must be authorized server-side before Post text, media metadata, media URLs, counts, tags, or previews are returned.
- Respect Public, Friends, Friends of Friends, Only Me, and Custom only where the corresponding audience workflow is implemented and approved.
- Accepted friendship is required for Friends; Follow or pending Friend Request does not qualify.
- Apply Hide-from-selected exclusions where configured; they cannot grant access to Only Me.
- Block is the strongest rule and overrides every audience grant.
- Profile Lock adds an outer nonfriend restriction without rewriting the Post's stored audience.
- Direct Post URLs, media URLs, search results, notifications, realtime events, pagination, counts, and Feed cards must apply the same authorization decision.
- Private media must use private storage and authorized short-lived access. Never rely on client-side hiding or a public, reusable URL for restricted content.
- Do not expose private audience membership, hide lists, hidden Post counts, private author details, or unauthorized media metadata.
- On privacy/friendship/block changes, invalidate relevant cached Feed data and media access promptly.
- If authorization cannot be evaluated, fail closed and omit the content.

### 21.9 Responsive and accessibility behavior

- **Mobile:** one-column Feed; horizontally scrollable Stories row; full-width Post cards; controls sized for touch; no horizontal page overflow.
- **Tablet:** preserve the same vertical order; use readable content width and media sizing.
- **Desktop:** centered readable Feed column; any side rail must not displace Stories, composer, or Post order and must not expose private data.
- Preserve the same content order and interactions at every breakpoint.
- Provide accessible names for icons and controls, visible keyboard focus, adequate contrast, captions/subtitles support where available, and reduced-motion/data-saving behavior.
- Do not rely on color alone to communicate audience, playback, or loading state.

### 21.10 Explicitly out of scope / not to invent

- No change to the approved Newest First ordering without Owner approval.
- No Stories below the composer; Stories remain above it.
- No automatic sound playback.
- No simultaneous auto-play of multiple Feed videos.
- No unlimited eager media preloading.
- No Reels feed or Reels publishing.
- No unapproved ranking/recommendation algorithm replacing Newest First.
- No client-side-only privacy filtering.
- No new duplicate Post creation flow.
- No new top-level navigation destination without Owner approval.
- No claims that Feed functionality is implemented or live based on this architecture document.

### 21.11 Open decisions for later architecture phases

- Whether a viewer can switch between Feed tabs/filters in addition to Newest First.
- Exact Story ordering among other users' active Stories.
- New-content banner/refresh behavior.
- Post overflow menu actions and report workflow details.
- Reaction, Comment/Reply, Share, and Tag management behavior.
- Exact video file/count/duration/format constraints (must be approved separately).

### 21.12 Status

- **Home Feed layout and primary behavior:** specified and aligned with the latest Owner decisions.
- **Owner decisions recorded:** Newest First; Stories above composer; Infinite Scroll; Muted Auto-play.
- **Implementation, database/RLS/storage, tests, deployed behavior, and live Supabase:** not verified or changed by this architecture work.
- **Main branch, merge, and deployment:** not changed or authorized.



## 22. Post Publishing Entry Point and Profile Content Placement — Latest Owner Decision

**Authority:** This section records the latest explicit Owner decision and supersedes conflicting entry-point statements in Sections 3, 18, 19, 20, and 21. It changes architecture documentation only; it does not authorize application implementation, SQL/migrations, tests, Main changes, live Supabase changes, merge, or deployment.

### 22.1 Single publishing entry point for Posts

- Post creation is initiated from the **Home page only**.
- The Home page Post Composer is the single canonical entry point for creating:
  - Photo Posts.
  - Video Posts.
  - Text Posts.
  - Other supported Post compositions using the approved Create Post flow.
- Do not show a separate Create Post button, Post composer, or Post creation shortcut in the Profile page.
- Remove **Post** from the Profile page Add menu. Do not retain a duplicate Profile-based Post creation route.
- Home composer shortcuts (Photo, Video, Text) must route into the same canonical publishing architecture; they must not create separate publishing systems or bypass audience, validation, preview, and explicit Publish behavior.
- Story creation remains a separate Story flow and is not treated as an ordinary Post.

### 22.2 Where published content appears

- Every successfully published Post belongs to its author and must appear on that author's own canonical Profile under **My Content** according to the saved audience and content type.
- **All Posts** includes the author's published Photo Posts, Video Posts, and Text Posts, plus other approved ordinary Post types.
- **Photos** includes the author's photo content and albums only; it does not become a general video or text feed.
- A Post created from Home must still appear on the author's Profile; Home is the creation entry point, not the only display location.
- Other viewers may see the Post on the author's Profile only when the Post audience, Profile Lock, Block, and all other authorization rules allow it.
- Do not copy a Post into another user's Profile. Sharing is a separate relationship/action and must follow its own approved architecture.

### 22.3 Story separation

- Stories are created and displayed through the separate Story system and Story surfaces.
- Stories do not appear in the ordinary **All Posts** list or as ordinary Photo/Video/Text Posts.
- Story Archive and Highlights remain separate Story destinations/sections and follow their own privacy and expiry rules.
- Do not treat the Post's seven-image limit as a Story limit.

### 22.4 Profile Add menu reconciliation

- The Profile Add menu must no longer contain **Post**.
- Ordinary Text Posts are created through the Home page Post Composer, not a separate Profile Add > Text Post route.
- Story remains a distinct creation type. Any retained Story entry point must open the canonical Story flow, not a Post flow.
- Do not add Album, Gallery, Friends, Reels, or a duplicate Post entry to the Profile Add menu without a new Owner decision.

### 22.5 Required navigation and acceptance behavior

- Home > Post Composer > Create Post > Publish success: the new Post is visible in the Home Feed according to Newest First and in the author's Profile > My Content according to its audience.
- Profile > My Content > All Posts: displays the owner's authorized published Post types, including Photo, Video, and Text Posts.
- Profile > My Content > Photos: displays only photo content/albums that the viewer is authorized to see.
- Home > Story creation: publishes to the Story system; it appears in Story surfaces and, where applicable, Archive/Highlights, but not in All Posts.
- Back/cancel from Create Post returns to Home and must not silently publish.
- Preserve Post identity across Home Feed and Profile display; do not create duplicate records for the two surfaces.
- Enforce audience authorization consistently on both Home and Profile reads, direct URLs, media, search, counts, and caches.

### 22.6 Status

- **Owner decision:** Home-only Post creation entry point; published Photo/Video/Text Posts appear on the author's Profile; Stories remain separate.
- **Architecture documentation:** recorded in this superseding section.
- **Older conflicting placement text:** remains historical context but must be interpreted through this latest section; update older wording only during a controlled document cleanup so no approved decisions are lost.
- **Application code, database/RLS/storage, tests, Main branch, deployed behavior, and live Supabase:** not changed or verified.
- **Developer implementation:** pending; this architecture decision is not implementation approval.

## 23. Post System — Architecture Completion Pack (Page Placement, Navigation, Interaction and Handoff)

**Purpose:** This section consolidates the remaining Post System UX architecture into one developer-facing contract. It is an architecture specification only. It does not authorize application code, SQL, migrations, tests, Main-branch changes, live Supabase changes, merge, or deployment. Sections 20–22 remain authoritative for their specific decisions; this section resolves their open UX details where possible and explicitly marks Owner decisions that must not be guessed.

### 23.1 Canonical navigation and route map

Use the existing NEXTGEN global application shell and navigation. Do not create new top-level navigation items for individual Post features.

| Destination / route concept | Entry point | Back / return behavior |
|---|---|---|
| Home Feed | Global navigation > Home | Normal app navigation |
| Create Post | Home Feed composer or Photo/Video/Text composer shortcut | Return to Home; warn before discarding non-empty composition |
| Post Detail | Tap Post body, media, or authorized comment/share context | Return to exact source screen and scroll position |
| Reaction List | Tap Reaction summary/count on a Post | Return to originating Post |
| Comment View | Tap Comment action/count | Return to originating Post and position |
| Share Sheet | Tap Share action | Dismiss to exact originating Post |
| Recipient Picker | Share Sheet > Send to people | Return to Share Sheet with selection preserved |
| Chat destination | Share Sheet > Chat / Group Chat | Open existing canonical conversation; return to Post through shared Post reference |
| Story Share Composer | Share Sheet > Share to Story | Return to source Post if cancelled; publish into canonical Story system |
| Tag People Picker | Create Post > Tag People | Return to Create Post with selected/pending tags shown |
| Tag Review | Notification > Tag request, or Profile tag-review settings | Return to source Post/Profile |
| Post Edit | Own Post > overflow > Edit Post | Return to same Post after successful save |
| Post Audience Editor | Own Post > overflow > Audience | Return to same Post |
| Saved Posts | Existing Saved Items destination; if absent, nested under the existing profile/account library area pending navigation audit | Return to previous screen |
| Report Flow | Post/Comment overflow > Report | Return to source item after confirmation |
| Moderation Queue | Existing Admin/Moderator workspace only | Return to queue and preserve filters |
| Notifications | Global header Notification Bell | Return to originating destination |

All routes must resolve to canonical records. Do not create separate copies of Posts for Feed, Profile, Chat, Story references, or Post Detail. Preserve source context and scroll position when opening overlays or child pages.

### 23.2 Home Feed — final component order

The Home Feed order in Section 21 remains canonical:

1. Existing global NEXTGEN header/navigation.
2. Home Feed heading/context.
3. Stories row.
4. Post Composer entry card.
5. Newest First Feed list.
6. Infinite-scroll loading, retry, and end-of-feed state.

Composer entry card:
- Show the signed-in user's avatar and a single primary prompt (e.g. “What's on your mind?”).
- Show optional Photo, Video, and Text shortcuts only as entry shortcuts into the same canonical Create Post flow.
- Do not add Drafts, scheduled posts, or an alternative quick-publish path.
- The composer itself does not publish; the user must reach the canonical preview/Publish action.

### 23.3 Create Post — final page component order

Create Post is reachable from Home only. It must use this order:

1. Page header: Back/Cancel and “Create Post” title.
2. Author identity: avatar and display name.
3. Post body composer.
4. Media attachment action: Photo/Video picker.
5. Selected media preview strip/grid, with remove and reorder controls.
6. Caption/description field where the selected content type requires it; avoid duplicate fields that ambiguously compete with the Post body.
7. Tag People control and selected/pending tag summary.
8. Optional general Location control.
9. Audience selector, visibly adjacent to the Publish area and available before publication.
10. Preview action.
11. Primary Publish button, with validation and upload/publish progress.

Rules:
- Save Draft is OFF; do not implement a Draft Save button, background draft service, or Drafts page.
- Maximum 7 images per ordinary Post. Reject an eighth image with a clear message. Enforce in UI and trusted backend/database/storage validation, including concurrent/direct API attempts.
- Do not silently upload or publish all Gallery media. Only explicitly selected items are eligible.
- Post video count, file size, duration, format, and total media payload limits are unresolved product constraints. Developer must not invent numeric limits. Before implementation, propose limits with platform/storage rationale and obtain Owner approval.
- Story media limits and Album limits are separate and must not inherit the Post image cap.
- Cancel/back with non-empty content must show a discard confirmation; no draft persistence is implied.
- Publish success is shown only after trusted backend confirmation; duplicate submission must be prevented.

### 23.4 Post card — final component order and menu

Each Home Feed and Profile Post card uses the same canonical Post record and follows this order:

1. Author avatar, display name, and profile link.
2. Publication time and safe audience indicator.
3. Overflow menu.
4. Post text/body.
5. Media gallery/video player in owner-selected order.
6. Approved tags and optional general location.
7. Summary row: Reaction count/type preview, Comment count, Share count, only when disclosure is authorized.
8. Action row: Reaction, Comment, Share.
9. Optional comment preview/entry affordance, subject to comment permission and audience.

Own Post overflow menu:
- Edit Post.
- Edit Audience/Privacy.
- Save/Unsave Post (personal saved-item action).
- Copy Link (only when a safe link can be produced).
- Hide from Profile (remove from the owner's Profile presentation only; not a privacy bypass or deletion).
- Delete Post.
- Report must not be shown for one's own content unless the platform separately supports self-reporting for support purposes.

Other user's Post overflow menu:
- Save/Unsave Post.
- Copy Link, only when link sharing is allowed.
- Report Post.
- Do not show Edit, Delete, or Hide from Profile.

Delete and Hide are different:
- Hide from Profile affects only the owner's profile presentation. It does not silently delete the Post or change its audience; it must not be used to conceal content from an authorized direct Feed destination.
- Delete requires confirmation and removes the Post from ordinary surfaces. Related media access must be revoked/invalidated and dependent interactions must no longer be publicly readable. Retain only limited records required for security, moderation, or legal policy.

### 23.5 Reaction — final interaction contract

Placement:
- Reaction action is first in the Post action row, before Comment and Share.
- Summary count/type preview appears above the action row when authorized.

Behavior:
- Tap the current default Like action to add Like.
- Press-and-hold (and an accessible equivalent control) opens the six-reaction picker: Like, Love, Haha, Wow, Sad, Angry.
- Choosing a different reaction replaces the user's existing reaction atomically.
- Tapping the active reaction removes it.
- One active reaction per authenticated user per Post.
- Tapping the reaction summary opens Reaction List with total and per-type filters/counts.
- Reaction List uses bounded pagination; show only viewers authorized to see the Post and the reaction identity data.
- Feed and Profile must read the same authoritative count/state.

Failure/accessibility:
- Use optimistic UI only if rollback is immediate and accurate on server rejection.
- Prevent rapid duplicate requests and stale count overwrites.
- Provide explicit accessible “Choose reaction” control; do not make long-press the only route.
- Respect reduced-motion and screen-reader labels.

### 23.6 Comment and Reply — final interaction contract

Placement:
- Comment action is second in the Post action row.
- Comment count is displayed in the Post summary row.
- Tap Comment or count opens Comment View as a mobile bottom sheet or full page where space/accessibility requires; desktop uses a dialog or side panel. The content order is consistent.

Comment View order:
1. Header: “Comments” and authorized comment count.
2. Sort control: default “Most relevant” is not approved; use **Newest first** as the deterministic initial order unless Owner approves another ranking.
3. Paginated comment thread.
4. Reply thread nested one level under its parent comment.
5. Composer fixed at bottom while keyboard-aware; send action.
6. Loading, retry, empty, disabled-comment, and end-of-list states.

Rules:
- Any user authorized to view the Post may read visible comments; this does not mean every platform account can view comments on a private/locked Post.
- Authenticated eligible users can create comments while commenting is enabled.
- A Comment author can edit/delete their own comment.
- Post Owner can hide/unhide or delete comments on their Post. Hide is reversible; Delete is not restorable through ordinary UI.
- A Comment author cannot hide their comment from other viewers as a moderation action; they can delete their own comment.
- Post Owner can disable new comments. This does not delete or hide existing comments. Re-enabling permits new comments again.
- Hide All is not a default control. If later approved, it must be a reversible bulk visibility control distinct from Disable Comments and Delete.
- Replies are one level deep under a parent comment. A reply to a reply should be represented as a reply to the root comment with a clear “replying to” reference, not unbounded nested indentation.
- Deleting a parent comment must not silently erase independent reply records. Show a neutral “Comment unavailable” parent marker if policy permits replies to remain; otherwise hide the thread consistently. The exact retention/display choice must be confirmed in the moderation policy before implementation.
- Report Comment is available in each comment's overflow menu.
- Count semantics: show total visible comments (including visible replies) and, if shown, unique commenters as separate metrics. Do not label one as the other.
- Use cursor pagination, stable ordering, duplicate-submit prevention, and server-authoritative counts.

### 23.7 Share — final panel, destinations and Story flow

Share button placement:
- Third action in the Post action row.
- Tap opens Share Sheet; it does not immediately dispatch a share.

Share Sheet component order:
1. Header: “Share Post” and Close.
2. Compact source Post preview with author attribution and safe preview content.
3. Destination actions in this order:
   a. Send to people.
   b. Share in Chat / Group Chat.
   c. Share to Story.
   d. Copy Link.
4. Recipient search/selection area appears only after choosing a people/chat destination.
5. Optional message/note field for direct chat sharing; it must not modify the source Post.
6. Confirm/Send/Continue action.
7. Success, failure, and retry feedback.

Send to people:
- Search by in-platform display name/username.
- Allow one or multiple eligible recipients.
- Show selected recipients before Send.
- Sending one share action to multiple selected people is one share event for the Post-level Share Count; each recipient receives an independently authorized reference.
- Do not expose contact discovery by phone/email unless separately enabled by the platform's approved privacy settings.

Share in Chat:
- Open the existing canonical one-to-one or group conversation picker.
- Send a Post reference/preview, not a copied Post record or media upload.
- Recipient must still pass Post authorization when opening the reference.
- If access later changes, the conversation may retain a neutral “Post unavailable” reference; it must not preserve unauthorized media/text in a cached preview.
- Chat delivery/notification follows the existing Messaging architecture; do not create a second chat system.

Share to Story:
- Allowed only when the source Post can be shared under its policy and the viewer is authorized to access it.
- Open the canonical Story Composer with a Post reference card, source author attribution, and optional user-added Story text.
- The user must choose Story audience and explicitly Publish Story.
- Publishing to Story does not duplicate the source Post and does not change its original audience.
- Every Story viewer must independently pass authorization to the original Post before seeing its content. If not authorized, show a safe unavailable card or do not show the Post attachment, according to the final Story preview policy; never reveal the restricted source content.
- Story expiry, archive, highlights, viewer list, and Story reactions/replies follow the separate Story architecture.
- Story share is a Story, not an ordinary Post; it does not appear in All Posts.

Copy Link:
- Copy only a canonical, non-guessable Post URL/identifier.
- Copy Link is not proof that the recipient can view the Post.
- Link open must re-check authentication, block, profile lock, and Post audience on every request.
- Copy Link alone does not increment Share Count because no destination delivery is confirmed.

Share Count semantics:
- Increment only after a successful platform share dispatch (Send to people, Chat/Group Chat message dispatch, or Story publication).
- One confirmed send action to multiple selected recipients increments by one, not by recipient count.
- A separate successful repeat share action increments again.
- Copy Link does not increment.
- Failed/cancelled actions do not increment.
- Do not expose recipient identities through the public Share Count.
- Share Count updates must be atomic/server-authoritative and deduplicated by an idempotency key.

### 23.8 Tagging and Tag Review — final placement and flow

Create Post:
- Tag People control appears after media/caption and before optional location/audience.
- Search only eligible NEXTGEN accounts. Do not import phone contacts, infer identity from image recognition, or auto-tag.
- Selected tags appear in a removable pending-tag list before Publish.
- Tag request is created as Pending when the Post is published; it is not shown as an accepted tag until the tagged person accepts.
- Tagged person receives a notification with Post context that does not disclose content they are not authorized to view.
- Accept activates the tag; Reject leaves it inactive; tagged user can remove an accepted tag later.
- Post owner can remove a tag they created.
- A tag does not grant access to a Post, Profile, or media.
- Block, audience, and Profile Lock remain stronger than tagging.

Tag review destinations:
- Notification opens Tag Review for the specific request.
- Profile > Settings/Privacy > Tag Review contains pending requests and approved-tag visibility controls, if the platform supports review of content others tag the user in.
- Do not add a new top-level navigation item for Tag Review.

### 23.9 Notifications — event placement and actions

Entry:
- Global header Notification Bell with unread count.
- Dedicated Notifications Page, grouped by date and filterable by category.

Categories:
- Reaction; Comment; Reply; Share; Tag Approval; Tag Request; moderation/report status where recipient is entitled to know.
- A share notification is sent only to recipients of a direct share or other explicitly supported event; do not notify the source author of every Copy Link action.
- Avoid sending a notification to a user about their own action.
- Batch/aggregate high-volume reactions where appropriate, without hiding actionable Comment/Tag events.
- Every notification destination must re-authorize the target Post/Comment/Story/Profile at open time.
- Mark Read, Mark All Read, and category preferences belong in Notifications settings; no separate top-level page.
- Notification previews must not reveal hidden text, private media, excluded-user lists, or unauthorized relationship information.

### 23.10 Reporting and Moderation — final placement

Report entry points:
- Post overflow > Report Post.
- Comment overflow > Report Comment.
- Story viewer overflow > Report Story, under separate Story policy.
- Do not place moderation controls in ordinary user-facing Post menus.

Report flow:
1. Select a reason category.
2. Optional context field.
3. Review and submit.
4. Confirmation with a report reference/status where appropriate.
5. Return to source item.

Moderation:
- Report Queue belongs only in the existing Admin Panel / Moderator Workspace, governed by assigned role permissions.
- Moderator sees only the cases and actions granted by their permission set.
- Owner retains full oversight.
- Separate user actions from moderator actions; never grant ordinary users moderation privileges.
- Moderation actions require reason, audit event, and appropriate notification/appeal path under the platform's moderation policy.
- Do not claim a report causes automatic removal; automated enforcement is a separate approved policy.

### 23.11 Saved Posts and Profile presentation

- Save/Unsave is a personal library action available from Post overflow; it does not copy or republish the Post.
- Saved Posts are visible only to the saving account unless a separate sharing feature is explicitly approved.
- If Saved Items already exists, add Saved Posts as a content filter/section there. If not, nest it under the existing Profile/Account library area after repository navigation audit; do not add a new top-level navigation item without Owner approval.
- Profile > My Content > All Posts shows the author's published Text, Photo, Video and other approved ordinary Posts.
- Profile > My Content > Photos shows photo posts/albums only.
- Stories, Story Archive and Story Highlights remain separate.
- Reels remains absent/disabled.
- A Share entry on another person's Profile is a separate attributed Share object only if that profile-sharing feature is separately approved; never change the original author or duplicate the original Post record.

### 23.12 Limits and unresolved product constraints

The following are not to be guessed by developers:
- Post video count per Post, maximum file size, maximum duration, accepted formats, and aggregate upload size.
- Story photo/video count, maximum file size/duration, accepted formats, and total Story payload.
- Album photo count, batch upload limits, and storage limits.
- Any global upload quotas or rate limits visible to users.

Developer must submit a concise proposal for these limits, including technical/storage rationale, accessibility/network implications, server-side enforcement, and user-facing validation copy. Owner approval is required before implementation of numeric limits.

The following UX defaults are specified by this architecture unless Owner changes them:
- Comment thread initial order: Newest First.
- Reply depth: one visible reply level; replies to replies reference the root comment.
- Comment and Reaction lists: cursor-paginated.
- Share to multiple recipients: allowed in one selection/send action.
- Share Count: successful dispatch actions, not copied links or recipient totals.
- Story Share: explicit Story Composer and explicit Story Publish; never silent publication.
- No Draft Save, no Reels, no Profile-based Post creation.

### 23.13 Universal privacy, security and failure contract

Apply to every Post subsystem:
- Backend/RLS authorization is authoritative; UI visibility is not security.
- Check block first; then Profile Lock for nonfriends; then content/field audience and any hide/exclusion rules. Fail closed on errors or ambiguous relationship state.
- Follow and pending friend requests do not qualify as accepted Friends.
- Tagging, reactions, comments, shares, notifications, previews, counts, saved items, and media URLs do not grant access to the underlying Post.
- Authorize before returning content, metadata, counts, search snippets, notification previews, realtime events, or media URLs.
- Invalidate stale cached data and signed-media access after delete, block, friendship removal, audience changes, or profile-lock changes.
- Use idempotency protection for Publish, Comment, Reaction changes, Share dispatch, Story publication, and moderation actions.
- Use cursor pagination with stable sort keys for all potentially long lists.
- Provide loading, empty, error, retry, success, disabled, and offline states where applicable.
- Prevent duplicate submits and stale count updates under concurrent activity.
- Log security-relevant actions without logging private Post bodies, private messages, or unnecessary personal data.

### 23.14 Responsive and accessibility contract

- Mobile: single-column content; Share/Comment overlays use keyboard-aware bottom sheets or full pages; action controls remain reachable and do not overlap system navigation.
- Tablet: preserve semantic order; use constrained readable content width.
- Desktop: centered Feed/Post column; dialog or side panel for secondary flows; no rearrangement that changes action order or permission semantics.
- Preserve identical feature hierarchy and navigation outcomes across breakpoints.
- All icon-only controls require accessible labels; all controls need keyboard focus and non-color state cues.
- Reaction picker must have a non-gesture alternative.
- Respect reduced motion, data saver, captions/subtitles, and user-initiated sound.
- Do not rely on hover-only controls.

### 23.15 Developer handoff template and release gates

For every page/component, developer handoff must include:
- Canonical route and entry point.
- Exact vertical component order.
- Every visible control, action, and disabled condition.
- Back/cancel destination and scroll restoration.
- Data read/write and canonical record identity.
- Audience/permission checks.
- RLS/RPC/Storage authorization requirements.
- Loading/empty/error/retry/success states.
- Responsive and accessibility behavior.
- Existing feature/data preservation mapping.
- Unit, integration, SQL/RLS, multi-account E2E, concurrency, and regression tests.

Release gates:
1. Audit the current Main implementation and existing schema before coding; report existing/partial/missing without assuming Blueprint means implemented.
2. Review schema and migration impact in a disposable development environment.
3. Implement only after separate Owner authorization.
4. Run tests and provide logs/results; do not claim success from unexecuted tests.
5. Obtain separate Owner approval before Main merge.
6. Obtain separate Owner approval before live Supabase migration/settings changes.
7. Obtain separate Owner approval before production deployment.

### 23.16 Status

- **Architecture page placement and core flows:** specified in this section for Create Post, Feed, Post card, Reaction, Comment/Reply, Share/Story Share, Tagging, Notifications, Reporting/Moderation, Saved Posts, and Profile content presentation.
- **Developer handoff requirements:** specified as a common contract; implementation-specific route names and schema mapping require Main-branch audit.
- **Owner approval still required:** numeric media/upload limits; any moderation appeal/retention policy details; any material policy change not already approved.
- **Main implementation:** not audited by this section and must not be inferred from the Blueprint.
- **Database/RLS/Storage/live Supabase:** not verified or changed.
- **Tests:** not run by this architecture work.
- **Main merge and deployment:** not performed or authorized.

---

## Section 24 — NEXTGEN Messages: Mobile-First UX and Architecture Blueprint

**Status:** Owner-reviewed draft architecture, with the mobile-first direction selected. This section is an architecture/developer handoff specification, not evidence of implementation.

### 24.1 Product scope and release direction

- Product name: **NEXTGEN Messages**.
- The first UX and release priority is Android/mobile.
- Desktop Three-panel Workspace is deferred to a later phase. Do not build or optimize the Desktop layout as part of the initial mobile setup.
- Tablet behavior is adaptive and follows the mobile semantic hierarchy.
- The experience may use familiar, general messaging conventions, but must have original NEXTGEN branding, visual identity, component styling, navigation, icons/illustrations, and interaction details. Do not copy another product's logo, proprietary artwork, exact screen composition, or distinctive branded assets.
- Supabase is the authoritative source of truth. Client storage may be used only for temporary UI state/cache where safe; it must not become the authority for messages, membership, privacy, delivery, or permissions.
- Preserve existing working NEXTGEN features and integrate with the existing identity, friendship/follow, block, notification, and account systems where appropriate. Do not create a competing identity or block system.

### 24.2 Mobile navigation contract

Primary mobile bottom navigation has five destinations, in this order:

1. **Chats** — default landing destination and primary Inbox.
2. **Groups** — group conversation list and group discovery/creation entry points.
3. **Channels** — channel list and permitted discovery/creation entry points.
4. **Calls** — reserved for the future Calling extension; remain hidden or visibly disabled until Calling is implemented and separately approved.
5. **Settings** — Messages-specific settings.

Chats contains secondary destinations as nested filters/pages, not additional bottom-navigation items:
- Inbox.
- Pinned Conversations.
- Unread Messages/filter.
- Message Requests.
- Saved Messages.
- Archived Conversations.

Do not add more top-level bottom-navigation items without Owner approval. The Calls destination must not imply that calling is already available.

### 24.3 Mobile screen and route inventory

The following is the canonical logical screen inventory. Exact route strings and whether an item is a full page, nested page, sheet, or dialog must be mapped against the existing Main-branch router before implementation; do not invent duplicate routes or replace existing working navigation without an approved reconciliation.

| ID | Screen / destination | Presentation |
|---|---|---|
| M01 | Messages Home / Inbox | Main mobile screen |
| M02 | Conversation Search | Nested screen or search state |
| M03 | New Message / Recipient Picker | Full screen |
| M04 | Personal Chat | Full-screen conversation |
| M05 | Group Chat | Full-screen conversation |
| M06 | Channel View | Full-screen conversation |
| M07 | Conversation Information | Nested screen |
| M08 | Shared Media Center | Nested screen |
| M09 | Message Requests | Nested screen |
| M10 | Saved Messages | Nested screen |
| M11 | Archived Conversations | Nested screen |
| M12 | Create Group | Guided full-screen flow |
| M13 | Group Management | Nested screen |
| M14 | Create Channel | Guided full-screen flow |
| M15 | Channel Management | Nested screen |
| M16 | Message Search / Search in Conversation | Nested screen |
| M17 | Privacy Settings | Settings screen |
| M18 | Encryption & Devices | Settings screen |
| M19 | Notification Settings | Settings screen |
| M20 | Storage & Data | Settings screen |
| M21 | Safety & Blocking | Settings screen |
| M22 | Calling Settings | Settings screen; relevant controls remain unavailable until Calling exists |
| M23 | Report / Moderation submission flow | Nested flow |

The route map must preserve source context when returning from a nested screen, including the prior conversation, search query/filter, and scroll position where practical.

### 24.4 Messages Home / Inbox — exact component order

1. NEXTGEN Messages header/title and permitted header actions.
2. Conversation search entry.
3. New Message action.
4. Pinned Conversations section, when non-empty.
5. Recent Conversations list.
6. Unread filter/control.
7. Loading, empty, error, retry, offline, and end-of-list states.

Each Conversation Row may show:
- Person avatar or group/channel image.
- Conversation display name.
- Latest authorized message preview.
- Latest activity time.
- Unread indicator/count.
- Muted indicator, when applicable.
- Pin indicator, when applicable.

Rules:
- Inbox is the default landing screen when opening Messages.
- Do not add an unnecessary welcome/interstitial screen.
- A conversation row must reference the canonical Conversation record; do not duplicate conversations to represent different Inbox filters.
- Unread and preview metadata must be authorization-checked before being returned.
- Search/filter/list state should be preserved when opening a conversation and returning.
- Use cursor pagination and stable ordering for long lists; avoid unbounded full-history loads.

### 24.5 Personal Chat — exact component order

1. Back navigation.
2. Participant avatar.
3. Participant display name.
4. Activity/Last Active status only when permitted by privacy settings.
5. Voice Call and Video Call actions only when Calling is implemented, available, and authorized.
6. Conversation Information action.
7. Message History.
8. Date separators and server-authoritative message ordering.
9. Message delivery/read status, subject to user privacy preferences.
10. Message action affordances (reply, reaction, and permitted overflow actions).
11. Reply/forward context preview where applicable.
12. Attachment preview.
13. Message Composer.
14. Send action and clear sending/failure feedback.

Message Composer supports the approved content categories when implemented:
- Text.
- Emoji.
- Photo.
- Video.
- File.
- Voice Message.
- Reply context.

No numeric attachment size, count, duration, format, or quota may be invented by a developer. Submit proposed limits with technical rationale and user-facing validation behavior for Owner approval before implementation.

### 24.6 New Message / Recipient Picker

Flow:
1. User opens New Message.
2. Search eligible NEXTGEN accounts using permitted in-platform identifiers.
3. Show only account information permitted by discovery/privacy settings.
4. User selects a recipient.
5. Server checks identity, block state, messaging permission, and existing canonical conversation.
6. Open the existing conversation or create one canonical conversation if none exists.

Rules:
- Personal conversations contain exactly two authorized participants.
- Enforce a unique canonical personal conversation for the participant pair; prevent duplicate conversations under concurrent creation.
- Do not expose contact discovery by phone/email unless separately enabled by approved platform privacy settings.
- Do not trust client-supplied participant IDs or permission claims.

### 24.7 Message interaction contract

Available actions depend on message ownership, conversation type, role, and policy:
- Reply.
- Reaction.
- Forward.
- Copy, where allowed.
- Edit own message.
- Delete for Me.
- Unsend, where policy permits.
- Save Message.
- Report Message.

Rules:
- Message identity is canonical and stable.
- Edit, Delete for Me, Unsend, Archive, and Expiry are distinct operations and must not be conflated.
- Edit history/retention behavior must be explicitly defined before implementation; do not silently rewrite message identity or audit history.
- One active reaction per user per message; changing a reaction replaces it atomically.
- Prevent duplicate submissions and stale reaction/delivery counts.
- Message actions must re-check current authorization on the server.
- Do not expose moderation actions to ordinary users beyond the approved Report flow.

### 24.8 Group System

Required screens and capabilities:
- Group List.
- Create Group.
- Select Members.
- Group Conversation.
- Group Information.
- Member List.
- Owner/Admin/Member roles.
- Member Permissions.
- Invitation Management.
- Group Shared Media.
- Group Settings.

Rules:
- Group membership and roles are server-authoritative.
- Group Owner, Admin, and Member permissions must be distinct and explicit.
- Membership changes must invalidate unauthorized cached message/media access.
- Invitation creation, acceptance, expiry, and revocation must be validated server-side.
- Group block behavior must be separately specified. A block must not silently reveal private content or grant membership/permission. Any shared-group behavior must follow an explicit approved policy.
- Do not reuse Channel publishing permissions as Group membership permissions.

### 24.9 Channel System

Required screens and capabilities:
- Channel List.
- Discover Channels, only within approved discovery/privacy policy.
- Create Channel.
- Channel Information.
- Subscriber/Member Management.
- Publisher Permissions.
- Channel Messages.
- Channel Shared Media.
- Channel Settings.

Rules:
- Channel is a distinct conversation/governance type, not merely a Group with a different label.
- Owner/Admin/Publisher/Subscriber permissions must be explicit.
- Only authorized Publishers/Admins may publish according to the Channel policy.
- Subscription, membership, and publishing permissions must be enforced server-side.
- Channel content previews, search results, notifications, and media must be independently authorized.

### 24.10 Message Requests and connection integration

- Support incoming Message Requests where the sender is not already permitted to start a normal conversation.
- Provide Accept, Reject, Block, and Report actions as allowed by policy.
- Message permission must remain separate from Friendship, Follow, and Group membership.
- Integrate with the existing NEXTGEN Friendship/Follow/Block architecture; do not create duplicate relationship records or a second block system.
- Preserve the existing Block System rule: after unblocking a person, the same user cannot be blocked again until 16 hours have elapsed. Enforce this in the trusted backend/database, not only in UI.
- Block and messaging permissions must be checked on every relevant operation and on conversation reopening.

### 24.11 Media Center

Required media capabilities:
- Photo sharing.
- Video sharing.
- File sharing.
- Attachment preview.
- Shared Media gallery.
- Authorized download/access controls.
- Storage and data management.

Security rules:
- Storage objects remain private by default.
- A media reference does not grant access to the underlying Conversation or Message.
- Authorize membership and media ownership before issuing or serving a URL.
- Use short-lived signed URLs where suitable; revoke/invalidate access after membership removal, block, message deletion/unsend, or permission changes.
- Validate uploaded content on trusted infrastructure.
- Numeric media limits remain Owner-pending until approved; do not inherit limits from Post, Story, or Album systems.

### 24.12 Privacy and authorization — mandatory zero-trust contract

Supabase RLS and trusted backend authorization are authoritative. Client-side hiding is not security.

Every read/write/realtime/media/search/notification operation must validate:
1. Authenticated identity and valid session.
2. Current device/session policy where applicable.
3. Canonical Conversation membership.
4. Current role and operation permission.
5. Block and messaging policy.
6. Message/media ownership and conversation relationship.
7. Applicable encryption and privacy policy.

Fail closed when authorization fails, membership is ambiguous, or the trusted service cannot validate access.

Mandatory A-B-C isolation matrix:

| Conversation | Authorized viewers | Unauthorized viewer |
|---|---|---|
| A ↔ B | A and B only | C |
| A ↔ C | A and C only | B |
| B ↔ C | B and C only | A |

The same isolation must hold across:
- Database RLS and direct database/API access.
- Backend/RPC endpoints.
- Realtime subscriptions and event payloads.
- Message previews and unread metadata.
- Media objects, downloads, and signed URLs.
- Notifications and notification previews.
- Global and in-conversation search.
- Cached/offline data and device synchronization.
- Direct URL/deep-link access and session changes.

Never return unauthorized message bodies, attachments, private metadata, or revealing existence/count information. Re-check authorization when opening a notification or deep link; a previously authorized preview is not a permanent grant.

### 24.13 Encryption and device security

Architecture must reserve explicit boundaries for:
- Device Identity.
- Secure Key Exchange.
- End-to-End Encryption (E2EE).
- Group Key Management.
- Device Verification.
- Key Rotation.
- Revoked Device Handling.
- Encrypted Backup and Recovery.

E2EE is not equivalent to TLS or encryption at rest. Before implementation, provide a complete key lifecycle and threat model covering new devices, multiple devices, group membership changes, device revocation, backup/recovery, reporting/moderation, and search. Require independent security review.

**Owner decision pending:** whether E2EE must be fully delivered in the first release or whether the core architecture is prepared first and E2EE is delivered in a later approved phase. Do not claim E2EE is implemented merely because the architecture reserves these modules.

### 24.14 Realtime delivery and synchronization

Required message lifecycle states:
- Sending.
- Sent.
- Delivered.
- Read.
- Failed.

Requirements:
- Server-authoritative ordering/sequence.
- Idempotent message submission.
- Duplicate prevention under retries and reconnects.
- Durable processing/event handling where required.
- Realtime authorization before event delivery.
- Offline/reconnect synchronization.
- Retry with bounded backoff.
- Conflict handling.
- Read receipts that respect recipient privacy settings.
- Cache invalidation after membership, block, deletion, or permission changes.

Do not allow event payloads, presence, or delivery metadata to disclose private content to unauthorized sessions.

### 24.15 Notifications

Supported event categories may include:
- New Message.
- Group Message.
- Channel Message, subject to user preferences.
- Message Request.
- Reaction.
- Reply.
- Mention.
- Invitation.
- Moderation/Report status where the recipient is entitled to know.

Rules:
- Apply user notification preferences and mute settings.
- Do not notify a user about their own action unless a separately approved functional reason exists.
- Group high-volume events where appropriate without hiding actionable requests.
- Re-authorize the target Conversation/Message before opening a notification.
- Notification previews must not disclose content that the recipient cannot currently access.
- Push payloads should minimize private content and metadata.

### 24.16 Search, Saved Messages, and Archive

Search scopes:
- Eligible People.
- Authorized Conversations.
- Authorized Messages.
- Groups and Channels.
- Authorized Shared Media.

Saved Messages:
- Personal library/reference; saving does not copy, forward, or grant access to the source message.
- Saved items remain visible only to the saving account unless a separate sharing feature is approved.
- Re-check source authorization when opening the saved reference.

Archive:
- Removes a conversation from the primary Inbox presentation only.
- Does not delete the conversation, change membership, or change privacy.
- New activity behavior and restoration rules must be specified consistently before implementation.

Search must never return unauthorized content, snippets, attachment names, or revealing metadata. E2EE-compatible search design requires separate review and an explicit Owner decision.

### 24.17 AI & Smart Messaging — disabled for now

**Owner decision: Disabled / Out of current scope.**

Do not implement, activate, expose as a navigation destination, or process private Messages through:
- AI Conversation Summaries.
- Smart Inbox / AI prioritization.
- AI Search Assistance.
- AI Notification Grouping.
- AI Message Processing or AI-generated replies.
- AI-based message-content analysis.

This exclusion applies to client UI, backend services, scheduled jobs, data pipelines, external AI integrations, and analytics that process message content for AI purposes.

The ordinary non-AI Search, Inbox sorting, Notifications, and safety controls may still be implemented using deterministic, policy-approved logic.

AI & Smart Messaging may be reconsidered only after a separate explicit Owner approval. Do not interpret approval of this Blueprint or any other Messaging feature as approval to enable AI.

### 24.18 Calling extension — deferred

Calling is a separate future extension:
- Voice Calling.
- Video Calling.
- Incoming Call Screen.
- Call History.
- Call Permissions.
- Audio/Video Device Controls.
- Calling Privacy and Settings.

Calling is deferred until Core Messaging is stable and the Owner separately approves its scope, providers, privacy, permissions, and implementation. Until then, do not display functional call controls or imply that calling is available. The Calls bottom-navigation destination must remain hidden or disabled.

### 24.19 Mobile design and interaction system

Visual direction:
- Original NEXTGEN identity and assets.
- Proposed primary blue: #176DB5.
- Proposed light blue: #EAF4FF.
- White surfaces: #FFFFFF.
- Proposed dark text: #25364A.
- These are proposed design tokens and must be checked against the existing approved NEXTGEN design system before implementation.

Rules:
- Original icons, illustrations, message bubbles, conversation rows, and navigation treatment.
- Clear typography and contrast.
- Comfortable touch targets.
- Android system Back button/gesture support.
- Keyboard-aware Message Composer.
- No mandatory horizontal scrolling on narrow screens.
- Clear sending, delivered, read, failed, retry, offline, empty, and loading states.
- Accessible labels for icon-only controls.
- Screen-reader and keyboard/accessibility support where applicable.
- Reduced-motion support.
- Do not rely on color alone or hover-only interactions.
- Preserve a consistent semantic hierarchy across mobile sizes.

### 24.20 Tablet and future Desktop behavior

- Mobile remains the first implementation and acceptance target.
- Tablet adapts the mobile semantic order into a readable two-pane or adaptive layout without changing permission semantics.
- Desktop Three-panel Workspace (Navigation + Conversation List + Active Conversation) is explicitly deferred to a later phase.
- Do not implement Desktop Three-panel layout as part of the initial mobile release.
- Future Desktop must reuse the same canonical Conversation, Message, Membership, Privacy, and Authorization model; it must not create a separate messaging backend.

### 24.21 Logical backend domains

These are logical domains, not approved physical table names or migration instructions:
1. Identity and Sessions.
2. Conversations.
3. Conversation Members.
4. Messages.
5. Message Events and Edits.
6. Delivery and Read States.
7. Groups and Roles.
8. Channels and Publishing Permissions.
9. Media.
10. Privacy and Blocking.
11. Encryption and Keys.
12. Devices.
13. Notifications.
14. Search.
15. Moderation and Reports.
16. Reliability and Operations.

A modular monolith with clean service boundaries is the preferred initial architecture. Do not introduce microservices without demonstrated scale/operational need. Exact tables, columns, indexes, RPCs, policies, queues, and migrations require Main-branch and schema audit first.

### 24.22 Reliability, operations, and data minimization

Requirements:
- Cursor pagination for long lists.
- Optimistic UI only with reliable server reconciliation and rollback.
- Idempotency for send, edit, delete/unsend, reactions, membership changes, and invitations.
- Bounded retries/backoff.
- Reconnect and offline recovery.
- Cache invalidation and stale-session handling.
- Storage integrity and backup/restore planning.
- Health/error monitoring.
- Rate limiting and abuse controls based on an approved policy.
- Log security-relevant events without logging plaintext private message bodies, encryption keys, or unnecessary personal data.

### 24.23 Release roadmap

| Phase | Scope |
|---|---|
| 0 | Audit Main Branch, current routes, schema, RLS, Storage, and existing Messaging implementation |
| 1 | Mobile navigation and Inbox |
| 2 | Personal Conversation and Message Core |
| 3 | Delivery states, Realtime, retry, and synchronization |
| 4 | Privacy, Block integration, and A-B-C isolation tests |
| 5 | Media sharing and Shared Media Center |
| 6 | Group System |
| 7 | Channel System |
| 8 | Message Requests, Saved Messages, and Archive |
| 9 | Deterministic Search and Notifications |
| 10 | Encryption and Device Security, after approved threat model/review |
| 11 | Calling, only after separate approval |
| 12 | AI & Smart Messaging remains disabled unless separately re-approved |
| 13 | Full Mobile acceptance, security, regression, and performance testing |
| Later | Tablet refinement and Desktop Three-panel Workspace |

Phases may be refined after the Main audit. No phase implies implementation authorization.

### 24.24 Developer handoff and change control

For every screen/system, developer handoff must include:
- Existing Main-branch implementation and route evidence.
- Canonical route/entry point and exact component order.
- Visible controls, actions, and disabled conditions.
- Back/cancel destination and context restoration.
- Canonical data record and read/write behavior.
- Identity, membership, role, block, and privacy checks.
- RLS/RPC/Storage/realtime authorization requirements.
- Loading, empty, error, retry, offline, and success states.
- Mobile responsive and accessibility behavior.
- Existing feature/data preservation mapping.
- Unit, integration, RLS, direct API, multi-account A-B-C E2E, concurrency, and regression tests.
- Rollback and migration-risk notes.

Developers must not independently change approved navigation, screen hierarchy, message permissions, AI-disabled scope, or the mobile-first release order. Material changes require prior Owner approval.

### 24.25 Owner decisions still pending

The following are not settled by the current Mobile-first selection:
- E2EE delivery timing: first release versus staged delivery after Core Messaging.
- Message History: permanent history, expiring messages, or both under user control.
- Multi-device synchronization: mandatory in first release or later phase.
- Numeric media/file limits and retention values.
- Detailed group-block/shared-group policy.
- Message edit-history and unsend retention policy.
- Calling provider/scope and release timing.
- Any later request to re-enable AI & Smart Messaging.

Unanswered decisions remain Pending; developers must not guess.

### 24.26 Acceptance criteria

Before Mobile release, verify at minimum:
- Mobile Inbox and navigation match the approved order.
- Personal Chat send/receive and canonical conversation uniqueness.
- Server-authoritative ordering and duplicate prevention.
- Sending/Sent/Delivered/Read/Failed behavior.
- A-B-C conversation isolation across database, API, realtime, media, notifications, search, and caches.
- Direct unauthorized API/URL access is denied.
- RLS and backend membership enforcement.
- Block integration and 16-hour re-block cooldown.
- Group roles and Channel publishing permissions.
- Private media access and revocation.
- Request, Saved, Archive, Search, and Notification privacy.
- Offline/reconnect/retry behavior.
- Android Back, keyboard, touch targets, accessibility, and responsive behavior.
- AI & Smart Messaging is absent/disabled across UI and backend processing.
- Calling is not represented as functional until approved and implemented.
- Test logs and evidence are reviewed; no critical privacy/security failures remain.

### 24.27 Status and implementation boundary

- **Mobile-first product direction:** selected by Owner.
- **Desktop Three-panel Workspace:** deferred; not part of initial Mobile setup.
- **Mobile UX and logical architecture:** documented in this Blueprint section.
- **AI & Smart Messaging:** explicitly disabled for now and excluded from current scope.
- **Calling:** deferred pending separate approval.
- **E2EE, message history, multi-device, media limits, and other listed decisions:** pending where noted.
- **Main-branch Messaging audit:** not performed by this architecture update; current implementation must be verified before claiming any feature exists.
- **Database/RLS/Storage/live Supabase:** not verified or changed by this update.
- **Application code, SQL migrations, and tests:** not changed or run by this update.
- **Main merge and production deployment:** not performed or authorized.
- **This commit updates only the Master Blueprint on the Development Branch.**



## 25. NEXTGEN Messages — Messenger-style UX and Direct/Temporary Media Delivery Blueprint

**Decision status:** Product/UX and logical technical architecture approved by the Owner in conversation on 2026-12-29.  
**Scope:** A familiar, complete, mobile-first messenger experience using NEXTGEN's own identity and approved design system. The defining media rule is Direct Device Transfer when feasible and encrypted temporary storage only when the recipient is offline/unreachable or direct delivery cannot complete.  
**Document boundary:** This is a developer-facing blueprint only. It does not authorize application-code changes, SQL migrations, live Supabase changes, Main merge, or production deployment. This section supplements Section 24 and takes precedence over generic media-storage wording there where the two conflict.

### 25.1 Product direction and UX principles

- Make NEXTGEN Messages familiar to users of mainstream messaging apps: Inbox, one-to-one chats, group conversations, channels, message composer, attachment picker, voice messages, reactions, replies, forwarding, message actions, search, pinned chats, archive, saved items, notifications, privacy, blocking, and reporting.
- Use NEXTGEN's own name, visual identity, components, and original assets. Do not copy another product's logos, proprietary artwork, or exact branded interface.
- Follow the existing approved NEXTGEN Design System. Do not create a new Theme Store, Theme Gallery, or theme customization system in this scope.
- Mobile-first is the first release target. Tablet adapts the same hierarchy. Desktop three-panel layout remains a later responsive extension.
- Chat screen order: conversation header; message timeline with date/unread separators; message bubbles and attachment cards; delivery/read states; reply context; composer and attachment actions. Keep the composer uncluttered.
- Initial navigation prioritizes Chats, Groups, Channels, and Settings. Calls are a planned extension and must not appear as a functional feature before separately approved and implemented.
- AI & Smart Messaging remains disabled and out of scope: no AI summaries, Smart Inbox, AI search assistance, AI notification grouping, AI message processing, AI-generated replies, or AI analysis of private messages.

### 25.2 Messenger feature scope

Support the following product capabilities, subject to release phases and verification:
- Personal text chat, emoji, reactions, reply, forward, edit own message, Delete for Me, Unsend under a defined policy, copy where permitted, and report.
- Photo, video, voice-message, and approved file sharing.
- Personal conversations with exactly two participants and one canonical conversation per participant pair.
- Group conversations with Owner/Admin/Member roles, invitations, membership controls, permissions, and shared media delivery.
- Channels as a separate governance type with explicit publisher and subscriber permissions.
- Message requests, accept/reject, block, and report.
- Online/presence and typing indicators subject to privacy settings.
- Read receipts subject to user preferences.
- Pin, mute, archive, saved messages, conversation search, and authorized shared-media records.
- Push notifications with privacy-aware previews.
- Multi-device session/device management and synchronization.
- Voice/video calling as a separately delivered extension after Core Messaging is stable and its implementation/security plan is approved.
- Safety controls, abuse rate limits, report review, moderation audit, and appeal.

Inclusion in this scope is not proof that a feature is implemented.

### 25.3 Canonical media delivery decision

**Owner's core requirement:** Photo and video content must not become a permanent Supabase media archive. When both devices can communicate, media should travel directly to the recipient device. When the recipient is offline/unreachable or direct transfer cannot complete, encrypted media may be held temporarily in private Supabase Storage, delivered when the recipient becomes reachable, saved to the recipient's device, and deleted from temporary storage after verified receipt.

Use one logical Media Delivery service with three transport paths:

1. **Direct path — preferred:** WebRTC DataChannel between sender and receiver devices, with authenticated signaling. Supabase Realtime or a trusted signaling endpoint carries only the minimum signaling/control metadata, never the media payload.
2. **Non-persistent relay path — fallback for reachable devices:** TURN may forward encrypted packets when NAT/firewall conditions prevent a direct peer connection. TURN is a transport relay, not a media archive. Configure it not to persist media payloads and validate provider behavior/logging before release.
3. **Temporary offline path — durable fallback:** If the receiver is offline/unreachable, or direct transfer fails within the configured connection window, upload a client-encrypted object to a private temporary Supabase Storage bucket and create a durable delivery job. A trusted worker coordinates later delivery. Delete the object only after the required recipient receipt is verified, or when the retention deadline expires.

Transport selection must be automatic and idempotent. Do not create multiple user-visible message records when transfer changes from Direct to Temporary fallback. One canonical message/media delivery ID follows the transfer across paths.

### 25.4 Personal photo/video delivery flows

**A. Sender A and Receiver B are online and reachable**
1. A selects media using Android Photo Picker or the platform's selected-item picker.
2. The app creates one canonical message and unique media-delivery ID, encrypts media on A's device, and begins authenticated WebRTC negotiation.
3. If the direct DataChannel is established, encrypted chunks travel directly to B. Supabase stores only message metadata, delivery state, and minimal signaling metadata; no media binary, thumbnail, or permanent media URL is uploaded.
4. B verifies chunk completeness, checksum/integrity, and file type, then saves through Android MediaStore to the configured Gallery destination.
5. B sends an authenticated receipt only after the app confirms the requested durable local save operation succeeded.
6. A receives delivery status. There is no Supabase media object to delete on this path.
7. If direct transfer cannot be established or fails, switch to the Temporary Offline path without duplicating the message.

**B. A is online and B is offline/unreachable**
1. A encrypts media locally.
2. A uploads the encrypted payload to a private temporary Storage bucket. PostgreSQL stores only a delivery-job record and temporary object locator/expiry metadata; media bytes are never stored in a database row.
3. A durable job records authorized receiver(s), conversation, object locator, encryption/key reference (never plaintext key), size, checksum, creation time, expiry, retry state, and cleanup state.
4. B's availability is detected through authenticated reconnect/presence and a privacy-preserving push/wakeup signal. Push is best-effort; the durable job remains authoritative if push is delayed or lost.
5. When B is reachable, a trusted worker issues a short-lived, single-purpose download capability after rechecking conversation membership, block state, device/session validity, and message permission.
6. B downloads/resumes encrypted chunks, verifies integrity, decrypts locally, and saves to Gallery.
7. Only after local save confirmation does B send an authenticated, idempotent receipt.
8. The worker verifies the receipt and deletes the temporary object. It then records a minimal cleanup result. No permanent media URL, thumbnail, or media binary remains in normal message history.

**C. Sender A becomes offline**
- If A has not uploaded/transferred the media, the sender device's durable local outbox retains pending data in app-private storage and retries when A reconnects. The receiver cannot receive content that has never left A's device.
- If A already completed temporary upload, delivery proceeds independently of A's later online status.
- If A force-stops/uninstalls the app, clears app data, loses the device, or removes the source file before upload completes, delivery cannot be guaranteed. Show a clear pending/failed state.
- The outbox must survive normal app process death and device restart, subject to Android storage and user data-removal behavior.

### 25.5 Group media delivery

- Create one encrypted temporary media object per logical group send where the selected encryption design permits safe shared ciphertext/key distribution. Otherwise use per-recipient key envelopes or ciphertext as required by the E2EE design.
- At send time, snapshot members authorized at that moment. New members do not automatically gain access to old pending media.
- Track a separate delivery/save state for each intended recipient.
- One recipient's receipt must never delete an object still required by other eligible recipients.
- Revoke a pending recipient's access when removed from the group, blocked under applicable policy, or otherwise unauthorized. Do not expose the object to newly added members.
- Delete the shared temporary object when every still-authorized intended recipient has either completed verified delivery or been explicitly marked expired/cancelled, subject to the maximum retention deadline.
- If any recipient remains offline, keep the object only until the retention deadline. At expiry, cancel remaining deliveries, delete the object, and notify the sender that some recipients did not receive the media.
- Group status must distinguish delivered-to-some, delivered-to-all-current-eligible-recipients, pending, expired, and failed. One checkmark must not imply that every member received the media.

### 25.6 Media persistence and storage contract

**Permanent data allowed in Supabase/Postgres:**
- Canonical message ID, conversation ID, sender ID, message type (Photo/Video/Voice/File), timestamps, and permitted delivery/read states.
- Minimal recipient/job status and operational metadata required for correctness, security, retries, and audit.
- A non-retrievable message placeholder such as “Photo sent” or “Video sent” after the media object is deleted.

**Temporary only:**
- Encrypted media binary in a dedicated private temporary Storage bucket, only for offline/unreachable delivery or approved fallback.
- Temporary object locator, expiry, checksum, size, and job state while delivery is pending.
- Short-lived download capability; never a permanent public URL.

**Never retain as permanent message content:**
- Photo/video/voice/file binary.
- Media thumbnail, preview image, or permanent downloadable URL.
- Permanent media backup/archive or object version that defeats deletion.
- Plaintext encryption keys or private media content in logs/analytics.

The Shared Media Center may list message metadata and indicate whether the original media remains available locally on the current device. It must not promise server-side replay after temporary deletion. If a user deletes the local Gallery copy after server cleanup, NEXTGEN cannot restore that media from Supabase.

The no-permanent-media rule applies to NEXTGEN-controlled Supabase/database/storage and configured relays/backups. It cannot delete copies recipients independently export, screenshot, screen-record, or back up outside NEXTGEN. Explain this limitation in user-facing privacy information.

### 25.7 Temporary Storage expiry and deletion

- Proposed initial maximum retention: 72 hours from successful temporary upload. This is a configurable proposal pending capacity, abuse, and reliability tests; do not hard-code it across clients.
- Delete immediately after all required authorized recipients have verified durable local save, without waiting for expiry.
- If receipt is missing, invalid, duplicated, or ambiguous, do not delete based on a client-side “download started” event.
- Use an authenticated, idempotent receipt bound to delivery ID, recipient/device, and completed integrity/save result. Do not trust arbitrary client-supplied success flags.
- Run cleanup after successful receipt and through a scheduled expiry sweeper. Handle orphaned objects, missing job rows, abandoned uploads, expired jobs, and partial uploads.
- Retry deletion on transient failure and alert on persistent failure. Do not mark cleanup complete until Storage confirms the object is absent.
- Configure the temporary bucket to avoid public access, unintended version retention, long-lived backups, and soft-delete behavior that violates the retention promise. Verify actual Supabase Storage deletion and backup semantics before launch; if platform backups retain deleted bytes beyond the stated window, disclose the limitation or choose a compliant storage design.
- Keep only a minimal non-content tombstone/cleanup audit record for deduplication and operational evidence, with a defined retention policy. Do not retain a retrievable object reference longer than necessary.

### 25.8 Android Gallery and download behavior

- Use Android Photo Picker for selection; avoid broad read access to the entire Gallery when selected-item access is sufficient.
- Save received media through MediaStore to the user's configured media collection. Do not bypass Android permissions or OS restrictions.
- Requested default: automatic saving/downloading for eligible personal-chat photos and videos, with clear settings to disable auto-download or choose Wi-Fi-only/mobile-data behavior. Group video and large files should respect data/storage preferences.
- If the user disables Gallery auto-save, provide a clear Save action. Do not issue the final durable-save receipt until the user's configured delivery condition is satisfied. Temporary server retention remains bounded by expiry.
- Check available storage before download; provide progress, pause/resume, retry, low-storage, permission-denied, and failure states.
- Use chunked/resumable transfer with integrity verification; never treat partial download as delivered.
- Android background execution is best-effort and subject to OS battery/network limits. Use supported WorkManager/foreground transfer mechanisms as appropriate and resume when the app/device is available. Do not promise instant background delivery when the OS cannot run the task.
- Prevent duplicate Gallery files using a stable local media/delivery ID and idempotent save behavior.

### 25.9 Delivery state model

Keep message state separate from media transport state.

**Message state:** Sending → Sent → Delivered → Read, with Failed/Unsent as applicable.

**Media transport state:** Created → Encrypting → DirectNegotiating → DirectTransferring OR TemporaryUploading → WaitingForRecipient → Downloading → IntegrityVerified → GallerySavePending → LocallySaved → ReceiptVerified → CleanupPending → Deleted.

Additional exception states: Expired, Cancelled, Failed, Revoked, and CleanupFailed. A retry resumes the same logical delivery ID and must not create a duplicate message or Gallery file.

Do not mark a photo/video delivered merely because message metadata reached Supabase. The UI must distinguish message accepted, media transfer pending, media received, and local save complete where relevant.

### 25.10 Logical data model (not migration SQL)

Reconcile all logical entities with the existing Main schema before choosing physical table names:
- Messages: canonical message metadata; no media binary or permanent media URL.
- Media delivery jobs: one logical delivery, transport mode, encrypted object locator while pending, checksum, byte size, expiry, retry state, and cleanup state.
- Media delivery recipients: recipient snapshot and per-device/per-recipient progress/receipt for personal and group delivery.
- Media delivery attempts: bounded attempt/transport diagnostics without payload or key material.
- Device outbox: sender-side pending transfer metadata; encrypted payload remains in app-private device storage.
- Device registry: authorized device identity/session/revocation metadata.
- Media cleanup tombstones: minimal non-retrievable deduplication and cleanup evidence, subject to retention.
- Existing conversations, members, groups, blocks, and authorization records remain the source of truth. Do not create duplicate friendship/block systems.

These are logical design concepts, not approved SQL table names. Do not create migrations until Main and live schema audit plus explicit implementation approval.

### 25.11 Trust boundaries and security requirements

- Supabase Postgres is the source of truth for message metadata, membership, delivery jobs, and authorization state.
- Supabase Storage is a temporary encrypted object transport fallback only; it is not the permanent media library.
- RLS and trusted backend/Edge Function authorization must enforce access. Never trust client-supplied sender ID, recipient ID, group membership, role, object key, expiry, or delivery success.
- Recheck authorization before signaling, issuing download capability, resuming transfer, accepting receipt, and completing cleanup.
- Use authenticated signaling; protect against replay, unauthorized peer negotiation, and cross-conversation media substitution.
- Encrypt media on the sender device before direct, TURN, or Storage transport. Keep key material in device-protected storage and never in plaintext database rows/logs.
- E2EE group key distribution and per-device key envelopes must align with recipient snapshots and membership changes. Independent security review is mandatory before claiming E2EE.
- Signed download capabilities must be short-lived, scoped to one object/delivery/recipient, and issued only after authorization. Never expose permanent public bucket URLs.
- Validate actual file content, declared type, size, chunk sequence, and checksum through trusted/verifiable mechanisms compatible with the selected E2EE model. Do not execute uploaded content.
- Block, conversation closure, membership removal, device revocation, unsend, and policy changes must revoke future access and invalidate cached capabilities. They cannot erase copies already saved/exported by a recipient.
- Do not log plaintext message/media content, encryption keys, or unnecessary personal data.
- Apply rate limits, quotas, and upload limits only after capacity testing and approved policy; developers must not invent numeric media limits.

### 25.12 Failure handling and recovery

- Direct WebRTC negotiation timeout: switch to configured fallback; do not duplicate the message.
- Direct transfer interruption: resume from verified chunk offset where possible; otherwise restart safely under the same delivery ID.
- TURN unavailable: use temporary Storage if sender can reach it; otherwise retain in sender outbox and report pending.
- Temporary upload interrupted: resume multipart/chunk upload or clean incomplete parts after expiry.
- Receiver offline or push missed: durable job remains pending; reconnect/app sync discovers it.
- Receiver download interrupted: resume verified chunks; do not issue final receipt.
- Gallery permission denied or storage full: preserve pending state, explain required action, and retain temporary object only until expiry.
- Receipt lost after Gallery save: receiver safely resends the same idempotent receipt; server must not create a second Gallery file.
- Cleanup transient failure: retry; do not claim deleted until Storage confirms absence.
- Expiry reached: cancel pending access, delete object, and communicate incomplete delivery.
- App process death/device restart: recover sender outbox and receiver pending-download state from durable local metadata.
- App uninstall, cleared app data, lost device, or sender deletion of an unuploaded source file is outside guaranteed recovery; communicate this clearly.

### 25.13 Messenger screen and navigation contract

Initial mobile navigation:
- Chats.
- Groups.
- Channels.
- Settings.

Calls are a future destination and remain hidden/disabled until separately approved and implemented.

Core screens:
- Messages Inbox: search, new message, pinned conversations, recent conversations, unread, requests, loading/empty/error/offline states.
- Personal Chat: header, presence privacy, message timeline, attachment cards, message states, reply context, composer, attachment picker, voice-message control.
- Group Chat: same message experience plus group identity, member/role controls, shared media, and group delivery status.
- Channel View: channel identity, authorized publisher controls, subscriber state, and message timeline.
- New Message/Recipient Picker.
- Message Requests.
- Shared Media Center (metadata/history plus locally available media; no promise of permanent server replay).
- Saved Messages and Archive.
- Search.
- Privacy, notifications, storage/data, devices/sessions, safety/blocking, and account controls.
- Create/Edit Group and Create/Manage Channel.
- Report and moderation review surfaces according to role.

All screens use one canonical conversation/message model. No alternate route may bypass the same permission checks.

### 25.14 Developer implementation sequence

1. Audit Main Branch routes, messaging code, Supabase schema, RLS, Storage configuration, Android app structure, and dependencies. Record evidence before edits.
2. Deliver Inbox, personal conversation, text-message core, server ordering, idempotency, delivery/read states, and A-B-C privacy isolation.
3. Deliver media-message metadata and local sender outbox.
4. Deliver WebRTC signaling and direct encrypted transfer on two real Android devices.
5. Add TURN fallback and network-transition tests.
6. Add temporary private Storage bucket, durable delivery jobs, recipient authorization, resumable download, and expiry worker.
7. Add MediaStore Gallery save, auto-download preferences, durable receipt, verified deletion, and cleanup monitoring.
8. Add group recipient fan-out and per-recipient media status.
9. Deliver remaining messenger interactions, Message Requests, Search, Saved, Archive, Notifications, Groups, and Channels.
10. Deliver device security, E2EE, backup/recovery, calling, and other separately gated extensions according to approved threat model and release gates.
11. Run full security, privacy, device, network, reliability, performance, accessibility, and regression tests.

Use a modular monolith with clear domain/service boundaries initially. Do not create microservices merely for appearance. Use durable database-backed jobs and a trusted worker for offline delivery/cleanup; Realtime is a wake-up/notification channel, not the queue's source of truth.

### 25.15 Mandatory acceptance test matrix

Use synthetic development accounts and at least two real Android devices; add a third device for group tests.

**Personal delivery**
- A and B online on the same Wi-Fi: direct transfer succeeds without a Supabase media object.
- A and B online on different networks: direct connection or TURN relay works without permanent Storage retention.
- Direct negotiation fails: temporary fallback is selected once and no duplicate message appears.
- B offline: encrypted temporary object/job is created and remains private.
- B reconnects after A has gone offline: B receives and saves the media.
- Sender process dies after upload: delivery still completes from the durable job.
- Sender process dies before upload: outbox resumes when possible.
- B loses network mid-download: resume/retry works and no partial file is marked delivered.
- B has low storage or denies save permission: no false receipt and no premature server deletion.
- B saves successfully but receipt is lost: idempotent receipt retry does not duplicate Gallery content.
- Verified receipt causes object deletion; cleanup is not complete until Storage confirms absence.
- Expired delivery is deleted, access revoked, and sender is informed.

**Group delivery**
- Online and offline recipients receive independently.
- One recipient's receipt does not delete an object needed by others.
- Removed member cannot fetch pending media.
- New member does not gain access to an old recipient snapshot.
- Expiry handles remaining recipients and reports partial delivery accurately.

**Security and retention**
- Non-member, blocked account, revoked device, expired signed URL, and unauthorized API caller cannot fetch media.
- RLS, Storage policies, trusted functions, and direct API paths enforce the same authorization.
- No media binary, thumbnail, permanent URL, or plaintext key appears in Postgres, logs, analytics, or permanent backups.
- Storage versioning/soft-delete/backup behavior matches the documented retention promise or is disclosed and redesigned.
- Cleanup handles orphan objects and incomplete uploads.
- No critical security/privacy failure remains.

**Android UX**
- Photo Picker works without broad Gallery read permission.
- Gallery Save is visible and verifiable.
- Auto-download settings, Wi-Fi-only behavior, low-storage, background restrictions, Back navigation, accessibility, and app restart recovery work.
- Gallery content remains available locally after the server temporary object is deleted.

### 25.16 Owner decisions resolved by this section

- Main product UX: messenger-style familiar communication using NEXTGEN's own design and brand.
- Photo/video transport: Direct Device Transfer first; non-persistent TURN relay when direct path is blocked; encrypted temporary Storage fallback when receiver is offline/unreachable or transfer otherwise cannot complete.
- Supabase media persistence: no permanent media binary, thumbnail, replayable URL, or permanent media backup in normal NEXTGEN messaging.
- Offline delivery: durable job plus private temporary encrypted object; deliver when receiver becomes reachable.
- Deletion: only after authenticated, verified recipient-side durable save for all still-authorized intended recipients, or on maximum expiry; never delete merely because download started.
- Group delivery: recipient snapshot and independent per-recipient receipt; one recipient cannot trigger premature deletion for all.
- Gallery behavior: automatic download/save is the requested default, with user controls and Android/OS compliance.
- Temporary retention: 72 hours is the initial configurable proposal pending capacity and reliability tests, not a hard-coded client rule.
- AI & Smart Messaging: disabled and excluded.
- New theme system: excluded from current scope.
- Calling: architecture may include it as a planned messenger capability, but implementation and functional UI remain deferred until Core Messaging is stable and separately approved.
- Exact numeric file/media limits, physical database table names, provider choices, and implementation details remain subject to Main/schema/device audit and documented technical rationale; developers must not guess.

### 25.17 Status and change-control boundary

- **Product/UX direction:** defined in this section.
- **Direct and temporary media delivery architecture:** defined in this section.
- **Developer handoff and acceptance tests:** defined in this section.
- **Main-branch Messaging implementation:** not audited by this documentation update.
- **Supabase live schema, Storage configuration, backup/versioning behavior, and RLS:** not verified or changed by this update.
- **Application code, SQL migrations, tests, and Android builds:** not changed or run by this update.
- **Main merge and production deployment:** not performed or authorized.
- This update is documentation-only on the Development Branch. Developers must first audit current Main implementation and live schema, report evidence and risks, and wait for explicit implementation approval before changing code, SQL, live Supabase, Main, or production.


## 26. NEXTGEN Friends & Social Connections — Product Architecture

**Status:** Product/UX architecture defined; implementation and live verification remain developer responsibilities.  
**Product direction:** Familiar mainstream social-network friend management, expressed through NEXTGEN's own brand, visual design, copy, assets, and implementation.  
**Scope:** Architecture and developer acceptance criteria only. This section does not authorize application code, SQL migrations, live Supabase changes, Main merge, or production deployment.

### 26.1 Originality and product principles

- Provide familiar social-network capabilities: friend requests, accepted friends, mutual connections, suggestions, friend lists, search, and relationship controls.
- Do not copy Facebook source code, logos, wordmarks, proprietary artwork, distinctive icon treatments, exact screen compositions, branded text, or visual assets.
- Use NEXTGEN's own brand, existing approved Design System, original component styling, original copy, and independently specified screen layouts. Do not introduce a new theme system for this feature.
- Common functional concepts such as sending/accepting requests, viewing mutual friends, and unfriending are product requirements, not instructions to reproduce another service's exact expression.
- Do not use Facebook branding in NEXTGEN UI or imply affiliation, endorsement, or compatibility.
- This architecture is not legal clearance. Conduct a separate trademark and legal review of NEXTGEN's name, iconography, and visual identity before public commercial launch.

### 26.2 Canonical relationship model

Maintain one authoritative social graph. Reuse existing safe Friends, Follow, and Block entities where possible; do not create duplicate relationship systems.

- **Friend request:** pending invitation; it grants no Friends-only access.
- **Friendship:** mutually accepted active connection, represented as one canonical undirected relationship.
- **Follow:** one-way subscription, distinct from friendship.
- **Block:** stronger safety relationship that overrides relationship and access grants under existing platform policy.

Rules:
- Only an accepted, active friendship qualifies for Friends audience access.
- Pending requests, followers, suggestions, profile visits, and mutual-friend proximity never qualify as Friends.
- Normalize the account pair so A–B and B–A resolve to one canonical relationship.
- Enforce uniqueness, atomic transitions, and idempotency on the server/database.
- Never trust client-supplied actor IDs, relationship states, or roles.
- Preserve the existing 16-hour re-block cooldown after unblock; enforce it server-side, not only in UI.

### 26.3 Friend-request lifecycle

Supported actions:
- Send Friend Request.
- Accept Request.
- Decline/Delete Received Request.
- Cancel Sent Request.
- View Received and Sent Requests.
- Unfriend an accepted friend.
- Block or Report through the appropriate safety flow.

State transitions:
- None → Pending Incoming or Pending Outgoing → Accepted.
- Pending Incoming → Declined.
- Pending Outgoing → Cancelled.
- Accepted → Removed/Unfriended.
- Block may close or invalidate pending/accepted social edges as required by existing Block policy.

Rules:
- No self-requests, duplicate pending requests, or duplicate friendships.
- Reciprocal requests resolve to the existing incoming request and allow acceptance; never create two pending rows.
- Acceptance requires an explicit recipient action.
- Decline, delete, or cancel never creates a friendship.
- Repeated taps, retries, and concurrent actions must resolve atomically and idempotently.
- If already friends, show Friends rather than Add Friend.
- Blocks, discoverability, request preferences, account restrictions, and moderation state are checked by trusted backend logic.
- Do not reveal private block state through error messages.

### 26.4 Profile connection-mode integration

Reuse the previously defined Profile Connection Mode:
- **Friend Requests mode (default):** eligible visitor sees Add Friend, then Requested, then Friends after acceptance. Do not show Follow as a second primary connection action.
- **Follow mode (owner opt-in):** visitor sees Follow/Following, not Add Friend. Existing friendships are not converted to follows.
- **Profile Lock:** remains mutually exclusive with Follow mode. Enabling Profile Lock returns the account to Friend Requests mode and disables Follow according to the existing decision.
- Message remains independent and is governed by NEXTGEN Messages privacy, block state, and messaging authorization.
- Do not add a Both mode unless separately approved.
- Profile buttons must reflect server-authoritative relationship state.

### 26.5 Friends hub and screen map

Add Friends as a destination within the existing navigation model. Avoid unnecessary new top-level navigation if the existing app shell has a suitable Social/Friends entry.

Canonical Friends hub:
1. Friends overview and only those counts the viewer may see.
2. Friend Requests with Received and Sent sections.
3. All Friends list.
4. Friend Search.
5. Friend Suggestions.
6. Optional owner-managed Friend Lists.
7. Connection and privacy settings entry points.

Required states: loading, empty, populated, offline, error/retry, no search result, pending request, already-friends, and unavailable/blocked profile. Use pagination or incremental loading for large lists. Destructive actions require clear confirmation.

All entry points (Profile, Friends hub, Feed, search, notifications, and NEXTGEN Messages) use the same canonical relationship state and authorization rules.

### 26.6 All Friends, search, and mutual friends

**All Friends**
- Show only active friendships visible under the owner's Friends-list privacy.
- Support authorized search, stable pagination, and opening the canonical Profile.
- Provide owner actions such as Unfriend, Block, and Report through clear menus.
- Do not leak hidden friends through counts, pagination totals, autocomplete, or direct API responses.

**Friend Search**
- Search only discoverable accounts using approved identity fields such as display name and username.
- Never expose email or phone number.
- Apply discoverability, block, account restriction, and rate-limit checks before returning results.
- Do not use search as a side channel to enumerate hidden friends or private relationships.

**Mutual Friends**
- Calculate from accepted active friendship edges only.
- Apply relevant Friends-list privacy and block rules before showing identities or counts.
- If identities cannot be shown, omit the list or use a non-identifying indicator only where policy permits.
- Mutual-friend status never grants Friends-only profile or content access.

### 26.7 Friend Suggestions

Suggestions may use privacy-filtered mutual-friend signals and other explicitly approved, discoverable social context.

- Suggestions never auto-send a request or follow.
- Provide Add Friend, Dismiss/Hide Suggestion, and safety actions.
- Do not upload or scan address books by default; contact syncing requires a separate consent-based product decision.
- Never use private messages, private media, sensitive traits, or hidden relationship data as suggestion signals.
- Do not disclose the exact reason for a suggestion if it would reveal another person's private graph.
- Dismissed suggestions should not repeatedly reappear without a defined reset policy.
- Compute suggestions through trusted, privacy-filtered services; paginate and rate-limit them.

### 26.8 Optional custom Friend Lists

Custom Friend Lists are private organization tools, not relationship types.
- Owner can create, rename, delete lists and add/remove existing friends.
- A friend may belong to multiple lists.
- Deleting a list does not unfriend its members.
- Lists are private to their owner by default.
- Lists do not grant content access automatically. Integration with a Custom content audience requires explicit mapping to the separately defined audience system.
- Removing a friend cleans up relevant list membership.
- Do not confuse owner-managed Friend Lists with Custom content-audience allow-lists.

### 26.9 Unfriend, Block, and safety

**Unfriend**
- Either friend may end the friendship without the other's approval.
- Deactivate the canonical friendship for both accounts.
- Re-evaluate Friends-only profile/content access immediately, including cached and signed-media access.
- Unfriend does not automatically block or unfollow unless existing product policy explicitly requires it.
- Existing conversation history follows NEXTGEN Messages retention/access rules; unfriend must not silently delete messages.
- Future messaging is independently evaluated under Message privacy and Block policy.

**Block**
- Block overrides friendship, follow, requests, suggestions, search visibility, profile/content access, and direct messaging according to existing platform policy.
- Preserve bilateral block semantics and the existing 16-hour re-block cooldown.
- Revoke future access and invalidate relevant cached authorization/capabilities.
- Never expose the private block list or disclose which party initiated a block.
- Shared-group behavior follows the separate NEXTGEN Messages group/block policy.
- Report is a separate moderation action and does not automatically imply Block.

### 26.10 Privacy and request controls

Integrate controls into existing Settings → Privacy / Connections. Do not create a duplicate privacy system.

Required controls:
- Who can send Friend Requests: eligible discoverable accounts / permitted connection context / no one, with final labels aligned to the existing settings UX.
- Friends-list visibility: reuse the already defined profile privacy model and its supported choices; avoid conflicting duplicate controls.
- Profile discoverability: reuse existing account discoverability.
- Follow permission and connection mode: reuse existing Follow/Connection Mode settings.
- Message permission: reuse NEXTGEN Messages privacy.
- Blocked Accounts: use the centralized Blocked Accounts screen.
- Friend-request notification preferences: category-level controls separate from authorization.

Recommended defaults:
- Friend Requests mode for new accounts.
- Requests allowed from eligible discoverable accounts, subject to anti-spam controls.
- Friends-list visibility defaults to Only Me unless the Owner-approved account defaults specify otherwise.
- Email/phone-based discovery off by default.

All settings must persist in Supabase and be enforced by trusted backend/RLS. Pending requests, hidden memberships, private account details, and block status must not leak to unauthorized viewers.

### 26.11 Notifications and activity

Generate privacy-safe notifications for:
- New incoming Friend Request.
- Friend Request accepted.
- Optional friendship milestone/anniversary only if enabled and not noisy.

Rules:
- Generate events from trusted relationship transitions.
- Do not notify users about their own actions.
- Retries and duplicate event delivery must not create duplicate notifications.
- Decline/delete/cancel notifications must not disclose more than the product policy permits.
- Link to the canonical Profile or Requests screen.
- Respect notification preferences, account state, and Block policy.
- Lock-screen previews must not leak hidden relationship details.

### 26.12 Logical data and backend requirements

This is a logical model, not migration SQL. Reconcile with existing Main schema and social-graph migrations before implementation.

Required concepts:
- Canonical friendship edge with normalized account pair and lifecycle timestamps.
- Friend-request record with sender, recipient, state, timestamps, and idempotency key.
- Follow and Block edges remain separate and reuse existing systems.
- Optional owner-private Friend List and membership records.
- Suggestion dismissal records, if suggestions are implemented.
- Notification event/outbox records for reliable idempotent delivery.
- Minimal security audit metadata for relationship transitions.

Backend requirements:
- Supabase Postgres remains the relationship source of truth.
- RLS applies to exposed relationship/list tables.
- Derive actor identity from authenticated session; never trust client-supplied actor IDs.
- Use narrowly scoped, reviewed RPCs/trusted backend operations for multi-step transitions.
- Privileged functions require fixed search_path, minimal grants, explicit authorization, and safe error handling.
- Enforce canonical pair uniqueness and pending-request uniqueness in the database.
- Check Block, discoverability, request preferences, account status, and current state within the trusted transaction.
- Keep private list and membership data inaccessible to unauthorized clients.
- Index canonical pair lookups, recipient/sender pending requests, and stable list pagination.
- Realtime is a wake-up channel, not the source of truth; reconcile authoritative state after reconnect.
- Reuse existing schema where safe; document conflicts and the smallest migration plan rather than creating duplicate tables.

### 26.13 Abuse prevention and operational safety

- Apply server-side rate limits to request creation, repeated cancellations/resends, search, suggestions, and notification generation.
- Detect request bursts, repeated requests after decline, automation, and enumeration attempts.
- Use generic responses where detailed errors could reveal hidden account or Block state.
- Provide controls to dismiss suggestions, restrict requests, Block, and Report.
- AI & Smart Messaging remains disabled; do not use AI-based private-message analysis or AI spam analysis.
- Numeric thresholds require capacity and abuse testing; developers must not invent arbitrary limits.
- Moderation requires role-based authorization and audit records. Moderators do not receive unrestricted access to private messages or hidden friend lists.

### 26.14 Responsive UX and accessibility

- Mobile: clear Received/Sent request sections, compact friend rows, accessible action menus, and familiar back navigation.
- Tablet/Desktop: adapt to available space without changing semantic order or hiding core actions.
- Use NEXTGEN's existing typography, spacing, colors, icons, and components; do not reproduce another platform's exact visual layout.
- Provide accessible labels, focus states, keyboard navigation, screen-reader support, reduced motion, loading skeletons, empty states, and clear success/error feedback.
- Confirm destructive actions and prevent accidental repeated submissions.
- Preserve the originating screen and scroll context when opening a friend's Profile.

### 26.15 Canonical user journeys

**Send and accept**
1. A opens B's eligible Profile or a suggestion.
2. A selects Add Friend.
3. Trusted backend checks discoverability, request preferences, Block, and current relationship state.
4. A sees Requested only after server confirmation.
5. B receives a privacy-safe notification and sees the request in Received.
6. B accepts.
7. Server atomically creates the active friendship and updates both users' authoritative state.
8. Both clients reconcile and show Friends. Friends-only access begins only after the accepted edge is authoritative.

**Decline or cancel**
1. Recipient declines/deletes an incoming request, or sender cancels an outgoing request.
2. Server records the transition idempotently.
3. UI reconciles from authoritative state.
4. No friendship or Friends-only access is granted.

**Unfriend**
1. Owner selects Unfriend from Profile or Friends list.
2. Confirmation explains that the connection will end.
3. Server deactivates the canonical friendship.
4. Both users lose Friends-based authorization after server-side re-evaluation.
5. Existing messages follow their independent retention/privacy rules.

**Block**
1. User selects Block from the safety menu.
2. Confirmation explains the broader access restriction.
3. Trusted backend applies existing Block policy and revokes affected social actions.
4. Future access is re-evaluated without exposing private Block-list details.

### 26.16 Developer implementation sequence

1. Review Main social graph schema, migrations, RLS, RPCs, Profile Connection Mode, Profile Lock, Follow, and Block. Record conflicts before edits.
2. Define and verify canonical friendship/request state machine and unique pair constraints.
3. Deliver Profile Add Friend / Requested / Friends states and Received/Sent request management.
4. Deliver All Friends list, search, pagination, and privacy-authorized mutual friends.
5. Deliver request privacy, Friends-list privacy, and notification preferences through existing Settings.
6. Deliver Unfriend and Block integration, including immediate authorization/cache revocation and existing cooldown.
7. Deliver suggestions and optional custom Friend Lists only after their privacy/data-source rules are implemented.
8. Add server-side rate limits, abuse protections, audit events, and monitoring.
9. Complete multi-account, direct API/RLS, concurrency, privacy, accessibility, and responsive tests.
10. Submit implementation evidence and risks for Owner review. No Main merge, live Supabase change, or deployment without separate explicit approval.

### 26.17 Mandatory acceptance criteria

Use synthetic accounts A, B, C, D, and E in a disposable development environment.

**Relationship lifecycle**
- A sends B one request; duplicate taps/retries do not create duplicates.
- B sees it in Received; A sees it in Sent.
- B accepts; exactly one canonical active friendship exists and both sides see Friends.
- B declines; no friendship or Friends-only access exists.
- A cancels; request becomes inactive and no friendship exists.
- Reciprocal requests resolve safely without duplicate pending rows.
- Concurrent accept/decline/cancel attempts resolve atomically to one valid terminal state.
- Either user can unfriend; both lose Friends-only authorization.
- Followers and pending requesters are never treated as Friends.

**Privacy and discovery**
- C cannot see A–B's private Friends list when its audience denies C.
- Mutual-friend identities are shown only when relevant list policies permit them.
- Search does not reveal undiscoverable/blocked accounts, private email/phone, or hidden relationships.
- Suggestions do not reveal private graph edges and never auto-send requests.
- Counts, pagination, realtime events, and direct API responses do not leak hidden relationships.
- Profile/content Public, Friends, and Only Me authorization remains consistent with the existing privacy model.

**Block and abuse**
- Block in either direction prevents requests, follows, suggestions, and direct access according to existing policy.
- Existing 16-hour re-block cooldown remains enforced server-side.
- Rate limits prevent request spam and search enumeration.
- Repeated event delivery creates no duplicate notifications.
- Unfriend does not silently delete conversation history or convert friendship to Block.

**Cross-system integration and quality**
- Profile buttons, Friends hub, Feed audience checks, search, notifications, and NEXTGEN Messages use the same authoritative graph.
- Follow remains separate from Friendship.
- Profile Lock and Follow mode remain mutually exclusive.
- Message access remains governed by NEXTGEN Messages privacy and Block rules, not friendship alone.
- Mobile, tablet, and desktop preserve approved hierarchy; keyboard, screen-reader, focus, reduced-motion, loading, empty, offline, and error states work.
- No critical privacy/security issue remains before release.

### 26.18 Status and change-control boundary

- **Product direction and originality requirements:** defined.
- **Friend-request lifecycle and canonical relationship rules:** defined.
- **Friends hub, lists, search, mutual friends, suggestions, and optional custom lists:** defined.
- **Privacy, Block, rate-limit, and cross-system integration requirements:** defined.
- **Developer sequence and acceptance criteria:** defined.
- **Main implementation and exact schema reconciliation:** not performed by this architecture update.
- **Live Supabase state and policies:** not checked or changed.
- **Application code, SQL migrations, tests, and Android builds:** not changed or run.
- **Main merge and production deployment:** not performed or authorized.
- Developers must audit and reconcile the current implementation before coding. This section does not authorize implementation or production changes.


## 26.19 Developer-Ready UX Specification

This section turns the product architecture into screen-level implementation requirements. It is a functional specification, not a pixel-perfect visual redesign. The existing approved NEXTGEN Design System is authoritative; developers must not invent a new theme, copy another platform's exact layout, or move approved navigation without Owner approval.

### 26.19.1 Navigation and information architecture

- Friends is a first-class social destination reachable from the existing approved NEXTGEN navigation. Reuse the existing navigation shell; do not create a duplicate global navigation system.
- Friends Hub contains: Overview, Received Requests, Sent Requests, All Friends, Find Friends/Search, Suggestions, and Settings shortcuts.
- Profile connection actions remain on the Profile and reflect the canonical relationship state.
- Friend Lists, if enabled, are subordinate organization tools inside Friends, not new relationship types.
- Blocked Accounts remains in the centralized Safety/Privacy area; Friends may link to it but must not maintain a second block list.
- Notifications open the relevant Friends destination and preserve back navigation.

### 26.19.2 Screen inventory and required states

**F01 — Friends Hub**
- Header/title and server-derived summary; summary counts must respect visibility policy and must not expose hidden relationship totals.
- Entry points to Received, Sent, All Friends, Search, Suggestions, and privacy controls.
- States: initial loading, populated, empty, offline/stale, retryable error, restricted account.
- Do not show a count unless the viewer is authorized to see that count.

**F02 — Received Requests**
- Each row shows only policy-approved sender identity/avatar, request time or safe relative time, and Accept / Delete-or-Decline / View Profile actions.
- Accept and decline are server-confirmed actions; disable duplicate taps while pending and reconcile after response.
- States: loading, empty, populated, request expired/withdrawn, blocked/restricted, offline, error.

**F03 — Sent Requests**
- Each row shows recipient identity only where discoverable and permitted, request state, and Cancel action.
- Do not reveal recipient-private activity or whether a request was hidden by Block.
- States: loading, empty, populated, canceled/expired/accepted, offline, error.

**F04 — All Friends**
- Show only active accepted friendships that the viewer is allowed to see.
- Support stable pagination and local filtering of already-authorized loaded entries; server search must enforce visibility.
- Row actions: open Profile, message shortcut subject to Messages privacy, and safety menu.
- States: loading, empty, populated, no search result, partial page, offline/stale, error.

**F05 — Friend Search**
- Search display name/username only; no email/phone lookup.
- Apply discoverability, Block, account status, privacy, and rate limits server-side.
- Result actions reflect the authoritative relationship state; never infer it from stale local cache.
- States: idle, searching, results, no result, rate-limited, offline, error.

**F06 — Friend Suggestions**
- Each suggestion has Add Friend, Dismiss, View Profile, and safety actions as permitted.
- No automatic request/follow. Do not disclose sensitive or private reasons for recommendation.
- Only privacy-approved social signals may be used; no private messages, media, sensitive traits, or hidden graph data.
- States: loading, populated, empty, dismissed, unavailable, offline, error.

**F07 — Profile Connection Actions**
- Friend Requests mode: Add Friend → Requested → Friends.
- Follow mode: Follow → Following; accepted existing friendships remain intact and are not silently converted.
- Block and account restrictions override normal actions.
- Message remains a separate action governed by Messages privacy.
- All visible states are server-confirmed; optimistic UI may be used only with rollback and no premature access grant.

**F08 — Friend List Management (optional, gated)**
- Create, rename, add/remove members, and delete owner-private lists.
- A list is organizational only and does not grant content access or change friendship.
- Deleting a list never unfriends its members.
- Do not expose membership to other users unless a separate Owner-approved product rule explicitly permits it.

**F09 — Friends Privacy Settings**
- Reuse existing Settings → Privacy/Connections controls.
- Display current server-backed values and explain effects in plain language.
- Save with explicit success/failure feedback; do not claim a setting changed until server confirmation.
- Avoid duplicate settings that conflict with Profile privacy, Follow, Messages, or Block.

**F10 — Blocked Accounts (existing centralized surface)**
- Friends system may deep-link to this screen.
- Only the account owner and authorized safety roles can see the owner's block list.
- Unblock behavior must preserve existing platform rules and must not bypass the 16-hour re-block cooldown.

### 26.19.3 Interaction and visual behavior

- Every actionable control needs a clear label, accessible name, focus state, disabled/loading state, and server-result feedback.
- Destructive actions require confirmation where specified; repeated taps must be idempotent.
- Use the current approved NEXTGEN typography, color tokens, spacing, icon set, and component library.
- No horizontal scrolling for core screens. Lists use stable row heights where practical and preserve scroll position when returning from Profile.
- Android Back returns to the previous logical screen and preserves the originating list/search state.
- Support keyboard navigation, screen readers, sufficient contrast, reduced motion, and large touch targets.
- Do not place private request details in lock-screen previews by default.

## 26.20 Backend API/RPC Contract

These are logical operation contracts, not literal existing function names or migration instructions. Developers must inspect the current Main Branch and choose the smallest compatible implementation. Do not create duplicate RPCs/tables if equivalent secure operations already exist.

| Operation | Actor | Required input (logical) | Success result | Security invariant |
|---|---|---|---|---|
| Send request | Authenticated sender | recipient account ID, idempotency key | canonical request ID and state | Server derives sender; checks self, Block, privacy, account status, duplicates and limits |
| Accept request | Recipient | request ID, idempotency key | active friendship state | Only intended recipient can accept; atomic request-to-friend transition |
| Decline request | Recipient | request ID, idempotency key | terminal request state | No friendship created; no hidden Block disclosure |
| Cancel request | Original sender | request ID, idempotency key | terminal request state | Only sender can cancel pending request |
| List received | Recipient | cursor, page size | authorized request rows + next cursor | Only recipient's own incoming requests |
| List sent | Sender | cursor, page size | authorized outgoing rows + next cursor | Only sender's own outgoing requests |
| List friends | Viewer | cursor, page size, optional query | privacy-filtered friend rows + next cursor | Only active edges visible to viewer |
| Search accounts | Viewer | normalized name/username query, cursor | discoverable authorized results | No email/phone; enforce privacy, Block, and rate limit |
| List suggestions | Viewer | cursor | eligible suggestions | No hidden graph or sensitive signals; no auto-action |
| Dismiss suggestion | Viewer | suggestion/account reference, idempotency key | dismissed state | Only affects viewer's own suggestions |
| Unfriend | Either friend | target account ID, idempotency key | inactive relationship state | Atomic deactivation; immediate authorization reevaluation |
| Read relationship state | Authenticated viewer | target account ID | minimal viewer-authorized state | Never disclose private Block state or unauthorized relationship metadata |
| Update request/privacy preferences | Account owner | allowed preference fields | saved preference version | Owner-only; server validates enumerated values |
| Manage private list | List owner | list ID/name/member IDs/action | updated private list state | Owner-only; list never grants audience access |

### 26.20.1 Contract rules

- All mutating operations require authenticated identity, authorization, validation, idempotency, and server-side rate limiting.
- The server derives the actor from the authenticated session; clients cannot nominate another actor.
- Use stable machine-readable error categories, but map sensitive cases to generic user-facing responses.
- Mutations return authoritative state/version so clients can reconcile.
- Pagination uses a stable cursor/order and does not expose hidden rows through counts or gaps.
- A timeout after a mutation is resolved by retrying with the same idempotency key or reading authoritative state, not by creating a second action.
- Realtime events are hints; clients refetch authoritative state after reconnect or event gaps.
- Never return private email, phone, hidden list membership, private Block status, or internal moderation metadata to ordinary clients.

## 26.21 Authorization and RLS Permission Matrix

The following is the minimum policy intent. Exact SQL policies and grants must be derived from the existing schema and independently reviewed before deployment.

| Data/action | Account owner | Other authenticated user | Moderator | Admin / Super Admin |
|---|---|---|---|---|
| Own received/sent requests | Read and act within lifecycle | No access unless they are the other request party and the operation exposes only their permitted view | No default access | No blanket access; only approved operational need |
| Active friendship edge | Read own relationship state | Only privacy-authorized public/limited representation | No default private graph access | No blanket access |
| Private friend list and memberships | Full owner control | No access by default | No default access | No blanket access |
| Publicly discoverable profile result | Read | Read only allowed fields | Per moderation policy | Per assigned permission |
| Hidden Block state/list | Own list and controls | Never exposed | No default access | Restricted, audited safety access only if explicitly authorized |
| Suggestions/dismissals | Own only | No access | No default access | No blanket access |
| Relationship audit metadata | No raw internal audit feed by default | No access | Only assigned moderation scope | Least-privilege, audited access |
| Privacy preferences | Read/change own | No access | No access by default | No blanket access |

Additional rules:
- RLS is mandatory for exposed tables; privileged RPCs must perform their own authorization and must not rely on the UI.
- Use least privilege for service roles and function execution grants.
- Prevent IDOR by checking both actor and target relationship inside trusted operations.
- Moderation does not grant unrestricted access to private friend lists, private content, or messages.
- Administrative access must be permission-scoped, logged, and reviewable.
- Test direct REST/RPC calls as unauthorized users, not only through the UI.

## 26.22 Canonical State and Error Handling Matrix

| Condition | Required UI behavior | Required backend behavior |
|---|---|---|
| No relationship | Show mode-appropriate Add Friend or Follow | Return minimal authorized state |
| Request pending from viewer | Show Requested and Cancel where allowed | Return sender-owned pending state |
| Incoming request exists | Show request controls in Received; profile action may offer Accept | Prevent duplicate outgoing request; resolve reciprocal request safely |
| Active friendship | Show Friends and permitted actions | Verify active canonical edge |
| Request declined/canceled/expired | Return to eligible neutral state | Preserve valid lifecycle/audit metadata; no friendship |
| Block or restricted account | Show generic unavailable/restricted result | Deny prohibited actions without revealing private Block state |
| Account undiscoverable | Do not show in search/suggestions | Exclude server-side |
| Rate limited | Show calm retry-later message | Enforce server-side cooldown/limits |
| Offline | Show cached data as stale where safe; queue only explicitly safe retryable actions | Do not claim mutation success; idempotent retry on reconnect |
| Permission denied | Explain that the action is unavailable | Enforce authorization regardless of client |
| Duplicate tap/retry | Keep one action in progress; reconcile state | Idempotency and unique constraints prevent duplicates |
| Server conflict | Refresh canonical state and explain current result | Atomic transition; return conflict category |
| Notification delayed | Keep relationship state correct; notification may arrive later | Durable outbox/retry; no duplicate notification |

## 26.23 Notification Event Contract

- Emit a Friend Request Received event only after the trusted request transaction commits.
- Emit a Friend Request Accepted event only after the canonical friendship transition commits.
- Do not send a notification for the recipient's own accept/decline action to that same recipient.
- Notification delivery is asynchronous and idempotent; use a unique event key tied to the source transition.
- Payload contains only the minimum display text, event reference, and safe navigation target. Resolve sensitive profile details after authenticated navigation.
- Respect per-category notification settings, account restrictions, Block rules, and quiet/privacy preferences.
- Lock-screen preview defaults to privacy-safe wording; do not expose hidden friend lists, request details, or private relationship context.
- On tap, reauthorize and load the current state; stale notifications must not resurrect canceled requests.
- Failed delivery retries must not repeat user-visible notifications after successful delivery.

## 26.24 Data, Search, Realtime, and Performance Requirements

- Supabase Postgres is the authoritative source for requests, friendship, preferences, and private lists.
- Use indexed lookups for normalized account pairs, pending requests by recipient/sender, and stable pagination.
- Normalize and validate usernames/display-name search according to existing account rules; do not search private email/phone.
- Paginate all unbounded lists. Set a conservative server-enforced page-size ceiling based on measured performance; developers must document the chosen value.
- Avoid N+1 profile fetches; fetch only privacy-approved display fields in bounded batches.
- Cache only non-sensitive display data with explicit freshness and invalidation. Never treat cache as authorization.
- Revoke or invalidate affected relationship-derived access after unfriend/block/privacy changes.
- Realtime subscriptions must be scoped to the authenticated user's permitted events, cleaned up on sign-out/account switch, and reconciled after reconnect.
- Measure query latency, pagination consistency, event lag, and rate-limit behavior under realistic synthetic load before release.
- Do not expose raw database errors, internal IDs beyond required references, or private relationship counts.

## 26.25 QA and Security Test Matrix

Developers must attach test evidence for each category; a green UI-only test suite is insufficient.

**Lifecycle and concurrency**
- Send, accept, decline, cancel, unfriend, reciprocal request, repeated taps, retries after timeout, and concurrent terminal actions.
- Verify exactly one canonical friendship edge per normalized account pair.
- Verify pending requests never grant Friends-only access.

**Authorization and privacy**
- Test as owner, unrelated authenticated account, blocked account, undiscoverable account, moderator, and restricted admin role.
- Direct REST/RPC attempts must not bypass RLS or trusted operation checks.
- Verify hidden lists, hidden counts, private Block state, private email/phone, and suggestion reasons cannot be enumerated.
- Verify profile/content Friends-only authorization changes immediately after unfriend/block/privacy updates.

**Notifications and realtime**
- Duplicate event delivery, delayed delivery, reconnect, missed events, account switching, sign-out cleanup, stale notification taps, and preference changes.
- Ensure durable state is correct even when Realtime or push notification delivery is unavailable.

**Abuse and resilience**
- Request bursts, repeated decline/resend, search enumeration, suggestion scraping, malformed inputs, oversized inputs, expired sessions, and permission changes during a request.
- Verify server-side rate limits, generic errors, audit coverage, and safe recovery.

**UX and accessibility**
- Mobile Android viewport, tablet, desktop responsive states; keyboard-only navigation; screen reader labels; focus order; reduced motion; contrast; large touch targets.
- Loading, empty, no results, offline, stale cache, retry, conflict, and rate-limit states.
- Back navigation and list/search scroll restoration.

**Data integrity**
- Verify uniqueness constraints, foreign keys, account deletion/deactivation behavior, retention policy, audit minimization, and no orphaned pending requests or memberships.
- Verify Friend List deletion does not unfriend and does not change audience permissions.

## 26.26 Developer Deliverables and Release Gates

Before implementation:
1. Provide a Main Branch inventory of existing social tables, constraints, RLS policies, RPCs, Profile Connection Mode, Profile Lock, Follow, Block, and notifications.
2. Map each logical operation in Section 26.20 to an existing or proposed secure operation.
3. Provide a schema-difference report and smallest migration plan; do not apply migrations.
4. Provide screen-by-screen design references using the approved NEXTGEN Design System.
5. Provide a risk list covering privacy, authorization, concurrency, abuse, and compatibility.

During implementation:
1. Work only in the authorized development branch/environment.
2. Preserve approved layouts and all working systems; do not refactor unrelated modules.
3. Keep AI & Smart Messaging disabled.
4. Do not introduce a new theme system or duplicate privacy/block/follow systems.
5. Keep SQL migrations, application code, tests, and generated artifacts reviewable and separated.
6. Report evidence, changed files, test results, and unresolved risks after each phase.

Before Owner review:
- Submit screen recordings/screenshots for each required state.
- Submit API/RPC contract and schema/RLS diff.
- Submit automated test results and direct authorization test evidence.
- Submit performance measurements and known limitations.
- Demonstrate cross-system behavior with Profile, Feed audience, Search, Notifications, Follow, Block, and NEXTGEN Messages.
- Provide rollback plan and migration safety evidence.

Release gates:
- No critical/high privacy or authorization defect.
- All mandatory lifecycle, RLS, concurrency, abuse, and responsive tests pass.
- No duplicate relationship or notification behavior under retry/reconnect.
- Owner explicitly approves merge to Main, live Supabase changes, and production deployment as separate actions. This blueprint grants none of those permissions.

## 26.27 Blueprint Completion Status — Developer-Ready Specification

- Product architecture and relationship policy: defined in Sections 26.1–26.18.
- Screen-level UX inventory and interaction states: specified in Section 26.19.
- Logical backend/API operation contracts: specified in Section 26.20.
- Authorization/RLS intent matrix: specified in Section 26.21.
- State/error handling: specified in Section 26.22.
- Notification event contract: specified in Section 26.23.
- Data/search/realtime/performance requirements: specified in Section 26.24.
- QA/security test matrix: specified in Section 26.25.
- Developer deliverables and release gates: specified in Section 26.26.
- Exact visual measurements/assets and implementation-specific API names remain subject to the existing approved NEXTGEN Design System and Main Branch inventory; do not invent them.
- This is a developer-ready product/technical specification, not proof of implemented or tested software.
- No application code, SQL migration, test suite, Main Branch, live Supabase configuration/data, merge, or production deployment was changed or authorized by this blueprint update.


## 26.28 Code-Implementation Blueprint — Developer Must Follow

### 26.28.1 Purpose and authority
This is the implementation-planning layer for Section 26. It translates approved product requirements into code tasks without guessing product behavior. Sections 26.1–26.27 remain authoritative. If implementation conflicts with them, stop and report; do not silently reinterpret the product.

This document does not prescribe an unverified framework, file path, function name, SQL schema, package, or deployment command. Map the logical components below onto the actual repository after inspecting the authorized development branch and existing Main implementation. Record that mapping before editing.

### 26.28.2 Mandatory repository and system mapping
Before feature coding, produce a Friends Implementation Map in the development task/PR description containing:
1. Existing framework, routing, state/data-fetching conventions, component system, and test tooling.
2. Existing Profile action component and exact connection-mode, Follow, and Profile Lock implementation points.
3. Existing Friends routes/components, if any.
4. Existing Supabase tables, views, constraints, indexes, RLS policies, RPCs, Edge Functions, and generated types relevant to profiles, requests, follows, blocks, notifications, and privacy.
5. Existing notification outbox/delivery pattern and realtime subscription lifecycle.
6. Existing design tokens, shared components, and responsive navigation shell to reuse.
7. Exact files proposed for each task, with reasons.
8. Existing behavior that must remain unchanged and conflicts/gaps found.

Do not begin feature coding until this map and schema-difference report are ready. Do not create parallel relationship, privacy, notification, or Block systems where authoritative equivalents already exist.

### 26.28.3 Required implementation layers
Implement using repository conventions and keep responsibilities separated:

**A. Presentation layer**
- Friends Hub; Received and Sent requests; All Friends; authorized search; suggestions and optional Friend Lists only after privacy rules are ready.
- Profile connection-action states.
- Loading, empty, stale/offline, error, restricted, and success states.

**B. Application/use-case layer**
Logical use cases: SendRequest, AcceptRequest, DeclineRequest, CancelRequest, ListReceivedRequests, ListSentRequests, ListFriends, SearchDiscoverableAccounts, ListSuggestions, DismissSuggestion, Unfriend, ReadRelationshipState, UpdateConnectionPreferences, and optional ManagePrivateFriendList.
These are logical names, not mandatory exported symbol names. Map them to repository naming conventions.

**C. Data-access layer**
- Typed queries/mutations for canonical relationship state.
- Cursor-based list/search access.
- Authoritative refresh and realtime reconciliation.
- No direct UI table writes for operations requiring trusted atomic transitions.

**D. Trusted backend layer**
- Atomic request/friendship transitions.
- Actor derived from authenticated identity.
- Block, discoverability, request preference, account-state, and rate-limit enforcement.
- Idempotency and unique constraints.
- Notification outbox creation with the trusted transition where feasible.
- Minimal, privacy-safe response payloads.

**E. Shared policy layer**
- One canonical relationship-state resolver shared by Profile, Friends, Search, Suggestions, Feed audience checks, and notification routing.
- Reuse existing Follow, Block, Profile Lock, privacy, and Messages authorization.
- Client visibility helpers are presentation aids only; backend authorization is decisive.

### 26.28.4 Logical code contracts and expected behavior

For every use case document input/output types, authentication, authorization, idempotency, expected errors, loading behavior, and test coverage.

**SendRequest**
- Input: recipient account identifier and idempotency key. Server derives sender from authenticated session.
- Validate recipient eligibility without exposing hidden account or Block state.
- Reject self-request; enforce Block, discoverability, request preferences, account status, and rate limits.
- If already friends, return minimal current relationship state.
- If a pending incoming request exists from the target, return reciprocal-request state so the existing request can be accepted; do not create a second request.
- If the same outgoing request is pending, return it idempotently.
- Otherwise create exactly one pending request and its notification outbox event.
- Show Requested only after authoritative success, or use optimistic state with guaranteed rollback.

**AcceptRequest**
- Only the intended recipient may accept.
- In one atomic transaction, verify request is pending/valid, recheck Block and account policy, create or activate exactly one canonical friendship edge, and transition request to accepted.
- Duplicate retries return the same authoritative result.
- Create accepted notification event once.
- Friends-only authorization begins only after transaction commit.

**DeclineRequest / CancelRequest**
- Only recipient may decline; only original sender may cancel.
- Transition only a pending request; duplicate retries are harmless.
- Never create friendship or Friends-only access.
- Return generic safe results for stale/unavailable requests.

**Unfriend**
- Either endpoint may end an active friendship.
- Atomically deactivate canonical edge and invalidate relationship-derived access/cache.
- Do not create Block, delete conversation history, or silently alter Follow.
- Both clients reconcile from server state.

**List and Search**
- Enforce visibility and Block restrictions in trusted backend queries, not only client filtering.
- Use stable cursor pagination and bounded page sizes.
- Search only allowed display-name/username fields.
- Never return email/phone, hidden relationship counts, private list membership, or private Block state.

**Suggestions and Friend Lists**
- Keep behind feature/configuration gates until data source and privacy rules are verified.
- Suggestions never auto-send requests.
- Private Friend Lists do not grant content permissions.
- If policy cannot be met, do not ship the feature; report the blocker.

### 26.28.5 Canonical client state model
Render from one typed, authoritative relationship state. Conceptual states:
- none
- outgoing_pending
- incoming_pending
- friends
- following
- restricted_or_unavailable

Adapt enum names to repository conventions. Do not maintain contradictory independently mutable booleans such as isFriend, requestSent, and requestReceived. Derive actions from one resolved state plus connection mode and permission policy.

Resolution priority:
1. Unavailable/restricted account or Block policy: suppress prohibited actions and show generic safe state.
2. Active accepted friendship: Friends.
3. Incoming pending request: recipient actions.
4. Outgoing pending request: Requested/Cancel.
5. Follow state only in Follow mode and where no higher-priority state applies.
6. Otherwise Add Friend in Friend Requests mode or Follow in Follow mode.

Server remains authoritative. Realtime triggers refresh; it never directly grants access. On reconnect, app resume, account switch, or event gap, refetch authoritative state and clean up old subscriptions.

### 26.28.6 UI-to-backend wiring
For every control implement this full path:
User action → input validation → use-case call → authenticated backend operation → authorization/transaction → authoritative response → UI reconciliation → notification/realtime refresh.

Examples:
- Add Friend → SendRequest → Requested only after server confirmation.
- Accept → AcceptRequest → Friends only after atomic commit.
- Decline → DeclineRequest → remove from Received; no friendship.
- Cancel → CancelRequest → remove from Sent; no friendship.
- Unfriend → confirmation → Unfriend → both sides lose Friends state after refresh.
- Search → bounded query → server-filtered results → no unauthorized account disclosure.
- Dismiss suggestion → DismissSuggestion → only viewer's suggestion state changes.

Every action requires disabled/loading state, duplicate-submit prevention, success feedback, safe error mapping, retry behavior, and authoritative refresh. Never report success before backend confirmation.

### 26.28.7 Database and migration rules
- Treat current Main schema as unknown until inspected; do not assume table or column names from this blueprint.
- Reuse existing canonical friendship/follow/block/request structures when safe.
- Before any migration proposal, provide current-schema evidence, desired schema diff, backfill plan, lock/availability risk, rollback plan, RLS/grant impact, and compatibility plan.
- Use database constraints for canonical pair uniqueness and valid lifecycle where supported.
- Use transactions for multi-record changes; never rely on sequential client calls for atomicity.
- Add indexes for measured/query-supported access paths and document query shape.
- Enable RLS for exposed tables and test authenticated and unauthorized direct API access.
- Privileged functions need explicit grants, fixed search_path, minimal privileges, authenticated actor checks, and safe exceptions.
- Do not run live Supabase migrations or change production settings without explicit Owner approval.
- Never place service-role secrets in client code or logs.

### 26.28.8 Type safety, validation, and errors
- Reuse generated database types and the repository's established workflow.
- Define narrow input/output types; do not pass unrestricted database rows directly into UI.
- Validate user-controlled identifiers, strings, cursors, and preferences server-side.
- Normalize search consistently with existing account rules.
- Map failures to stable safe categories: unauthenticated, not_allowed, unavailable, conflict, rate_limited, offline, unexpected.
- Do not expose SQL errors, stack traces, private Block state, or whether a hidden account exists.
- Log correlation IDs and minimal event metadata only; do not log private list contents or sensitive profile data.

### 26.28.9 Coding order and Definition of Done

**Task 0 — Discovery (no feature edits)**
- Complete implementation map and schema-difference report.
- Done when every logical layer maps to repository locations and conflicts are documented.

**Task 1 — Canonical state and backend foundations**
- Confirm/implement canonical state resolver, constraints, trusted operations, and RLS.
- Done when direct API tests prove actor checks, uniqueness, privacy, and atomic transitions.

**Task 2 — Profile connection actions**
- Wire Add Friend / Requested / Friends and Follow mode using canonical state.
- Done when states reflect server truth and Profile Lock/Follow remain compatible.

**Task 3 — Request management**
- Implement Received/Sent, accept, decline, cancel, pagination, and notification outbox.
- Done when lifecycle/concurrency/retry tests pass without duplicate requests or notifications.

**Task 4 — Friends list and search**
- Implement privacy-filtered list/search and stable pagination.
- Done when direct API tests show no hidden account/list/count leakage.

**Task 5 — Privacy, Block, and integration**
- Reuse existing privacy and Block services; connect Feed audience and Messages authorization.
- Done when unfriend/block/settings changes revoke derived access and do not alter unrelated systems.

**Task 6 — Suggestions and private lists (gated)**
- Implement only after approved data source, privacy policy, and authorization tests are complete.
- Done when private graph signals do not leak and list membership grants no audience permissions.

**Task 7 — Hardening and evidence**
- Complete Sections 26.25–26.26, accessibility, performance, abuse controls, rollback evidence, and Owner review.
- Done only when release gates pass and no critical/high privacy/security defect remains.

A task is not complete merely because its screen renders. It is complete only when UI, use case, trusted backend, authorization, error states, tests, and evidence are complete.

### 26.28.10 Required developer handoff for every task/PR
Submit:
1. Requirement IDs: exact Section 26 references addressed.
2. Exact files changed and reason for each.
3. Behavior implemented and user-visible before/after.
4. Backend/data changes: operations, schema diff, RLS/grants, indexes, migration status.
5. Security review: actor checks, privacy, Block, IDOR/direct API results.
6. Tests: commands, pass/fail counts, logs/artifacts, untested cases.
7. Screenshots/recordings: loading, empty, populated, error, restricted, responsive states.
8. Risks/deviations; no silent scope changes.
9. Rollback/recovery plan.
10. Explicit statement whether Main merge, live Supabase mutation, or production deployment occurred; these require separate approval.

### 26.28.11 No-improvisation and change control
- Do not change approved scope, labels, navigation, visual design, permissions, privacy defaults, relationship semantics, or cross-system behavior without Owner approval.
- Do not add AI features, AI spam analysis, theme-store/theme-gallery work, contact syncing, or extra relationship modes.
- Do not copy another platform's exact UI, assets, branding, copy, or source code.
- Do not refactor unrelated modules or modify working features for convenience.
- If blocked, submit exact blocker/evidence, affected requirements, options, security/privacy impact, and recommended smallest change; wait for approval before changing product requirements.
- Developers may choose implementation details only when they preserve approved requirements and repository conventions; document material choices.

### 26.28.12 Status
- Code-implementation workflow, logical use-case contracts, state model, coding sequence, Definition of Done, and developer handoff evidence requirements are specified.
- Exact repository file mapping, concrete function names, schema mapping, and code implementation remain pending developer discovery of the actual repository.
- No application code, SQL, tests, Main Branch, live Supabase, merge, or production deployment was changed by this specification.

# 27. NEXTGEN Notification & Activity Center — Developer-Ready System Blueprint

**Status:** Product and technical architecture specification. This section extends, rather than replaces, notification rules already defined in Sections 23.9, 24.15, 26.11, and 26.23. Developers MUST read those sections together with this section. Reuse the repository's existing notification implementation where it satisfies these contracts; do not create a parallel notification table, service, preference system, or push pipeline without a documented schema-difference report and Owner approval.

## 27.1 Product purpose and scope

Build one centralized, reliable, privacy-preserving Notification Center for NEXTGEN. Feature modules emit approved domain events; the Notification system validates, deduplicates, routes, stores, delivers, and presents them consistently.

The Notification Center is not a replacement for source-module screens and is not a general activity-feed clone. It shows user-relevant events and actionable alerts. The originating module remains the source of truth for the underlying object and permission checks.

Initial supported categories, only where the corresponding module/event is implemented and approved:
- Social: incoming Friend Request, accepted Friend Request, approved follow events if enabled by product policy.
- Posts and content: reactions, comments, replies, direct shares, tag requests/approvals, and moderation/report status where the recipient is entitled to know.
- Messages: personal/group/channel message alerts, message requests, mentions, replies/reactions, subject to conversation/channel mute and privacy settings.
- Groups and community: invitations, membership decisions, role changes, and moderation events where authorized.
- Education and other modules: only explicit, module-approved reminders, assignment/exam notices, announcements, or status events. Do not invent event types or send marketing notifications by default.
- Account and security: important sign-in/device/security alerts and account/recovery status where supported by the account system.

Out of scope unless separately approved: AI-generated notification text, AI grouping or prioritization, AI spam analysis, behavioral profiling, contact-based notifications, promotional campaigns by default, and a separate public activity feed.

## 27.2 Product surfaces and navigation

1. Global Notification Bell in the shared app header, with an unread badge. Badge is a privacy-safe unread count, capped visually (for example, 99+) and fetched from the authenticated user's authorized aggregate only.
2. Dedicated Notification Center page/screen, reachable from the bell and the app's approved navigation. Do not add another top-level navigation item if the current shared navigation already provides the bell entry.
3. Notification Center sections: All, Unread, and category filters. Use date grouping (Today, Yesterday, Earlier) with stable chronological ordering.
4. Each row: event-specific icon from NEXTGEN's own icon set, concise safe title/body, actor identity only when authorized, timestamp, unread indicator, and optional safe action affordance.
5. Row tap opens the canonical source destination. The destination reloads current source data and independently reauthorizes access; a notification is never an access token.
6. Row overflow actions: Mark Read/Unread, and Delete/Dismiss only if supported by the product's retention policy. Do not expose destructive actions that the backend cannot enforce.
7. Page actions: Mark All Read, filter, pagination/infinite loading, and Settings shortcut.
8. States: initial loading, populated, empty, no filter results, offline/stale, pagination loading, retryable error, restricted/stale destination, and signed-out/session-expired.
9. Android Back and browser navigation return to the previous screen and preserve sensible scroll/filter state. Support keyboard navigation, screen readers, reduced motion, and large touch targets.
10. Desktop may use a popover preview plus the same full Notification Center page; do not fork notification semantics by device.

## 27.3 Canonical event and delivery lifecycle

Use a server-authoritative lifecycle:
1. A source module performs an authenticated, authorized domain transition.
2. The domain transaction commits its source-of-truth change and creates an outbox event atomically where feasible.
3. A trusted worker consumes the durable outbox, validates the event schema and recipient eligibility, and applies preferences, mute, Block, account, and privacy policies.
4. The worker creates one in-app notification per eligible recipient and records delivery attempts for supported channels.
5. Push delivery is a best-effort wake-up/alert channel; the in-app notification record remains the durable user-visible history.
6. Client receives a minimal Realtime invalidation/wakeup, then fetches authorized notification rows and unread count from the backend.
7. On tap, backend/source module reauthorizes the target and returns the current permitted destination state.
8. Retries are idempotent. Replaying an event cannot create another notification or duplicate push after the channel delivery has been accepted.

Realtime is not the durable queue and must never be the only delivery mechanism. If push, Realtime, or the client is offline, the in-app record remains available on next authenticated fetch.

## 27.4 Logical data model (not migration SQL)

First inventory existing schema and reuse compatible objects. The logical concepts are:
- Notification event/outbox: event ID, event type/version, source module, source object reference, actor reference where permitted, recipient reference, created time, minimal non-sensitive payload, idempotency key, processing state, and expiry/retention metadata.
- In-app notification: notification ID, recipient ID, event reference, safe display fields or safe rendering key, canonical destination descriptor, created time, read time, dismissed/deleted state if supported, and category.
- Per-recipient delivery state: in-app creation state and independent push/channel attempt status, attempt count, next retry time, accepted timestamp, and provider response category without secrets.
- User notification preferences: category-level in-app and push choices, per-conversation/group/channel mute state where owned by that module, quiet-hours configuration if enabled, and preview privacy setting.
- Device push registration: authenticated user/device association, platform, provider token encrypted or otherwise protected at rest, last-seen time, revocation state, and token rotation metadata. Never expose provider tokens to clients or logs.
- Optional aggregation bucket: deterministic grouping key, category, recipient, time window, and member event references, only for explicitly approved high-volume categories.

Do not duplicate canonical source data (post text, message body, private profile details, group membership lists) into notification payloads. Prefer minimal event references and safe rendering keys. Do not store secrets, authentication tokens, message bodies, media URLs, or encryption keys in notifications.

## 27.5 Event contract and idempotency

Every source module must publish a versioned, typed event contract with:
- stable event type and schema version;
- immutable event ID and unique idempotency key;
- source module and source object identifier;
- authenticated actor identity established by the trusted backend;
- intended recipient identity/recipient derivation performed server-side;
- event timestamp and correlation ID;
- minimal safe metadata;
- explicit destination type/reference, not an arbitrary client-provided URL.

Use a unique constraint or equivalent atomic deduplication on the event/recipient identity. A single source event addressed to multiple recipients must have a distinct delivery record per recipient while preserving one source event. Retries, worker restarts, client reconnects, and provider callbacks must be safe to replay.

Do not trust client-supplied actor IDs, recipient IDs, category, notification text, destination URLs, or authorization claims. The source module or trusted backend derives them from the committed domain transition.

## 27.6 Notification policy and preferences

- Separate in-app history from external delivery preferences: turning push off must not silently delete in-app history.
- Provide category-level controls for in-app and push where meaningful; explain when a security-critical alert cannot be disabled.
- Respect source-level mute settings for chats, groups, and channels. A muted source must not be re-enabled by a global category toggle.
- Support privacy-safe lock-screen previews: default to generic content such as “You have a new notification” or safe event wording; allow more detail only through an explicit user setting and only when source privacy permits it.
- Quiet hours/time zone may be offered as a user preference. Urgent security alerts follow a separately documented policy and must not be silently suppressed if they require user action.
- Respect Block, account restrictions, recipient eligibility, source visibility, audience rules, and moderation confidentiality at event creation and again at delivery/open time.
- Never notify a user about their own action unless a separately approved functional requirement exists.
- Do not reveal hidden accounts, hidden friend relationships, private group membership, excluded audiences, or blocked-party state through notification existence, count, preview, actor label, or destination.
- Preference changes apply to future deliveries; already-created in-app records remain subject to current authorization and retention rules.
- Do not send marketing/promotional notifications unless a separate explicit opt-in and campaign policy is approved.

## 27.7 Delivery channels and reliability

- In-app: durable, paginated, authenticated notification history in Supabase-backed storage.
- Realtime: minimal “new/changed notification” wake-up or invalidation; fetch actual rows through authorized queries.
- Push: platform push provider integration through trusted server-side code only. Push payloads contain minimal opaque notification reference and generic text by default.
- Email/SMS: not part of the initial notification channel unless a separate product decision and provider/security specification is approved.
- Use bounded retries with exponential backoff and jitter for transient errors; classify permanent invalid-token/permission errors and revoke stale device registrations.
- A provider acceptance is not proof that a person viewed the notification. Track states accurately: queued, attempted, provider accepted, failed/retryable, failed/permanent. Do not claim “read” based on push delivery.
- On device reconnect or app launch, reconcile unread count and fetch missed notifications from the durable store.
- Use pagination with stable cursor ordering (created_at plus unique ID); avoid offset pagination for large histories.
- Do not rely on local-only state or localStorage as the source of truth.

## 27.8 Grouping, ordering, and unread behavior

- Default order is newest first using server timestamps and a stable unique tie-breaker.
- Group high-volume reactions only when the events are semantically compatible, recipient is the same, target remains visible, and the group does not conceal a distinct actionable event.
- Never group away Friend Requests, direct mentions, security alerts, tag approvals, moderation decisions, or other events requiring an individual decision.
- Aggregation must be deterministic and idempotent. Define whether a newly arriving event updates an existing group or creates a new group; maintain a stable group identity and unread behavior.
- Mark Read applies to the selected notification/group; Mark All Read is an authenticated, recipient-scoped operation with clear confirmation/undo behavior if supported.
- Opening a notification may mark it read only after a successful authorized navigation or an explicit read action; define consistent behavior across mobile and desktop.
- Unread badge count is derived from authorized, non-dismissed unread records, not from untrusted client counters.

## 27.9 Deep links and authorization

- Store a typed destination descriptor (module, destination kind, source object ID, optional safe subresource ID). Do not store arbitrary redirect URLs.
- Resolve destination through the app's canonical router.
- On every open, re-check authentication, current source-object existence, audience/privacy, membership, Block, moderation restrictions, and account status.
- If access was revoked or the source object was deleted, show a safe “This content is no longer available” state without disclosing why or revealing hidden content.
- Notification title, preview, actor identity, avatar, count, and push payload must not bypass the source module's privacy rules.
- Never treat possession of a notification ID or deep link as authorization (prevent IDOR).
- Preserve origin navigation and back-stack behavior.

## 27.10 Security, privacy, and abuse controls

- Supabase Postgres is the durable source of truth for in-app notifications and user preferences, subject to existing schema reconciliation.
- RLS must scope notification reads, updates, and deletion to the authenticated recipient; clients cannot insert trusted domain events or choose recipients.
- Event creation and recipient selection occur through trusted domain operations/worker paths with minimal grants and authenticated actor validation.
- Protect push tokens and provider credentials; keep provider secrets server-side.
- Rate-limit event-producing actions at their source modules; do not use AI-based spam analysis.
- Validate event type/version, payload size, destination type, and recipient eligibility server-side.
- Prevent cross-account leakage on shared devices, account switching, sign-out, stale caches, and notification taps.
- Clear user-scoped in-memory/cache state on sign-out/account switch; never display the previous account's notifications during loading.
- Log correlation IDs, event IDs, outcome categories, and timing only. Do not log private notification text, message bodies, tokens, hidden relationship details, or sensitive payloads.
- Define retention and deletion rules for in-app notification history and outbox separately. Deleting a notification must not delete the underlying post/message/friendship. Source-object deletion or access revocation must make the destination unavailable immediately even if a notification row remains.
- Moderation/report notifications must not disclose reporter identity or confidential investigation details unless policy explicitly authorizes it.

## 27.11 Error and edge-case behavior

- Duplicate event: return/reconcile the existing notification; do not create another.
- Delayed event: preserve source-state correctness; show notification when safely processed, with original event time.
- Missing/deleted source: retain only a safe unavailable state or remove according to retention policy; never expose cached private content.
- Block or privacy change after event creation: suppress pending delivery where required and deny destination access on open.
- Invalid push token: mark registration invalid and stop repeated retries; in-app notification remains.
- Offline client: retain durable server-side record; reconcile on reconnect.
- Worker outage: outbox remains pending and resumes safely.
- Expired session: require re-authentication; do not show private cached notifications.
- Account switch: discard previous recipient's notification state before loading the new account.
- Permission denied: show a generic unavailable message; do not disclose hidden object or Block state.
- Partial channel failure: report channel-specific state; do not roll back the committed source action or duplicate in-app history.

## 27.12 Developer implementation sequence

Task 0 — Discovery, no feature edits:
- Inventory current notification tables/views, RPCs, RLS, triggers, Edge Functions/workers, Realtime subscriptions, push provider integration, device-token handling, preferences, routes, and UI.
- Map Sections 23.9, 24.15, 26.11, 26.23, and 27 to actual repository files and schema.
- Produce a reuse/gap report. No parallel notification infrastructure.

Task 1 — Contracts and policy:
- Define versioned event types, source ownership, recipient derivation, destination descriptors, preference semantics, retention, and dedupe keys.
- Confirm which categories are actually enabled in the current release.

Task 2 — Durable event pipeline:
- Implement/reuse transactional outbox, trusted worker, idempotent per-recipient creation, bounded retries, and observability.

Task 3 — In-app Notification Center:
- Implement bell/unread count, All/Unread/category filters, date grouping, stable pagination, row actions, loading/empty/error/offline states, and read operations.

Task 4 — Preferences and mute integration:
- Implement category settings, privacy-safe previews, quiet hours if approved, and source-level mute integration without conflicting controls.

Task 5 — Realtime and push:
- Implement minimal Realtime invalidation, secure device registration, push delivery, token rotation/revocation, and reconnect reconciliation.

Task 6 — Deep-link and cross-module integration:
- Connect Friends, Posts, Messages, Groups/Community, Education, and Account/Security only for approved event types; reuse each module's canonical authorization.

Task 7 — Hardening and evidence:
- Complete privacy, RLS/direct API, dedupe/concurrency, retry/outage, account-switch, accessibility, responsive, performance, retention, and provider-failure tests.

## 27.13 Acceptance and security test matrix

Use synthetic accounts A, B, and C plus multiple devices. At minimum verify:
1. A valid source event creates exactly one in-app notification for each eligible recipient.
2. Replaying the same event, retrying a worker, or reconnecting Realtime never creates duplicates.
3. A user's own action does not notify that same user.
4. Push disabled still leaves authorized in-app history; in-app/push preferences behave independently.
5. Source mute, Block, account restrictions, and privacy settings are enforced.
6. Hidden/private content does not leak through title, body, avatar, count, preview, push payload, Realtime payload, search, or deep link.
7. Changing privacy or blocking after event creation prevents unauthorized delivery/open.
8. Deleted/restricted source objects show safe unavailable state and never render stale cached content.
9. Mark Read, Mark Unread, Mark All Read, filters, grouping, and pagination remain correct under concurrent updates.
10. Offline client, worker outage, provider outage, invalid token, retry, and reconnect recover without loss or duplicate user-visible notifications.
11. Account switch and sign-out never expose the prior account's notification data.
12. Direct API attempts to read/update/delete another user's notifications or register tokens for another account are denied.
13. Push provider acceptance is never misreported as user read/view.
14. Moderation/report notices preserve confidentiality.
15. Keyboard, screen reader, reduced motion, mobile, tablet, and desktop behaviors meet accessibility and responsive requirements.

## 27.14 Definition of Done and developer handoff

A notification feature is complete only when:
- source event and recipient derivation are documented;
- event schema/version and idempotency are enforced;
- durable in-app record, worker, retry, and channel states work;
- preferences, mute, Block, privacy, and current authorization are enforced server-side;
- UI includes all required states and canonical deep-link routing;
- RLS/direct API, dedupe, outage/retry, privacy, accessibility, and responsive tests pass;
- evidence includes exact changed files, schema diff, RLS/grants, test commands/results, screenshots, logs/artifacts, risks, and rollback plan.

Developer must not silently alter event scope, notification wording, visual design, navigation, privacy defaults, retention, or channel behavior. Submit proposed deviations with evidence and wait for Owner approval.

## 27.15 Explicit status

- Global Notification Center product architecture, logical contracts, lifecycle, privacy/security policy, UI states, delivery model, developer sequence, and acceptance criteria are specified in this section.
- Existing repository implementation and schema have not been inventoried or verified by this architecture update.
- Concrete table/function/file mapping, provider configuration, implementation, tests, Main merge, live Supabase changes, and production deployment remain pending.
- No application code, SQL migration, test, Main Branch, live Supabase, merge, or production deployment was changed by this blueprint update.

## 27.16 Owner direction — familiar social-network notification experience

The Notification Center should feel immediately understandable to users familiar with mainstream social networks, including Facebook's broad interaction patterns, while remaining an original NEXTGEN product. This is a product-usability reference only, not permission to reproduce another service's protected expression.

Originality requirements:
- Use the product name **NEXTGEN Notifications** in product documentation and NEXTGEN's own visual identity.
- Create original screen composition, spacing, typography, color tokens, iconography, illustrations, microcopy, motion, and interaction details under the approved NEXTGEN Design System.
- Do not copy Facebook's exact notification screen, visual hierarchy, icon treatments, text, branded assets, source code, or distinctive trade dress.
- Common functional concepts (notification list, unread indicator, friend request, reaction, comment, mention, group invitation, date grouping, and notification preferences) may be implemented in an original way.
- Do not imply affiliation with or endorsement by another platform.

## 27.17 Notification Center information architecture and row behavior

Primary screen title: **Notifications**. The global bell opens the Notification Center. Keep the page focused on notifications; do not mix in a general social activity feed.

Screen structure:
1. Header: title “Notifications”; unread indicator/count; settings shortcut. A contextual “Mark all as read” action is available without crowding the header.
2. Filter row: All, Unread, and category filters. On narrow screens, category filters may scroll horizontally only if touch-accessible and visually clear; the page itself must not require horizontal scrolling.
3. Optional time grouping: New, Today, Earlier, using the user's local display time while preserving server timestamps and stable ordering.
4. Notification rows: original NEXTGEN icon/avatar composition, concise event-specific text, relative time, unread visual marker, and optional request/action controls.
5. Older items load by stable cursor pagination. Do not load the entire notification history at once.
6. Empty state explains that new activity will appear here; it must not pressure users or fabricate sample events.
7. Loading, offline, stale, retry, no-filter-results, restricted destination, and session-expired states are explicitly designed.

Row anatomy:
- Actor avatar or an original category icon when there is no individual actor.
- One concise sentence with the actor and action, e.g. “Rafi sent you a friend request” or “Mina commented on your post.”
- Object context only when currently authorized, such as a safe post thumbnail or group name. Never show private message text or hidden content in the row by default.
- Timestamp and unread indicator.
- For actionable events (friend request, invitation, tag approval), show clear inline actions only if the action can be securely performed and its current state is still pending.
- Tapping the non-action area opens the canonical destination. Inline action buttons must not also trigger row navigation.
- Read/unread state must be visually clear without relying on color alone.
- A row's appearance and icon must be original NEXTGEN design components, not copied from another platform.

## 27.18 Event catalog — what each notification means and where it opens

Every event below is conditional on its source module being implemented, approved, and authorized. Use concise, human-readable, localized copy. Do not emit notifications for events that the recipient is not entitled to know.

### A. Friends and connections
- Friend Request Received: “{name} sent you a friend request.” Open the specific request in Received Requests; inline Accept and Delete/Decline controls may appear.
- Friend Request Accepted: “{name} accepted your friend request.” Open the actor's canonical profile or Friends destination.
- Follow: only if the product's Follow notification policy explicitly enables it; open the canonical profile.
- Friend invitation/reminder: out of scope by default; no unsolicited reminders or contact harvesting.

### B. Posts and content
- Post Reaction: “{name} reacted to your post.” Open the post if it remains visible to the recipient.
- Multiple Reactions: aggregate compatible high-volume events into an original summary such as “{name} and {count} others reacted to your post.” Do not group comments or actionable events into this summary.
- Comment: “{name} commented on your post.” Open the relevant comment.
- Reply: “{name} replied to your comment.” Open the comment thread at the reply.
- Mention: “{name} mentioned you in a post/comment.” Open the authorized source and relevant context.
- Direct Share: notify only recipients of a supported direct share, or the original author when a separately approved product event requires it. Do not notify the source author merely because someone copied a link.
- Tag Request: “{name} wants to tag you.” Open Tag Review; show Approve/Reject only while the request remains pending.
- Tag Approved/Rejected: notify the requester only where the tagging policy permits; open the source post/profile context if still authorized.
- Saved post: no notification to the post author merely because another user saved their post.
- Profile visit: no notification by default.

### C. Messages
- New Personal Message: generic safe text such as “New message from {name}.” Never include message body in push or lock-screen preview by default.
- Group Message: “New activity in {group}” or “New message in a group.” Respect group mute and membership privacy; avoid revealing hidden group names.
- Channel Post: “New post in {channel}” only when channel notification preferences allow it.
- Message Request: “{name} sent you a message request.” Open Requests, not the private chat directly, until accepted.
- Mention/Reply/Reaction: event-specific alert when supported and not muted; do not expose private message content in previews.
- Message sent/read/delivered by the recipient: do not create noisy notifications for ordinary delivery receipts.

### D. Groups and community
- Group Invitation: open invitation details with Accept/Decline while pending.
- Join Request Decision: notify the requester of acceptance/decline according to group policy.
- Membership or Role Change: notify the affected member when the change affects their access or responsibilities.
- Group Event/Announcement: only explicit, opt-in or policy-approved announcements; respect mute and frequency controls.
- Moderator Action: notify only the affected user and only with the information allowed by the moderation/appeal policy. Never reveal reporter identity or confidential investigation details.

### E. Education and other approved modules
- Assignment, exam, class, course, or announcement reminders may be added only when the Education module defines the event, recipient, schedule, opt-in/preferences, and destination.
- No notification should be invented from a planned but unimplemented Education feature.
- Account/security alerts are a separate high-importance category, with minimal sensitive detail and a secure account-settings destination.

## 27.19 Category filters and settings labels

Recommended category filters:
- All
- Unread
- Friends
- Posts
- Messages
- Groups
- Education (only when active)
- Account & Security

A category appears only if its module/category is enabled for the current release or useful as a stable preference setting. Empty categories must not clutter the primary filter row.

Settings:
- In-app notifications by category.
- Push notifications by category.
- Message/group/channel mute controls remain owned by Messages and are reflected here; avoid contradictory duplicate controls.
- Lock-screen preview: Hide details (default) / Show safe details, subject to source privacy.
- Quiet hours if implemented and approved.
- Device notification permission status with clear OS-settings guidance.
- Do not provide a global “turn off all security alerts” control for essential account-security events.

## 27.20 Interaction rules and safeguards

- Friend Request rows expose inline actions only while the request is pending. After Accept/Decline, update the row from authoritative server state; repeated taps are idempotent.
- Tag and group invitation actions follow the same pending-state rule.
- Reaction/comment/reply rows navigate to the source; they do not perform source actions directly.
- Mark Read/Unread changes only the recipient's notification state; it never changes the underlying post, message, friendship, membership, or source object.
- Dismiss/Delete removes or hides only the notification record according to retention policy; it never deletes the source content.
- Mark All Read is scoped to the authenticated user and should provide clear completion feedback.
- Tapping a notification must reauthorize the source at that moment. If access has changed, show a neutral unavailable state.
- No automatic follow, friend request, group join, message acceptance, or content reaction occurs merely by opening a notification.
- No surprise sounds, excessive animation, or aggressive badges. Respect system accessibility and reduced-motion settings.

## 27.21 Release acceptance for the social-style experience

The release is accepted only when:
1. The Notification Center is recognizable and easy to understand, but uses original NEXTGEN design and assets.
2. Every enabled event category has exact trigger, recipient, copy key, row action, destination, preference, privacy rule, and test.
3. Actionable notifications show only current pending actions and cannot be double-applied.
4. All row destinations reauthorize source content and membership.
5. No hidden post, private message, private group, blocked relationship, reporter identity, or confidential moderation information leaks through rows, counts, avatars, thumbnails, push, or Realtime.
6. Unread count, grouping, pagination, Mark Read/Unread, and Mark All Read remain correct under concurrent events and retries.
7. Push-off, mute, quiet hours, lock-screen privacy, OS permission denial, and account switching behave as specified.
8. UI review confirms no copied third-party logos, assets, exact screen composition, proprietary copy, or distinctive branded iconography.
9. All enabled event types pass the developer's RLS, API, retry, accessibility, responsive, and deep-link acceptance tests.

## 27.22 Status of Owner's latest direction

- Owner's direction for a familiar mainstream social-network notification experience, implemented with original NEXTGEN identity and no copying of protected expression, is recorded.
- The event-by-event catalog, row anatomy, filters, settings, inline-action rules, and release acceptance criteria are specified.
- Existing application UI, event producers, notification schema, push provider, and repository implementation have not been inspected or changed by this architecture addition.
- This section does not authorize Main merge, production deployment, or live Supabase changes.

## 27.23 Canonical page and route inventory — Owner direction

**Initial module scope: exactly 5 dedicated logical pages.** Notification detail is not a separate generic page; a notification opens the canonical destination owned by its source module. Dialogs, filter chips, popovers, and OS settings are not additional NEXTGEN pages.

| ID | Page | Route concept | Purpose |
|---|---|---|---|
| N01 | Notifications Center | /notifications | One inbox: All, Unread, categories, date groups, pagination, row actions |
| N02 | Notification Preferences | /notifications/settings | In-app/push category controls, privacy previews, quiet hours if enabled |
| N03 | Notification Devices | /notifications/devices | Manage own push-enabled device registrations and revoke a device |
| N04 | Muted Sources | /notifications/muted | Unified view of own muted conversations/groups/channels; unmute |
| N05 | Notification Help & Status | /notifications/help | Explain delivery, unread state, OS permission and safe troubleshooting |

The global bell opens N01. N01 settings opens N02. N02 links to N03, N04, N05. If an existing canonical app Settings or Devices/Sessions page already owns the same task, integrate/reuse it rather than creating a duplicate. Document any reduced page count and exact route mapping before coding. Never create a second inbox or one page per notification category.

## 27.24 Notification tap → exact destination routing

| Notification | Destination on row tap | Inline action |
|---|---|---|
| Friend Request Received | Friends → Received Requests, focused on request | Accept / Decline only while pending |
| Friend Request Accepted | Actor's canonical Profile or Friends list | None |
| Follow event (if enabled) | Actor's canonical Profile | None |
| Post Reaction / Reaction summary | Canonical Post detail, relevant context | None |
| Comment | Canonical Post detail, focused on comment | None |
| Reply | Canonical Post detail, focused on reply thread | None |
| Mention | Canonical Post/Comment/Story and mention context | None |
| Direct Share | Shared Post detail if authorized | None |
| Tag Request | Tag Review for pending request | Approve / Reject while pending |
| Tag Approved/Rejected | Canonical Post/Profile context if visible | None |
| Personal Message | Existing Personal Chat | None; message request goes to Requests |
| Group Message | Existing Group Chat | None |
| Channel Post | Existing Channel View | None |
| Message Request | Messages → Requests, focused on request | Accept/Delete in request workflow |
| Group Invitation | Existing Group Invitation/Details | Accept/Decline while pending |
| Join Request Decision | Existing Group/Community destination | None |
| Group Role/Membership Change | Existing Group/Community destination | None |
| Education event | Existing Course/Class/Exam/Assignment destination defined by Education | Only source-approved action |
| Account/Security alert | Existing Account → Security/Devices destination | Only account-approved action |
| Moderation/Report status | Existing Report Status/Appeal destination, if entitled | None unless approved appeal flow |

A notification is never an access token. Every destination reauthorizes current access. If the source is deleted or access is revoked, show a neutral unavailable state; never display cached private content. Inline action and row navigation are mutually exclusive.

## 27.25 Dedicated page behavior

### N01 — Notifications Center
One inbox opened from the global bell. Default All; filters All, Unread, Friends, Posts, Messages, Groups, Education (only if enabled), Account & Security. Group by New/Today/Earlier, newest first, stable cursor pagination. Mark All Read, row Mark Read/Unread, and Dismiss only if supported by retention policy. Include loading, empty, no-results, offline, error, stale-destination and session-expired states. Back preserves useful filter and scroll state.

### N02 — Notification Preferences
Separate in-app and push controls by category; preview privacy defaults to Hide Details; quiet hours only if enabled and timezone-aware. Source mutes may override global delivery. Essential security alerts follow account policy and cannot be silently disabled. Persist via authorized backend/Supabase operations.

### N03 — Notification Devices
Show only the signed-in user's own registered push devices, safe device label/platform and last-active time. Never show push tokens. Allow revoking a device with confirmation. Reuse canonical Account → Devices/Sessions if it already owns device management; do not duplicate device registry UI.

### N04 — Muted Sources
Show only sources this user muted and can still access: conversations, groups, channels, and approved source types. Allow unmute. Reuse Messages/Groups canonical mute state; no second mute database and no visibility into another user's mute state.

### N05 — Notification Help & Status
Explain in-app versus push, unread count, mute, quiet hours, and preview privacy. Show OS permission state only when the platform exposes it; provide safe OS-settings guidance. Never expose tokens, secrets, or private payloads.

## 27.26 Navigation and page-count acceptance criteria
1. Exactly one notification inbox (N01).
2. Five dedicated logical pages N01–N05, subject to reuse of existing canonical Settings/Devices destinations; document any consolidation before coding.
3. No generic notification-detail page and no page per category.
4. Every enabled event maps to an existing canonical source route with a safe object/context reference.
5. Back returns to the previous location and preserves list state.
6. Inline actions do not trigger row navigation and are idempotent.
7. No duplicate preferences, device, mute, or account-security systems.
8. All routes authenticate and reauthorize; stale/unauthorized targets show a neutral unavailable state.
9. Developer handoff must record actual repository route, owning module, parameters, authorization, entry point, and Back behavior.
10. Illustrative route concepts must map to existing canonical routes where available; do not create parallel routes just to match names.

## 25.18 Owner correction — Calling is a feature inside NEXTGEN Messages, never a standalone module

This section is the authoritative correction and supersedes any wording in Sections 24.18 and 25.16 that could be interpreted as making Calling a separate NEXTGEN system, standalone module, or separate next project.

- Product ownership: Voice and Video Calling belong entirely to **NEXTGEN Messages**.
- Navigation: no standalone Calling module, no separate global Calls bottom-navigation destination, and no separate top-level Calling system.
- Entry point: the user opens NEXTGEN Messages, selects a person's existing Personal Chat, and starts an audio or video call using the call controls in that chat's header/action area.
- Incoming call: an incoming call is presented as a Messages-owned incoming-call experience, associated with the caller's conversation/profile identity. Accept/Decline returns to or opens the relevant Personal Chat context.
- In-call UI: audio/video controls and call state are part of the Messages experience; they do not create a separate product module.
- Call history: accessible from within Messages (for example, a Calls/Recent Calls view or filter within Messages), not as a separate global app module. The exact in-Messages placement must follow the approved Messages navigation hierarchy.
- Identity and authorization: calls target an existing eligible NEXTGEN account/conversation identity; enforce Block, account state, call privacy preferences, and recipient availability before ringing.
- Release sequencing: one-to-one audio/video calling may be developed as a later Messages capability after core messaging is stable. This sequencing does not change its ownership: it remains inside Messages.
- Group calling is not included by this correction; it requires a separate explicit scope decision.
- Do not add call buttons to unrelated pages or expose a standalone Calls page in the app's global navigation.
- Developers must map call controls, incoming-call routing, call history, permissions, and in-call states to the existing Messages route hierarchy before implementation. Do not invent a parallel module or navigation tree.
- This is an architecture placement decision only. It does not authorize implementation, code/SQL changes, Main merge, live Supabase changes, or production deployment.

**Status:** Calling's correct product home is NEXTGEN Messages. No separate Calling architecture project is required; any future detailed call-flow specification must be a subsection of the Messages Blueprint.

## 25.19 Calling screen controls and in-call interaction — Owner direction

Calling remains a feature inside NEXTGEN Messages (Section 25.18). The following is the canonical first-release control specification for one-to-one audio and video calls.

### 25.19.1 Outgoing call and connection states
- Entry: tap Audio Call or Video Call from the header/action area of an eligible Personal Chat.
- Before ringing: validate signed-in account, recipient eligibility, Block state, call privacy, permissions needed for the selected mode, and recipient availability.
- Show an outgoing call screen with recipient avatar, display name, selected call type, and clear state text: Calling… / Ringing… / Connecting….
- Available action while waiting: End Call.
- If recipient declines, is unavailable, blocks calls, or the connection fails, show a neutral and accurate result with a Return to Chat action; do not imply the call connected.
- On answer, transition to the in-call screen and start duration only when the call is actually connected.

### 25.19.2 Audio call — in-call controls
Primary controls, always visibly labeled or accessibly named:
1. **Mute / Unmute microphone** — toggles this user's outgoing microphone audio; show a clear active-muted state.
2. **Speaker / Audio Output** — choose speakerphone or available earpiece/Bluetooth route where supported by the OS; do not promise unsupported routes.
3. **End Call** — ends the current call; visually distinct and requires no extra confirmation during an active call.
4. **More / Device options** (only when needed) — exposes supported audio route or relevant device controls; do not hide essential controls behind it.
5. **Minimize / Return to Chat** — if supported, keeps the call active in a compact in-app call surface while navigating within NEXTGEN Messages; it must never silently end the call.

### 25.19.3 Video call — in-call controls
Includes the applicable audio controls plus:
1. **Camera On / Off** — toggles local camera transmission; show a camera-off placeholder.
2. **Switch Camera** — front/rear camera switch where supported.
3. **Video Layout / Expand** — switch between focused participant view and supported layout; do not introduce unnecessary layout choices for a two-person call.
4. **Minimize / Return to Chat** — maintain the active call while navigating within Messages if platform capability allows.
5. **End Call** — always accessible and visually distinct.

Video calls must show the remote participant as the main view and the local preview as a smaller movable or fixed preview where supported. When camera permission is denied or unavailable, offer audio-only continuation where technically possible; do not repeatedly prompt or block the user.

### 25.19.4 Incoming call screen
- Show caller identity (avatar and display name), and whether it is an audio or video call.
- Actions: **Accept** and **Decline**. Use clear, separate controls.
- Do not auto-answer. Do not expose private message content on the lock screen; respect notification preview privacy.
- If the app is backgrounded, use the platform-supported incoming-call notification/full-screen experience only where allowed by OS policy and user permission.
- If the call expires or caller cancels, close the incoming prompt and show an accurate missed/cancelled state.

### 25.19.5 Call completion and history
- End screen or compact result: call type, connected duration if connected, and outcome (completed, missed, declined, cancelled, failed).
- Provide Return to Chat. A Call Again shortcut may be offered only if the recipient remains eligible and call privacy permits.
- Call history belongs inside NEXTGEN Messages, associated with the relevant conversation; it is not a standalone global app module.
- Missed-call indicators must not reveal private details to unauthorized users.

### 25.19.6 State, accessibility, and safety rules
- Distinguish microphone muted from call ended; distinguish camera off from video disconnected.
- Handle permission denied, OS permission revoked mid-call, network weak/reconnecting, recipient unavailable, device route unavailable, app backgrounding, and session expiry with clear status.
- Network recovery must not create duplicate calls or leave phantom ringing sessions; use server-authoritative call/session IDs and idempotent state transitions.
- Provide accessible labels, screen-reader state announcements, sufficient touch targets, and clear visual states; never rely on color alone.
- Do not display controls that are unsupported on the current device/platform.
- Block, privacy, account restrictions, and recipient call preferences must be checked server-side before establishing/ringing a call.
- No call recording, AI transcription, AI summaries, or AI processing is included in this scope unless separately approved by the Owner.
- This is a product/UX control specification, not a claim that calling is implemented or available.

### 25.19.7 Required developer screen inventory
The Messages Calling feature must cover these states within the Messages route hierarchy:
- Outgoing call / ringing
- Incoming call
- Active audio call
- Active video call
- Reconnecting / weak network
- Permission unavailable / denied
- Missed / declined / cancelled / failed
- Call completed
These are states/screens within the Messages Calling flow, not separate top-level modules or global navigation pages.


---

## NEXTGEN EDUCATION — COMPLETE PAGE & NAVIGATION BLUEPRINT

**Status:** Product/UX architecture specification for developer handoff. This section defines intended architecture, not proof of implementation. Every page below is a distinct dedicated route/page unless explicitly described as a reusable shared component. Developers must not collapse separate systems into tabs/anchors on one page, invent additional modules, or silently change navigation. Material changes require Owner approval.

**Scope and navigation boundary**
- Entry: More Menu → Education → E00 Education Home.
- Education contains nine systems: Learning Center, Courses, Classes, Study Materials, Video Learning, YouTube Classes, My Learning, Education Settings, and NEXTGEN Education AI.
- NEXTGEN Education AI is a dedicated Education-specific AI system, distinct from the general NEXTGEN AI module.
- AI & Smart Messaging remains disabled and is not part of this Education scope.
- Dashboard and Subscription Management are excluded from the general More Menu and are not Education pages.
- Do not introduce Groups, Reels, Marketplace, Events, Challenges, Pages, or other modules not approved by the Owner.
- All pages use the approved NEXTGEN design system and responsive/mobile-first behavior. Do not copy another platform's branding, trade dress, assets, or exact screen composition.

## 1. Global Education shell and navigation rules

**Education shell**
- Persistent Education header with Education identity, page title/breadcrumb, back navigation, and context-appropriate search.
- Primary entry is E00. Each system opens its own dedicated Home page.
- On mobile, use a clear back path and preserve the prior list's scroll/filter/search state when returning from details.
- On larger screens, the same information hierarchy may use wider layouts; do not create different feature behavior.
- Provide loading, empty, error, offline, permission-denied, and unavailable states for every data-backed page.
- Search results and deep links must open the canonical page for the selected item; never create duplicate detail pages for the same content entity.
- All page titles, page IDs, routes, buttons, destinations, and access rules must be maintained in a route registry. Route IDs below are canonical design identifiers; implementation route strings may follow repository conventions but must map one-to-one.

**Cross-system navigation**
- Course lessons may link to related Study Materials, Learning Center topics, and Video Learning items.
- Video details/player may link to related courses or topics when a real relationship exists.
- YouTube Class details may link to the associated class/course only when explicitly associated in data.
- Saved learning resources appear in E07.5 and open their canonical source detail page.
- Progress/history entries open the original canonical course, lesson, video, class, or resource.
- Settings pages must not duplicate global account/security settings. Education Settings owns only Education-specific preferences; global account/security controls remain in their existing platform locations.
- Back navigation returns to the previous page and preserves prior state; breadcrumbs provide a stable route to the relevant system Home.

## 2. E00 — Education Home

**Purpose:** Single discovery and navigation landing page for Education.

**Page contents and order**
1. Education header and global Education search.
2. Continue Learning (only when the user has resumable activity).
3. Featured/Recommended Learning (only when configured and eligible).
4. Learning Center.
5. Courses.
6. Classes.
7. Study Materials.
8. Video Learning.
9. YouTube Classes.
10. My Learning.
11. NEXTGEN Education AI.
12. Education Settings (secondary utility entry; not a primary promotional tile).

**Actions and destinations**
- Continue Learning item → the exact canonical lesson/video/class activity page.
- Learning Center tile → E01.
- Courses tile → E02.
- Classes tile → E03.
- Study Materials tile → E04.
- Video Learning tile → E05.
- YouTube Classes tile → E06.
- My Learning tile → E07.
- NEXTGEN Education AI tile → E09.
- Education Settings entry → E08.
- Search submission → Education Search Results (shared search-results route; retain query and filters; result opens canonical source detail page). Search is a shared utility, not a new Education system.

**Permissions:** Signed-in users may browse public/authorized Education content. Private progress and saved items are visible only to their owner. Restricted content must be checked server-side before display/open.

## 3. E01 — Learning Center

**Purpose:** Discover and study structured subjects, topics, and learning resources.

**Page sequence**
- E01 Learning Center Home → E01.1 Subject Categories → E01.2 Subject Details → E01.3 Learning Topics → E01.4 Topic Details → E01.5 Learning Resources → E01.6 Resource Details.

**Page specifications**
- **E01:** Subject/category discovery, featured topics if configured, search, category filters. Select category → E01.1/E01.2 as applicable.
- **E01.1 Subject Categories:** Category list and counts. Select a subject → E01.2.
- **E01.2 Subject Details:** Subject overview, available topic groups, linked courses/videos/materials. Select topic → E01.3.
- **E01.3 Learning Topics:** Topics belonging to selected subject, sort/filter, progress marker where available. Select topic → E01.4.
- **E01.4 Topic Details:** Topic explanation/outline and linked learning items. Open resources → E01.5; select a specific resource → E01.6; linked course/video opens its canonical page.
- **E01.5 Learning Resources:** Resource list for the selected topic, with type and access metadata. Select resource → E01.6.
- **E01.6 Resource Details:** Resource information, content/preview where supported, related items, save action if permitted, and canonical outbound navigation.

**Primary actions:** Browse, search, filter, open, save/unsave (if supported), and navigate to linked canonical content. No fabricated content or empty categories presented as active.

## 4. E02 — Courses

**Purpose:** Discover courses, inspect curriculum, access eligible courses, and complete lessons.

**Page sequence**
- E02 Courses Home → E02.1 Course Categories → E02.2 Course List → E02.3 Course Details → E02.4 Course Curriculum → E02.5 Enrollment/Access Decision → E02.6 Course Learning Page → E02.7 Lesson Details → E02.8 Lesson Completion/Progress.

**Page specifications**
- **E02:** Course discovery, search, category entry, featured/continue items only when real data exists. Category → E02.1; all courses → E02.2.
- **E02.1 Course Categories:** Available categories and counts. Choose category → E02.2 with category filter applied.
- **E02.2 Course List:** Search, sort, filters, course cards/list, access/status labels. Select course → E02.3.
- **E02.3 Course Details:** Course description, outcomes, instructor/owner attribution, level/duration if supplied, access terms, curriculum preview, related materials. View curriculum → E02.4.
- **E02.4 Course Curriculum:** Modules/sections and lesson order, locked/available state. Choose Start/Continue → E02.5.
- **E02.5 Enrollment/Access Decision:** Server checks whether course is free, already enrolled, restricted, or requires an approved access action. Do not impose enrollment on open/free courses when not required. Authorized user proceeds → E02.6; denied user sees a clear reason and permitted next step.
- **E02.6 Course Learning Page:** Course workspace with module/lesson navigation, progress, and related materials. Select lesson → E02.7.
- **E02.7 Lesson Details:** Lesson content, supported media, previous/next lesson, related material links, and completion control. Completion action → E02.8.
- **E02.8 Lesson Completion/Progress:** Confirm saved progress/completion, next lesson and return-to-course actions. Update My Learning using server-confirmed state; do not trust client-only progress.

**Rules:** Lesson order comes from course curriculum data. Previous/next navigation must respect access rules. Completion must be idempotent. Progress is private to the learner unless a separately approved sharing feature exists.

## 5. E03 — Classes

**Purpose:** Find and access scheduled or organized learning classes.

**Page sequence**
- E03 Classes Home → E03.1 Class Categories → E03.2 Class List → E03.3 Class Details → E03.4 Class Schedule → E03.5 Class Materials → E03.6 Class Learning Page.

**Page specifications**
- **E03:** Class discovery, upcoming/available class groupings when supported, search, category entry.
- **E03.1 Class Categories:** Class subject/category list → E03.2 filtered list.
- **E03.2 Class List:** Class name, instructor, schedule summary, availability/status. Select → E03.3.
- **E03.3 Class Details:** Description, instructor, eligibility/access, schedule summary, announcements if supported, materials entry. Schedule → E03.4; materials → E03.5.
- **E03.4 Class Schedule:** Authoritative schedule, timezone-aware display, changes/cancellations, and calendar action only if supported.
- **E03.5 Class Materials:** Class-specific authorized materials; select item → canonical material details/preview (E04 flow).
- **E03.6 Class Learning Page:** Approved class access destination, class content/activity and relevant links. If live meeting integration is not implemented, show the configured class resource rather than a fake join control.

**Rules:** Schedule and access state must come from authoritative server data. Do not imply live classroom/video-conference capability unless a real provider/integration exists.

## 6. E04 — Study Materials

**Purpose:** Browse, preview, save, and access approved study documents/resources.

**Page sequence**
- E04 Study Materials Home → E04.1 Material Categories → E04.2 Subject Materials → E04.3 Material List → E04.4 Material Details → E04.5 Material Preview → E04.6 Download/Save Result.

**Page specifications**
- **E04:** Material discovery, search, file-type/category filters, recently viewed/saved entry when available.
- **E04.1 Material Categories:** Material category list → E04.2.
- **E04.2 Subject Materials:** Materials grouped by subject → E04.3.
- **E04.3 Material List:** Authorized resource list, file type/size where available, access status → E04.4.
- **E04.4 Material Details:** Title, description, attribution, file metadata, access/download policy, save/unsave, preview action → E04.5.
- **E04.5 Material Preview:** In-app preview for supported file types; safe fallback for unsupported formats. Download/save action → E04.6.
- **E04.6 Download/Save Result:** Show server-authorized download result or local save status; retry safely; distinguish saved-to-account from downloaded-to-device.

**Rules:** Validate file type, size, MIME/signature, ownership and access policy server-side. Never expose private storage object paths or permanent public URLs. Do not promise offline availability until device storage confirms success.

## 7. E05 — Video Learning

**Purpose:** Discover and watch Education video lessons.

**Page sequence**
- E05 Video Learning Home → E05.1 Video Categories → E05.2 Video Library → E05.3 Video Details → E05.4 Video Player → E05.5 Related Videos; E05.6 Video History is accessible from E05 and My Learning.

**Page specifications**
- **E05:** Video discovery, continue watching if real history exists, search/category navigation.
- **E05.1 Video Categories:** Category list → filtered E05.2.
- **E05.2 Video Library:** Video list, filters, duration/availability metadata where supplied → E05.3.
- **E05.3 Video Details:** Description, attribution, access status, related topic/course, watch action → E05.4.
- **E05.4 Video Player:** Playback, supported captions/speed controls if provider supports them, progress saving, related navigation → E05.5; history entry → E05.6.
- **E05.5 Related Videos:** Related authorized videos; selecting one opens its canonical E05.3/E05.4.
- **E05.6 Video History:** User's own watch history, continue/reopen and remove-history action if approved by privacy policy.

**Rules:** Do not claim a playback feature/control that the chosen media provider does not support. Respect content rights and provider restrictions.

## 8. E06 — YouTube Classes

**Purpose:** Organize Education classes delivered through YouTube videos/playlists.

**Page sequence**
- E06 YouTube Classes Home → E06.1 Class Categories → E06.2 YouTube Class List → E06.3 YouTube Class Details → E06.4 YouTube Video/Playlist → E06.5 Related Classes.

**Page specifications**
- **E06:** YouTube-based class discovery, search, category navigation.
- **E06.1 Class Categories:** Categories → filtered E06.2.
- **E06.2 YouTube Class List:** Published class entries and availability → E06.3.
- **E06.3 YouTube Class Details:** Class title, description, educator attribution, playlist/video metadata, open action → E06.4.
- **E06.4 YouTube Video/Playlist:** Use approved YouTube embed/deep-link behavior, provider-compliant controls, and clear external-navigation fallback.
- **E06.5 Related Classes:** Related published entries → E06.3.

**Publishing/ownership:** Only authorized content publishers may create/update class entries. Do not add an unnecessary extra approval step to the already-approved Education YouTube publishing flow. Publishing must still enforce authentication, role permissions, required metadata, valid YouTube resource IDs/URLs, and safe URL validation. Do not store or render arbitrary unsafe embed HTML.

## 9. E07 — My Learning

**Purpose:** Private learner workspace aggregating the user's own learning activity.

**Page sequence**
- E07 My Learning Home → E07.1 My Courses; E07.2 In Progress; E07.3 Completed; E07.4 Learning History; E07.5 Saved Materials; E07.6 Progress Details.

**Page specifications**
- **E07:** Overview of the user's learning, continue items and summary; no public exposure of private progress.
- **E07.1 My Courses:** Courses the user is enrolled/authorized in → canonical E02.3/E02.6.
- **E07.2 In Progress:** Active courses/lessons/videos/classes with resume action → canonical source page.
- **E07.3 Completed:** Completed learning items and completion metadata → canonical source details.
- **E07.4 Learning History:** Chronological learning activity with privacy-safe filters; item opens its canonical source.
- **E07.5 Saved Materials:** Saved authorized resources → E04.4/E04.5 canonical details.
- **E07.6 Progress Details:** Per-course/learning progress based on server-confirmed events, with last activity and completion state.

**Rules:** My Learning is user-private by default. Do not invent certificates, grades, leaderboards, public profiles, or social comparison features unless separately approved. Removing a saved item must not delete the original resource.

## 10. E08 — Education Settings

**Purpose:** Manage Education-only preferences without duplicating global account settings.

**Page sequence**
- E08 Education Settings → E08.1 Learning Preferences; E08.2 Course Notifications; E08.3 Video Preferences; E08.4 Download Preferences; E08.5 Learning Privacy; E08.6 Progress Preferences → Save/Apply confirmation state.

**Page specifications**
- **E08.1 Learning Preferences:** Preferred learning language/display preferences and relevant study defaults only where supported.
- **E08.2 Course Notifications:** Education course/class reminder and update preferences; must respect global notification permissions and protected security notifications.
- **E08.3 Video Preferences:** Supported playback defaults such as captions/autoplay where provider and platform allow.
- **E08.4 Download Preferences:** Download behavior and device/storage preferences; do not bypass content-owner restrictions.
- **E08.5 Learning Privacy:** Controls for visibility/sharing of learning activity if a supported sharing feature exists; default private. Do not duplicate global privacy/security pages.
- **E08.6 Progress Preferences:** Progress display preferences only; changing display must not alter authoritative completion records.

**Rules:** Persist settings server-side when account-level; validate and apply settings consistently across devices. Local temporary UI state may be used for unsaved form interaction only.

## 11. E09 — NEXTGEN Education AI

**Purpose:** Dedicated AI learning assistant for Education tasks. It is separate from the general NEXTGEN AI module and must not be conflated with AI & Smart Messaging, which remains disabled.

**Page sequence**
- E09 Education AI Home → E09.1 AI Learning Chat; E09.2 AI Study Assistant; E09.3 AI Explain & Solve; E09.4 AI Notes Assistant; E09.5 AI Learning History; E09.6 Education AI Settings. E09.7 AI Context/Source Details is a contextual detail route opened from an answer when citations/learning sources are available.

**Page specifications**
- **E09:** Education AI introduction, supported learning actions, recent conversations if available, clear AI limitations notice, entry to each AI task.
- **E09.1 AI Learning Chat:** Education-focused chat interface; user asks study questions; conversation history is private; new chat and clear/delete controls follow retention policy.
- **E09.2 AI Study Assistant:** Helps explain concepts, build study plans, generate practice questions and revision guidance from the user's selected subject/topic. It must not claim to be a human teacher.
- **E09.3 AI Explain & Solve:** Stepwise educational explanations for user-provided questions; show assumptions and uncertainty; encourage understanding rather than presenting unsupported certainty. For assessed work, support learning and explanation rather than impersonation or deceptive submission.
- **E09.4 AI Notes Assistant:** Helps organize user-provided or authorized learning content into summaries/outlines/revision notes. Respect copyright and source permissions; do not reproduce long copyrighted source passages.
- **E09.5 Education AI Learning History:** Private list of the user's AI conversations; open, rename if supported, delete according to retention policy. Deleted history must be removed from user-facing history and handled by backend retention rules.
- **E09.6 Education AI Settings:** Education AI preferences, language, response style/learning level, optional context controls, data/privacy explanation, and conversation retention controls where supported. Do not duplicate global account security settings.
- **E09.7 AI Context/Source Details:** Displays the source/context used for an answer when available; distinguishes verified Education content from model-generated explanation. If no source is available, say so rather than fabricating citations.

**AI safety, privacy and quality**
- Clearly label AI-generated output and state that it can be incorrect; provide a way to report an answer.
- Use only content the user is authorized to access. Enforce authorization on the server, not solely in the UI.
- Do not expose another user's learning records, private course data, or private conversations.
- Do not send unnecessary personal data to the model. Provide data minimization, retention, and deletion behavior.
- Do not fabricate sources, lesson facts, educator identities, or completion records. Show citations only when the retrieval system actually supplies them.
- AI responses are assistive, not authoritative grading, medical, legal, or emergency advice.
- Apply rate limits, abuse controls, prompt-injection defenses for retrieved documents, output validation, and cost/usage monitoring.
- AI history and user settings must be account-scoped and protected by backend authorization/RLS.
- AI is not permitted to silently modify course enrollment, grades, completion, published content, or account settings.

## 12. Roles, permissions and content governance

- **Learner/user:** Browse public/authorized content; access own enrollment, saved resources, progress, history, and AI conversations.
- **Content publisher/instructor:** Create or manage only the Education content assigned to their role and ownership scope, if such roles are implemented and approved. Do not invent a new role without Owner approval.
- **Education administrator:** Manage Education content/configuration only when explicitly assigned the relevant permission. This does not grant Owner Panel or global Admin Panel access.
- **Owner/Super Admin/Admin:** Access is determined by existing platform role/permission architecture. Do not expose Admin/Owner Panel links in ordinary Education navigation.
- Every protected read/write must be checked server-side. UI hiding is not authorization.
- Enforce ownership, publication state, enrollment/access, content visibility, and moderation state on every route/action.
- Supabase remains the source of truth. Do not use localStorage as authoritative storage for content, access, enrollment, progress, AI history, or preferences.

## 13. Shared states and interaction requirements

Every data-backed route must define:
- Loading/skeleton state.
- First-use empty state with a useful next action.
- Search/filter no-results state.
- Network/offline state and safe retry.
- Permission denied / enrollment required / content unavailable state.
- Not-found or removed-content state.
- Save/download/playback failure state where applicable.
- Success confirmation only after server/device confirmation.
- Pagination or incremental loading for long lists.
- Accessible labels, keyboard/screen-reader semantics, visible focus, adequate contrast, and touch-friendly controls.
- No dead buttons, fake counts, fabricated reviews, placeholder cards represented as published content, or actions without a defined destination.

## 14. Data and system-of-record expectations

- Supabase/backend is authoritative for Education catalog, content metadata, categories, publishing permissions, enrollment/access, learner progress, saved items, history, Education settings, and Education AI conversation metadata/history.
- Media/document binaries belong in protected storage/provider systems according to content policy; database stores metadata and controlled references, not public permanent file URLs.
- Use stable IDs, ownership fields, publication/access state, timestamps, idempotent writes, and audit events for privileged content changes.
- Apply RLS and backend checks to every user-scoped or restricted record. Never rely on client-side filtering alone.
- Do not introduce schema/table names or migrations in this architecture document as if they already exist; developers must map the requirements to the actual schema and propose migrations separately.

## 15. Developer implementation and acceptance checklist

A system/page is complete only when all applicable checks pass:
1. Dedicated route/page exists for every approved page ID; not merely a section or anchor on a combined page.
2. Every navigation item opens the exact destination defined above; Back preserves previous list state.
3. All buttons/actions have real behavior, loading/disabled states, and error handling.
4. Access and role checks are enforced server-side for reads and writes.
5. Private learner data is isolated to the authenticated owner.
6. Supabase/backend is authoritative; no localStorage source-of-truth behavior.
7. Empty, loading, offline, denied, not-found, and failure states are implemented.
8. Search, filters, pagination, deep links, and canonical detail routes behave consistently.
9. Education AI is separate from general NEXTGEN AI and does not enable AI & Smart Messaging.
10. Education YouTube publishing validates permissions and resource references without adding an unapproved extra approval step.
11. Accessibility, responsive layout, contrast, and approved NEXTGEN visual identity are verified.
12. Tests cover route navigation, authorization/RLS, cross-user isolation, progress idempotency, saved-item behavior, media access, AI privacy/history, and failure/retry flows.
13. Developer reports each page as Implemented / Partial / Missing / Blocked with evidence. Planned architecture must never be reported as implemented without verification.

**Non-goals / explicit exclusions**
- This blueprint does not authorize code changes, SQL migrations, tests, branch merge, production deployment, or live Supabase changes.
- No new social modules, public learning leaderboard, certificates, grades, live meeting provider, payment/subscription flow, or AI auto-actions are implied.
- No Dashboard or Subscription Management route in the More Menu.
- No AI & Smart Messaging.

**Architecture inventory count:** 1 Education Home + 8 other Education system homes/pages (E01–E08) + E09 Education AI = 9 top-level system entries including Education Home? Clarification: E00 is the single landing page; E01–E09 are nine dedicated systems. Subpages E01.1–E09.7 are separate page IDs as listed. Final implemented route count is determined by the canonical route registry after developers map any shared details to canonical entities; do not use the earlier rough 44-page estimate as an implementation count.


---

## BLOCK MANAGEMENT — BLOCKLIST, 16-HOUR UNBLOCK LOCK & ENFORCEMENT

**Status:** Approved architecture specification for developer handoff. This section defines intended behavior; it does not claim that application code, database policies, migrations, tests, or production behavior are implemented.

### 1. Canonical location and navigation

- Add **Blocked Accounts** as a dedicated page under **Settings & Privacy → Privacy Center**.
- Also provide contextual entry points from **Profile → More/Actions → Block** and relevant user safety/report surfaces.
- Friends & Connections and Messages may deep-link to the same canonical Blocked Accounts page; do not create duplicate blocklists or separate block implementations.
- The page contains a searchable list of accounts blocked by the signed-in user, each account's block timestamp, remaining lock time, and current block status.
- The list is private to its owner. Never expose one user's blocklist to another user or to public profile visitors.
- Empty, loading, error, offline, and access-denied states must be designed. An empty state explains how to block an account.

### 2. Mandatory 16-hour rules

Use two independent server-enforced cooldowns for each directed user pair:

**A. Block-to-unblock lock**
- When user A blocks user B, record an immutable server-side `blocked_at` timestamp for that active block.
- A must not be able to unblock B until at least 16 hours have elapsed from `blocked_at`.
- Before the deadline, the UI displays a countdown and disables the Unblock action, but UI state is only informational. The backend must reject every early unblock attempt, including requests from another device, a modified client, or a direct API call.
- At or after `blocked_at + 16 hours`, A may choose to unblock B. Unblocking is not automatic.

**B. Unblock-to-reblock lock**
- When A successfully unblocks B, record server-side `unblocked_at`.
- A must not be able to block B again until at least 16 hours have elapsed from `unblocked_at`.
- Before that deadline, reject attempts through every client/API path and show the remaining wait time in the relevant UI.
- This second cooldown is directional and pair-specific: it applies to A blocking B again. It does not silently create a restriction on A blocking unrelated accounts.

**Time and boundary handling**
- Use authoritative UTC server timestamps and a single documented duration of 16 hours (57,600 seconds).
- The action becomes eligible exactly when server time is greater than or equal to the applicable deadline.
- Never trust a client clock, client-supplied timestamp, or client-calculated deadline.
- Store enough state to distinguish an active block from the previous unblock cooldown. Repeated requests must be idempotent and must not reset timestamps or bypass a lock.
- Do not provide an ordinary-user, client, or support-panel override that bypasses either 16-hour rule. Any future policy change requires explicit Owner approval and a separately reviewed migration.

### 3. Block effect and access policy

While A has blocked B, enforce the block consistently across the platform:
- Prevent B from opening or interacting with A's profile and restricted profile content; prevent A from opening or interacting with B's profile through the blocked relationship as well.
- Suppress each other's posts and stories in feeds, discovery, recommendations, and profile content surfaces where the block policy applies.
- Prevent new direct messages, message requests, calls if supported, friend/connection requests, follows, mentions, tags, and other direct interactions between the pair.
- Prevent blocked-user access to private media or content URLs through direct requests; authorization must be checked at the backend/storage access boundary, not only by hiding UI elements.
- Search and people suggestions must not reveal the blocked relationship or offer interaction paths that bypass the block.
- Apply the same authorization result consistently across web, Android, mobile, and any future clients.
- Do not assume that blocking deletes historical messages, reports, or content records. Preserve existing conversation history according to the Messages retention/deletion policy, but deny new interaction and access to content that the block policy protects. Do not silently delete either user's data.
- If both users independently block each other, maintain each user's directed block record and enforce the combined restriction without leaking private blocklist details.

### 4. Backend, database and authorization requirements

- The database is the source of truth. Represent block relationships as authenticated, user-owned records with unique pair constraints and explicit active/cooldown state or equivalent auditable timestamps.
- Enforce ownership and pair authorization using database constraints/RLS plus trusted server-side transactional operations. A user may only create, inspect, or remove their own directed block record; never allow a client to write trusted timestamps or cooldown state.
- Perform block/unblock transitions atomically. Validate current state, the relevant 16-hour deadline, and authorization inside the same transaction to prevent race conditions and simultaneous-device bypasses.
- All message creation, friend/follow operations, mentions/tags, profile/content reads, feed/discovery results, and media access must consult the canonical block policy at the appropriate authorization boundary.
- Fail closed when block status cannot be safely established for a protected action. Do not let cache or stale client state grant access.
- Revoke or invalidate relevant cached profile/media permissions and real-time subscriptions when a block takes effect. Do not rely on client-side filtering alone.
- Add rate limits and abuse monitoring for repeated block/unblock attempts. Return clear, non-sensitive error codes for `UNBLOCK_LOCK_ACTIVE` and `REBLOCK_LOCK_ACTIVE`, with server-computed retry/eligible time where safe.
- Keep audit events minimal and access-controlled; never expose one user's private blocklist or internal security signals to the other party.

### 5. Blocked Accounts page behavior

For each blocked account, show:
- Account identity fields permitted by the platform's privacy rules.
- Blocked date/time in the viewer's locale, with server time remaining as the authoritative source.
- A clear status: **Unblock locked** or **Unblock available**.
- A live or refreshable countdown while locked.
- An Unblock action only when eligible; even then, require a confirmation step explaining that the account may become able to interact again subject to all other privacy controls.
- After successful unblock, show confirmation and the re-block cooldown for that same account if the user attempts to block again.

The page must remain usable with assistive technology and on small screens. Countdown text must not be the only indication of the lock state.

### 6. Acceptance criteria and required developer tests

1. A blocks B; A cannot unblock B at 15 hours, 59 minutes, 59 seconds.
2. A can unblock B at exactly 16 hours or later, subject to successful backend authorization.
3. A unblocks B; A cannot block B again at 15 hours, 59 minutes, 59 seconds.
4. A can block B again at exactly 16 hours or later.
5. A can block an unrelated account C while A↔B is in a re-block cooldown.
6. Changing device time, timezone, browser storage, API payload timestamps, or UI state cannot bypass either cooldown.
7. Concurrent requests from multiple devices cannot race past a lock or create duplicate active records.
8. A blocked pair cannot bypass restrictions through profile URLs, feed endpoints, search, direct messages, requests, mentions, tags, notifications, or media URLs.
9. A's blocklist is visible only to A; B cannot infer A's private blocklist from list endpoints or error responses.
10. Mutual blocks, account suspension/deletion, retries, network timeouts, and repeated idempotent requests produce consistent state without resetting cooldowns.
11. Historical message retention follows the separate Messages policy; block does not silently erase message history.
12. UI countdown and status refresh correctly, but all pass/fail outcomes are verified against server time and backend responses.
13. Tests cover database constraints/RLS, backend authorization, cross-user isolation, atomic transitions, race conditions, all supported clients, and protected media access.
14. Developer reports this feature as Implemented / Partial / Missing / Blocked with test evidence. Architecture text alone must never be reported as implementation completion.

### 7. Explicit non-goals and change control

- This specification does not authorize code changes, SQL migrations, test execution, branch merge, production deployment, or live Supabase changes.
- Do not add Groups, Reels, Marketplace, Pages, Events, Challenges, or any other unapproved module as part of Block System work.
- Do not create duplicate blocklists inside Friends, Messages, and Settings; they must use the single canonical block service and Blocked Accounts page.
- Do not weaken either 16-hour rule for convenience. Any change requires explicit Owner approval.


---

## SETTINGS SYSTEM — COMPLETE ORIGINAL PAGE ROUTING & NAVIGATION BLUEPRINT

**Status:** Product/UX architecture specification for developer handoff. This section defines the intended Settings navigation graph and page behavior. It is not evidence of implementation, test completion, or production deployment.

### 1. Product direction and originality

NEXTGEN Settings should provide the familiar ease of use expected from a modern social platform: one Settings landing page, clear categories, dedicated detail pages, contextual search, predictable back navigation, guided tasks, and explicit save/confirmation states. This is a usability reference only.

The implementation must remain an original NEXTGEN product. Do not copy Facebook's or another platform's screen composition, exact category names where distinctive, visual hierarchy, icons, illustrations, typography, colors, copy, interaction choreography, assets, source code, or trade dress. Use NEXTGEN's approved sky-blue/white visual language, original iconography, original microcopy, original layouts, and original interaction patterns. Do not imply affiliation with another platform or claim legal clearance.

### 2. Global navigation contract

- **S00 — Settings Home** is the single canonical entry point for all app-wide settings.
- Each main category opens its own dedicated route. A category is not merely an anchor or an expandable card containing every setting.
- Every child setting opens the exact canonical child route listed below. Do not invent routes or silently substitute a different page.
- A breadcrumb/header shows the current section and page title. Back returns to the actual previous in-app route when available; otherwise it returns to the canonical parent route.
- Opening a setting from search, a notification, or a module deep link opens the same canonical route as opening it from Settings Home. It must not create duplicate setting screens or duplicate data stores.
- Module pages (Profile, Friends, Messages, Education, Designer, and other approved modules) may deep-link to a relevant central setting. Module-specific preferences remain in their own module; app-wide security/privacy/account settings remain centralized here.
- Search results must identify the destination page and open that exact page. Search must not expose settings the current user is not authorized to access.
- Preserve route state and unsaved form state when navigating back where safe. Warn before leaving a page with unsaved changes.
- Each page defines loading, empty, validation, success, failure, offline, and access-denied states as applicable.
- Use consistent page headers, explanatory descriptions, accessible controls, keyboard/screen-reader support, responsive layouts, and clear focus order.
- Destructive or security-sensitive actions require a clear impact summary and confirmation; sensitive changes additionally require fresh authentication or MFA where appropriate.
- Save behavior must be explicit: either auto-save with visible saved status, or a Save action with validation and success/failure result. Never imply a change was saved if the backend rejected it.
- A global Settings Search and a Quick Actions area are available from S00. Search and Quick Actions are navigation shortcuts, not separate copies of the underlying settings.

### 3. Canonical page hierarchy and routes

Use the following stable page IDs as the architecture registry. Developers may map them to framework-specific URL strings, but must preserve the one-to-one route identity and parent-child relationships.

#### S00 — Settings Home
Entry route: App Navigation → Settings & Privacy → S00.

S00 contains:
- Settings Search → S00.1 Search Results.
- Account Center → S01.
- Security & Login → S02.
- Privacy Center → S03.
- Security Checkup → S04.
- Privacy Checkup → S05.
- Device & Session Manager → S06.
- Account Recovery Center → S07.
- Notification Settings → S08.
- General Preferences → S09.
- Account Center shortcuts remain linked to S01; do not create a second Account Center.
- Data & Permissions → S10.
- Safety Center → S11.
- Connected Apps → S12.
- Help & Support → S13.
- Recent Settings Changes → S00.2.
- Quick Actions link to the canonical pages/actions below.

S00.1 Search Results: query → matching setting results → selected canonical page. Empty/no-result state offers corrected search terms and category browsing.
S00.2 Recent Settings Changes: change list → change detail (S00.2.1) where an auditable event exists. Show only changes the signed-in user is permitted to view; do not fabricate history.

#### S01 — Account Center
S01.1 Personal Information
- S01.1.1 Name & Profile Identity → edit → review → save result.
- S01.1.2 Date of Birth → edit → verification/eligibility checks if required → save result.
- S01.1.3 Personal Details → edit → save result.
S01.2 Contact Information
- S01.2.1 Email Addresses → add/change → verification → confirmed result.
- S01.2.2 Phone Numbers → add/change → verification where supported → confirmed result.
S01.3 Login Methods → S01.3.1 available login methods → add/change/remove method → re-authentication → result.
S01.4 Account Ownership & Verification → request → evidence/verification status → result. Do not imply verification is guaranteed.
S01.5 Account Status & Control
- S01.5.1 Temporarily Deactivate → explanation → re-authentication → confirmation → status result.
- S01.5.2 Permanently Delete → impact and retention explanation → re-authentication → explicit final confirmation → deletion request/status result. Never make deletion a one-tap action.
S01.6 Account Preferences → relevant account-level preferences → save result.
S01.7 Account Data Shortcuts → deep links to S10.5 Download My Data and S10.6 Data Deletion Requests; do not duplicate those workflows.

#### S02 — Security & Login
S02.1 Password & Login → change password form → validation → fresh-authentication check → save result.
S02.2 Two-Step Verification → overview → authenticator setup → QR/manual secret presentation → verification challenge → enabled status; disable flow requires re-authentication and clear warning.
S02.3 Recovery Codes → generate/regenerate → fresh authentication → one-time display/download → acknowledgement. Never show previously consumed codes again.
S02.4 Login Alerts → alert preferences → save result.
S02.5 Login History → event list → event detail. Display only available, privacy-safe event information.
S02.6 Suspicious Login Protection → available protection settings → save result.
S02.7 Security Notifications → notification preferences → save result.
S02.8 Security Checkup shortcut → S04.
Device and session administration is canonical under S06; do not create a second independent device/session manager here.

#### S03 — Privacy Center
S03.1 Privacy Dashboard → visibility summary → select a control → its canonical page below.
S03.2 Profile Privacy → profile visibility → audience selector/details → save result.
S03.3 Content Privacy → default audience → post/photo/video audience guidance → save result. Content-specific audience selection at publishing time remains available.
S03.4 Friends & Connections Privacy → friend-list visibility and connection visibility → save result.
S03.5 Messages Privacy → who can contact the user and message-request privacy → deep link to canonical Messages settings S08.2 where controls overlap; avoid duplicate storage.
S03.6 Online Status & Activity Privacy → status/activity controls → save result.
S03.7 Tagging & Mention Privacy → tag/mention permissions → review controls → save result.
S03.8 Search & Discoverability → profile discovery controls → save result.
S03.9 Blocked Accounts (canonical blacklist page) → blocked-account list → blocked-account detail S03.9.1 → block status and server-calculated countdown → Unblock confirmation only after the required lock expires → result. The Block System's two independent 16-hour rules remain mandatory: no unblock within 16 hours of a block, and no re-block of the same directed pair within 16 hours after a successful unblock. Enforce in backend/database; the UI countdown is informational only. Reuse the canonical block records and service across Profile, Friends, Messages, and Settings.
S03.10 Restricted Accounts → restricted list → account detail → restriction controls → confirmation/result. Do not treat Restrict as Block.
S03.11 Data Sharing & Privacy Controls → available data-sharing controls → save result.
S03.12 Audience & Visibility Help → contextual explanation → link back to the relevant canonical control.

#### S04 — Security Checkup
S04.1 Checkup Overview → start/resume checkup.
S04.2 Password Review → S02.1.
S04.3 Two-Step Verification Review → S02.2.
S04.4 Active Sessions Review → S06.
S04.5 Recovery Readiness → S07.
S04.6 Security Alerts Review → S02.4/S02.7.
S04.7 Checkup Summary → completed, needs-attention, or unable-to-check states → open relevant canonical page.
Checkup is a guided view of existing controls, not a second place that stores independent security settings. Do not show a numeric security score as a guarantee of safety.

#### S05 — Privacy Checkup
S05.1 Privacy Checkup Overview → start/resume.
S05.2 Profile Audience Review → S03.2.
S05.3 Content Audience Review → S03.3.
S05.4 Connection Visibility Review → S03.4.
S05.5 Message Contact Review → S08.2.
S05.6 Discovery Review → S03.8.
S05.7 Block & Restricted Accounts Review → S03.9/S03.10.
S05.8 Privacy Checkup Summary → completed/needs-attention → relevant canonical page.
Like Security Checkup, this is a guided review and must not duplicate the underlying controls.

#### S06 — Device & Session Manager
S06.1 Devices & Sessions List → each session/device detail S06.1.1.
S06.1.1 Device/Session Detail → available device/session information, last activity, approximate location only if legitimately available, and current-session indicator.
S06.2 Sign Out Selected Session → impact summary → confirmation → revocation result.
S06.3 Sign Out Other Sessions → impact summary → fresh authentication/MFA if required → confirmation → result.
S06.4 Sign Out All Sessions → explicit impact warning and current-session behavior → fresh authentication → confirmation → result.
S06.5 Trusted Devices → list → device detail → remove trust → confirmation/result.
S06.6 Emergency Session Lock → explanation → re-authentication → revoke eligible sessions → result. This must not lock the owner out without a recovery path.
All revocation must be enforced server-side and invalidate relevant tokens/sessions. UI-only logout is insufficient.

#### S07 — Account Recovery Center
S07.1 Recovery Overview → current recovery readiness/status.
S07.2 Recovery Email/Phone → deep link to S01.2.
S07.3 Recovery Methods → available methods → add/verify/remove with appropriate safeguards.
S07.4 Recovery Codes → S02.3.
S07.5 Can't Access Account → guided recovery request → identity verification steps → request status.
S07.6 Recovery Request Status → request detail and next permitted action.
Never expose recovery secrets or allow an unverified contact method to replace a verified recovery route without safeguards.

#### S08 — Notification Settings
S08.1 Notification Overview → category list and global preferences.
S08.2 Message Notifications → message request/notification controls; message-contact privacy itself remains canonical at S03.5.
S08.3 Friend & Connection Notifications → request/follow/connection alerts.
S08.4 Comments & Replies Notifications → controls.
S08.5 Reactions & Mentions Notifications → controls.
S08.6 Content Notifications → post/photo/video/story notification controls where supported.
S08.7 Education Notifications → Education-specific notification preferences.
S08.8 Designer Notifications → Designer-specific notification preferences.
S08.9 Security Alerts → security alert delivery preferences; do not allow disabling mandatory critical security notices where policy requires delivery.
S08.10 Push Notifications → device/platform delivery preferences.
S08.11 Email Notifications → email category preferences.
S08.12 Quiet Hours → schedule and timezone → save result.
S08.13 Notification Preview & Test → preview/test where supported; never send an actual notification without a clear user action.

#### S09 — General Preferences
S09.1 Appearance & Theme → Light/Dark/System and approved NEXTGEN theme options → preview → apply.
S09.2 Display Preferences → layout/display options → save result.
S09.3 Text Size & Readability → preview → apply.
S09.4 Accessibility → available accessibility preferences → save result.
S09.5 Language → language list → preview/confirm → apply; handle fallback language.
S09.6 Region, Date & Time → region/date/time preferences → save result.
S09.7 Media & Playback Preferences → available media preferences → save result.
S09.8 Content & Feed Preferences → available feed/content display preferences → save result.
S09.9 Reduced Motion & Animation → preview → apply.
Module-only preferences stay inside their own module and may deep-link here only for genuinely app-wide preferences.

#### S10 — Data & Permissions
S10.1 Data & Permissions Overview → data access summary.
S10.2 Connected Services Permissions → service list → permission detail → revoke confirmation/result.
S10.3 App Permissions → supported permission categories and current grants; explain device OS permissions separately from server-side permissions.
S10.4 Data Access History → authorized access events → detail where available.
S10.5 Download My Data → request scope → review → re-authentication if needed → request status → download when ready.
S10.6 Data Deletion Requests → scope and impact → review → re-authentication → request status.
S10.7 Session/Device Data → deep link to S06 for session controls; do not duplicate session records.
S10.8 Data Retention & Privacy Information → plain-language policy details.
Data exports and deletion must follow the platform's approved retention/privacy policies; never claim an export or deletion has completed until confirmed.

#### S11 — Safety Center
S11.1 Safety Overview → available safety tools.
S11.2 Blocked Accounts → S03.9.
S11.3 Restricted Accounts → S03.10.
S11.4 Reporting & Reports History → create report flow → review → submission confirmation → report status/detail where available.
S11.5 Comment & Interaction Controls → relevant privacy/interaction settings.
S11.6 Message Request Safety → S03.5/S08.2 canonical controls.
S11.7 Tag & Mention Safety → S03.7.
S11.8 Safety Guidance → educational guidance and links to canonical controls.
Safety Center is a guided entry point; it must not create duplicate block, restriction, message, or privacy data.

#### S12 — Connected Apps
S12.1 Connected Apps List → app/service detail S12.1.1.
S12.1.1 Connected App Detail → identity, granted scopes, connection status, last authorized access where available.
S12.2 Revoke Connection → scope/impact explanation → confirmation → revocation result.
S12.3 Connection History → authorized connection events where available.
S12 is the canonical connection-management surface. S10.2 links here rather than creating a second app list.

#### S13 — Help & Support
S13.1 Help Center → searchable help topics.
S13.2 Frequently Asked Questions → topic → answer → related help.
S13.3 Report a Problem → category → details/optional evidence → review → submit confirmation.
S13.4 Report an Account → reporting flow → review → submit confirmation.
S13.5 Support Requests → request list → request detail → permitted follow-up.
S13.6 NEXTGEN Guidelines → guideline topic → detail.
S13.7 About NEXTGEN → app information, policies, and legal notices.

### 4. Standard page transition patterns

Use these consistent flows throughout the Settings system:

**Read-only detail:** Parent list → Detail page → Back to exact parent.
**Editable preference:** Parent → Setting detail → Change value → Save/Auto-save validation → Saved or error state → remain on page with clear result.
**Multi-step setup:** Overview → Step 1 → Step 2 → Verification → Success/Failure → return to overview with updated state.
**Sensitive action:** Detail → Impact explanation → Fresh authentication/MFA if required → explicit confirmation → server action → success/failure result.
**Guided checkup:** Checkup overview → one canonical control at a time → review summary → open a control or finish; no duplicated settings.
**Search deep link:** S00 Search → results → canonical destination → Back returns to search results and preserves query where safe.
**Cross-module deep link:** Module setting shortcut → canonical Settings page → Back returns to originating module route.

### 5. Global behavior and consistency requirements

- One canonical source of truth for each setting and one canonical route for each setting detail.
- One Blocked Accounts page and one block service; Profile, Friends, Messages, Privacy Center, and Safety Center link to it.
- One Device & Session Manager; Security & Login and Account Recovery link to it as appropriate.
- One Connected Apps registry; Data & Permissions links to S12 for connection revocation.
- Security Checkup and Privacy Checkup orchestrate existing settings; they do not maintain parallel copies.
- Settings Search must be permission-aware, typo-tolerant, and route to canonical pages.
- Quick Actions must open the canonical destination or a guarded action flow, never bypass confirmation or re-authentication.
- Clearly distinguish Cancel, Back, Save, Apply, Revoke, Sign Out, Deactivate, and Delete.
- Support unsaved-change warnings, idempotent submissions, duplicate-submit prevention, retry after safe failures, and server-confirmed result states.
- Provide accessible labels and non-color-only status indicators.
- Do not add Dashboard or Subscription Management to Settings or More Menu as a consequence of this architecture.
- Do not add unapproved modules or features. Existing scope decisions remain in force, including Developer and Tools exclusion from the current module scope, Education and Designer retention, and AI & Smart Messaging remaining disabled.

### 6. Developer handoff and acceptance criteria

1. Every page ID in Sections 2–3 is mapped to one canonical route and appears in a route registry.
2. Every listed parent-child transition opens the specified page; no placeholder or dead-end navigation remains.
3. Back navigation returns to the actual prior route or canonical parent and preserves safe search/form state.
4. Search results and module deep links resolve to the same canonical route as Settings Home navigation.
5. Duplicate settings screens and duplicate stores for Block, Sessions, Connected Apps, or checkup controls do not exist.
6. Save, auto-save, verification, confirmation, error, retry, offline, loading, empty, and access-denied states are tested where applicable.
7. Sensitive actions enforce server-side authorization and fresh authentication/MFA as required.
8. Settings are scoped to the authenticated account; cross-user reads or writes are denied.
9. Responsive behavior, accessibility, keyboard navigation, focus management, and screen-reader labels are verified.
10. All routes respect current role and permission boundaries; Admin/Owner-only panels remain outside ordinary user Settings.
11. The two 16-hour Block System cooldowns are preserved and enforced server-side as defined in the Block Management section.
12. Tests cover navigation graph integrity, direct-route access, deep links, back-stack behavior, state persistence, permissions, and failure/retry behavior.
13. Developer reports each route as Implemented / Partial / Missing / Blocked with evidence. This architecture document alone must never be treated as implementation proof.

### 7. Change control and non-goals

- This section authorizes architecture and developer handoff only. It does not authorize code edits, SQL migrations, tests, Main merge, production deployment, or live Supabase changes.
- Do not copy another platform's protected UI, screen composition, assets, wording, icons, code, or trade dress.
- Do not add unapproved modules or reintroduce excluded systems.
- Any change to canonical route ownership, duplicated settings policy, security-sensitive action flow, or the two 16-hour Block System rules requires explicit Owner review.


---

## SETTINGS SYSTEM — DEVELOPER HANDOFF: PAGE-BY-PAGE OPTIONS, INCLUSIONS & EXCLUSIONS

**Purpose:** Turn the Settings route map into an actionable page-by-page product specification. Developers must implement only the included options, follow the canonical routes, and must not invent missing controls or duplicate existing systems. This is architecture and handoff documentation only.

### A. Global page rules

- Every Settings page has: page title, short purpose statement, relevant controls only, current value/status, clear action labels, loading/error/empty/success states, and a predictable Back destination.
- Show only controls supported by the account's role, platform capability, and current product scope. Hide unavailable features rather than showing dead buttons or fake toggles.
- Do not add settings just because another social platform has them. Include a setting only when it solves an approved NEXTGEN user need, has a defined owner/source of truth, and has a complete action/result flow.
- Do not place two controls for the same underlying preference on separate pages. Other pages may link to the canonical control.
- Do not use UI toggles to imply security enforcement. Authorization, privacy, block rules, session revocation, retention, and deletion must be enforced by trusted backend/database services.
- Use plain, original NEXTGEN wording. Do not copy another platform's distinctive text, help copy, warning text, labels, layout, graphics, icons, or page composition.
- For all setting changes: validate → persist to the authoritative backend → receive server confirmation → show success. On failure, preserve the prior saved value and show a recoverable error.
- For destructive/sensitive actions: explain impact → re-authenticate/MFA when required → explicit confirmation → execute server-side → show verified result.
- A page may have a read-only summary and links to canonical child pages; it must not create a second source of truth.
- Do not display private recovery secrets, full authentication tokens, or sensitive session credentials in any UI or logs.

### B. Page-by-page option specification

#### S00 — Settings Home
**Include:** settings search; Account Center; Security & Login; Privacy Center; Security Checkup; Privacy Checkup; Device & Session Manager; Account Recovery Center; Notification Settings; General Preferences; Data & Permissions; Safety Center; Connected Apps; Help & Support; recent settings changes; a small Quick Actions area.
**Quick Actions:** Change Password (S02.1); Enable/Manage Two-Step Verification (S02.2); Review Devices (S06.1); Sign Out Other Sessions (S06.3); Review Privacy (S05); Blocked Accounts (S03.9).
**Exclude:** duplicated settings controls, admin/owner management, Dashboard, Subscription Management, billing/payment controls, unavailable module shortcuts, and promotional cards that obscure settings.
**Flow:** tap category/quick action/search result → canonical route; Back → previous route or S00; preserve search query when returning from results.

#### S00.1 — Settings Search
**Include:** search input, grouped results, category label, short explanation, recent searches only if locally/privately appropriate, clear-search action.
**Exclude:** exposing hidden/admin-only controls, searching other users' private settings, fabricated results.
**Flow:** select result → its canonical page; Back → results with query preserved.

#### S00.2 — Recent Settings Changes
**Include:** only confirmed setting-change events available to the account, timestamp, setting name, status, open canonical page.
**Exclude:** passwords, OTPs, recovery codes, secrets, full device tokens, private data from other users, unconfirmed client-side attempts.
**Flow:** select event → S00.2.1 detail or canonical setting page; no event state → clear empty state.

#### S01 — Account Center
**Include:** Personal Information, Contact Information, Login Methods, Account Ownership/Verification status where supported, Account Status & Control, account preferences, data shortcuts.
**Exclude:** password/MFA controls duplicated from S02; device/session lists duplicated from S06; connected app list duplicated from S12; a second copy of data export/deletion workflows from S10.
**Flow:** select category → dedicated child page; identity/contact edits → validation and verification where required → save confirmation; deactivation/deletion → impact explanation, fresh authentication, explicit confirmation, request/status page.

##### S01.1 — Personal Information
**Include:** editable supported identity fields; field-level validation; visibility explanation if applicable; save/cancel.
**Exclude:** public profile biography, avatar, cover photo, profile layout, or public content tools if those belong to Profile editing; do not collect unnecessary personal details.
**Flow:** Edit → validate → Save → confirmed result; Cancel/Back → previous page, with unsaved-change warning.

##### S01.2 — Contact Information
**Include:** verified/unverified email and phone entries where supported; add/change/remove; verification status; resend verification where supported.
**Exclude:** displaying OTP values after entry, bypassing verification, SMS login MFA if unsupported, unverified contact as trusted recovery destination.
**Flow:** Add/change → verification challenge → verified status; removal → security check and confirmation if it affects recovery.

##### S01.3 — Login Methods
**Include:** only login methods actually supported and enabled for NEXTGEN; current method status; add/remove with re-authentication.
**Exclude:** advertising unsupported social login providers or passwordless methods.
**Flow:** choose method → secure setup/verification → confirmed status.

##### S01.4 — Account Ownership & Verification
**Include:** eligibility, available verification request, required information, status and next action.
**Exclude:** guaranteed verification, paid verification claims unless separately approved, public exposure of submitted evidence.
**Flow:** review → submit → request status; show unavailable state if no supported verification process exists.

##### S01.5 — Account Status & Control
**Include:** temporary deactivation and permanent deletion only when their backend lifecycle, policy, recovery window (if any), and user notices are defined.
**Exclude:** one-tap deletion, misleading immediate-deletion claims, hidden retention, or unrelated subscription controls.
**Flow:** read impact → re-authenticate → explicit final confirmation → server request → status/result and applicable next steps.

#### S02 — Security & Login
**Include:** Password & Login, Two-Step Verification, Recovery Codes, Login Alerts, Login History, Suspicious Login Protection, Security Notifications, Security Checkup shortcut.
**Exclude:** device/session manager duplicate lists; unsupported SMS MFA; unimplemented security toggles; exposing secrets.
**Flow:** select security control → dedicated page; sensitive change → re-authentication/MFA → server-confirmed result.

##### S02.1 — Password & Login
**Include:** change password, password policy guidance, current-session re-authentication, validation and success/failure feedback.
**Exclude:** showing stored password, password hints that reveal secrets, insecure password storage, or claiming a password changed before server confirmation.
**Flow:** enter required credentials → validate → submit → success or recoverable error.

##### S02.2 — Two-Step Verification
**Include:** current status; authenticator-app enrollment if supported; setup instructions; QR/manual setup secret displayed only during secure enrollment; verification challenge; disable flow with clear warning and re-authentication.
**Exclude:** unsupported SMS MFA, multiple factors beyond the configured product limit, exposing setup secrets after enrollment, or fake enabled status.
**Flow:** Enable → secure setup → enter current authenticator code → backend verifies → enabled. Disable → re-authenticate → confirm → backend disables → status updates. Preserve the existing 8-digit email OTP requirement separately; do not conflate email OTP with authenticator TOTP.

##### S02.3 — Recovery Codes
**Include:** generate/regenerate, one-time secure reveal/download, acknowledgement, remaining/unused count only if safely supported.
**Exclude:** recover/show old code values, sending codes to analytics/logs, or generating codes without secure backend persistence.
**Flow:** re-authenticate → generate → show once → user acknowledges safe storage → close; regeneration invalidates previous set as designed.

##### S02.4 — Login Alerts
**Include:** supported new-login/security alert preferences and destination status.
**Exclude:** disabling mandatory critical security notices where policy requires them.
**Flow:** change preference → save → confirmed status.

##### S02.5 — Login History
**Include:** available login events, timestamp, device/browser category, approximate location only if legitimately available, event status, report-unrecognized action if supported.
**Exclude:** exact location claims without reliable source, credentials, tokens, or another user's activity.
**Flow:** select event → event detail → optional protected response action.

##### S02.6 — Suspicious Login Protection
**Include:** only real backend-enforced protections and their current status; plain-language explanation.
**Exclude:** decorative switches with no enforcement; promise of complete account protection.
**Flow:** view/change supported control → backend validation → status confirmation.

##### S02.7 — Security Notifications
**Include:** available security alert channels and delivery status.
**Exclude:** controls that silently suppress legally/operationally required critical notices.
**Flow:** preference change → save → confirmation.

#### S03 — Privacy Center
**Include:** Privacy Dashboard and canonical controls for Profile, Content, Friends/Connections, Messages contact privacy, Online Status, Tags/Mentions, Search/Discovery, Blocked Accounts, Restricted Accounts, Data Sharing.
**Exclude:** a second blocklist, a second message preference store, duplicated notification controls, or claims that privacy settings can override content permissions the backend cannot enforce.
**Flow:** select control → dedicated page; dashboard cards link to canonical page and display confirmed current state only.

##### S03.1 — Privacy Dashboard
**Include:** concise overview of available privacy controls, current audience/status summaries, last confirmed changes if available, shortcuts to controls.
**Exclude:** unsupported privacy score or claims of complete privacy.
**Flow:** select summary item → canonical privacy page.

##### S03.2 — Profile Privacy
**Include:** profile discoverability/visibility controls that NEXTGEN actually supports; audience choices with clear definitions; preview/explanation where feasible.
**Exclude:** controls for post audience or message contact that belong elsewhere.
**Flow:** select audience → explain effect → save → confirmed state.

##### S03.3 — Content Privacy
**Include:** default audience for supported posts/content types; clear distinction between default and per-post audience; explanatory visibility summary.
**Exclude:** changing existing content audiences silently or overriding per-item audience without explicit action.
**Flow:** choose default → save; existing content changes only through its own edit flow.

##### S03.4 — Friends & Connections Privacy
**Include:** friend-list visibility and supported connection/follower visibility controls.
**Exclude:** friend-request preferences that belong to the relevant connection workflow if separately defined.
**Flow:** choose visibility → save → confirmation.

##### S03.5 — Messages Privacy
**Include:** who can contact the user, message request eligibility, and supported conversation privacy controls only where canonical ownership is defined.
**Exclude:** message AI/smart messaging, AI summaries, smart inbox, AI message processing (disabled), and duplicated message notification settings.
**Flow:** contact privacy → canonical message privacy control; notification preferences → S08.2.

##### S03.6 — Online Status & Activity Privacy
**Include:** supported active/online status visibility and activity visibility controls.
**Exclude:** fabricated "invisible" promises or controls for data not collected/displayed.
**Flow:** choose visibility → save → confirmed state.

##### S03.7 — Tagging & Mention Privacy
**Include:** who can tag/mention, review controls if implemented, and clear explanation of effect.
**Exclude:** automatic publishing or removal of content without user confirmation unless an approved safety policy explicitly requires it.
**Flow:** change permission/review preference → save → confirmation.

##### S03.8 — Search & Discoverability
**Include:** supported ways others can find the account and profile discoverability controls.
**Exclude:** claims that search engines or external copies can be controlled when NEXTGEN has no such control.
**Flow:** change discoverability → save → confirmation.

##### S03.9 — Blocked Accounts
**Include:** canonical blocked list, account row, block timestamp/status, server-calculated remaining lock time, eligible Unblock action, confirmation and result.
**Exclude:** duplicate blocklists, early-unblock bypass, client-clock authority, hidden cross-user list access, and silent deletion of historical messages.
**Flow:** list → account detail → if lock remains, explain unavailable action; after backend eligibility, Unblock → confirmation → server result. Preserve both mandatory directed-pair 16-hour cooldown rules.

##### S03.10 — Restricted Accounts
**Include:** canonical restricted list, status, supported restriction controls, remove-restriction confirmation.
**Exclude:** representing Restrict as Block or promising the same effects as Block.
**Flow:** list → account detail → change restriction → confirmation/result.

##### S03.11 — Data Sharing & Privacy Controls
**Include:** only approved, real data-sharing controls with scope and consequences explained.
**Exclude:** unapproved ad-personalization, tracking, or third-party sharing toggles that have no corresponding data governance implementation.
**Flow:** review scope → change preference → save confirmation.

#### S04 — Security Checkup
**Include:** guided checks for password, MFA, active sessions, recovery readiness, security alerts; progress; completed/needs-attention/unavailable states; links to canonical controls.
**Exclude:** separate duplicate controls, guaranteed safety score, marking an item complete without checking authoritative state.
**Flow:** Start/Resume → check → open canonical fix if needed → re-check → summary.

#### S05 — Privacy Checkup
**Include:** guided review of profile audience, content audience, connections, message contact, discovery, block/restricted controls; progress and summary.
**Exclude:** duplicate privacy settings or auto-changing privacy without explicit user consent.
**Flow:** Start/Resume → review one area → open canonical control → return/re-check → summary.

#### S06 — Device & Session Manager
**Include:** active session list, device/session detail, sign out selected, sign out other sessions, sign out all sessions, trusted devices if supported, emergency session lock if safely implemented.
**Exclude:** displaying session tokens, pretending a device is trusted without backend registration, UI-only logout.
**Flow:** select session → detail → sign out → impact confirmation → backend revocation → updated list. Protect recovery and current-session behavior.

#### S07 — Account Recovery Center
**Include:** recovery readiness, verified recovery contact status, supported recovery methods, recovery code link, can't-access-account guided request, request status.
**Exclude:** exposing secret answers/codes, unverified recovery changes, or promising recovery without verification.
**Flow:** choose recovery path → verification → request/status → next permitted action.

#### S08 — Notification Settings
**Include:** supported categories: Messages, Friend/Connection requests, Comments/Replies, Reactions/Mentions, content notifications where available, Education, Designer, Security Alerts, Push, Email, Quiet Hours; category-level controls and channel controls.
**Exclude:** notifications for nonexistent modules/features, duplicate message privacy controls, disabled AI messaging notifications, silent disabling of critical security alerts.
**Flow:** category → preferences → save/auto-save confirmation. Show channel unavailable if device/app permission is off, with OS-level guidance where applicable.

#### S09 — General Preferences
**Include:** Appearance & Theme, Display, Text Size, Accessibility, Language, Region/Date/Time, Media/Playback, Content/Feed preferences where supported, Reduced Motion.
**Exclude:** module-specific editor controls, duplicate central security/privacy controls, unavailable theme packs or unapproved third-party themes.
**Flow:** choose option → preview where meaningful → Apply/Save → confirmed state; language changes include fallback and confirmation.

#### S10 — Data & Permissions
**Include:** data overview, service permission links, device permission explanation, data access history where available, Download My Data request, Data Deletion Requests, retention information.
**Exclude:** duplicate Connected Apps registry, duplicate session records, hidden export copies, or claims that a request is complete before backend confirmation.
**Flow:** select data task → scope/review → re-authenticate where needed → submit → request status → verified completion/download.

#### S11 — Safety Center
**Include:** safety overview, links to Blocked Accounts and Restricted Accounts, reporting flows and status where supported, comment/interaction controls, message request safety, tag/mention controls, safety guidance.
**Exclude:** duplicate block/restriction records, fabricated report status, unapproved moderation controls exposed to ordinary users.
**Flow:** choose safety tool → canonical page or report wizard → review → submit → confirmation/status.

#### S12 — Connected Apps
**Include:** only actually connected/authorized services, granted permissions/scopes, connection state, last authorized access if available, revoke action, connection history if available.
**Exclude:** fictional integrations, credentials/secrets, duplicate connected-app registry under Data & Permissions.
**Flow:** select app → detail → inspect scopes → revoke → explicit confirmation → backend revocation → updated state.

#### S13 — Help & Support
**Include:** Help Center, FAQ, Report a Problem, Report an Account, Support Requests, Guidelines, About NEXTGEN; clear status and safe evidence upload if supported.
**Exclude:** promises of instant human support, unsupported contact channels, public disclosure of private support tickets.
**Flow:** topic → details → submit/review → confirmation → request detail/status where available.

### C. Cross-page options and exclusions

**Always include where relevant:** clear page title, short explanation, status, accessible control labels, Back, Cancel, Save/Apply, server-confirmed success/failure, unsaved-change warning, safe retry, and a help link to the relevant NEXTGEN explanation.

**Never add globally:** fake toggles; dead buttons; duplicate settings stores; hidden tracking; secret collection without purpose; misleading security badges; unsupported login methods; unapproved modules; copied platform-specific UI or text; admin/owner controls in ordinary user settings.

**Out of this Settings scope:** Admin Panel and Owner Panel; Dashboard and Subscription Management; Developer and Tools (excluded from current module scope); AI & Smart Messaging (disabled); Groups, Reels, Marketplace, Pages, Events, and Challenges (not part of the approved product inventory). Education and Designer remain approved modules. Other unrelated approved NEXTGEN modules are not removed by this Settings specification.

### D. Required developer deliverables

Before coding, developers must produce a route registry matching the page IDs, a page-component inventory, a settings ownership/source-of-truth map, permission matrix, action/confirmation matrix, and state/error matrix. During development, report each page as Implemented / Partial / Missing / Blocked with evidence. Do not mark architecture items as implemented merely because they are documented.

### E. Acceptance checklist

- Every included option has a purpose, canonical owner, destination route, save/action behavior, and success/failure state.
- Every excluded item is absent from ordinary Settings navigation unless the Owner later approves a scope change.
- No dead links, duplicate canonical settings, or dead-end child pages.
- Search, Quick Actions, contextual links, and direct URLs resolve to the same canonical route.
- Back navigation and unsaved-state behavior are consistent.
- Backend authorization and privacy enforcement are tested; client-side hiding alone is not security.
- The 16-hour block/unblock cooldowns are enforced server-side and cannot be bypassed through alternate routes.
- Sensitive flows require the appropriate re-authentication, verification, confirmation, and audit handling.
- Accessibility and responsive behavior are tested.
- All user-visible copy, iconography, and layouts are original NEXTGEN work and reviewed for third-party IP/license risks.

### F. Approval boundary

This document is an architecture/developer handoff. It does not authorize implementation, code changes, SQL migrations, test execution, Main merge, production deployment, or live Supabase changes. Those remain developer work subject to the Owner's established approval rules.


---

## NEXTGEN INTERNATIONAL LANGUAGE & LOCALIZATION ARCHITECTURE

**Owner direction:** NEXTGEN should support a broad international language catalogue, not just a small handful of languages. The language catalogue must be extensible and must not be hard-coded into individual screens.

**Important scope distinction:** This is a language/localization architecture and initial language catalogue. It does not mean every translation has already been written, reviewed, or shipped. A language may appear as selectable only when its translation coverage and quality state are accurately shown. Do not claim full translation coverage merely because a locale exists in the catalogue.

### 1. Initial international language catalogue

Create a centrally managed locale registry. The initial target catalogue includes the following language and regional-script options (regional variants are separate selectable locales only where they materially affect script, spelling, formatting, or user expectations):

**South Asia**
- Bengali — বাংলা (bn)
- English (India) (en-IN)
- Hindi — हिन्दी (hi)
- Urdu — اردو (ur)
- Punjabi — ਪੰਜਾਬੀ (pa)
- Gujarati — ગુજરાતી (gu)
- Marathi — मराठी (mr)
- Nepali — नेपाली (ne)
- Sinhala — සිංහල (si)
- Tamil — தமிழ் (ta)
- Telugu — తెలుగు (te)
- Kannada — ಕನ್ನಡ (kn)
- Malayalam — മലയാളം (ml)
- Odia — ଓଡ଼ିଆ (or)
- Assamese — অসমীয়া (as)

**East Asia and Southeast Asia**
- Chinese Simplified (zh-Hans)
- Chinese Traditional (zh-Hant)
- Japanese — 日本語 (ja)
- Korean — 한국어 (ko)
- Thai — ไทย (th)
- Vietnamese — Tiếng Việt (vi)
- Indonesian — Bahasa Indonesia (id)
- Malay — Bahasa Melayu (ms)
- Filipino — Filipino (fil)
- Burmese — မြန်မာ (my)
- Khmer — ខ្មែរ (km)
- Lao — ລາວ (lo)
- Mongolian — Монгол (mn)

**Middle East and Central Asia**
- Arabic — العربية (ar)
- Persian — فارسی (fa)
- Hebrew — עברית (he)
- Turkish — Türkçe (tr)
- Azerbaijani — Azərbaycan dili (az)
- Kazakh — Қазақ тілі (kk)
- Uzbek — Oʻzbekcha (uz)
- Kyrgyz — Кыргызча (ky)
- Pashto — پښتو (ps)
- Kurdish — کوردی (ku)
- Armenian — Հայերեն (hy)
- Georgian — ქართული (ka)

**Europe**
- English (United Kingdom) (en-GB)
- English (United States) (en-US)
- French — Français (fr)
- German — Deutsch (de)
- Spanish — Español (es)
- Portuguese (Portugal) (pt-PT)
- Portuguese (Brazil) (pt-BR)
- Italian — Italiano (it)
- Dutch — Nederlands (nl)
- Flemish/Dutch (Belgium) (nl-BE) where a distinct reviewed locale is justified
- Greek — Ελληνικά (el)
- Russian — Русский (ru)
- Ukrainian — Українська (uk)
- Polish — Polski (pl)
- Czech — Čeština (cs)
- Slovak — Slovenčina (sk)
- Hungarian — Magyar (hu)
- Romanian — Română (ro)
- Bulgarian — Български (bg)
- Serbian — Српски (sr; Cyrillic and Latin script variants where supported)
- Croatian — Hrvatski (hr)
- Bosnian — Bosanski (bs)
- Slovenian — Slovenščina (sl)
- Macedonian — Македонски (mk)
- Albanian — Shqip (sq)
- Danish — Dansk (da)
- Swedish — Svenska (sv)
- Norwegian Bokmål — Norsk bokmål (nb)
- Norwegian Nynorsk — Norsk nynorsk (nn)
- Finnish — Suomi (fi)
- Icelandic — Íslenska (is)
- Estonian — Eesti (et)
- Latvian — Latviešu (lv)
- Lithuanian — Lietuvių (lt)
- Irish — Gaeilge (ga)
- Welsh — Cymraeg (cy)
- Catalan — Català (ca)
- Basque — Euskara (eu)
- Galician — Galego (gl)
- Luxembourgish — Lëtzebuergesch (lb)
- Maltese — Malti (mt)
- Belarusian — Беларуская (be)

**Africa**
- Swahili — Kiswahili (sw)
- Amharic — አማርኛ (am)
- Hausa — Hausa (ha)
- Yoruba — Yorùbá (yo)
- Igbo — Igbo (ig)
- Somali — Soomaali (so)
- Oromo — Afaan Oromoo (om)
- Tigrinya — ትግርኛ (ti)
- Zulu — isiZulu (zu)
- Xhosa — isiXhosa (xh)
- Afrikaans — Afrikaans (af)
- Malagasy — Malagasy (mg)
- Kinyarwanda — Ikinyarwanda (rw)
- Lingala — Lingála (ln)
- Wolof — Wolof (wo)
- Sesotho — Sesotho (st)

**Americas and Caribbean**
- Spanish (Latin America) (es-419)
- French (Canada) (fr-CA)
- Haitian Creole — Kreyòl ayisyen (ht)
- Quechua — Runasimi (qu)
- Guarani — Avañe’ẽ (gn)
- Aymara — Aymar aru (ay)
- Nahuatl — Nāhuatl (nah) where a reviewed locale/variant is selected
- Inuktitut — ᐃᓄᒃᑎᑐᑦ (iu)
- Greenlandic — Kalaallisut (kl)

**Pacific and additional international coverage**
- Māori — Te Reo Māori (mi)
- Samoan — Gagana Sāmoa (sm)
- Tongan — Lea faka-Tonga (to)
- Fijian — Na Vosa Vakaviti (fj)
- Hawaiian — ʻŌlelo Hawaiʻi (haw)

This is the initial broad international target catalogue, not a claim that every language spoken worldwide is included. The registry must support adding further national, regional, Indigenous, minority, and community languages without changing the app architecture. Product owners may prioritize translation rollout based on verified translator capacity and user demand.

### 2. Locale registry requirements

Each locale record must contain:
- Stable locale identifier (BCP 47 preferred; ISO language/script/region subtags as appropriate).
- Native display name and a consistent secondary name where useful.
- Language/script/region metadata; never identify a language only by flag.
- Text direction: LTR or RTL.
- Translation coverage state: Not Started, In Progress, Review Required, Approved, Released, or Temporarily Unavailable.
- Translation version, reviewer/approval metadata, and fallback locale.
- Pluralization, number, date, time, calendar, currency display, and sorting conventions where relevant.
- Search aliases and accessible native pronunciation/name where available.

Do not conflate language with country. Users can choose a language independently of their country/region settings.

### 3. Language selection user experience

Canonical route: S09.5 Language.

Page options:
- Search languages by native name, English name, and supported alias.
- Browse grouped language catalogue; groups are organizational only and must not imply language ownership by a country.
- Show each language in its own writing system.
- Show a clear availability label: Fully translated, Partially translated, Coming later, or Unavailable.
- Preview language before applying.
- Apply language with confirmation and safe fallback.
- Keep Region, Date & Time separate under S09.6.
- Allow user to return to the prior language if the new locale makes navigation difficult.
- Persist the selected locale to the authenticated user's server-side preferences; use local state only as temporary UI state.
- Use the same selected locale consistently across supported NEXTGEN modules and shared navigation. Module-specific content may retain its original language and must be labelled appropriately.

### 4. Translation and localization policy

- All user-facing NEXTGEN-owned UI strings must use a translation-key system; do not scatter hard-coded English or Bengali text through individual pages.
- Maintain one approved source-language string catalog and translation files per locale.
- Translate navigation, buttons, forms, validation messages, security warnings, consent notices, notifications, empty states, errors, help content, accessibility labels, and legal/policy text before marking a locale fully translated.
- Do not machine-translate high-impact legal, privacy, account deletion, payment, safety, or security wording and publish without qualified human review.
- Preserve placeholders, plural rules, gender-neutral phrasing where appropriate, and variable interpolation safety.
- Never concatenate translated sentence fragments in ways that break grammar.
- RTL languages require full right-to-left layout support, correct bidirectional text isolation for mixed scripts, mirrored directional navigation where appropriate, and correct input alignment. Do not merely right-align text.
- Fonts must support the selected script, diacritics, combining marks, emoji fallback, and readable line height.
- Test truncation, wrapping, long translated labels, numerals, date/time formats, sorting, search, and accessibility on mobile and desktop.
- Use locale-aware formatting libraries and Unicode/CLDR data rather than hand-written country assumptions.
- User-generated content is not automatically translated unless a separate, explicitly approved translation feature is designed; never silently alter the author's original text.

### 5. Fallback and partial-translation behavior

- Every locale must have a declared fallback chain, normally a suitable regional parent and then the approved default locale.
- If a string is missing, fall back per string while clearly retaining the selected language; do not show a blank control or broken key.
- Do not label a locale Fully translated until all required critical UI and policy strings pass review.
- If critical security/privacy/account actions are not safely translated, use a clearly disclosed approved fallback for those strings and prevent misleading partial-language claims.
- Users can report a translation issue from the relevant page; report submission must not expose private content unnecessarily.

### 6. Accessibility, security, and privacy

- Language preference is private account preference data and must be scoped to the authenticated user.
- Validate locale identifiers against the supported registry; do not accept arbitrary markup or executable content as translations.
- Translation files must be treated as data, safely escaped, versioned, reviewed, and delivered through trusted release processes.
- Avoid using flags as language selectors; flags represent countries, not languages.
- Keep security-critical wording semantically consistent across locales and require review for changes.
- Do not infer the user's nationality, ethnicity, or location from selected language.

### 7. Developer handoff and acceptance criteria

1. Implement a centralized locale registry using stable BCP 47 identifiers and metadata.
2. Add the initial catalogue above, with accurate availability states; do not mark untranslated locales as Released.
3. Implement search, grouping, native-name display, preview, apply, confirmation, and fallback.
4. Persist the selected locale server-side per account and load it consistently across supported modules.
5. Externalize all user-facing strings into translation keys; avoid hard-coded text in page components.
6. Implement complete RTL behavior and test Arabic, Hebrew, Persian, and Urdu.
7. Verify fonts, pluralization, dates, times, numerals, sorting, mixed-script text, truncation, accessibility, and responsive behavior.
8. Provide a translation coverage report by locale and by module; identify untranslated and fallback strings.
9. Require qualified human review for security, privacy, legal, safety, account recovery, and destructive-action translations.
10. Add tests for locale switching, persistence, fallback, missing strings, invalid locale IDs, RTL layout, and cross-module consistency.
11. Report each locale as Catalogued / Translation In Progress / Review Required / Approved / Released. Do not describe catalogue inclusion as completed translation.
12. Do not claim all languages of the world are supported; keep the registry extensible and publish the actual supported list.

### 8. Approval boundary

This is an architecture and developer handoff only. It does not authorize code changes, translation publication, database migrations, tests, Main merge, production deployment, or live Supabase changes. The development team must implement and validate this specification under the existing Owner approval rules.
