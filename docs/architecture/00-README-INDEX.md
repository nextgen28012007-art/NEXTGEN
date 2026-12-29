# NEXTGEN Complete Platform Architecture & Developer Handoff

**Status:** Architecture documentation package; not implementation evidence.  
**Branch:** `docs/nextgen-complete-architecture-handoff`  
**Baseline audited:** `design/unified-social-platform-refresh`  
**Audited source document:** `docs/PROFILE_SYSTEM_MASTER_BLUEPRINT.md`  
**Audited blob SHA:** `c742d4b33cb263abdf88032069bb7a03d8ab30d0`

## Purpose

This package consolidates the platform-wide architecture decisions and the Developer Handoff requirements into 12 documents. It is documentation-only. It does not authorize source-code changes, SQL migrations, production configuration changes, Supabase changes, Main merges, or deployments.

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

## Source reconciliation and precedence

The existing Profile Master Blueprint remains a valuable module-level source. This package adds a platform-wide canonical layer and resolves the conflicts below:

- **Calling:** Owner decisions DEC-08 and DEC-09 supersede older wording in Sections 24.18 and 25.18 that deferred one-to-one calling or required a later separate group-calling decision. Calling is a feature inside Messages, not a standalone module. First Release includes one-to-one and group voice/video calling.
- **AI & Smart Messaging:** DEC-10 is authoritative: disabled for the current release; no AI message processing, summaries, smart inbox, AI message search assistance, or AI notification grouping.
- **Settings routes:** preserve S09 General Preferences, S09.5 Language, and S09.6 Region & Date/Time.
- **Stories:** existing 24-hour active visibility proposal is retained as a proposed default, not represented as a separately confirmed Owner decision. Archive remains user-controlled and privacy-protected.
- **Designer:** D00–D10 is incorporated here as an approved module architecture; the existing temporary-storage/export rules remain authoritative.
- **More Menu:** Dashboard and Subscription Management are excluded. Developer and Tools are excluded. Education and Designer remain approved. Do not invent additional unapproved modules or menu entries.
- **Profile/Post/Story:** existing decisions remain in force: Create Post and Story from Home; Post/Photo/Video content appears in My Content; Stories remain separate; Profile Add menu remains exactly Story, Post, Text; Reels remain deferred/disabled.

## Status vocabulary

- **Specified:** architecture requirement is documented.
- **Owner-approved:** explicit Owner decision recorded.
- **Proposed default:** safe starting policy; does not silently become an Owner decision if it materially changes product policy.
- **Pending verification:** requires repository-wide route/schema inspection, live service evidence, or tests.
- **Implemented:** only when verified in code and tests. This package does not mark features implemented.

## Implementation boundary

Developers must first map each requirement to the existing repository, identify conflicts, propose a task plan, and obtain the required approval. No requirement in this package alone authorizes a Main merge, deployment, or live data/settings change.
