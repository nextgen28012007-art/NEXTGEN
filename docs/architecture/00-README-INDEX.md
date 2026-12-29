# NEXTGEN Complete Platform Architecture & Developer Handoff

**Status:** Architecture documentation package; not implementation evidence.  
**Branch:** `docs/nextgen-complete-architecture-handoff`  
**Baseline audited:** `design/unified-social-platform-refresh`  
**Audited source document:** `docs/PROFILE_SYSTEM_MASTER_BLUEPRINT.md`  
**Audited blob SHA:** `c742d4b33cb263abdf88032069bb7a03d8ab30d0`

## Purpose

This package consolidates the platform-wide architecture decisions and Developer Handoff requirements. It is documentation-only. It does not authorize source-code changes, SQL migrations, production configuration changes, Supabase changes, Main merges, or deployments.

## Canonical documents

1. [Global Product & Module Architecture](01-global-product-module-architecture.md)
2. [Module Page & Feature Specifications](02-module-page-feature-specifications.md)
3. [Canonical Route & Navigation Registry](03-canonical-route-navigation-registry.md)
4. [Role & Permission Matrix](04-role-permission-matrix.md)
5. [Database & Data Relationship Specification](05-database-data-relationship-specification.md)
6. [API & Realtime Event Contracts](06-api-realtime-event-contracts.md)
7. [Security & Privacy Architecture](07-security-privacy-architecture.md)
8. [Data Retention, Deletion & Backup Policy](08-data-retention-deletion-backup.md)
9. [UI, Responsive Design & Accessibility](09-ui-responsive-accessibility.md)
10. [Localization & Language Architecture](10-localization-language-architecture.md)
11. [Integration, Performance & Recovery Plan](11-integration-performance-recovery.md)
12. [Developer Tasks, Testing & Release Acceptance](12-developer-tasks-testing-release-acceptance.md)
13. [Canonical Architecture Gap Closure & Detailed Handoff](13-canonical-architecture-gap-closure.md)
14. [Repository Discovery Baseline](14-repository-discovery-baseline.md)
15. [Architecture Finalization Register & Owner Handoff](15-architecture-finalization-register.md)
16. [Visual Design-to-Developer Handoff Standard](16-visual-design-to-developer-handoff.md)
17. [Live Supabase Read-only Architecture Evidence](17-live-supabase-read-only-evidence.md)
18. [Physical Schema-to-Architecture Mapping](18-physical-schema-architecture-mapping.md)
19. [Developer Master Build & Visual Handoff Guide](19-developer-master-build-visual-handoff.md)

## Authority and conflict resolution

The latest explicit Owner instruction takes precedence, followed by this canonical architecture package. Document 13 is the detailed page/data/API/UI addendum and the conflict-resolution layer for older drafts. Document 14 is a read-only repository snapshot audit. Historical documents remain source records; do not treat superseded content in them as current scope.

The following are authoritative:
- **Calling:** DEC-08/DEC-09 include one-to-one and group voice/video calling inside Messages, not a separate module.
- **AI & Smart Messaging:** DEC-10 disables all AI processing of Messages for the current release.
- **Settings:** preserve S09 General Preferences, S09.5 Language, S09.6 Region & Date/Time; reconcile other IDs with the full Settings blueprint.
- **Stories:** 24-hour active visibility is a proposed default unless explicitly confirmed as a hard Owner policy.
- **Designer:** D00–D10 and the special export/48-hour temporary-data policy apply.
- **More Menu:** Dashboard, Subscription Management, Developer and Tools are excluded. Education and Designer remain approved.
- **Profile/Post/Story:** Create Post and Story from Home; published posts appear in My Content; Stories remain separate; Profile Add menu is exactly Story, Post, Text; Reels remain disabled/deferred.
- **Other deferred modules:** do not add Marketplace, Pages, Events, Challenges, or other unapproved scope.

## Status vocabulary

- **Specified:** architecture requirement is documented.
- **Owner-approved:** explicit Owner decision recorded.
- **Proposed default:** a safe starting policy, not a confirmed Owner decision.
- **Pending verification:** requires repository-wide route/schema inspection, live service evidence, or tests.
- **Implemented:** only when verified in code and tests.
- **Tested / Live verified:** only with named test evidence or actual deployed-environment evidence.

## Implementation boundary

Developers must map each requirement to the existing repository, identify conflicts, propose a task plan, and obtain required approval. No requirement in this package authorizes a Main merge, deployment, live data/settings change, or production migration.
