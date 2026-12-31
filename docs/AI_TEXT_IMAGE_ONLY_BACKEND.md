# NEXTGEN AI — Text + Image Only Backend

## Approved product contract

Both AI systems accept typed text and existing uploaded images only. They return written text only.

Explicitly unsupported: microphone access, speech-to-text, voice/audio messages, audio output, voice conversations, image generation, and audio generation. Business and Design assistance remain capabilities of the single platform-wide NEXTGEN AI; they are not separate AI systems.

Education AI remains assessment-focused: it can generate original practice MCQs from typed topic details and, optionally, a user-uploaded image as source material. It must not become a tutor, lesson explainer, exam-answer solver, or answer-explanation service. Education AI chat transcripts are not retained; only separately approved assessment records may persist.

## Resource controls

- Reuses the existing server-side `consume_ai_request()` rate limit (10 requests per user per minute); no production limit change.
- NEXTGEN AI sends at most the latest 6 chat messages to the provider; output is capped at 700 tokens and provider timeout is 20 seconds.
- Education AI allows 1–10 questions per request and caps output at 700 tokens, with a smaller output allowance for smaller question counts.
- Image inputs are JPEG, PNG, or WebP only, maximum 1 MiB, stored in a dedicated private `ai-inputs` bucket.
- Authenticated user JWT and RLS protect image uploads. The user-facing AI and balance Edge Functions use the service-role key only server-side for private credit-wallet RPCs; the key is never sent to a browser.
- The scheduled retention worker also uses the service-role key server-side and validates a random secret stored only in Supabase Vault. Supabase Cron invokes it every five minutes through pg_net; the worker deletes expired conversations and their image objects, plus Education source images older than 24 hours.

## Conversation and image retention

- Explicitly leaving NEXTGEN AI must call `closeAiConversation(supabase, conversationId)` and await success before navigation. This removes the user's attached Storage images first, then deletes the conversation row; database foreign-key cascades remove its messages and attachment rows.
- While a conversation is open, call `startAiConversationLease(supabase, conversationId)`; it refreshes the 30-minute lease every 5 minutes. Stop the lease when leaving the view.
- If the app or browser is killed unexpectedly, the conversation becomes eligible for cleanup after 30 minutes without activity.
- The scheduled `ai-retention-cleanup-v2` worker deletes expired conversations and their Storage objects. It also removes failed Education temporary images and unlinked/orphan image uploads after 24 hours.
- Storage objects are always removed through the Supabase Storage API, never by deleting rows from `storage.objects`.
- If Storage deletion fails, the conversation database rows are retained for a later retry rather than creating orphaned files.

## Scheduled worker configuration

Deploy the worker only after reviewing it in a non-production project. Configure the server-side Edge Function secret `AI_RETENTION_CRON_SECRET`. Because this worker authenticates with that high-entropy header itself, deploy only this function with JWT verification disabled (`supabase functions deploy ai-retention-cleanup-v2 --no-verify-jwt`). Do not disable JWT verification on the user-facing AI functions. Then schedule the worker every 5 minutes using Supabase Cron and Vault; keep the secret in Vault and pass it in the `x-ai-retention-secret` header. Do not place the secret in client code, repository files, or SQL source control. Check the Supabase Cron run history and function logs after setup.

Example schedule (after creating Vault secret `ai_retention_cron_secret` and storing the project URL as `project_url`):

```sql
select cron.schedule(
  'ai-retention-cleanup-v2',
  '*/5 * * * *',
  $$
  select net.http_post(
    url := (select decrypted_secret from vault.decrypted_secrets where name = 'project_url')
      || '/functions/v1/ai-retention-cleanup-v2',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'x-ai-retention-secret',
      (select decrypted_secret from vault.decrypted_secrets where name = 'ai_retention_cron_secret')
    ),
    body := '{}'::jsonb
  );
  $$
);
```

Because the worker verifies the high-entropy `x-ai-retention-secret` itself, platform JWT verification must be disabled for this one worker only. Keep JWT verification enabled for both user-facing AI functions. Never expose the service-role key to make this schedule work.

