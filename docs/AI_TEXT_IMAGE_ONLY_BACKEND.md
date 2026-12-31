# NEXTGEN AI — Text + Image Only Backend

## Approved product contract

Both AI systems accept typed text and existing uploaded images only. They return written text only.

Explicitly unsupported: microphone access, speech-to-text, voice/audio messages, audio output, voice conversations, image generation, and audio generation. Business and Design assistance remain capabilities of the single platform-wide NEXTGEN AI; they are not separate AI systems.

Education AI remains assessment-focused: it can generate original practice MCQs from typed topic details and, optionally, a user-uploaded image as source material. It must not become a tutor, lesson explainer, exam-answer solver, or answer-explanation service.

## Resource controls

- Reuses the existing server-side `consume_ai_request()` rate limit (10 requests per user per minute); no production limit change.
- NEXTGEN AI sends at most the latest 8 chat messages to the provider (previous implementation sent 12).
- NEXTGEN AI maximum output is 900 tokens; provider timeout is 20 seconds.
- Education AI allows 1–10 questions per request and caps output at 2,200 tokens.
- Image inputs are JPEG, PNG, or WebP only, maximum 1 MiB, stored in a dedicated private `ai-inputs` bucket.
- The existing `home-feed` bucket is not reused.
- No service-role key is used in either user-facing function. Authenticated user JWT and RLS protect data and storage.
- The AI functions do not expose any audio or image-generation provider endpoint.

## New backend files

- `supabase/migrations/20261231102500_ai_image_inputs.sql`
- `supabase/functions/nextgen-ai-chat-v2/index.ts`
- `supabase/functions/education-ai-question-generator-v2/index.ts`\n- `assets/js/ai-image-inputs-v2.js` (authenticated upload and discard helpers; UI hookup is still required)

## Client upload contract (integration still required)

1. Upload a validated JPEG/PNG/WebP file no larger than 1 MiB to private bucket `ai-inputs` at `<auth.uid()>/<uuid>.<extension>`.
2. For NEXTGEN chat, first save the user's text message, then insert one `ai_attachments` row with purpose `nextgen_chat`, matching conversation_id and message_id.
3. For Education question generation, insert one `ai_attachments` row with purpose `education_question_generation` and null conversation_id/message_id; pass its ID as `image_attachment_id` to the Education function.
4. Call the appropriate v2 function. Never send base64 image bytes through the function request body.
5. The Education function removes its temporary image after successful generation. NEXTGEN chat images remain attached to their chat until the user removes the attachment or conversation; a retention cleanup workflow is still required before production activation.

## Release status and required gates

This is isolated, unmerged backend code. The migration has not been applied, the functions have not been deployed, and existing UI pages do not yet call these v2 endpoints. Do not deploy until the migration is reviewed and applied in a non-production Supabase environment, the client upload integration is implemented, and authenticated image/text end-to-end tests pass. Production migration, deployment, and merge require separate Owner approval.
