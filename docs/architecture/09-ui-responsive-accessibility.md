# 09 — UI, Responsive Design & Accessibility

## 1. Design system

Use one shared design-token system for color, typography, spacing, radius, elevation, iconography, focus, controls, surfaces and feedback. Modules may have specialized workspace layouts but cannot create conflicting global controls or inaccessible color rules.

## 2. Responsive behavior

- **Mobile:** touch-first, single-column where appropriate, safe-area aware, keyboard-aware forms.
- **Tablet:** adaptive split views where content benefits; preserve clear navigation and focus.
- **Desktop:** wider content, multi-column workspace and keyboard shortcuts only where documented.
- Responsive adaptation must not silently move creation entry points or change feature ownership.
- No horizontal overflow at supported widths; test text zoom and long localized strings.

## 3. Accessibility

- Semantic headings and labels.
- Screen-reader names for icon-only controls.
- Keyboard navigation and visible focus.
- Logical focus order and focus restoration after dialogs/navigation.
- Adequate text/background contrast.
- Touch targets sized for reliable use.
- Text scaling without clipping.
- Captions/transcripts where media content requires them.
- Reduced-motion preference.
- RTL layout and bidirectional text support.
- Accessible validation and error announcements.

## 4. Shared component contracts

Buttons, inputs, menus, dialogs, cards, tabs, lists, upload controls, media viewers, notification rows, loading indicators and error states must have consistent keyboard, touch, focus, disabled and loading behavior.

## 5. Module-specific UX constraints

- Profile: one canonical owner/visitor route; Add menu exactly Story, Post, Text.
- Post/Story creation: Home entry point.
- Photo Album creation: Photos area.
- Stories: separate from permanent My Content tabs.
- Messages: calling and call history remain inside Messages.
- Education: dedicated E00–E09 pages; do not collapse distinct pages into decorative cards or anchors where the blueprint requires dedicated routes.
- Designer: dedicated editor workspace, distinct Save Project and Export actions.
- Admin/Owner: separate protected workspaces.

## 6. Standard states

Every page defines loading, empty, offline, permission denied, validation, server error, rate limit, conflict, expired/deleted, partial success and maintenance states. Retry must not duplicate a write. Destructive actions require clear confirmation and recovery guidance where possible.

## 7. Accessibility acceptance

Test keyboard-only journeys, screen reader labels, focus traps/restoration, text scaling, contrast, reduced motion, touch targets, RTL, long translations, media controls and error announcements on mobile/tablet/desktop.
