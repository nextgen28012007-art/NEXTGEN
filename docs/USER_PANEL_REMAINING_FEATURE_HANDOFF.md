# NEXTGEN User Panel — Remaining Feature Architecture Handoff
**Status:** Product/UI architecture handoff only; not implementation or test evidence.
**Scope:** Ordinary User Panel. Admin, Owner, Super Admin and Moderator panels remain deferred and excluded.
**Rule:** New implementation only. Existing/legacy source remains read-only. Any proposed reuse requires the Owner's prior approval.

## Delivery order
1. Finish social journeys: post detail, comments/replies, sharing, public member profiles, Find People, Followers/Following, block/cooldown UX, privacy-aware search and notifications.
2. Complete account pages: Settings, Security, Privacy, Activity, Help and Subscription Management/payment instructions.
3. Complete Education's dedicated pages and assessment journeys.
4. Complete Design workspace, editor, projects and exports.
5. Complete Business workspace and tenant-scoped store operations.
6. Complete Community groups, topics/Q&A, discovery and activity.
7. Consolidate navigation, empty/error/permission states and page-to-page links.
8. After feature implementation, Owner and Developer test features one by one. Preview follows successful verification. Production requires explicit Owner approval.

## Social platform — remaining journeys
### Post detail and discussion
Entry: Home post → Comment count / View all comments. Screen order: post header and audience → full post body/media → Like/Comment/Share row → comments → comment composer. Actions: Like/Unlike, Comment, Reply, Edit/Delete own comment, Report other content, Share. Start with one reply level. Recheck access for post, comments, media and share destination. Share must never widen the original audience. Include loading, empty, submitting, retry and private/deleted-content states.
### Share dialog
Entry: Share on feed card or post detail. Order: original attribution → Copy Link or Share to Feed (if enabled) → optional message → permitted audience → confirm. Outcome: canonical link copied or share record created. Private content cannot become public.
### Public member profile
Entry: author/avatar, People result or Friends list. Order: profile header → relationship actions → Overview, Posts, Photos, About, Friends tabs. Actions: Add/Cancel Friend, Accept, Follow/Unfollow, Message, Report, Block as permitted. Keep viewing another member separate from own-profile editing. Respect field-level and tab-level privacy.
### Friends workspace
Tabs: Friends; Friend Requests; Sent Requests; Find People; Followers; Following; Blocked Accounts. Find People row: avatar, name, permitted mutual context, Add Friend/Follow. Followers: profile link and permitted remove/block actions. Following: profile link and Unfollow. Blocked: permitted profile link and confirmed Unblock. After A unblocks B, A cannot block B again for 16 hours; backend/database is authoritative and UI shows remaining cooldown. Unblock does not restore friendship. Define empty states for every tab.
### Search
Entry: global header search. Order: query → scope tabs → filters → results. Scopes: People, Posts, Community, Business/Stores, Education/Courses (only enabled/discoverable types). Results open only permitted profiles, posts, groups, stores or courses. Apply audience, privacy, block, membership and tenant rules before returning data; never expose private snippets.
### Notifications
Categories: Friend Requests, Likes, Comments/Replies, Shares, Follows, Messages (metadata only), Account/Security, Platform. Each item shows event type, safe summary, time and unread state. Actions: open destination, mark read, mark all read, paginate. Recheck permission at destination; private message/post content must not leak through previews.

## Account pages
### Settings
Entry: More → Settings. Sections: General (language, appearance, accessibility), Account details, Notification preferences. Actions: Edit, Save, Cancel. Sensitive account changes require confirmation and fresh authentication where appropriate. Include unsaved, saving, saved, validation and server-error states.
### Security
Entry: More → Security. Sections: Password/Recovery, Authenticator/MFA, Active Sessions, Recent Security Activity. Actions: change password, setup/verify MFA, revoke session, recovery. Never display secrets after setup or show a protection badge without verified backend state.
### Privacy
Entry: More → Privacy. Sections: default post audience, profile visibility, friends-list visibility, search/discovery visibility, blocked accounts shortcut. Changes must map to actual backend policies; UI-only toggles are not enforcement.
### Activity
Entry: More → Activity. Tabs: Posts & Comments, Likes, Follows/Friend Changes, Account Activity. Show only the signed-in user's own activity; paginate and apply an explicit retention policy.
### Subscription Management
Entry: More → Subscription Management. Order: current plan/status → plan comparison → duration → bKash/Nagad/Rocket → Continue → dedicated payment-instructions page → transaction history. Plans: Free, Pro ৳186/month, Business ৳378/month; durations 1 month, 6 months, 1 year where offered. Instructions page shows selected plan, amount, provider, trusted-config receiver number, Copy Number, instructions, TxID form and submit status. Missing receiver configuration blocks checkout. TxID is not proof of settlement; only trusted verification activates a paid plan. History shows date, plan, provider, amount, masked TxID, status and reference.

