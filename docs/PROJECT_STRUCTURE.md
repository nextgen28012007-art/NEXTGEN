# NEXTGEN Repository Structure — Actual Mainline Layout

**Reviewed:** 2026-12-29  
This document describes the repository that exists; it is not a proposed Laravel application tree.

```text
NEXTGEN/
├── index.html                    # Home / social feed
├── profile/                       # Public-facing own profile and personal details
├── friends/                       # Friend graph, requests, followers, blocks
├── messaging/                     # Direct text messaging
├── features/                      # Workspace catalogue
├── more/                          # Secondary account/support/security navigation
├── search/                        # Global page/feature search
├── ai/                            # NEXTGEN AI chat UI
├── business/                      # Business workspace UI
├── education/                     # Education workspace UI
├── design/                        # Design Studio UI
├── community/                     # Community UI (rollout decision tracked separately)
├── tools/                         # Legacy; excluded from approved active scope
├── developer/                     # Legacy; excluded from approved active scope
├── account/                       # Ordinary User Panel only
├── payments/                      # Plans, checkout and payment instructions
├── workspace/                     # Personal tasks and notes
├── assets/
│   ├── brand/                     # NEXTGEN brand assets
│   ├── css/                       # Shared and module styles
│   └── js/                        # Shared application scripts
├── database/
│   ├── mysql/                     # Historical MySQL reference; not active database
│   └── supabase/                  # Earlier migration source history
├── supabase/
│   ├── functions/                 # Edge Function source
│   ├── migrations/                # Newer canonical Supabase migration source
│   └── tests/                     # SQL security/regression tests
├── backend/
│   └── API_CONTRACT.md            # Supabase-native API contract; no Laravel API server
├── server/                        # Legacy server scaffold; not the active runtime
├── firebase/                      # Historical Firebase artifacts; not active backend
├── owner-android/                 # Separate Android artifact; not User Panel
├── tests/e2e/                     # Playwright browser tests
├── docs/                          # Architecture, blueprints, security and rollout docs
├── .github/workflows/             # CI and APK workflows
├── _headers                       # Cloudflare Pages response-header configuration
├── _redirects                     # Cloudflare Pages redirects
└── wrangler.jsonc                 # Cloudflare Worker configuration
```

## Configuration and secret boundary

- Ordinary pages currently load the shared public Supabase browser configuration from admin/config.js. On the Admin-deferral branch, all Admin UI pages/scripts/styles are removed; this file is retained only because ordinary app pages still import it.
- The publishable key and project URL may be present in browser code. Service-role keys, secret API keys, SMTP credentials, database passwords and payment secrets must never be committed or sent to the browser.
- Do not remove admin/config.js until every ordinary-page import has been migrated to a neutral shared path and tested. The filename does not make it an Admin Panel.
- No Laravel application tree, custom REST route handler set or active MySQL connection is present in the current architecture.
- Supabase migration source history is split between database/supabase and supabase/migrations. Before a new schema change, reconcile the source files with the live migration history and use one approved migration workflow; do not blindly replay old SQL.

## Product scope note

Tools and Developer folders are legacy and excluded from the approved active scope. Their presence in Git is not permission to advertise or extend them. Admin UI files are removed on the Admin-deferral branch. No Admin/Owner screen or route belongs in the ordinary User Panel.

## Key documentation

- docs/ARCHITECTURE.md — authoritative architecture.
- docs/PAGE_BY_PAGE_BLUEPRINT.md — route/page specification and status.
- docs/BUTTON_NAVIGATION_MAP.md — visible controls and expected actions.
- backend/API_CONTRACT.md — current Supabase-native API contract.
- docs/DATABASE_API_SECURITY_VERIFICATION.md — live read-only database/API/security audit.
- docs/FINAL_INTEGRATION_MATRIX.md — remaining test and release gates.
