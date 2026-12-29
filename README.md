# NEXTGEN

**One Platform. Endless Possibilities.**

NEXTGEN is a bilingual (বাংলা + English) platform for social connection, learning, business and creative work.

## Current approved application scope

- Core social experience: Home, Profile, Friends, Messaging and More.
- NEXTGEN AI.
- NEXTGEN Business.
- NEXTGEN Education — School, College, Polytechnic, University, Skills and Online Courses, with a dedicated NEXTGEN Education AI.
- NEXTGEN Design.
- Community, subject to its separately tracked availability/rollout decision.
- Ordinary User Panel and account services.
- Payment and subscription records, where enabled.

Tools and Developer are excluded from the approved active scope; existing folders are legacy code and must not be re-advertised or extended without a scope reversal.

## Administration UI is deferred

The Admin UI pages, scripts and styles have been removed on branch chore/defer-admin-panel. PR #44 is open and not merged. Until it is merged, main and Production still contain the prior Admin UI.

- No Admin Panel, Owner Panel, Super Admin, Admin or Moderator UI belongs in the ordinary User Panel or current navigation.
- Do not create a new Admin blueprint, page, menu or route unless the Owner explicitly requests that work again.
- admin/config.js is retained only as shared public Supabase browser configuration because ordinary pages still import it. It is not an Admin UI page and contains no service-role secret.
- Existing private authorization/database groundwork was not modified by the Admin UI removal.

PR: https://github.com/nextgen28012007-art/NEXTGEN/pull/44

## Active technical architecture

- Frontend: static HTML, CSS and JavaScript modules.
- Identity: Supabase Auth.
- Source of truth: Supabase PostgreSQL with grants, RLS, constraints and indexes.
- API: Supabase Data API, narrowly scoped PostgreSQL RPCs and Supabase Edge Functions.
- AI: server-side provider adapters; never expose provider keys in browser code.
- Hosting target: Cloudflare Pages; deployed host settings must be verified independently.
- GitHub: source control, pull requests and automated browser checks.

Legacy MySQL/Firebase/Laravel files are not the active backend. No deployed Laravel/MySQL API server is claimed.

## Architecture and implementation documentation

> **Developer: start here first.** [00 — Developer Start Here](docs/00_DEVELOPER_START_HERE.md) is the numbered, first-read guide. It explains every blueprint, the required reading/build order and the developer instructions before any implementation begins.

- [Authoritative architecture](docs/ARCHITECTURE.md)
- [Accepted architecture decisions](docs/ARCHITECTURE_DECISIONS.md)
- [Architecture document consistency audit](docs/ARCHITECTURE_DOCUMENT_CONSISTENCY_AUDIT.md)
- [Page-by-page blueprint](docs/PAGE_BY_PAGE_BLUEPRINT.md)
- [Button-by-button navigation map](docs/BUTTON_NAVIGATION_MAP.md)
- [Actual repository structure](docs/PROJECT_STRUCTURE.md)
- [Supabase API contract](backend/API_CONTRACT.md)
- [Database, API and security verification](docs/DATABASE_API_SECURITY_VERIFICATION.md)
- [Final integration matrix and release gates](docs/FINAL_INTEGRATION_MATRIX.md)
- [Security hardening history](docs/SECURITY_HARDENING.md)
- [Browser E2E guide](docs/BROWSER_E2E.md)
- [Supabase setup](docs/SUPABASE_SETUP.md)

## Completion rule

A feature is complete only when its approved UI workflow, API/database behavior, server-side authorization, persistence, loading/error states, accessibility, responsive behavior and relevant automated tests pass. A route shell, preview, unmerged PR or green partial test suite is not production certification.

No PR merge, Supabase mutation or Production deployment is authorized by this documentation update.
