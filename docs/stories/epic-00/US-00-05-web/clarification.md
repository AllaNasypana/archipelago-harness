---
artifact_type: clarification
story: US-00-05-web
layer: web
version: 2
status: APPROVED
interview: done
updated_at: 2026-11-14T22:35:29Z
produced_by: story-clarifier
feedback:
  - {
      at: 2026-11-14T22:30:59Z,
      from: SPEC_REVIEW,
      key: clarification_gap,
      path: docs/stories/epic-00/US-00-05-web/spec-review.md,
      version: 1,
    }
inputs:
  - { path: docs/stories/epic-00/US-00-05-web/story.md, version: 3 }
  - { path: docs/stories/epic-01/decisions.md, version: 15 }
  - { path: docs/epics/EPIC-01_Authentication_and_User_Onboarding.md, commit: db980bbea522 }
  - { path: docs/product/archipelago-business-requirements.md, commit: db980bbea522 }
  - { path: docs/design/README.md, commit: db980bbea522 }
  - { path: AGENTS.md, commit: 045b378da44d }
  - { path: apps/web/AGENTS.md, commit: e417318873ab }
  - { path: apps/web/docs/web-patterns.md, commit: 2fc2c7af086a }
---

# US-00-05-web — Clarification

## Hypothesis

A shared visual and error-display refinement: a bright accent `#FF5A00` where contrast allows,
state-colored 2px input borders instead of a focus ring, persistent `sonner` toasts for
form-level errors, and clear-on-edit field errors — applied in the tokens and `components/ui`,
with the sign-in form as the first adopter.

## Questions

### Q1 [design] — Accent on non-white surfaces (D-01-21)

- **Status:** answered
- **Question:** `#FF5A00` reaches 3:1 only on white (3.13:1); on the canvas `#f7f8fa` 2.94:1, on
  the active nav background `#fff1ea` 2.83:1, on `#f3f4f6` 2.84:1. Which rule applies?
- **Why it matters:** NFR-005 (WCAG 2.2 AA) needs 3:1 for icons, large text and focus indicators;
  the token design and the theme contrast test depend on it.
- **Recommended:** (a) the bright accent only on white surfaces (cards, inputs, popovers, the
  header); on the canvas and soft fills (active nav item, sidebar) the accent is `#c2410c`
  (4.72:1 on `#fff1ea`). Two tokens: `--accent-bright` (`#FF5A00`) and `--primary` (`#c2410c`).
- **Answer:** "Bright only on white (Recommended)"
- **Decision:** D-01-21 resolved — `#FF5A00` only on white surfaces; `#c2410c` for the accent on
  the canvas, the sidebar and soft fills (active nav item) and for button fills.

### Q2 [design] — Link hover style

- **Status:** answered
- **Question:** What does a link do on hover?
- **Why it matters:** NFR-005: the change must not be color only.
- **Recommended:** Underline on hover (plus the accent color where the link sits on white);
  focus-visible keeps the ring.
- **Answer:** "так"
- **Decision:** C1 — links underline on hover and take the accent color on white; focus-visible
  keeps the ring.

### Q3 [design] — Which buttons get the shadow, and how strong

- **Status:** answered
- **Question:** Which button variants get the "small shadow", and which value?
- **Why it matters:** One rule in `components/ui/button.tsx` for every form.
- **Recommended:** `default` (filled) and `outline` variants get Tailwind `shadow-sm`; `ghost` and
  icon buttons (including Show/Hide) get none.
- **Answer:** "так"
- **Decision:** C2 — `default` and `outline` buttons get `shadow-sm`; `ghost` and icon buttons none.

### Q4 [states] — Toast position and stacking

- **Status:** answered
- **Question:** Where do toasts appear, and what happens on a second error or a new submit?
- **Why it matters:** Persistent toasts can pile up; position must work at 360 px.
- **Recommended:** Top-center (visible on the centered auth layout and at 360 px). One error toast
  per form: a new error replaces it, and starting a new submit dismisses it. Otherwise it stays
  until closed (D-01-20).
- **Answer:** "так"
- **Decision:** C3 — toasts top-center; one error toast per form, replaced by a new error and
  dismissed when a new submit starts; otherwise persistent until closed.

