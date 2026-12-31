> **SUPERSEDED LEGACY DRAFT — NOT AN ACTIVE IMPLEMENTATION CONTRACT.** This document predates the current Owner-approved module boundaries. Do not use its Developer assistance, admin-controlled provider settings, or broad AI-learning/tutor wording to expand the current User Panel scope. Follow [00 — Developer Start Here](00_DEVELOPER_START_HERE.md), [Authoritative Architecture](ARCHITECTURE.md), [Architecture Decisions](ARCHITECTURE_DECISIONS.md), [Page-by-Page Blueprint](PAGE_BY_PAGE_BLUEPRINT.md) and [API Contract](../backend/API_CONTRACT.md). In particular, NEXTGEN Education AI is limited to question generation and practice-test/exam administration; it is not a tutor. General NEXTGEN AI and Education AI are distinct capabilities.

# NEXTGEN AI — Module Specification

**Module:** NEXTGEN AI  
**Tagline:** Think. Create. Learn. Build.  
**Theme:** Modern Teal  
**Languages:** বাংলা and English

## 1. Core experience
- AI chat with streaming-ready conversation layout
- Start new chat, rename, search, favourite, archive, delete, and export conversations
- Edit and regenerate prompts/responses
- Copy messages; render Markdown and code blocks
- Clear loading, empty, provider-not-configured, rate-limit, and error states
- Responsive desktop and mobile layouts

## 2. AI capabilities
### Chat and files
- General AI chat
- Upload and analyze supported documents
- Conversation history and message search
- File validation, private storage, and ownership checks

### Writing
- Email, blog, article, story, essay, paragraph, CV, cover letter
- Social captions and product descriptions
- Grammar correction, rewriting, summarizing, translating, expanding, and shortening

### Learning
- Tutor-style explanations and question answering
- Math, science, English, and ICT support
- Quiz generation, notes, and exam preparation

### Developer
- Generate and explain code
- Explain errors, review code, and draft documentation

### Business
- Business ideas and plans
- Marketing copy, advertisements, product descriptions, and customer replies

### Image
- Image prompt generation
- Image understanding and description
- Image generation only when a configured provider supports it

### Voice
- Voice input and spoken responses, subject to supported browser/device and configured provider capabilities

## 3. Provider architecture
- Provider adapters for OpenAI, Gemini, and compatible APIs
- Server-side provider credentials only; never send API keys to browser code
- Admin-controlled provider/model configuration
- Explicit fallback/delegation rules and transparent provider status
- No fabricated responses when providers are unavailable

## 4. Plans and usage
- Free, Pro, and Business entitlements
- Server-side usage metering and enforcement
- Per-user limits, model availability, and usage logs
- Admin reporting for usage and provider costs

## 5. Main screens
- AI landing / capability selector
- Chat workspace
- Writing workspace
- Learning workspace
- Developer workspace
- Business workspace
- Image workspace
- Conversation history
- Usage and plan view

## 6. Suggested data entities
- users
- ai_conversations
- ai_messages
- ai_attachments
- ai_favourites
- ai_usage_logs
- ai_provider_settings
- ai_model_settings

## 7. Suggested API surface
- GET /api/ai/capabilities
- POST /api/ai/chat
- GET /api/ai/conversations
- POST /api/ai/conversations
- GET /api/ai/conversations/{id}
- PATCH /api/ai/conversations/{id}
- DELETE /api/ai/conversations/{id}
- POST /api/ai/attachments
- GET /api/ai/usage

All endpoints must authenticate users and enforce conversation/file ownership.

## 8. Implementation gates
Before generating the runnable Laravel application, verify the purchased hosting supports the chosen PHP/Laravel version, MySQL, Composer/SSH or an equivalent deployment workflow, writable private storage, and any required queue/worker features.

## 9. Delivery phases
1. UI shell and responsive Modern Teal design
2. Authentication and database migrations
3. Provider configuration and secure chat endpoint
4. Chat UI integration and history
5. Attachments and file analysis
6. Writing, learning, developer, and business tools
7. Image and voice capabilities
8. Usage limits, admin controls, automated tests, and security review
