# NEXTGEN Owner Android App

This is the dedicated Android APK shell for the existing NEXTGEN Owner Console.

## Security model
- Opens only the HTTPS NEXTGEN Owner Console on `nextgen-9b6.pages.dev`.
- Uses the existing Supabase sign-in and authenticator MFA flow inside the app.
- The Owner dashboard's `owner_admin_snapshot` RPC remains the server-side authorization gate.
- No service-role key, database password, or privileged secret is bundled in the APK.
- External hosts and non-HTTPS navigation are blocked.

## Build
GitHub Actions workflow: `.github/workflows/build-owner-apk.yml`

1. Open the repository's Actions tab.
2. Select **Build NEXTGEN Owner APK**.
3. Wait for the build to finish.
4. Download the **NEXTGEN-Owner-debug-APK** artifact.
5. Extract the ZIP and install `app-debug.apk` on Android.

The current CI artifact is a debug-signed APK for installation/testing. A production release APK requires a separately managed signing key; never commit that key or its password to the repository.

## Project
- Application ID (debug): `com.nextgen.owner.debug`
- Minimum Android: 8.0 (API 26)
- Target SDK: 35
- Version: 1.0.0

## Build request
Owner APK CI build requested on 2026-12-23. This commit is intended to trigger the existing path-filtered APK build workflow. The APK remains a debug-signed testing build; release signing is intentionally not configured in source control.
