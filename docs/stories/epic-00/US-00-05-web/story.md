---
id: US-00-05-web
epic: EPIC-00
layer: web
title: Refine form styles and error toasts
risk: normal
depends_on: null
brd_refs: [NFR-005, NFR-007, FR-002]
epic_refs: [UI-AC-01, UI-AC-02, UI-AC-03, UI-AC-04, LOGIN-AC-02, LOGIN-AC-05, UI-02]
version: 3
---

# US-00-05-web — Refine form styles and error toasts

**As** a user filling in a form **I want** clear focus, consistent accents and errors I can
dismiss myself **so that** I always see where I am and what went wrong.

- **AC-1** Given the theme, then `#FF5A00` is used only on white surfaces for borders, icons,
  large text and the input's focus border, while links, the focus ring of buttons and links, button
  fills and accents on the canvas, the sidebar and soft fills (active nav item) use `#c2410c`; a
  theme test asserts each used pair against its WCAG AA threshold (4.5:1 text, 3:1 large text and
  non-text). _(D-01-19, D-01-21, D-01-22, NFR-005, NFR-007)_
- **AC-2** Given an input, then its resting border reaches 3:1 on white; focused, it shows a 2px
  border in its state color (`#FF5A00`, or the error color when invalid) and no box-shadow; given
  the password Show/Hide button is focused, then it has no ring or hover style of its own and the
  whole field shows the 2px border; form buttons (`default`, `outline`) carry `shadow-sm` and links
  underline on hover. _(D-01-19, D-01-22, UI-AC-01, UI-AC-02, NFR-005, WCAG 1.4.11, C1, C2)_
- **AC-3** Given a form-level or unexpected server error, then it appears as a toast that stays
  until the user dismisses it (keyboard-operable, localized dismiss name) and field errors stay
  under their fields; on sign-in, "Invalid email or password." is a toast and the password is
  still cleared and focused; toasts appear top-center, one per form: a new error replaces it and a
  new submit dismisses it; dismiss and region labels are `en`/`uk`. _(D-01-20, LOGIN-AC-02,
  UI-AC-03, WCAG 2.2.1, C3, C4)_
- **AC-4** Given sign-in answers `429` with `Retry-After: N`, then "Too many sign-in attempts." is
  a toast and the remaining seconds count down on the disabled Sign In button until N reaches 0.
  _(D-01-20, LOGIN-AC-05, UI-02)_
- **AC-5** Given a field shows an error, when the user edits that field, then its error message
  and invalid state clear at once and it is validated again on the next submit; a submit with
  invalid fields sends no request. _(D-01-20, UI-AC-03, UI-AC-04)_

UI: no new mockup; the accent applies to `docs/design/mockups/general/` and `epic-01-auth/` with
D-01-19 instead of D-01-14. Strings: `en` + `uk` (toast dismiss name; existing error keys reused).

Notes:

- Size exception: one cohesive refinement across `src/styles` (tokens, utilities),
  `components/ui` (Input, PasswordInput, Field, Button), the toast host in the `[locale]` layout
  and the sign-in form in `features/auth` as the first adopter. Later forms adopt it in their own
  stories.
- New dependency `sonner` (D-01-20). No ADR needed: AGENTS.md §3.12 / §9 require ADRs for
  boundaries and major components, not UI libraries; `lucide-react` was added the same way
  (US-00-03-web C3). Its built-in English labels are replaced with `en`/`uk` keys.
- Changes the display of DONE US-01-01-web AC-3 and AC-4 (form-level alert → toast; countdown
  moves to the button) and of US-00-03-web focus styles; their tests change with the behavior,
  not to hide a defect.
- `risk: normal`: no BFF, session, cookie or token code changes; the sign-in mutation and its
  BFF route stay as they are.
- Promote at HUMAN_ACCEPTANCE: web-patterns §9 (two oranges, D-01-19; replaces "do not add a
  second, brighter orange token" and the `focus-ring` example for inputs), §7 (toast instead of
  "form-level alert", two places) and §10a (countdown on the button, not inside `role="alert"`;
  clear-on-edit).
- Decisions: D-01-21, D-01-22, `clarification.md` C1–C8.

Out of scope: email syntax check (moved to the registration and reset forms once D-01-11 is
decided); other forms (each READY web story adopts D-01-19 / D-01-20 in its own CLARIFICATION);
dark mode.
