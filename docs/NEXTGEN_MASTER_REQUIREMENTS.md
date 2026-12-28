# NEXTGEN — Master Requirements & Decision Register

> **Purpose:** Central record of requirements and decisions shared by the project owner.
>
> **Status rule:** A requirement in this document is not proof that it is implemented. Each item is labelled as a confirmed decision, planned requirement, rejected option, or current implementation status. Update this document when the owner changes a decision.

## 1. Project identity and working rules

- Project: **NEXTGEN**
- Repository: https://github.com/nextgen28012007-art/NEXTGEN
- Preferred Pages URL: https://nextgen-9b6.pages.dev
- Backend/source of truth: Supabase project **NEXTGEN**. Do not use localStorage as the source of truth; it is allowed only for temporary UI state.
- Preserve working features. Inspect the existing implementation and complete build/test logs before changing code.
- Fix only verified failures or incomplete requirements; do not make unrelated redesigns or refactors.
- Do not merge, deploy, or change live Supabase configuration/schema without the owner's explicit approval.
- Do not report a feature as implemented or a test as passed unless verified.
- The owner wants the complete 12-page mobile and desktop visual-test batch run together only after explicitly asking for testing. Do not run this visual batch piecemeal.

## 2. Platform modules

The platform's named modules/areas include:
- AI
- Tools
- Business
- Education
- Design
- Developer
- Community
- Account & Dashboard
- Admin Panel
- Subscription Management
- Login / Registration / Recovery

Each module must respect account permissions. The list is the platform scope; individual feature completeness must be tracked separately.

## 3. Visual design and navigation

### Confirmed design direction
- Use the established very-light sky-blue / white premium-blue visual direction.
- Use dark, readable text with clear contrast.
- Owner Panel direction: pure white.
- Header direction: darker sky blue.
- Keep the established page shell, typography, layout, navigation, and working animations unless the owner explicitly approves a change.
- Keep the original NEXTGEN branding/logo; do not replace it with an unrelated or generic AI-style logo.
- The header brand text is **NEXTGEN**.
- A subtle snow effect is desired across pages: small white flakes, slow and irregular movement, no long vertical trails. Snow may partially overlap the header brand.
- Do not add a “Watch Demo” button.
- Do not show “early interactive dashboard” wording.
- Logout must be easy to find.
- The My Profile navigation/action must work.
- Existing Login, AI, Education, Business, Community, and Dashboard layouts/functions must not be changed casually.

### Responsive behaviour
- Support mobile and desktop layouts.
- Maintain readable text, usable navigation, and consistent page design.

## 4. Authentication and account access

### Registration — confirmed
- New account registration is **email only**.
- Phone-number registration is not allowed.
- Email verification uses an **8-digit email OTP**.
- Registration steps should be separate pages rather than one crowded form.
- After successful account creation/verification, the user should enter the application automatically rather than being forced through a separate manual login.
- Generate a username automatically for a newly registered user.

### Login — confirmed requirement
- Allow **Email + Password** login.
- Also allow **linked phone number + Password** login for an existing account.
- Phone number must first be added/linked to an existing account.
- Phone login must not require SMS OTP.
- Phone login is not a phone-registration route.

### Phone number — confirmed requirement, security-sensitive
- A phone number may be added to an existing account and used as a login identifier.
- Do not use phone number as the account recovery identifier.
- Do not silently enable phone login until the Supabase Auth provider/configuration and security implications have been checked.
- If phone ownership is not verified, recycled or mistyped numbers can create account-access risk. Keep the feature safely gated until the owner approves the configuration and risk.
- Never expose a service-role key in browser code or implement insecure client-side email/phone account lookups.

### Forgot Password — confirmed
- Recovery is **email only**.
- Recovery uses an **8-digit email OTP**.
- A phone number alone must never be accepted for password recovery.

### MFA and session behaviour
- Authenticator/TOTP MFA is separate from email OTP; do not confuse their code lengths or flows.
- After logout, immediately redirect to Login.
- Refreshing after logout must keep the user on Login.
- Clear the authenticated session and prevent access to protected pages until the user signs in again.

## 5. Account, profile, and More menu

