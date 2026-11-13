---
id: US-00-03-web
epic: EPIC-00
layer: web
title: Auth layout and form fields
risk: normal
depends_on: null
brd_refs: [NFR-005, NFR-006, NFR-007]
epic_refs: [UI-AC-01, UI-AC-02, UI-AC-03, UI-AC-04, UI-AC-06]
version: 3
---

# US-00-03-web — Auth layout and form fields

**As** a visitor **I want** auth pages with one consistent, accessible layout and fields **so
that** signing in, registering and recovering feel the same.

- **AC-1** Given the `(auth)` route-group layout, then it renders a centered card without the
  sidebar, with the logo (inline SVG mark + app name) and the EN / УКР toggle at the top right.
  _(UI-AC-06, D-01-05)_
- **AC-2** Given a password field, then it is hidden by default and a keyboard-operable icon
  button with a localized accessible name ("Show password" / "Hide password") toggles it without
  submitting the form. _(UI-AC-01, UI-AC-02, PWD-03, NFR-005)_
- **AC-3** Given a field has a validation error, then the message appears under the field, the
  control has `aria-invalid="true"` and is described by the message, and the error is shown by
  text and border, not color alone. _(UI-AC-03, NFR-005, NFR-007)_
- **AC-4** Given a submit is in progress, then the submit button is disabled with
  `aria-busy="true"`, a spinner and a screen-reader loading text, and further submits are ignored.
  _(UI-AC-04)_
- **AC-5** Given a 360 px wide viewport, then the layout and fields fit without horizontal page
  scroll. _(NFR-006)_

UI: `docs/design/mockups/epic-01-auth/login-page.png`, `create-account.png` (content area only).
Corrections: toggle labelled EN / УКР (A4); orange is not an error color (NFR-007).
Strings: `en` and `uk` (web-patterns §10).

Scope: layout and primitives only — no page, no RHF wiring (C1). Plain background, no field icons
(C3, C4). New dependency: `lucide-react` (C3). Primary orange darkened to `#c2410c` so white
text meets WCAG AA 4.5:1 (C7, D-01-14).

Notes: `components/ui` and `components/layout`; the first `components/ui` component brings `cn()`
and `class-variance-authority` (web-patterns §9). The toggle is `LocaleToggle` from
`features/i18n`. Welcome reuses the layout (US-01-02-web). No API call.
