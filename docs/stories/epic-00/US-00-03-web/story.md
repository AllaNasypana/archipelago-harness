---
id: US-00-03-web
epic: EPIC-00
layer: web
title: Auth layout and form fields
risk: normal
depends_on: null
brd_refs: [NFR-005, NFR-006, NFR-007]
epic_refs: [UI-AC-01, UI-AC-02, UI-AC-03, UI-AC-04, UI-AC-06]
version: 1
---

# US-00-03-web — Auth layout and form fields

**As** a visitor **I want** auth pages with one consistent, accessible layout and fields **so
that** signing in, registering and recovering feel the same.

- **AC-1** Given any auth page, then it uses a centered layout without the sidebar, with the logo
  and the EN / УКР toggle at the top right. _(UI-AC-06, D-01-05)_
- **AC-2** Given a password field, then it is hidden by default and a keyboard-operable, labelled
  Show/Hide control toggles it. _(UI-AC-01, UI-AC-02, PWD-03, NFR-005)_
- **AC-3** Given a field has a validation error, then the message appears next to the field and is
  announced with it to assistive technology. _(UI-AC-03, NFR-005)_
- **AC-4** Given a submit is in progress, then the submit button shows loading and further submits
  are ignored. _(UI-AC-04)_
- **AC-5** Given a 360 px wide viewport, then the layout and fields fit without horizontal page
  scroll. _(NFR-006)_

UI: `docs/design/mockups/epic-01-auth/login-page.png`, `create-account.png` (content area only).
Corrections: toggle labelled EN / УКР (A4); orange is not an error color (NFR-007). Strings: `en`

- `uk` (web-patterns §10).

Notes: `components/ui` and `components/layout`; the first `components/ui` component brings `cn()`
and `class-variance-authority` (web-patterns §9). The toggle is `LocaleToggle` from
`features/i18n`. Welcome reuses the layout (US-01-02-web). No API call.
