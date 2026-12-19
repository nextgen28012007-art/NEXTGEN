# NEXTGEN architecture plan

## Product scope
NEXTGEN is one platform with ten connected modules: AI, Tools, Business, Education, Design, Developer, Community, Account & Dashboard, Admin Panel, and Payment System.

## Proposed stack
Laravel/PHP, MySQL, REST API, and a responsive Tailwind CSS frontend are the current proposal. Confirm the purchased hosting's PHP version, database support, SSH/Composer availability, document root, storage limits, and background-job support before choosing deployment details.

## Shared platform services
- Authentication, email verification, password reset, and account settings
- Role-based permissions for owner, admin, moderator, support, and users
- File ownership, private storage, validation, and cleanup
- Notifications, audit logs, usage tracking, and subscription entitlements
- Centralized error handling, rate limiting, and security monitoring

## AI module first milestone
1. Provider configuration stored securely on the server
2. Chat endpoint with server-side validation
3. Conversation and message persistence
4. Usage metering and plan limits
5. History list and conversation detail
6. Clear setup/error states when no provider is configured

## Security requirements
- Never expose provider API keys in browser code or Git.
- Enforce authorization and ownership checks on every protected endpoint.
- Validate file type, size, and content; use randomized storage names.
- Never execute user-submitted code on the main application server.
- Verify payment callbacks with the payment provider before updating payment state.
- Add automated tests for authentication, authorization, and critical workflows.

## Decisions still required
- Confirm actual hosting capabilities before deployment configuration.
- Select AI providers/models and define usage budgets.
- Confirm email delivery and payment gateway providers.
- Define retention and deletion rules for user files and conversations.
