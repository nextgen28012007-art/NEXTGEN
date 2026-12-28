# NEXTGEN encrypted media relay

This Worker is a temporary encrypted-byte relay for Messaging media. It is separate from Supabase Storage.

## Required setup (not performed by this change)
1. Create the Cloudflare R2 bucket named `nextgen-media-relay`.
2. Set Worker secrets `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`, and variable `ALLOWED_ORIGIN` to the exact production NEXTGEN origin.
3. Deploy with `npx wrangler deploy --config workers/p2p-media-relay/wrangler.jsonc`.
4. Configure the public Worker URL in NEXTGEN's public runtime config as `mediaRelayUrl`.
5. Run the database migration only after reviewing the stacked PRs and explicitly approving the live migration.

## Security model
- Browser-side AES-GCM encryption is required before upload; the Worker accepts only opaque ciphertext.
- The AES key and IV travel only in the RLS-protected Supabase signaling payload.
- Worker authenticates each request through Supabase Auth and calls a narrowly scoped membership RPC before storing bytes.
- Only the intended recipient can GET an object. Only a participant can delete it.
- R2 objects expire after 24 hours and a scheduled Worker deletes expired objects.
- No Supabase Storage bucket is used.

The current Worker endpoint implementation is an infrastructure component; the Messaging client integration and end-to-end tests must pass before enabling it for users.
