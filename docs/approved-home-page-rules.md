# NEXTGEN Home Page — Approved Product Rules
**Status:** Finalized by the user on 2027-01-02. This document is the implementation source of truth for the Home Page only.

## Global navigation (fixed)
- Top header: NEXTGEN wordmark in blue `#1686D1` on the left; Search and three-line Menu on the right.
- Directly below: one fixed/sticky top row of five icon-only destinations, in this exact order: Home, Friends, Messages, Notifications, Profile.
- No labels under navigation icons. Do not add Create, Reels, Marketplace, or More to this row. Search opens Search Page; Menu opens More Menu.
- Do not mix the contents or navigation of other pages into Home.

## Home content order
1. Post Composer
2. Stories
3. News Feed immediately after Stories
- No Friend Suggestion card between Stories and News Feed.
- One Smart Feed stream, no visible feed tabs and no visible “For You” label. Include friends and followed accounts. The user's own posts appear in the same stream; Profile → Posts lists the user's own posts.
- Infinite scroll only; no Load More button. Show a loading indicator and a clear end-of-feed message.

## Post Composer
- Text-only, photo-only, and text+photo posts are supported.
- Up to 3 photos per post. Video posting/upload is absent and disabled.
- Audience: Public, Friends, Only Me.
- Tapping Post publishes directly; no Admin approval workflow.
- The owner can later edit/delete their own post and change its audience.
- Persist posts and media through the existing Supabase backend; Supabase is the source of truth. Do not use localStorage as persistent data storage.

## Stories
- Large Facebook-style horizontal story cards in one horizontally scrollable row.
- Own Story card actions: Add Photo, Write Text, Add Song (NEXTGEN Music Library only), Share Story. Video Stories are not supported.
- Stories remain active for 24 hours, then disappear from active Stories.
- Viewer actions: React, Reply, Send Message, Story Share, Report Story.
- Story reports enter the Admin/Chairman Review Queue.
- Only the Story owner can see the viewer list, viewer names, and total count.
- Story audience: Public, Friends, Custom (selected friends).
- The owner can delete their own Story before expiry; cannot delete another user's Story.

## Feed posts and interactions
- Supported post types: Text, Photo, Text+Photo, Link Post. No video posts.
- Two-photo grid layout: two images side by side. Tapping a photo opens a full-screen viewer; swipe through the same post's photos. Maximum 3 photos; layout for 3 photos must not contradict the two-photo rule.
- Seven reactions: Like, Love, Care, Haha, Wow, Sad, Angry.
- Comments, replies, reactions to comments, and nested replies are supported.
- Share menu contains only: Share to Friends, Send in Messenger, Copy Link. No Share to Feed.
- Three-dot menu: Edit Post (own only), Delete Post (own only), Hide Post, Report Post, Unfollow User. No Edit/Delete on others' posts.
- Hide Post removes the post only from the current user's Feed; it does not delete the original or unfollow its author.
- Report Post sends the post and reason to the Admin/Chairman Review Queue. Reporter identity is not exposed to ordinary users.
- Display total reaction, comment, and share counts; reaction icons/counts and reactor names/list.
- Reactions/comments/replies to the user's post or comment create Notifications Page notifications; tapping opens the relevant post/comment.
- Tapping an author's name/avatar opens that person's accessible Profile while the viewer remains signed in as themselves. Back returns to Feed; privacy rules apply.

## Profile preview from Feed
- Profile sections: Posts, About, Photos, Friends, Followers; visibility follows privacy settings.
- Header: Cover Photo, Profile Picture, name, Bio, Friends count.
- Own profile shows Edit Profile. Another person's profile shows Add Friend / Message according to relationship.

## Seven additional Feed decisions (all approved)
1. Pull-to-refresh: pull down at the top to reload the Feed.
2. Post time: show relative time (e.g. 5 minutes ago, 1 hour ago, yesterday).
3. Edited label: show “Edited” on an edited post.
4. Tagging and @Mention: neither feature is included.
5. Link Preview: link posts automatically show an appropriate image, title, and short description.
6. Comment sorting: user can switch between Most Relevant and Newest First.
7. Feed recovery: show an error message and Retry action when loading fails.

## Hashtags (approved separately)
- Hashtags such as #NEXTGEN, #Education, and #Technology can be included in posts.
- Hashtags are clickable; tapping/searching a hashtag shows posts containing that hashtag.
- Hashtags are distinct from tagging people and @mentions, which remain excluded.

## Implementation and verification constraints
- Implement only this approved Home Page scope; do not import obsolete Home rules or mix Friends/Messages/other-page features into Home.
- Inspect existing source and complete test/build logs before modifying code. Preserve working functionality.
- Preserve the existing Supabase project, database, data, Auth, Storage, migrations, Edge Functions, and RLS policies; never reset, delete, or replace them. Add migrations only when necessary and non-destructive.
- Run relevant tests and inspect full results. Do not claim implementation or tests passed unless verified.
- Do not merge the PR or deploy to production without the user's explicit approval.