### Q5 [copy] — Toast labels

- **Status:** answered
- **Question:** `en`/`uk` for the toast dismiss button and the notifications region.
- **Why it matters:** `sonner` ships English defaults; every string is externalized.
- **Recommended:** Dismiss "Close" / «Закрити»; region "Notifications" / «Сповіщення».
- **Answer:** "так"
- **Decision:** C4 — dismiss "Close" / «Закрити»; region "Notifications" / «Сповіщення».

### Q6 [a11y] — Focus on buttons and links

- **Status:** answered-from-repo
- **Answer:** D-01-19 makes the accent the color of focus indicators; only inputs drop the ring
  (story AC-2).
- **Decision:** Buttons and links keep the 2px `focus-ring`, now in the accent; the ring sits on
  white or uses the rule of Q1.

### Q7 [a11y] — Rate-limit announcement

- **Status:** answered-from-repo
- **Answer:** web-patterns §10a (US-01-01-web F3): the announced text is a constant sentence with
  no changing number; the countdown is not announced.
- **Decision:** The 429 toast reads "Too many sign-in attempts." with no number; the countdown on
  the button is `aria-hidden` apart from the button's accessible name.

### Q8 [states] — Server field errors on edit

- **Status:** answered-from-repo
- **Answer:** D-01-20: editing a field clears its error indicator at once.
- **Decision:** Applies to client and server (`fieldErrors`) errors alike; revalidation happens on
  the next submit only.

### Q9 [design] — Link colour (spec-review F1)

- **Status:** answered
- **Question:** C1 and AC-1 put links on white in `#FF5A00`, but that is 3.13:1 and AC-1 requires
  4.5:1 for normal text. Which applies?
- **Why it matters:** Links are body-size text; WCAG 1.4.3 applies in every state, hover included.
- **Recommended:** Links stay `#c2410c` in every state; hover adds the underline only. C1 and AC-1
  are amended.
- **Answer:** "так"
- **Decision:** C6 — links are `#c2410c` in every state; hover adds the underline only (replaces
  the accent part of C1).

### Q10 [design] — Focus-ring colour (spec-review F2)

- **Status:** answered
- **Question:** D-01-19 / C5 make focus indicators bright `#FF5A00` on white; the spec kept one
  `#c2410c` ring everywhere. Which applies?
- **Why it matters:** A per-surface ring needs a switching mechanism (token per surface); one ring
  is simpler. Both pass 3:1 on white.
- **Recommended:** One `#c2410c` ring for buttons and links everywhere (passes on every surface,
  no switching); the bright `#FF5A00` stays for the input's 2px focus border (inputs are always on
  white).
- **Answer:** "так"
- **Decision:** C7 — one `#c2410c` focus ring for buttons and links everywhere; the input's 2px
  focus border is `#FF5A00`.

### Q11 [a11y] — Resting input border contrast

- **Status:** answered
- **Question:** The resting input border `--input` `#d1d5db` is 1.47:1 on white; WCAG 1.4.11 asks
  3:1 for control boundaries. Fix it in this story?
- **Why it matters:** Every form; this story already changes input borders.
- **Recommended:** Yes: the resting border becomes a gray reaching ≥ 3:1 on white (about
  `#868e96`, the spec picks the exact value and the theme test asserts it).
- **Answer:** "так"
- **Decision:** C8 — the resting input border reaches ≥ 3:1 on white (WCAG 1.4.11).

## Decisions

- D-01-21 (Q1): `#FF5A00` is used only on white surfaces (cards, inputs, popovers, header); on the
  canvas `#f7f8fa`, the sidebar and soft fills (active nav item `#fff1ea`) the accent is
  `#c2410c`; button fills stay `#c2410c`. Recorded in the epic's decisions.md.
- C1 (Q2): link hover = underline, plus the accent color on white surfaces (`#c2410c` elsewhere);
  the keyboard focus ring stays.
- C2 (Q3): `shadow-sm` on `default` and `outline` button variants; none on `ghost` and icon
  buttons (Show/Hide included).
- C3 (Q4): one `Toaster` at top-center; each form uses one fixed toast id for its error, so a new
  error replaces the old one and a new submit dismisses it; otherwise it stays until the user
  closes it.
