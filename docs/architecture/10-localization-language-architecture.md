# 10 — Localization & Language Architecture

## 1. Canonical locale registry

Use ISO 3166 country identifiers, ISO 639 language identifiers and BCP 47 locale tags. A language is a canonical record and can map to multiple countries. Countries with multiple official/principal languages must have multiple verified mappings. Do not invent a complete 195-country catalogue without source verification.

## 2. User experience

- Global language preference is persistent at account level, with an appropriate device/session fallback.
- Changing UI language updates all translated application interface strings without requiring a full reload where technically feasible.
- Language selection is under S09.5 Language.
- Region, Date & Time is separately under S09.6.
- Provide a clear fallback language when a translation is missing.
- Respect font shaping, script support, text expansion and RTL direction.

## 3. Translation policy

- Central translation engine and versioned string catalogues.
- Stable string keys; no concatenated sentence fragments for translatable copy.
- Translation ownership by module.
- Human review for user-facing critical/security/legal strings.
- Missing-string reporting and coverage dashboards.
- Release/version control and rollback.
- Context notes for ambiguous strings.
- Do not translate user-generated posts, comments, profiles or messages automatically.

## 4. Formatting

Use locale-aware date/time, number, decimal, plural, calendar and currency formatting. Do not infer a user's country from language alone. Region and language are separate preferences.

## 5. Registry governance

Each country-language mapping records country ID, language ID, status (official, national, principal or supported), evidence/source, verification date and reviewer. Distinguish official language from widely used/principal language. Mark uncertain mappings for review rather than silently treating them as official.

## 6. Accessibility and privacy

Support screen readers in localized language, correct language metadata, bidirectional text isolation, RTL icons/layout where appropriate, and safe fallback fonts. Language preference is not a sensitive profile disclosure and must not be exposed publicly without user choice.

## 7. Acceptance

Test language switching across all modules, persisted preference, missing strings, plural forms, date/number formatting, RTL screens, mixed-language content, accessibility labels, fallback and rollback.
