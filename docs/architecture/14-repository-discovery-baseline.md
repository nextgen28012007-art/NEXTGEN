# 14 — Repository Discovery Baseline (Documentation-Only Audit)

**Audited branch:** `docs/nextgen-complete-architecture-handoff`  
**Audit type:** Read-only inspection of repository paths and selected HTML entry points.  
**Important:** This is a static repository snapshot. It does not inspect live Supabase, deployed Cloudflare behavior, browser runtime, or test results. It makes no source-code changes.

## 1. Evidence inspected

Top-level folders and files observed include: `account/`, `admin/`, `ai/`, `business/`, `community/`, `database/`, `design/`, `developer/`, `education/`, `features/`, `friends/`, `messaging/`, `more/`, `owner-android/`, `payments/`, `profile/`, `saved/`, `search/`, `stories/`, `supabase/`, `tests/`, and `tools/`.

Selected entry points read:
- `index.html`
- `account/index.html`, `account/settings.html`, `account/security.html`, `account/privacy.html`, `account/subscription.html`
- `profile/index.html`
- `messaging/index.html`
- `education/index.html`
- `design/index.html`
- `more/index.html`
- `admin/index.html`

Supabase migration filenames observed:
- `20261223163142_owner_managed_youtube_education_classes.sql`
- `20261223163423_consolidate_education_class_read_policies.sql`
- `20261225045409_add_payment_request_rate_guard.sql`
- `20261225094500_third_firewall_restrict_extension_stats_and_future_grants.sql`
- `20261228100000_enable_home_feed_realtime.sql`
- `20261228130000_messaging_query_indexes.sql`
- `20261228153000_friends_social_graph.sql`
- `20261228170000_home_feed_and_direct_messaging.sql`
- `20261228190000_social_platform_completion.sql`
- `20261228193000_messaging_unread_and_block_aware_search.sql`
- `20261228194500_move_social_rpc_implementations_private.sql`
- `20261228195000_home_feed_replies.sql`
- `20261228200000_home_feed_reactions.sql`
- `20261229130000_home_feed_feedback_and_reports.sql`
- `20261229133000_home_feed_stories.sql`
- `20261229140000_home_feed_saved_posts.sql`

Migration filenames prove only that files exist in this branch. They do not prove that they have been applied to a live Supabase project.

## 2. Observed current repository-to-target mapping

| Area | Observed repository evidence | Architecture mapping status |
|---|---|---|
| Home/Feed | Root `index.html` loads social platform, home-feed and home-stories modules | Partial mapping; full runtime behavior requires tests |
| Profile | `profile/index.html` and `profile/profile.js`; page presents a signed-in user's profile editor | Partial; canonical visitor/owner route behavior not evidenced by this page alone |
| Friends | `friends/index.html`, `friends.js` | Page exists; full friend/follow/block state machine needs code and test review |
| Stories | `stories/editor.html`, `stories/viewer.html` | Entry pages exist; full archive/highlights and lifecycle verification pending |
| Messaging | `messaging/index.html`, `messaging.js`; visible page describes one-to-one text conversations | Partial; M02–M11, group/channel and call capabilities not evidenced by this entry page |
| Notifications | `account/notifications.html` | One page exists; N01–N05 separation not evidenced |
| Education | `education/index.html`, `education.js`; page combines course catalogue, video classes and My Learning sections | Partial; E00–E09 separate page architecture not represented by this one entry page |
| Designer | `design/index.html`, `design.js`; editor, save and export controls are visible | Partial; D00–D10 separate route/page coverage not evidenced |
| Account | Account profile, settings, security, privacy, activity, data, help, workspace and subscription files exist | Partial; canonical S00–S13 mapping not evidenced |
| Administration | `admin/index.html` and account/payment/community/role admin pages | Partial; separate Owner/Super Admin/Admin/Moderator permission enforcement requires audit |
| More Menu | `more/index.html` contains links to Account Dashboard and Subscription Management | **Conflict:** latest Owner menu decision excludes both from the general More Menu |
| User Panel | `account/index.html` links to Dashboard and Subscription & Billing | Existing user-panel content; not the same thing as the More Menu. Do not remove without a separate explicit scope decision |
| Settings | `account/settings.html` currently exposes a language preference and says appearance/notification controls are not yet connected | Partial |
| Security/MFA | `account/security.html` displays a 6-digit authenticator-code field | **Needs reconciliation:** compare with the latest Owner-approved MFA digit-length requirement before implementation |
| Legacy module folders | `developer/` and `tools/` folders still exist in this branch | They remain repository artifacts; their presence does not restore them to the approved product scope |

## 3. Confirmed repository discrepancies requiring an implementation plan

1. **More Menu:** `more/index.html` still links to Account Dashboard and Subscription Management. This is a direct mismatch with the latest More Menu decision. It is documented here only; no source file was changed.
2. **Messages breadth:** the current messaging entry page visibly describes one-to-one text conversations. The architecture now includes groups/channels and one-to-one/group voice/video calling inside Messages. Do not claim those features are implemented based on the entry page.
3. **Education page structure:** current entry page is a combined workspace with course filters, official video classes and My Learning. It does not demonstrate the full dedicated E00–E09 page family or all six approved learning tracks.
4. **Designer page structure:** current entry page is a single editor-oriented workspace. It does not demonstrate separate D00–D10 pages or prove the 48-hour temporary-data deletion lifecycle.
5. **Settings:** the current settings page is language-only. The full canonical S00–S13 registry is not demonstrated by this page.
6. **MFA:** the current HTML uses a 6-digit code pattern. Reconcile against the latest Owner decision before any code change; do not silently alter a working auth flow.
7. **Profile:** current entry page is titled “My Profile” and presents an owner editor. It does not by itself demonstrate the canonical visitor-mode profile route and full profile content model.
8. **Administration:** an Owner dashboard entry page exists, but separate role-specific workspace and scope enforcement require server-side and RLS evidence.

## 4. Do not infer or perform these actions from this audit

- Do not delete `developer/` or `tools/` folders as part of this documentation-only audit.
- Do not delete the account Dashboard or Subscription & Billing pages based solely on the More Menu exclusion.
- Do not apply any migration or change live Supabase.
- Do not alter authentication/MFA configuration.
- Do not merge to Main or deploy.
- Do not report any feature as implemented, tested or live verified without evidence.

## 5. Remaining evidence required for true technical reconciliation

- Full route/path inventory including JavaScript-created navigation and deep links.
- Full component and event-handler inventory for each page.
- Supabase schema, RLS, grants, views, functions, triggers, storage buckets and publication inventory.
- Migration application status from the actual linked project, without applying changes.
- Test names/results and full CI logs for the branch.
- Role-based end-to-end tests with separate Owner, Super Admin, Admin, Moderator and normal-user accounts.
- Actual mobile/tablet/desktop screenshots and accessibility checks.
- Country/language mapping evidence and translation coverage.

**Conclusion:** The canonical architecture documentation is now more complete, but this read-only audit identifies real implementation gaps and conflicts. Those gaps must remain visible to developers; documentation must not disguise them as completed functionality.