## Education — dedicated pages, not one long dashboard
School: class/grade → subjects → resources → practice → progress.
College: level/year/group where applicable → subjects → resources → assessments.
Polytechnic: technology/department → semester → subjects → practical/lab resources → class videos → practice.
University: institution/program → year/semester → department/course → resources → assessments.
Skills: categories → learning path → practical activities/projects → progress.
Online Courses: catalogue → filters → course detail/syllabus → enrolment → My Learning.
Education AI: generate new questions and create/administer practice tests or exams only. It must not tutor, explain lessons, solve/explain mathematics or explain exam answers. Flow: track/topic/level → question count/type/difficulty → generate → review → configure test → publish/assign only for authorized roles → administer. Chat context is session-only, cleared on exit, and not stored in Supabase. Persist test/results only where required.
Practice Tests & Exams: available tests → detail/instructions → start → answer → review unanswered → submit confirmation → result. Define timer authority, autosave, resume, attempt limits, randomization and result release before implementation.
Results: attempt history → filters → result detail. Distinguish pending, submitted, auto-graded and manually reviewed. Do not expose protected answer keys or prohibited explanations.
Official Video Classes: Owner enters YouTube URL → validate/normalize → preview → confirm → publish to selected category/course. Learners open external video. No arbitrary HTML embeds.

## Design workspace
Pages: Design Dashboard, Template Gallery, Editor, My Projects, Assets, Export History. Dashboard: Create New, recent projects, templates, assets and exports. Editor: top toolbar (Back, project title, undo/redo, save state, export), left tools/assets, central canvas, right properties. Actions: choose template, add/edit/delete elements, undo/redo, save, export. Projects private by default. Temporary project data/assets in Supabase expire and are permanently deleted no later than 48 hours after last edit/activity, including related temporary assets/caches under NEXTGEN control. Exports download directly to device and are not stored in Supabase. Use original/licensed assets.

## Business workspace
Tabs: Overview, Store Profile, Products, Inventory, Orders, Customers, Invoices, Services, Team & Access, Reports, Settings. Overview shows relevant business summary and shortcuts. Products: list → add/edit/archive → save. Inventory: stock list → adjust with reason → confirm → history. Orders: list → detail → permitted state transition → confirm; define state machine first. Customers: list → detail → order/invoice history with private contact data protected. Invoices: create → line items → preview → issue → history. Services: list → create/edit/archive. Team: invite → assign explicit workspace permission → revoke. Reports: filters → summary/table → export only if approved. Settings: store preferences. Every record is tenant-scoped; no cross-tenant access. Moderator access is limited to their own assigned business tenant/actions. Never mark payment paid without trusted verification.

## Community workspace
Pages/tabs: Community Feed, Groups, Topics & Q&A, Discover, My Activity. Feed: discussion composer → post → feed → comment/reply/report. Groups: discover → detail → join/request → group feed → members → settings for authorized group owners/moderators. Topics: browse → open question → reply. Discover: search/filter public groups/topics. My Activity: own posts, replies and memberships. Group roles remain group-scoped; privacy, block and report rules apply. Voice/video calling remains deferred.

## Navigation and release guardrails
Primary nav: Home, Profile, Friends, Features, More. Header: Search, Messages, Notifications, Account. Features is a directory; each module card opens a dedicated workspace. More contains account/settings/security/privacy/activity/subscription/help destinations. Do not add Admin/Owner/Super Admin/Moderator UI or routes to the User Panel. Do not re-add Developer or Tools unless the Owner explicitly reverses the earlier removal decision. Each page defines responsive layout, every action's destination, loading/empty/error/success/denied states, accessibility, ownership and privacy. This file is architecture only; implementation, testing, Supabase changes and deployment are separate activities.