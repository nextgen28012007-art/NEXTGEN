# NEXTGEN Friends and Social Graph rollout

## Included
- Dedicated `/friends/` page with separate Requests, Friends, Followers, Following, Find People, and Blocked sections.
- Friend request send, accept, decline, cancel, and unfriend actions.
- Follow and unfollow actions.
- Block and unblock actions. Blocking removes friendship/request and follow edges in both directions; unblocking does not restore old connections.
- Search by display name or username only. Search/list RPCs return only user ID, display name, username, and avatar path; email and phone are not returned.
- Paginated relationship lists (50 rows per request), counts, and Realtime subscriptions for the signed-in user's graph changes.
- Home, Profile, and Messaging links to the Friends page.

## Database migration
- File: `supabase/migrations/20261228153000_friends_social_graph.sql`
- Creates `social_friend_requests`, `user_follows`, and `user_blocks`.
- Enables RLS and defines participant/owner policies and least-privilege grants.
- Prevents self-connections, duplicate active friend requests, and new edges between blocked users.
- Blocking cleans up existing friendship and follow edges.
- Adds authenticated-only, fixed-search-path RPCs for minimal directory search, relationship lists, request lists, and counts.
- Adds relationship tables to `supabase_realtime` when publication is available.

## Live database status
The migration is committed to this feature branch only. It has **not** been applied to the live NEXTGEN Supabase project. Live inspection before this implementation found no existing public Friends/Follow/Block tables, so the page will show a database error until the migration is reviewed and applied by the Owner.

The RPCs use `SECURITY DEFINER` because `user_profiles` currently allows users to read only their own profile row. Each RPC has an empty `search_path`, requires `auth.uid()`, returns only minimal public directory fields, and is executable only by `authenticated`. Supabase's security advisor may flag authenticated SECURITY DEFINER functions for manual review; inspect each function before applying the migration.

## Verification
- Playwright static page/navigation checks and migration guard assertions are in `tests/e2e/friends-social-graph.spec.ts`.
- Full browser CI is configured to run for this branch.
- Real two-account interaction tests against the new schema still require applying the migration to a development/test database and dedicated test accounts.
- No live database migration, PR merge, or production deployment has been performed.
