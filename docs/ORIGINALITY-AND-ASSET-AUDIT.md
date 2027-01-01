# NEXTGEN Originality & Asset Audit

Audit scope: repository default-branch snapshot inspected on 2027-01-01; follow-up implementation branch `feature/nextgen-original-design-loading-assets-audit`.

## Brand and visual identity

- The repository uses the project-owned path `assets/brand/nextgen-logo.svg` throughout the inspected app pages. The file contains inline SVG paths and gradients and no remote image references.
- The splash uses that existing logo unchanged; it does not redraw, recolor, or replace the logo.
- The new entry animation, shimmer placeholders, gradients, and skeleton layout are authored as NEXTGEN CSS. No Facebook/Instagram/TikTok logos, screenshots, brand names, or copied assets are included.
- Social UI uses project-specific selectors such as `.ng-*`, `.social-*`, and `.messenger*`; feature modules use their own module selectors.

## Third-party dependencies and fonts

- The inspected Home Feed module imports Supabase JS from jsDelivr: `https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm`. This is a functional SDK dependency, not a copied social-media UI asset.
- Business and Account Dashboard pages also reference versioned Supabase JS CDN distributions. Account Dashboard contains an unpkg fallback.
- CSS font stacks specify Inter followed by system UI fallbacks. The inspected files do not self-host a font binary or declare a remote font stylesheet.
- Icons in the inspected HTML are primarily text/Unicode symbols and emoji, not an imported Facebook/Instagram icon pack. Their exact glyph appearance can vary by device.

## Repository asset inventory

- The recursive Git tree snapshot contained one image/vector/font-like asset: `assets/brand/nextgen-logo.svg`.
- No PNG/JPEG/WebP/GIF, WOFF/WOFF2, TTF/OTF, or external illustration asset files were present in that tree snapshot.
- The logo was supplied/approved by the project owner in conversation; repository provenance alone cannot establish legal authorship or trademark clearance.

## License and originality limitations

- The project uses Supabase JS from jsDelivr and unpkg CDN URLs. The upstream Supabase JS project identifies the SDK as MIT-licensed; retain its copyright and license notice when redistributing substantial portions. The repository currently consumes the SDK as a dependency rather than copying its source. (Upstream license: https://github.com/supabase/supabase-js/blob/master/LICENSE.)
- The repository tree contains no separate third-party visual asset license files. The only bundled visual asset found is the NEXTGEN SVG logo.
- This audit is a source-code and repository-asset inspection, not a legal opinion or a pixel-by-pixel comparison against every competing app.
- A claim that the platform is 100% legally cleared would require documented ownership/permission for the logo and any user-uploaded or externally sourced content, plus a full review of all dependencies and future contributions.

## Changes in this branch

- Adds a NEXTGEN-only splash animation and skeleton placeholders for Home startup.
- Adds a readiness event from the Home Feed after its initial load attempt completes.
- Applies the existing shared sky-blue workspace visual layer to Community to remove its earlier dark teal presentation.
