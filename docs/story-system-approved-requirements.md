# NEXTGEN Story System — Approved Requirements

Status: product requirements only. This document does not mean the Story feature has been implemented or deployed.

## Core story format
- Photo Story and Text Story.
- Video Story is allowed, with a maximum duration of 30 seconds.
- Video trimming is required.
- Video Stories do not receive Highlights.
- Stories expire after 24 hours.
- No Save as Draft feature.
- Camera and Gallery selection are supported.

## Editing and creative tools
- Music sticker and track preview.
- Effects/filters: Original, Vintage, Black & White, Warm, Cool, Bright, Soft, Blur.
- Crop and rotate; brightness and contrast.
- Text, fonts, colors, animated text, backgrounds, drawing/pen, emoji, stickers, custom stickers.
- Undo/redo and preview.
- Sound control.
- Auto Enhance.
- Background Collection.

## Music search and recommendations
- Search tracks by song title or artist.
- Show relevant/recommended tracks and trending tracks when the connected provider supports those features.
- Preview a track before adding it to a Story.
- Offer 20-second and 30-second clips; 30 seconds is the default recommendation.
- Show track title/artist metadata in a Music Sticker.
- Use only a licensed or otherwise authorized music provider/API. The provider must explicitly permit the intended Story use, territories, and clip lengths.
- Do not upload or store copyrighted audio files in Supabase. Store only provider track IDs and permitted metadata.
- The music provider/API has not yet been selected or connected. Search/recommendation results must not be faked while no provider is configured.

## Approved additional features
- Location Sticker.
- Mention Friends.
- Link Sticker.
- Voice Story.
- Story Translation.
- Reaction Insights.
- Custom Audience / Story Privacy.
- Story Insights.
- Save to Device.
- Report and Block.

## Not approved / deferred
- Accessibility Text.
- Schedule Story.
- Story Sharing.
- Poll System is deferred.
- Save as Draft is rejected.
- Video Story Highlights are not supported.

## Performance and privacy requirements
- Compress media on the device before upload.
- Apply a defined video file-size limit before implementation; the exact limit is still undecided.
- Load Story lists lazily/paginated.
- Deduplicate view counting per viewer and avoid excessive writes.
- Hide expired Stories after 24 hours and clean up expired media asynchronously.
- Enforce row-level privacy for Stories, views, replies, and custom audiences.
- Avoid unnecessary realtime subscriptions.
- Keep Supabase storage and bandwidth usage low.

## Dependencies before production implementation
1. Select an authorized music provider and confirm Bangladesh availability, licensing scope, Story use, and API credentials.
2. Decide the maximum compressed video file size.
3. Design and review the Story database schema, RLS policies, storage lifecycle, and cleanup process.
4. Implement and test on a feature branch. Do not apply live migrations or deploy without explicit approval.
