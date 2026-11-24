---
artifact_type: clarification
story: US-00-03-web
layer: web
version: 2
status: APPROVED
interview: done
updated_at: 2026-11-13T12:30:00Z
produced_by: story-clarifier
feedback:
  - {
      at: 2026-11-13T12:22:02Z,
      from: HUMAN_SPEC_APPROVAL,
      comment: 'F8: option (a) — a darker primary for text-bearing surfaces (button label, required marker) to meet WCAG AA 4.5:1 (NFR-005).',
    }
inputs:
  - { path: docs/stories/epic-00/US-00-03-web/story.md, version: 3 }
  - { path: docs/stories/epic-01/decisions.md, version: 8 }
  - { path: docs/epics/EPIC-01_Authentication_and_User_Onboarding.md, commit: db980bbea522 }
  - { path: docs/product/archipelago-business-requirements.md, commit: db980bbea522 }
  - { path: docs/product/Archipelago_PRD_v1.2.md, commit: db980bbea522 }
  - { path: docs/design/README.md, commit: db980bbea522 }
  - { path: docs/adr/ADR-001-web-testing.md, commit: db980bbea522 }
  - { path: docs/adr/ADR-002-google-sign-in.md, commit: e9c4b124a4ff }
  - { path: docs/adr/ADR-003-react-compiler.md, commit: db980bbea522 }
  - { path: docs/adr/ADR-004-shared-validation-vectors.md, commit: 5c0a4d0d2b9d }
  - { path: docs/adr/ADR-005-id-strategy.md, commit: 70980302ed3d }
  - { path: docs/adr/ADR-006-date-time-handling.md, commit: 70980302ed3d }
  - { path: docs/adr/ADR-007-logging-format.md, commit: 70980302ed3d }
  - { path: AGENTS.md, commit: 045b378da44d }
  - { path: apps/web/AGENTS.md, commit: e417318873ab }
  - { path: apps/web/docs/web-patterns.md, commit: 045b378da44d }
---

# US-00-03-web — Clarification

## Hypothesis

The story builds the shared, page-less building blocks every auth page reuses — the `(auth)`
route-group layout (logo + EN/УКР toggle, no sidebar) and accessible form primitives (field with
label/hint/error, password field with Show/Hide, submit button with loading) — tested in
isolation, since no auth page exists yet.

## Questions

### Q1 [scope] — Which building blocks the story delivers

- **Status:** answered
- **Question:** Does the story deliver the `(auth)` route-group layout plus generic primitives
  (`Button` with loading, `Input`, `Label`, a `Field` wrapper with hint/error, `PasswordInput`),
  without React Hook Form wiring and without any page?
- **Why it matters:** Sets the component list, the test level (component tests, no page) and
  what US-01-01-web / US-01-03-web build on.
- **Recommended:** Yes. RHF wiring stays in the form stories; the primitives accept `register`
  props and an `error` message, so any form can use them.
- **Answer:** "приймаю"
- **Decision:** C1 — deliver `app/[locale]/(auth)/layout.tsx` and the primitives `Button`
  (loading), `Input`, `Label`, `Field` (label + hint + error), `PasswordInput` (Show/Hide); no
  page, no RHF wiring; component tests only.

### Q2 [design] — Logo

- **Status:** answered
- **Question:** No logo asset exists in the repo (only the favicon). What does the auth layout
  show: an inline SVG mark redrawn from the mockup + "Archipelago" text, a text-only wordmark, or
  an SVG you provide?
- **Why it matters:** AC-1 requires the logo; an asset must exist or be created.
- **Recommended:** Inline SVG mountain mark in `--primary` + the "Archipelago" text from messages;
  swappable for a final asset later.
- **Answer:** "Inline SVG + text (Recommended)"
- **Decision:** C2 — a `Logo` component: simple inline SVG mountain mark (decorative,
  `aria-hidden`) in the primary token + `common.appName` text; replaceable by a final asset later.

### Q3 [design] — Icons in fields

- **Question:** The mockups draw leading icons (mail, lock, user) and an eye icon for
  Show/Hide. Use `lucide-react` (the shadcn/ui default icon set), or text-only controls?
- **Status:** answered
- **Why it matters:** Adds a dependency (AGENTS.md §5: only with a demonstrated need) and decides
  the Show/Hide control's look.
- **Recommended:** `lucide-react` for the Show/Hide eye only; no leading field icons (decorative,
  add no meaning).
