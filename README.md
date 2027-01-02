# NEXTGEN Social

**A social platform built around people, privacy and community.**

NEXTGEN is an original social-media platform for Android and web. It offers a familiar social experience while maintaining its own brand, layout, navigation and product identity.

## User experience

The User Panel is a social app, not an All-in-One business workspace.

- Home feed with text and photo posts, audience controls, reactions and threaded comments.
- User profiles with profile and cover media, bio and personal details.
- Friends, friend requests, followers, following, search and blocking.
- One-to-one text messaging with member-scoped conversations.
- Notifications and account preferences.
- Search and community/group experiences.
- Dedicated More menu for Profile, Messenger, Groups, Friends, Reels, Marketplace, Pages, Parties, Settings, and Help & Support.

The mobile primary navigation stays at the top of the screen: Home, Friends, Create, Messages, and More.

## Android app

- Android package: `com.nextgen.user`.
- Minimum Android SDK: 26.
- User app assets are bundled locally in the APK; social data is loaded from the backend.
- The User Panel must not include Owner/Admin routes, screens, controls, scripts, or navigation.
- Photo selection uses the Android system file picker. The WebView does not receive broad filesystem access.
- The launcher icon is a NEXTGEN-specific vector asset.

## Backend and privacy

- Supabase PostgreSQL is the source of truth for user and social data.
- Supabase Auth manages identity and sessions.
- Row Level Security and server-side authorization protect every private operation.
- Storage buckets containing user media remain private; signed access is granted only after authorization.
- Direct messages are readable only by conversation members.
- Profile search returns public profile fields only, never private email or phone fields.
- Only the Supabase publishable key may be included in the client. Service-role keys, secret keys, and privileged credentials must never be placed in the app, website, or repository.
- User data is not stored in LocalStorage as a replacement for backend persistence. Browser storage may be used only for short-lived interface state and the Supabase-managed session.

## Separate Owner Panel

The Owner/Chairman Panel is a separate, privileged product and is not part of the User Panel. Administrative permissions are enforced by the backend, not by hiding buttons in the client. The Owner Android app is developed only after the User APK is complete and verified.

## Build and release rules

1. Build the User APK from the dedicated Android project.
2. Verify the bundled assets contain no Admin UI or privileged credentials.
3. Run automated browser and Android checks.
4. Test sign-in, profile, feed, friends, messaging, media access, privacy and logout.
5. Deliver the User APK only after required tests pass.
6. Do not merge or deploy an incomplete build.

## Current implementation status

The social backend already contains feed, friend graph, direct messaging, profile and privacy migrations. The Android wrapper and social UI are being brought into alignment with that backend. A successful APK compilation alone is not proof that every user workflow is complete; each feature must pass functional and authorization tests before release.
