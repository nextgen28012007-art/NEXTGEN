# NEXTGEN Firebase integration

This repository contains Firebase security/deployment scaffolding. It does not create a Firebase project or connect a live Google account.

## Architecture
- Firebase Authentication: identity provider.
- Firebase Storage: user-owned uploads.
- Firebase Cloud Messaging: push delivery (server integration is a later step).
- PHP 8.2+ + MySQL: authoritative platform records, roles, permissions, business data, education, community, AI usage and payments.
- Firestore: private per-user preferences and push-token documents only for now. Core business records remain in MySQL.

## Create and connect your Firebase project
1. Sign in to Firebase Console using your own Google account and create a NEXTGEN project (or choose an existing project).
2. Add a Web App in Project settings.
3. Enable the sign-in methods you intend to support under Authentication.
4. Enable Cloud Storage and Firestore when ready.
5. Copy the Web App configuration values into your local frontend environment. Never commit populated environment files. Web config is not an admin credential, but API restrictions and Firebase Security Rules are still required.
6. For PHP server verification, create a service account through Firebase/Google Cloud IAM and store its JSON file outside this repository and outside the public document root. Set FIREBASE_CREDENTIALS to that absolute path on the server. Never upload the service-account JSON to GitHub or send it in chat.
7. Install PHP dependencies using Composer in server/ after deployment of composer.json. A composer.lock should be generated in the build environment and committed after dependency review.

## PHP environment
Required: FIREBASE_CREDENTIALS plus DB_HOST, DB_PORT, DB_DATABASE, DB_USERNAME and DB_PASSWORD.
The API verifies Firebase ID tokens using Kreait Firebase Admin PHP SDK. It then looks up an explicit mapping in firebase_user_links. It does not silently create/link a NEXTGEN account based only on email.

## Link an account
A trusted authenticated account-linking flow must create the firebase_user_links row after verifying ownership of both identities. Never accept arbitrary user IDs from browser requests. Until that flow exists, verified but unlinked Firebase identities receive ACCOUNT_NOT_LINKED.

## Deploy rules
From the firebase directory, after selecting your own Firebase project, run:
firebase deploy --only firestore:rules,firestore:indexes,storage

Review rules before production. FCM delivery, Storage metadata registration, upload scanning, account linking, password recovery and full integration tests are not yet implemented.