- **Answer:** "lucide-react, eye only (Recommended)"
- **Decision:** C3 — add `lucide-react`; Show/Hide is an icon button (`Eye` / `EyeOff`, icon
  `aria-hidden`) whose accessible name is "Show password" / "Hide password" (en/uk keys); fields
  have no leading icons.

### Q4 [design] — Page background

- **Status:** answered
- **Question:** The mockups put the card on a gray canvas with a decorative mountains-and-sun
  illustration. Keep the illustration or a plain `bg-background` canvas?
- **Recommended:** Plain canvas; the illustration is decoration, required by no rule.
- **Answer:** "Plain background (Recommended)"
- **Decision:** C4 — plain `bg-background` canvas with a white card; no illustration.

### Q5 [a11y] — How a field error is announced (AC-3)

- **Status:** answered
- **Question:** Error text under the field, linked by `aria-describedby`, `aria-invalid="true"`,
  and on submit focus moves to the first invalid field — enough for "announced with it"?
- **Recommended:** Yes; no per-field `role="alert"` (several errors would be read at once); the
  error is shown by text and border, not color alone (NFR-005), in `destructive`, never orange
  (NFR-007).
- **Answer:** "так"
- **Decision:** C5 — `Field` renders the error under the control with a stable id; the control
  gets `aria-invalid="true"` and `aria-describedby` (hint + error); no `role="alert"` per field;
  focusing the first invalid field on submit is the form's job (RHF `shouldFocusError`, form
  stories); error text + border in `destructive`.

### Q6 [states] — Loading submit button (AC-4)

- **Status:** answered
- **Question:** While submitting: button `disabled`, `aria-busy="true"`, spinner plus the same
  label, so a second click/Enter does nothing?
- **Recommended:** Yes; spinner `aria-hidden`, label unchanged (no width jump), a screen-reader-only
  "Loading…" text; `Button` takes `isLoading`, each form story drives it from
  `formState.isSubmitting`.
- **Answer:** "так"
- **Decision:** C6 — `Button` `isLoading`: `disabled`, `aria-busy="true"`, `aria-hidden` spinner
  next to the unchanged label, sr-only `common.loading` text (en "Loading…", uk
  "Завантаження…"); a disabled submit receives no second click or Enter submit.

### Q7 [a11y] — Darker orange for text on and in orange (re-entry F8, option a)

- **Status:** answered
- **Question:** The human chose option (a). Which scope: darken `--primary` itself (buttons,
  active nav, focus ring all follow), or keep `--primary` and add a darker token used only where
  orange carries text (filled button background, the required "*")?
- **Why it matters:** `--primary` `#f15a24` with white text is 3.37:1, below WCAG AA 4.5:1
  (NFR-005, spec-review v2 F8). The scope decides which token changes in `theme.css`, whether the
  look of the whole app shifts, and whether later stories must pick between two oranges.
- **Recommended:** Darken `--primary` itself to `#c2410c` (5.18:1, the value `--accent-foreground`
  already uses): one orange everywhere, no second token for later stories to misuse.
- **Answer:** "Darken --primary to #c2410c (Recommended)"
- **Decision:** C7 / D-01-14 — `--primary` and `--ring` become `#c2410c` in
  `src/styles/theme.css` (5.18:1 with white); no second orange token. Binds every later web story,
  so recorded in the epic's decisions.md.

## Decisions

- C1 (Q1): layout + primitives only; no page, no RHF wiring; component tests.
- C2 (Q2): `Logo` = inline SVG mark (primary token, `aria-hidden`) + `common.appName` text.
- C3 (Q3): `lucide-react` added; eye icon button for Show/Hide with a localized accessible name;
  no leading field icons.
- C4 (Q4): plain `bg-background` canvas + white card; no decorative illustration.
- C5 (Q5): error under the field, `aria-invalid` + `aria-describedby`; no per-field live region;
  text + `destructive` border; focus-first-invalid belongs to the form stories.
- C6 (Q6): `Button isLoading` → `disabled` + `aria-busy` + `aria-hidden` spinner + sr-only
  loading text; label unchanged.
- C7 (Q7, re-entry F8): `--primary` and `--ring` → `#c2410c` (5.18:1 with white, also for the
  orange "*" on white); no second orange token.
- D-01-14 (Q7): the same rule recorded in the epic's decisions.md (binds later web stories).