### Personal Details — Name Change (planned default rules)
- Add a **Change Name** option inside **Account → Personal Details**.
- This changes the user's profile/display name only. It does not change the username (@username), generated NEXTGEN ID, login email, or linked phone number.
- Show the current name in the form and let the user enter a new name.
- Accept Bengali and English names. Trim leading/trailing spaces and normalize repeated spaces.
- Name must contain 2–40 characters after trimming. Allow letters and normal name punctuation such as spaces, hyphens, apostrophes, and periods; reject blank names, URLs, markup/code, and abusive or impersonating content.
- Before saving, show a preview and ask the user to confirm the new name.
- Allow one successful name change every 55 days. Show the next eligible change date if the user is still within the cooldown. Do not consume the cooldown for invalid submissions or cancelled changes.
- A name change does not require an email OTP or SMS OTP; the user must already have an authenticated session. Apply normal session protections and server-side validation.
- Save the new name to Supabase as the source of truth. Do not rely on localStorage for the saved value.
- Update the name consistently anywhere the profile name appears, including profile header, posts/comments where names are dynamically displayed, notifications, and search results.
- Keep the previous name only in a private security/audit record if needed; do not expose name-change history publicly.
- Keep the username and generated NEXTGEN ID unchanged. Do not automatically rename the username.
- Rate-limit repeated requests and reject attempts to impersonate another person, use prohibited content, or bypass the cooldown.
- If the save fails, keep the existing name and show a clear error; never display success until Supabase confirms the update.

These are recommended planning defaults and remain subject to the owner's final approval before implementation.

- Profile information includes display name, username, email, optional phone number, and bio where supported by the existing schema/UI.
- A linked phone number is intended for login on an existing account.
- Remove **Download Account Data** from the planned Account Settings page.
- Remove the entire **Personal Workspace** section from More Menu for now.
- Do not show these removed Personal Workspace entries:
  - My Files
  - Notes & Documents
  - Tasks & To-do
  - Calendar
  - Bookmarks
  - Recently Used

## 6. Search system

### Confirmed search decisions
- Search mode: **Both** (support the agreed exact/partial matching behaviour).
- User ID: generated by the system.
- Search results must rank the exact entered name/match first, before case-insensitive matches.
- Uppercase and lowercase can be treated as equivalent for the later case-insensitive matching stage, but exact-case matches must appear first.
- Bengali and English must not be transliterated or treated as the same language.

### Search scope and privacy
- Search supports the agreed account identifiers such as username, display name, and generated NEXTGEN ID.
- Do not expose private email addresses or phone numbers in public search results.
- Search history, where implemented, must be private to the signed-in user and controlled by that user's own permissions.
- Apply rate limiting and privacy protections to search.

## 7. Community and social features

The Community scope includes social posts/feed, reactions, comments/replies, followers/following, user search, stories, notifications, and messaging.

### Feed and engagement
- Users should be able to create and manage posts.
- Posts support likes/reactions and comments/replies.
- Support following/unfollowing users.
- Keep social actions tied to the authenticated user and enforce access rules.

### Like/reaction selection
- A five-reaction option set was discussed as a possible direction.
- The exact five reaction names are **not recorded as a final confirmed list** in this register; do not invent them as an approved decision.

## 8. Story system

### Core story scope discussed
- Camera and Gallery selection
- Photo stories
- Video stories
- Story viewing
- Story expiration
- Story privacy controls

### Approved optional story features
The owner approved these optional features:
1. Location Sticker
2. Mention Friends
3. Link Sticker
4. Background Collection
5. Voice Story
6. Story Translation
7. Reaction Insights

### Not selected / rejected for now
- Save as Draft
- Accessibility Text
- Schedule Story
- Story Sharing

Do not add the unselected items as approved features without asking the owner again.

### Story music
- Provide music/song search.
- Provide personalized or relevant song recommendations.
- Use an authorized/licensed music provider or API.
- Store provider track IDs and metadata in Supabase rather than uploading/storing copyrighted audio files in the project's database/storage without rights.

## 9. Notifications

### Confirmed requirement
- Add a notification bell/item to the top navigation on desktop and mobile.
- Show an unread count.
- Provide a notification center.