- C4 (Q5): toast dismiss label "Close" / «Закрити», notifications region label "Notifications" /
  «Сповіщення»; no `sonner` default English string reaches the UI.
- C5 (Q6–Q8, from the repo): buttons and links keep the 2px focus ring in the accent; the 429 toast
  text has no number; clear-on-edit applies to client and server field errors alike.
- C6 (Q9): links are `#c2410c` in every state, hover adds an underline only; `#FF5A00` is never
  used for body-size text. Replaces the accent part of C1.
- C7 (Q10): buttons and links keep one 2px focus ring in `#c2410c` on every surface (no
  per-surface switching); the input's 2px focus border is `#FF5A00` (inputs sit on white).
  Narrows "focus indicators" in D-01-19 / C5 to input borders.
- C8 (Q11): the resting input border (`--input`) becomes a gray of at least 3:1 on white (about
  `#868e96`; exact value in the spec, asserted by the theme test).
- D-01-22 (Q9–Q11): C6–C8 recorded in the epic's decisions.md as a refinement of D-01-19.

## Assumptions

## Out of scope

- Email syntax check (D-01-11); other forms; dark mode.

## Needs an ADR

- None (`sonner` is a UI library, story Notes).

## Spec checklist

- Tokens in `src/styles/theme.css` (D-01-19, D-01-21): bright accent `#FF5A00` for white surfaces,
  `#c2410c` for button fills and accents on the canvas, sidebar and soft fills; `--ring` follows
  the surface rule; names settled here; `theme.spec.ts` asserts every used pair against 4.5:1 /
  3:1.
- Which existing usages move to the bright accent (header, inputs, cards, links on white) and
  which stay `#c2410c` (active nav item, sidebar icons, primary buttons).
- `Input`: no ring on focus; `focus-visible` border 2px in the accent, or destructive when
  `aria-invalid`; no layout shift (border width reserved or offset).
- `PasswordInput`: the Show/Hide button has no hover background and no ring of its own; the wrapper
  shows the input's 2px border via `focus-within`; button stays keyboard operable with its label.
- `Button`: `shadow-sm` on `default` and `outline` (C2); links: hover underline + accent on white
  (C1).
- `sonner`: one `Toaster` in `[locale]/layout.tsx`, top-center, localized labels (C4); error toasts
  persistent (`duration: Infinity`), one id per form (C3); announcement politeness.
- Sign-in form: form-level alert replaced by the toast (401, unexpected, network); 429 toast + the
  countdown inside the disabled Sign In button, screen-reader text without a number (C5);
  password still cleared and focused on 401; clear-on-edit for every field error (D-01-20).
- `en` + `uk` keys; parity test; tests of US-01-01-web and US-00-03-web that change with the
  behavior are named.
- web-patterns §7, §9, §10a promotions.

## Story changes

- AC-1 changed to: Given the theme, then `#FF5A00` is used only on white surfaces for borders,
  icons, large text and the input's focus border, while links, the focus ring of buttons and
  links, button fills and accents on the canvas, the sidebar and soft fills (active nav item) use
  `#c2410c`; a theme test asserts each used pair against its WCAG AA threshold (4.5:1 text, 3:1
  large text and non-text). _(D-01-19, D-01-21, D-01-22, NFR-005, NFR-007)_
- AC-2 changed to: Given an input, then its resting border reaches 3:1 on white; focused, it shows a
  2px border in its state color (`#FF5A00`, or the error color when invalid) and no box-shadow;
  given the password Show/Hide button is focused, then it has no ring or hover style of its own and
  the whole field shows the 2px border; form buttons (`default`, `outline`) carry `shadow-sm` and
  links underline on hover. _(D-01-19, D-01-22, UI-AC-01, UI-AC-02, NFR-005, WCAG 1.4.11, C1, C2)_
- AC-3: append "toasts appear top-center, one per form: a new error replaces it and a new submit
  dismisses it; dismiss and region labels are `en`/`uk`" (applied in story v2). _(C3, C4)_
- Notes: "Decisions: D-01-21, D-01-22, `clarification.md` C1–C8."
