# NEXTGEN AI — Text + Image Only Backend

## Approved product contract

Both AI systems accept typed text and existing uploaded images only. They return written text only.

Explicitly unsupported: microphone access, speech-to-text, voice/audio messages, audio output, voice conversations, image generation, and audio generation. Business and Design assistance remain capabilities of the single platform-wide NEXTGEN AI; they are not separate AI systems.

Education AI remains assessment-focused: it can generate original practice MCQs from typed topic details and, optionally, a user-uploaded image as source material. It must not become a tutor, lesson explainer, exam-answer solver, or answer-explanation service. Education AI chat transcripts are not retained; only separately approved assessment records may persist.

## Resource controls

- Reuses the existing server-side `consume_ai_request()` rate limit (10 requests per user per minute); no production limit change.
- NEXTGEN AI sends at most the latest 8 chat messages to the provider; output is capped at 900 tokens and provider timeout is 20 seconds.
- Education AI allows 1–10 questions per request and caps output at 2,200 tokens.
- Image inputs are JPEG, PNG, or WebP only, maximum 1 MiB, stored in a dedicated private `ai-inputs` bucket.
- No service-role key is used in either user-facing function. Authenticated user JWT and RLS protect user uploads.
- The service-role key is used only by the server-side scheduled retention worker and is never sent to a browser.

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
- `supabase/functions/nextgen-ai-chat-v2/index.ts`
- `supabase/functions/education-ai-question-generator-v2/index.ts`
- `supabase/functions/ai-retention-cleanup-v2/index.ts`
- `assets/js/ai-image-inputs-v2.js`

## Integration and release gates

The new helper is not yet wired into the existing AI UI. The UI must start/stop the lease and await deletion before internal navigation, logout, and explicit chat exit. The old UI and old production function remain untouched.

This work is isolated and unmerged. No migration has been applied, no Edge Function has been deployed, no Vault secret has been added, and no Cron job has been scheduled. Before production activation: validate schema and RLS in a disposable/non-production Supabase project; test ownership isolation, Storage deletion, retry behavior, unexpected app termination, and Education image expiry; wire the UI; complete authenticated end-to-end tests. Production migration, deployment, and merge require separate Owner approval.