### Notification types
- Likes/reactions
- Comments/replies
- New followers
- Mentions
- Story reactions
- New messages

### Notification controls
- Read/unread status
- Mark all as read
- Notification settings

## 10. Roles and permissions

The role model discussed:
- **Owner:** full platform access.
- **Super Admin:** permissions assigned by the Owner.
- **Admin:** narrower assigned permissions.
- **Moderator:** only the Moderator's own Business Tools workspace.
- **User:** normal user-facing features only.

Rules:
- The normal user panel must not contain the Admin Panel or admin functions.
- Owner Panel must be separate from the normal web user panel.
- Owner Panel is intended as a secure Android APK.
- Enforce permissions server-side; hiding UI alone is not authorization.

## 11. Subscription and payment

### Plans and prices supplied by the owner
- Pro: **৳186 per month**
- Business: **৳378 per month**

### Durations
- 1 month
- 6 months
- 1 year

### Payment providers
- bKash
- Nagad
- Rocket

### Required payment flow
1. User selects a subscription plan.
2. User selects a payment provider.
3. Open a separate payment-instructions page.
4. Show the correct receiver number/instructions.
5. Allow the user to copy the receiver number.
6. User submits the transaction ID (TxID) after payment.
7. Save the TxID and request details in the database.
8. Verify payment before activating the subscription.

Payment belongs under **Subscription Management**. Do not invent receiver numbers or mark a payment verified without evidence.

## 12. Security requirements

Security layers discussed:
1. Cloudflare Edge / WAF
2. Application-level firewall and protections
3. An additional third security layer

Security areas to verify:
- Cloudflare WAF / managed rules
- Rate limiting
- Content Security Policy (CSP), including report-only compatibility where relevant
- XSS-safe rendering and content sanitization
- AI message-size limits
- Session-abuse protection
- MFA
- Supabase Data API hardening
- Server-side authorization and RLS

Use free-plan capabilities where practical. Do not claim that a layer is active until configuration and tests confirm it.

## 13. AI, Tools, Education, Business, Design, and Developer

These are established platform areas. Their detailed feature lists should be expanded only from owner-approved requirements and tracked as planned/implemented separately. Do not treat generic example features as approved specifications.

## 14. Owner Panel and Android

- Owner Panel is intended to be a separate secure Android APK.
- The normal web user panel remains separate.
- Owner functions and permissions must not leak into the normal user interface.
- APK build/release status must be reported accurately; a planned APK is not a released APK.

## 15. Current known GitHub work — snapshot when this document was added

This section is a dated project snapshot and must be refreshed when the branch/PR changes.

- PR #31: Social navigation/layout work.
- PR #32: Social feed/messaging backend work.
- PR #33: Separate registration and password-recovery pages, plus related search/auth changes.
- PR #33 branch: `feature/separate-auth-recovery-pages`.
- PR #33 was open/draft at the time of this document.
- The known PR #33 head at the time of writing was `49e65d4e607c4083b5ccc8ac72b0ba1fce7a8eca`.

### Phone login code snapshot
The PR #33 branch had changes described as:
- Login accepts email or phone identifier and uses Supabase password sign-in.
- Bangladesh phone numbers are normalized to international format.
- Profile phone linking uses Supabase Auth `updateUser({ phone })`.
- A public configuration gate `phonePasswordLoginEnabled` remains `false`.
- Forgot Password remains email-only.
- UI/E2E assertions were added for email-only registration and phone-login UI.

**Important:** These code changes do not mean phone login is activated in production. The gate is false, and live Supabase Auth settings have not been changed.

### Search implementation snapshot
PR #33 description also records work for:
- Generated permanent NEXTGEN IDs in the `NG-########` format.
- Account search by username, display name, or NEXTGEN ID.
- Exact-case ranking before case-insensitive and partial matches.
- No Bengali/English transliteration.
- Search result privacy and rate limiting.
- Private per-user search history.
- A Home sidebar Search shortcut and a dedicated Search page.

The PR description records a database migration file:
`supabase/migrations/20261228113000_nextgen_user_search.sql`.

**Important:** The migration was not applied to live Supabase at the time of the snapshot. Review and explicit owner approval are required before applying it.

