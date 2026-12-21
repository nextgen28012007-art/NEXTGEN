# NEXTGEN database setup

## Active database

NEXTGEN uses **Supabase PostgreSQL + Supabase Auth** as the only active application database and identity provider.

- Project ref: `pmxplsuezcyxcvypvkmt`
- Production schema: `public` and `private`
- Browser clients use only the Supabase URL and publishable key.
- All user data is protected by Row Level Security (RLS).
- Private implementation tables and privileged functions are not exposed as direct browser tables.
- Never place a service-role key, database password, provider key or other secret in browser code or this repository.

## Supabase SQL

See [Supabase migration notes](supabase/README.md) and the SQL files in `supabase/`.

Production currently records 34 migrations. All 27 public tables and eight private tables have RLS enabled. New schema changes must be versioned, reviewed, applied through the Supabase migration workflow and tested before release.

## Legacy files

- `mysql/` contains an old, inactive schema draft. Do not import it into production.
- `../firebase/` contains historical Firebase scaffolding. Firebase is not the active backend.
- Do not create a second database or move persistent application data into browser localStorage.

## Security and testing

- Deny by default; enforce access in PostgreSQL RLS and narrowly scoped RPCs.
- Owner and platform-wide privileged actions require a verified authenticator (AAL2).
- Business records must remain scoped to their owning workspace.
- A customer-supplied TrxID is not proof of payment; Owner must verify it against the provider record.
- Run SQL security checks, browser E2E, mobile/accessibility checks and backup/restore tests before production release.
