# NEXTGEN Browser E2E
Playwright + Chromium tests for NEXTGEN's static site and Supabase-backed flows.

## Coverage
- HTTP/render checks for home, account access, AI, Community, Education, Design, Developer, Payment and Community Moderation pages.
- Authenticated sign-in to the User Panel.
- AI cloud chat create, reload and delete.
- Payment plan and signed-in payment history rendering.
- Signed-in smoke checks for Community, Education, Design and Developer.
- The AI chat persistence test stubs only the external model response; it still tests authenticated cloud conversation save, reload and delete. It does not certify a live Gemini API response.
- Community moderation route smoke check; permission-gated queue actions still require a separate Owner/permission-holder browser test.

## Local setup
1. Install Node.js 22+ and Python 3.
2. Copy `.env.example` to `.env`.
3. Use a dedicated, email-confirmed Supabase E2E test account with MFA disabled for this test flow, separate from any Owner or personal account. Add its email and password to `.env`. Do not use a personal/Owner account or commit `.env`. If the test account password is reset, update the matching GitHub Actions secret too.
4. Run `npm install` and `npx playwright install chromium`.
5. Serve the repository root with `python3 -m http.server 4173`.
6. In another terminal, run `npm run test:e2e`.

## GitHub Actions
Open **Settings → Secrets and variables → Actions** and add repository secrets:
- `NEXTGEN_E2E_EMAIL`
- `NEXTGEN_E2E_PASSWORD`

The workflow runs on pushes and pull requests to `main`, and via manual workflow dispatch. Before authenticated tests, CI makes one password-grant request to Supabase to verify the configured E2E credentials. It does not save or print access/refresh tokens. Public/unauthenticated browser tests run independently even when credentials are rejected. Authenticated tests run only after preflight succeeds; otherwise the job ends with one clear credential error after public tests complete. Secrets are exposed only to the preflight and authenticated test steps, not dependency installation or the static server. Playwright report and failure screenshots are uploaded for 7 days.

Both secrets are required by the current workflow. If either is missing or the credentials do not match an active, email-confirmed Supabase test account, the authenticated browser suite fails. A configured secret is not proof that the credentials are valid; the CI login must complete successfully.

## Safety and limits
- Use a dedicated test account and preferably a non-production Supabase project for write-flow testing.
- AI test creates and deletes its uniquely named test conversation.
- Tests do not create payment requests, run checkout, alter plan prices or use service-role credentials.
- Current target is desktop Chromium only. Two-account RLS adversarial tests, Admin-role tests, mobile/Firefox/WebKit, webhook verification and accessibility checks are not covered.
- Verified GitHub Actions run #46 completed successfully with 11/11 tests passing on commit `2d4bf2ff08f5ff854df31f1eafb2e1faa9401118` (including the Community Moderation route smoke check). Run #46 does not validate a real Owner/moderator review action; that permission-holder browser test remains outstanding. The AI response remains mocked in CI, so this run does not certify a live Gemini API response.
