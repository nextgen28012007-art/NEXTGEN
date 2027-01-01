# NEXTGEN Security Follow-up Review
**Date:** 2027-01-01  
**Branch:** `security/policy-v2-1-audit`  
**Scope:** Additional read-only review of database function ACLs/definitions, Storage RLS, GitHub Actions workflows, and Supabase advisor findings.

## Additional verified controls
- Inspected all current `SECURITY DEFINER` functions in `public` and `private`: each returned function had an empty `search_path` setting.
- The public AI token wallet functions inspected (`ai_tokens_get_balance`, `ai_tokens_refund`, `ai_tokens_reserve`, `ai_tokens_settle`) were executable only by `postgres` and `service_role` in the catalog snapshot, not `anon` or `authenticated`.
- Private feed access helpers use explicit post-audience, ownership, friendship, and block checks. They are used by Storage policies; no broad object-read policy was found in the inspected Storage policy set.
- Storage policy snapshot:
  - `ai-inputs`: authenticated users can select/insert/delete only under their own UID folder.
  - `home-feed`: authenticated users can upload/delete only under their own UID folder; reads require `private.can_view_home_feed_image(name)`.
  - The two buckets are private, have a 1 MiB limit, and allow JPEG/PNG/WebP.
- A scheduled encrypted database export workflow exists (weekly) and verifies archive decryption/listing before upload. Its workflow explicitly states that this export is not a Supabase-managed restore point. No successful production restore test was established in this review.

## New findings
### F-07 — Browser E2E can pass while multi-user Realtime test is skipped
The Browser E2E workflow warns and continues if any of six dedicated A/B/C test credentials are missing. The prior test run recorded a skipped multi-user Realtime test for missing credentials. A green overall run therefore does not prove that multi-user messaging passed.

**Action:** Configure dedicated test accounts as repository secrets and make the multi-user test a required release gate. If credentials are unavailable, mark release verification incomplete rather than treating the skipped test as a pass.

### F-08 — Dependency lockfile not present in repository tree
The current `package.json` has a ranged Playwright dependency (`^1.56.0`) and no `package-lock.json`, `pnpm-lock.yaml`, or `yarn.lock` was found in the main-branch tree snapshot. Workflows use `npm install`.

**Action:** Add and review a committed lockfile, then use `npm ci` for reproducible CI installs. Do not switch to `npm ci` before the lockfile exists.

### F-09 — Third-party Actions are tag-pinned, not immutable-SHA-pinned
Reviewed workflows use version tags such as `actions/checkout@v5`, `actions/setup-node@v5`, and `actions/upload-artifact@v6`, plus `supabase/setup-cli@v1` and `denoland/setup-deno@v2`. Tags are easier to maintain but can move.

**Action:** For stronger supply-chain integrity, pin third-party actions to reviewed full commit SHAs and add Dependabot/Renovate updates with review. Verify upstream repository and release provenance before updating pins.

### F-10 — Backup execution and recovery evidence incomplete
An encrypted weekly export workflow exists, but this review did not establish that its secrets are configured, the scheduled workflow has completed successfully, artifacts are retained as intended, or a restore has been tested in an isolated environment.

**Action:** Verify workflow run history and artifact retention; perform a restore rehearsal into a disposable non-production project/database and record recovery time and data-integrity results. Never test restoration over production.

### F-11 — Cloudflare edge controls remain unverified
Repository documentation says Cloudflare managed WAF/DDoS and Worker deployment state require dashboard/live verification. This review did not obtain authoritative Cloudflare zone configuration.

**Action:** Verify managed WAF rules, rate limits, DDoS settings, Pages headers, and the separate Worker deployment from the Cloudflare dashboard. Do not claim edge protection is active solely from repository configuration.

### F-12 — Auth leaked-password protection warning remains
Supabase advisor still reports leaked-password protection disabled. Do not claim this is enabled. Check plan availability and enable only if the feature is available; otherwise document the limitation and retain other password-abuse controls.

## Important interpretation
- The 11 `rls_enabled_no_policy` advisor findings are not automatically vulnerabilities. Catalog review showed ten are in the non-exposed `private` schema and the remaining public cooldown table had no direct `anon`/`authenticated` table grants in the snapshot. Keep them default-deny; do not add permissive policies just to clear the advisor.
- Three unindexed foreign keys and 35 unused-index findings are performance maintenance items, not direct security findings. Do not remove indexes without workload evidence.
- No database migration, grant, RLS policy, Storage bucket, Auth setting, or production runtime setting was changed during this review.

## Release gate
Do not mark security readiness complete until F-01 and F-07 through F-12 have either been resolved or explicitly accepted by the Chairman with documented compensating controls, and the required access-control/Storage tests and restore rehearsal have evidence.