## New backend files

- `supabase/migrations/20261231102500_ai_image_inputs.sql`
- `supabase/migrations/20261231113000_ai_conversation_retention.sql`
- `supabase/migrations/20261231120000_ai_token_wallet.sql`
- `supabase/migrations/20261231130000_index_ai_attachment_conversation_fk.sql`
- `supabase/functions/nextgen-ai-chat-v2/index.ts`
- `supabase/functions/education-ai-question-generator-v2/index.ts`
- `supabase/functions/ai-retention-cleanup-v2/index.ts`
- `assets/js/ai-image-inputs-v2.js`

## Integration and release gates

New standalone UI entry points are implemented at `ai/chat-v2.html` and `education/ai-practice-v2.html`; they wire image upload, credit balance, fixed-charge display, and the v2 endpoints. The legacy AI entry routes redirect to the v2 pages. The NEXTGEN AI v2 page starts/stops the conversation lease, and both the Delete chat control and Back navigation await Storage-first deletion before removing the conversation.

Release state (2026-12-31): PR #50 is merged into `main`. The AI image, retention, fixed-credit, and retention-scheduler schema changes are present in the connected Supabase project. The four v2 Edge Functions are ACTIVE; JWT verification remains enabled for the two user-facing functions and token-balance endpoint, and disabled only for the secret-authenticated retention worker. The Vault retention secret exists, and the active five-minute Cron job `ai-retention-cleanup-every-5-min` has recorded successful runs. Browser E2E and Friends/Social E2E passed on the merged main commit. The AI backend check passed on the feature-branch commit; a main-branch run is required after the workflow trigger fix. Cloudflare Pages runtime publication still requires a live deployment check.


## Per-user AI token wallet

- Each signed-in user starts with 1,200 app credits shared by both AI systems.
- The wallet refills at 50 app credits per hour (one credit every 72 seconds), up to a hard cap of 1,200. This is a rolling refill, not a daily reset.
- App credits are separate from provider tokens. Text-only requests cost 20 credits; one image costs 50 credits total; each additional image costs 30 credits. Up to four images are accepted per request. Provider-reported usage is stored separately for internal cost monitoring.
- Before calling an AI provider, the Edge Function atomically reserves the fixed 20-credit text charge or 50-credit first-image charge plus 30 credits per additional image. If the provider call fails, the reservation is refunded.
- After a successful response, the fixed app-credit charge remains deducted. Provider usage is recorded separately and does not alter the charge. The server-side ledger prevents client-side balance manipulation.
- Provider usage metadata is telemetry only. Missing or unexpectedly high usage does not change the fixed app-credit charge; missing values are recorded as zero telemetry rather than a fabricated measured count.
- NEXTGEN AI context is capped at 6 recent messages and 9,000 total message characters; each output is capped at 700 provider tokens.
- Education AI uses the same credit wallet and limits generation output to 700 tokens maximum, adjusted by requested question count.
- `ai-token-balance-v2` returns the signed-in user's current balance, 1,200 cap, 50/hour refill rate and next refill timestamp. Both new standalone AI pages use the browser helper to show the balance and refresh it after requests.
- Wallet tables are in the non-exposed `private` schema. Only service-role Edge Functions can call the narrowly granted RPC functions; never expose the service-role key to the browser.

## Token wallet rollout state

The backend schema and four v2 Edge Functions are active in the connected Supabase project, and the five-minute retention Cron job is active. PR #50 is merged into `main`. The new v2 UI routes are included in `main`; whether they are currently served by Cloudflare Pages must be confirmed from the Pages deployment/runtime, not inferred from the merge.


### How a single AI request is charged

- Text-only request: 20 app credits.
- One image: 50 app credits total.
- Each additional image: +30 app credits (up to four images per request).
- Provider-reported input/output tokens are stored separately for internal cost monitoring; they do not change the user's fixed charge.
- Failed provider calls or invalid Education AI output refund the reserved app credits.
- Current backend supports up to four attached images per request.