### Test/deployment status snapshot
- A previous PR #33 E2E run was reported as 26 passed, 1 skipped, 0 failed; it was a static/UI run, not a full real-Supabase phone-login validation.
- The latest known workflow run at the time of the earlier report was still running: https://github.com/nextgen28012007-art/NEXTGEN/actions/runs/52288695856
- No merge or deployment was performed as part of the work described in that earlier report.
- Do not reuse this snapshot as current status without checking GitHub.

## 16. Open items / verification checklist

- [ ] Verify the latest PR #33 head and current CI status.
- [ ] Inspect complete logs before changing anything if CI fails.
- [ ] Compare the changed profile script with the previous implementation to detect regressions.
- [ ] Verify all registration/recovery page navigation and validation.
- [ ] Verify that phone number cannot be used for registration.
- [ ] Verify Forgot Password rejects phone-only input and remains email-only.
- [ ] Verify phone linking/update/removal behaviour and duplicate-number handling.
- [ ] Confirm Supabase Phone Provider and Phone Confirmations configuration before considering phone login activation.
- [ ] Assess the account-takeover risk of unverified phone ownership.
- [ ] Perform real Supabase phone/password login tests only after safe configuration and approval.
- [ ] Review the NEXTGEN ID/search migration and obtain explicit approval before applying it to live Supabase.
- [ ] Verify search privacy, RLS, rate limits, and language/case ranking.
- [ ] Verify story music provider licensing and metadata-only storage.
- [ ] Verify notification read/unread and mark-all-as-read behaviour.
- [ ] Run the complete 12-page mobile + desktop visual batch only when the owner explicitly requests it.
- [ ] Obtain explicit approval before merge.
- [ ] Obtain explicit approval before deployment.

---

## Change-control note

When the owner gives a new or revised requirement:
1. Add it to the relevant section.
2. Mark whether it is confirmed, proposed, rejected, implemented, or pending verification.
3. If it conflicts with an older decision, preserve the history and mark the newer decision as the current one.
4. Never silently convert a proposal into an approved requirement.


## Profile System — confirmed owner decisions (2026-12-28)

### Profile header and identity
- Show Profile Photo, Cover Photo, Display Name, @Username, permanent NEXTGEN ID, Bio, optional Location, and Joined Date where available.
- Do not show a Verified Badge in the initial release; defer verification for a later phase.
- Profile Photo and Cover Photo can be changed independently.
- Photo flow: choose from Gallery or use the device Camera; preview and crop/position with zoom controls; explicitly save; allow removal. Store media in Supabase Storage, never localStorage. Failed uploads must leave the previous image intact.

### Profile sections
- Initial tabs: Posts, Photos, Stories, Liked Posts, Friends.
- Do not include Videos now; defer it.
- Do not include Story Highlights now.
- Friends is a separate relationship system from Followers and Following.
- Friends, Followers, and Following must be represented separately; their backend and counters must be implemented with privacy-safe access controls.

### Profile actions and exclusions
- Profile actions may include Edit Profile, Change Profile Photo, Change Cover Photo, Share Profile, and Copy Profile Link.
- Do not put Change Name or Change Username actions in the Profile actions area. Display-name changes remain in the separate Personal Details → Change Name page and keep the 55-day cooldown. Username changes are not part of this Profile flow.
- Do not include Profile QR Code, Website/Social Links, or Change Password on this Profile page.
- Do not show Verified Badge, Videos, or Story Highlights in the initial Profile UI.

### Implementation status
- Profile photo/cover editor UI and client upload logic are prepared on the PR #33 branch.
- Migration supabase/migrations/20261228195000_profile_media_storage.sql adds cover_path, the public profile-media bucket (3 MiB, JPEG/PNG/WebP), and owner-folder-scoped Storage policies. It has NOT been applied to live Supabase.
- The Profile page's Posts/Photos/Stories/Liked Posts/Friends tabs currently provide UI placeholders; live content, Friends/Followers/Following relationship backend, counters, profile visibility/privacy settings, and public profile browsing remain follow-up implementation work.
- Do not merge, deploy, or apply the Storage migration without explicit owner approval.
