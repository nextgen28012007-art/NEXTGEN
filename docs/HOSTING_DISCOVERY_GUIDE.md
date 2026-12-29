> **SUPERSEDED FOR CURRENT BACKEND ARCHITECTURE.** This guide was written for a proposed Laravel/PHP + MySQL backend. The active NEXTGEN backend is Supabase Auth/PostgreSQL/Data API/RPC/Edge Functions. Do not begin Laravel hosting discovery or create a parallel MySQL backend from this guide. Follow [Backend README](../backend/README.md) and [API Contract](../backend/API_CONTRACT.md). Hosting checks remain relevant only if the Owner later approves a separate service.

# Find Your NEXTGEN Hosting Control Panel

You do not need to know the panel name from memory. Use one of these safe methods.

## Method 1 — Hosting welcome email
1. Open the email account used when purchasing hosting.
2. Search for the hosting company's name and terms such as "hosting account", "control panel", "client area", "cPanel", "hPanel", "DirectAdmin", "server details" or "welcome".
3. Open the provider's official client-area link from that email.
4. Look for a button named **Manage**, **Control Panel**, **cPanel**, **hPanel**, **DirectAdmin**, **Web Hosting** or **Login to hosting**.

Do not forward the email if it contains passwords, login links with tokens, customer IDs or other private details.

## Method 2 — Provider account
Sign in to the official website of the company where the hosting was purchased. Open the hosting product and look for **Manage hosting** or **Control panel**.

## What to share here
Share only:
- Hosting company/provider name.
- Control panel name, if visible.
- PHP version and MySQL/MariaDB version, if visible.
- Whether SSH/Terminal and Composer are listed as available.

A screenshot is optional. Before sharing, hide domain account IDs, email addresses, usernames, IP addresses, passwords, API keys, QR codes and login/session links.

## What never to share
Never send hosting login credentials, database passwords, cPanel passwords, OTPs, recovery codes, API keys or a populated `.env` file.

## Why this check comes first
The correct backend deployment depends on the hosting plan. Laravel needs a compatible PHP runtime, required PHP extensions, Composer dependencies and a safe document-root arrangement. We must verify these before generating a deployable backend. The existing SQL file is a schema only; it is not a live database.
