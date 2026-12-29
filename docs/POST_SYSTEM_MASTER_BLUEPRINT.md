# NEXTGEN Post System — Master Architecture Blueprint

**Status:** Architecture in progress; developer implementation is separate and has not been authorized.
**Branch:** `design/unified-social-platform-refresh`
**Scope:** Product/UX architecture, page structure, behavior, privacy/security expectations, and developer handoff only.
**Authority boundary:** This document does not authorize application code, SQL migrations, tests, Main merge, live Supabase changes, or deployment. Preserve existing working features. Material UX changes require explicit Owner approval.

## 1. Architecture workflow and status labels

- Design and approve one Post System page/workflow at a time.
- Clearly distinguish approved decisions, proposed design, unresolved decisions, and implementation status.
- Do not infer implementation from this document.
- Developer work starts separately after the Owner authorizes it.

## 2. Create Post — approved decisions

### 2.1 Entry and navigation
- Main Profile > Add > Post opens the dedicated Create Post page.
- Main Profile > Add > Text opens the separate Write Text page; do not merge it into Create Post.
- Cancel returns to the originating Profile context.
- Successful publish opens or returns to the resulting Post context.
- Gallery selection is an action inside Create Post, not a main navigation destination or Add-menu item.

### 2.2 Canonical page order
1. Page header and Back/Cancel navigation.
2. Owner's profile identity (profile picture and display name).
3. Post text/composer.
4. Add Media actions: Photo and Video.
5. Selected-media preview with reorder and remove controls.
6. Caption, Tag People, and optional Location controls as applicable.
7. Post Audience selector.
8. Final Post preview.
9. Publish action and clear loading/success/failure states.

The approved overall layout decision is **Approve**. The page must remain clear and responsive; no unapproved relocation or merging of these controls.

### 2.3 Media rules
- Use the device's system Photo Picker or equivalent selected-item access; avoid unnecessary broad persistent Gallery permission.
- Maximum **7 images per Post**. Reject an eighth image with a clear explanation.
- Enforce the image cap in trusted backend validation as well as the UI, including concurrent/direct API publish attempts.
- Video constraints (count, file size, duration, formats) are **not yet decided**. Do not infer them from the 7-image rule or silently invent limits.
- Show selected media before publishing; allow removal and reordering.
- Upload must not publish automatically. Show progress and recoverable failure/retry states.
- Do not duplicate a Post on retry or double submission.

### 2.4 Draft behavior — approved
- **Save Draft: Yes.**
- Draft is private to its author and is not visible in feeds, profiles, search, notifications, or public media URLs until explicitly published.
- Draft persistence and recovery must be reliable; do not treat browser localStorage as the source of truth for durable drafts.
- Show clear Saved / Saving / Failed-to-save state. Never claim saved until persistence is confirmed.
- Cancel must distinguish leaving with unsaved changes from a successfully saved draft.

### 2.5 Tag approval — approved
- **Tag Approval: Required.**
- A tagged person must approve the tag before the tag becomes publicly/otherwise audience-visible or appears as an approved profile association.
- Pending tag state must not be represented as an approved tag.
- The Post author's audience policy remains authoritative; tag approval must not expand the Post audience.
- Provide the tagged person a clear approve/decline path and the author a pending/approved/declined status.
- Exact notification behavior and tag-review settings placement will be specified in the Tagging phase.

### 2.6 Audience and security
- Audience is selected before Publish and is clearly visible in the composer.
- Supported architecture options include Public, Friends, Friends of Friends, Only Me, and Custom where supported by the platform privacy model.
- Apply the audience to the Post and its media consistently. Profile visibility or Profile Lock must not override a more restrictive Post audience.
- Blocks override audience grants. Fail closed if authorization cannot be evaluated.
- Unauthorized viewers must not receive private Post text, metadata, media URLs, previews, counts, or realtime payloads.
- Do not expose exact home address or live location. Location is optional and user-selected.
- Do not trust client-supplied owner identity or client-only privacy checks.

### 2.7 Required states and behavior
- Empty composer, selected media, media validation error, upload progress, upload retry, draft saved, draft save failed, publish in progress, publish success, publish failure, offline/network interruption, and unsaved-changes confirmation.
- Prevent duplicate submission.
- Preserve the draft and selected content after recoverable errors where safe.
- Use accessible labels, keyboard/focus behavior, readable contrast, and responsive layout on mobile/tablet/desktop.

### 2.8 Explicitly not permitted
- Do not exceed 7 images in a single Post.
- Do not treat video limits as the same as image limits.
- Do not auto-publish selected Gallery media.
- Do not publish a draft without explicit Publish action.
- Do not expose drafts to other users.
- Do not make a pending tag appear approved or allow it to bypass audience restrictions.
- Do not add Friends, Reels, Album, or Gallery as extra entries in the Profile Add menu.
- Do not silently change approved page order, move controls to other pages, or replace this flow with a combined editor.
- Do not weaken backend/RLS/Storage privacy to simplify UI.

## 3. Decisions still open for later Owner review

- Video count per Post.
- Maximum video file size.
- Maximum video duration.
- Supported video formats/codecs.
- Whether a Post can mix photos and videos in one media set, and any mixed-media ordering rules.
- Exact caption/text length limits.
- Exact tagging limits and tag review settings/notification details.
- Exact location provider and location precision.
- Draft retention, draft editing/recovery across devices, and explicit deletion behavior.
- Whether post-publish editing has media replacement restrictions.

No value above should be invented by the developer.

## 4. Implementation status

- **Architecture:** Create Post page structure and the three explicit Owner decisions (Layout approved, Draft Save yes, Tag Approval required) are recorded.
- **Video constraints and other listed decisions:** open.
- **Application code / SQL / tests:** not changed or run by this architecture work.
- **Main branch / live Supabase / deployment:** not changed or verified.
- **Developer implementation:** not started/authorized by this document.