## Assumptions

- A1: AC-1 is tested on the `(auth)` layout component itself, because no auth page exists yet;
  the first page story (US-01-01-web) shows it in place. Source: C1.
- A2: The logo is not a link (no target is decided for auth pages); the toggle is the existing
  `LocaleToggle` from `features/i18n` (story notes, D-01-05).
- A3: `Field` supports a `required` flag: the control gets `required`, the label shows an
  `aria-hidden` "*" (as in `create-account.png`); the asterisk uses the primary token only as a
  marker, never as an error signal (NFR-007).
- A4: How the primitives are created (shadcn CLI and `components.json`, or written by hand in the
  shadcn style) is a PLANNING choice within web-patterns §9; `cn()` and
  `class-variance-authority` arrive with the first `components/ui` component (§9).

## Out of scope

- Any auth page, form, schema or RHF wiring (login, registration, reset — their own stories).
- Mockup details that belong to pages or are not approved: "Remember me" (UI-02: none in MVP),
  the "6–15 characters" hint (password rules are BR-002, registration story), "Forgot password?"
  and "Create one / Sign in" links, Continue with Google, the "or" divider.
- Leading field icons and the decorative background illustration (C3, C4).
- Welcome/onboarding using the layout (US-01-02-web).

## Needs an ADR

- None.

## Spec checklist

- Route: `app/[locale]/(auth)/layout.tsx` — centered card on `bg-background`, no sidebar, `Logo`
  and `LocaleToggle` top right (AC-1, UI-AC-06, D-01-05).
- Components and homes (web-patterns §8, §9): `components/ui` `Button` (`cva` variants +
  `isLoading`), `Input`, `Label`; `Field` and `PasswordInput` (state hook for Show/Hide); `Logo`;
  `components/layout` for the auth layout shell; `cn()` in `src/lib/utils/cn.ts`.
- States: field default / hint / error; password hidden / shown; button idle / loading /
  disabled.
- A11y: label `htmlFor`; `aria-invalid` + `aria-describedby`; Show/Hide is a `type="button"`
  with localized accessible name and `aria-pressed` or name switch, keyboard operable, does not
  submit the form and keeps focus; visible focus ring (`focus-ring`); not color alone.
- 360 px: no horizontal page scroll; card full width minus gutter (AC-5, NFR-006).
- Strings (en + uk, web-patterns §10): show/hide password, loading, any layout text; logo text from
  `common.appName`.
- Dependencies: `lucide-react`, `clsx`, `tailwind-merge`, `class-variance-authority`.
- Tests (ADR-001): component tests with Testing Library for each AC; no API call.
- Theme (C7, D-01-14): `src/styles/theme.css` `--primary` and `--ring` → `#c2410c`; the F8 open
  point is closed; a check (unit test on the token values or a stated manual check) that white on
  `--primary` and `--primary` on `--card` reach ≥ 4.5:1.

## Story changes

Edits to story.md, applied after confirmation:

- AC-1 changed to: Given the `(auth)` route-group layout, then it renders a centered card without
  the sidebar, with the logo (inline SVG mark + app name) and the EN / УКР toggle at the top
  right. _(UI-AC-06, D-01-05)_
- AC-2 changed to: Given a password field, then it is hidden by default and a keyboard-operable
  icon button with a localized accessible name ("Show password" / "Hide password") toggles it
  without submitting the form. _(UI-AC-01, UI-AC-02, PWD-03, NFR-005)_
- AC-3 changed to: Given a field has a validation error, then the message appears under the field,
  the control has `aria-invalid="true"` and is described by the message, and the error is shown by
  text and border, not color alone. _(UI-AC-03, NFR-005, NFR-007)_
- AC-4 changed to: Given a submit is in progress, then the submit button is disabled with
  `aria-busy="true"`, a spinner and a screen-reader loading text, and further submits are ignored.
  _(UI-AC-04)_
- Notes: the "Strings" line repaired to "Strings: `en` and `uk` (web-patterns §10)"; add "Scope:
  layout and primitives only — no page, no RHF wiring (C1). Plain background, no field icons
  (C3, C4). New dependency: `lucide-react` (C3)."
- (v2 → applied in story v2.) Re-entry F8 adds to the Scope note: "Primary orange darkened to
  `#c2410c` so white text meets WCAG AA 4.5:1 (C7, D-01-14)." → story v3.
