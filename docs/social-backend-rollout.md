# NEXTGEN Home Feed and Messaging backend rollout

This feature is delivered as a migration and browser integration. It is intentionally not activated in the production Supabase project until an authorized rollout.

## Before rollout

1. Review `supabase/migrations/20261228170000_home_feed_and_direct_messaging.sql`.
2. Confirm the intended Supabase project is NEXTGEN (`pmxplsuezcyxcvypvkmt`).
3. Apply the migration only after explicit approval. Do not paste service-role credentials into browser code.
4. Confirm the `home-feed` Storage bucket exists, is public-read, has a 1 MiB limit, and allows only JPEG, PNG, and WebP.
5. Confirm the `public` schema is exposed through the Data API and the new tables have RLS enabled.

## Home Feed checks

- Signed-out visitor: can read public posts and public post images.
- Signed-in user: can publish text-only posts or a post with one JPEG/PNG/WebP image up to 1 MiB.
- Uploads are stored under the authenticated user's UUID folder.
- A user can like/unlike and add text-only comments.
- A user can delete only their own posts, comments, and likes.
- Try an image larger than 1 MiB and a disallowed MIME type; both must be rejected.

## Messaging checks

Use two separate test accounts, plus a third account for the isolation check.

- Account A can search for Account B without reading private profile fields.
- A and B can open one private one-to-one conversation and exchange text messages up to 4,000 characters.
- Reopening the same pair must reuse the existing conversation.
- Account C must not be able to list, read, or insert messages into A/B's conversation.
- Verify realtime delivery and reload history after reconnecting.
- Signed-out visitors must be sent to the sign-in page.

## Automated checks

The Playwright smoke tests validate the Home Feed and Messaging page controls. They do not replace the authenticated multi-user database checks below.

## Current rollout status

- Migration committed to the feature branch only.
- No migration has been applied to the live Supabase database.
- No production deployment or merge has been performed.
- Browser smoke tests cover the Home Feed and Messaging page controls; backend integration requires the approved migration and authenticated multi-user tests above.
