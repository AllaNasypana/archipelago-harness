---
artifact_type: context
story: US-00-19-web
layer: web
version: 2
status: APPROVED
updated_at: 2026-12-02T09:48:07Z
produced_by: context-builder
inputs:
  - { path: docs/stories/epic-00/US-00-19-web/story.md, version: 2 }
rules:
  - { path: AGENTS.md, commit: d9920eda5a3f }
  - { path: apps/web/AGENTS.md, commit: 6713c3d23d6b }
  - { path: apps/web/docs/web-patterns.md, commit: 8bf84095236b }
  - { path: apps/web/docs/patterns/08-file-roles.md, commit: 53bf44b262fc }
  - { path: apps/web/docs/patterns/09-styles.md, commit: a1f3ff701f89 }
  - { path: apps/web/docs/patterns/09a-interactive-elements.md, commit: 6e8712bb30ba }
  - { path: apps/web/docs/patterns/12-tests.md, commit: 8bf84095236b }
  - { path: docs/architecture/module-map.md, commit: 53bf44b262fc }
---

# US-00-19-web — Context

## Story in one line

Change one token and one utility: `--ring` becomes `#cf6a36` (no longer equal to `--primary`
`#c2410c`) and `focus-ring` gets a 1px offset instead of 2px, keep 3:1 for the ring on every
surface a button or link sits on (asserted in `theme.spec.ts`), leave `field-focus` alone, and
rewrite the Focus row of 9a, the "two oranges" bullet and `focus-ring` example of 9 and the
`--ring` comment in `theme.css` to match (D-03-11). A foundation story; US-00-18-ops's keyboard
pass checks the result.

## Sources

### docs/stories/epic-03/decisions.md

#### D-03-11 — Decision

> - **Decision:** The focus ring of buttons and links (the `focus-ring` utility) stays 2px, its
>   offset becomes 1px (was 2px), and `--ring` becomes `#cf6a36`, a muted orange (was `#c2410c`);
>   `--ring` no longer follows `--primary`, which stays `#c2410c`. The `field-focus` border of
>   inputs is unchanged. The ring keeps 3:1 on every surface a button or link sits on. Delivered by
>   US-00-19-web, before the keyboard pass (US-00-18-ops depends on it). Supersedes the ring color
>   of D-01-22 ("one 2px focus ring in `#c2410c`"); EPIC-01's file is not edited.

#### D-03-11 — Open for CLARIFICATION

> - **Open for US-00-19-web CLARIFICATION:** the Priority option card has its own ring
>   (`ring-offset-2`); it takes the new color with the token; does its offset become 1px too?

#### D-03-11 — Promote

> - **Promote at US-00-19-web HUMAN_ACCEPTANCE:** `docs/design/mockups/_shared/mockup.js` — the
>   `focus-ring` copy (`ring-offset-1`) and the `--ring` value wherever the mockups set it; the
>   Priority card strings in `epic-02-projects/projects.js` and `epic-03-goals/goals.js` only if
>   CLARIFICATION changes their offset (design README → "Preparing an epic's mockups", step 1;
>   stories never write `docs/design/`).

#### D-03-12 — Decision (answers Q1)

> - **Decision:** The focus ring of the Priority option card (`priority-field.tsx`) gets a 1px
>   offset (was 2px), the same as `focus-ring`; it takes the new `--ring` color through the token.
>   The card keeps its own `has-focus-visible:` ring classes on the label, with `ring-offset-1`, and
>   does not take the `focus-ring` utility. Delivered by US-00-19-web. Resolves the item D-03-11
>   left open for CLARIFICATION; the Promote of D-03-11 therefore includes the Priority card strings
>   in `epic-02-projects/projects.js` and `epic-03-goals/goals.js`.

#### D-03-01 — item 6 (the keyboard pass that checks the ring)

> 6. **Keyboard-only pass** in Chrome, Safari and Firefox (NFR-005, D39), an `ops` recorded manual
>    verification of the EPIC-02 screens and the header menus; Safari with "Press Tab to
>    highlight each item on a webpage" off and on; the Goal screens are added before the epic
>    review (D-03-02). Automated browser tests (Playwright) are **not** approved; they are
>    considered at EPIC-11.

#### D-03-09 — what proves the visible ring

> - `apps/web/docs/patterns/12-tests.md`: "Keyboard rules: a jsdom spec proves the logic (key
>   handling, focus moves, the focus trap). Only the keyboard pass
>   (`docs/runbooks/keyboard-verification.md`) proves the visible ring, the real Tab order,
>   browser Back and Safari; the epic's keyboard-pass story checks every new focusable control."

### docs/product/archipelago-business-requirements.md

#### NFR-005

> - **Requirement:** WCAG 2.2 AA target; keyboard operation, visible focus, status not conveyed by color alone, accessible charts/tables.

#### NFR-007

> - **Requirement:** Light theme only; white/gray surfaces with orange accent; compact Grafana-inspired hierarchy; orange is not an error color.

### docs/design/README.md

#### HTML mockups — shared copies

> - `mockups/_shared/mockup.js` holds the app shell and copies of the shared class strings
>   (`button-variants.ts`, `field-surface.ts`, `utilities.css`, `components.css`). Stories never
>   write `docs/design/` (`stage-map.yaml` → `write_paths`), so the copies are brought in line with
>   `apps/web` when the next epic's mockups are prepared (step 1 below).

### docs/adr/ADR-001-web-testing.md

#### Decision 1

> 1. **Vitest + Testing Library** for unit, hook and component tests in `apps/web`.

## Existing code

| What                  | Where                                                                                                                                                                 | Use                                                                                                                                                                                                      |
| --------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `--ring` token        | `apps/web/src/styles/theme.css` l.47 (`#c2410c`, comment "follows --primary")                                                                                         | change value and comment (AC-2, AC-5); `--color-ring` mapping l.84 stays                                                                                                                                 |
| `focus-ring` utility  | `apps/web/src/styles/utilities.css` l.10–12 (`ring-2 ring-ring ring-offset-2`, `outline-hidden`)                                                                      | `ring-offset-2` → `ring-offset-1` (AC-1); `outline-hidden` keeps forced-colors focus                                                                                                                     |
| `field-focus`, `link` | `utilities.css` l.15–21                                                                                                                                               | `field-focus` untouched (AC-4); `link` reaches the new ring through `focus-ring`                                                                                                                         |
| `focus-ring` users    | `button-variants.ts` (base class), `dropdown-menu.tsx` (item), `sidebar-nav.tsx`, `project-status-filter.tsx` (pills), `terms-consent.tsx` (checkbox), `link` utility | all take the new color and offset through the utility; none needs editing                                                                                                                                |
| Priority option card  | `apps/web/src/features/projects/components/priority-field.tsx` l.35: `has-focus-visible:ring-2 has-focus-visible:ring-ring has-focus-visible:ring-offset-2`           | takes the new color via the token; offset is Q1                                                                                                                                                          |
| Base outline color    | `apps/web/src/app/globals.css` `@layer base`: `* { @apply border-border outline-ring/50; }`                                                                           | every browser-default outline (e.g. a programmatically focused `h1 tabIndex={-1}`) is `--ring` at 50% and changes color with the token; not a story file                                                 |
| `theme.spec.ts`       | `apps/web/src/styles/theme.spec.ts`                                                                                                                                   | `token()`, `contrastRatio()`, `utilityBody()` helpers; pairs table l.77–110 already has `ring` on `card`, `background`, `primary-soft`; two tests assert `token('ring')` is `#c2410c` (l.48–51, l.70–73) |
| Field focus specs     | `input.spec.tsx` l.44, `password-input.spec.tsx` l.104/118                                                                                                            | assert inputs have no `focus-ring`/ring; unchanged (AC-4)                                                                                                                                                |
| Tailwind              | `tailwindcss` 4.3.5; ring offset color defaults to `#fff` (`--tw-ring-offset-color`)                                                                                  | the 1px offset gap is white on every surface                                                                                                                                                             |

## Answered by the repository

| #   | Question                                                                                           | Answer                                                                                                                                                                                                                                                                                      | Source                              |
| --- | -------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------- |
| R1  | Do the `#c2410c` assertions on `ring` in `theme.spec.ts` stay?                                     | No: D-03-11 supersedes D-01-22's ring color; the two tests change to `#cf6a36` and `--primary` keeps its `#c2410c` assertions. Not "changing a test to hide a defect" (AGENTS.md §6): the decision changed.                                                                                 | D-03-11                             |
| R2  | Which surfaces does AC-3 list, and do the numbers hold?                                            | Computed with the `theme.spec` formula: card/popover 3.64, background 3.43, primary-soft/accent 3.30, muted/secondary 3.31, success-soft 3.30, info-soft 3.30, warning-soft 3.39 — all ≥ 3. `pressed`/`border` 2.94 are a control's fill or a line, not a surface it sits on (story Notes). | `theme.css`; story Notes            |
| R3  | Aliased tokens (`popover`=`card`, `accent`=`primary-soft`, `secondary`=`muted`) — one pair or two? | `token()` reads each name separately, so asserting each listed name costs one row and guards a later divergence.                                                                                                                                                                            | `theme.spec.ts` `token()`           |
| R4  | How is AC-1 (2px, 1px offset) tested in jsdom?                                                     | jsdom does not compute Tailwind; the existing style tests read the `@utility` body (`utilityBody('focus-ring')`) and assert classes. The visible ring and "mouse click shows no ring" are proved only by the keyboard pass (D-03-09 → 12-tests), i.e. US-00-18-ops.                         | `theme.spec.ts`; D-03-09            |
| R5  | Forced-colors mode                                                                                 | Unchanged: `focus-ring` keeps `focus-visible:outline-hidden` (transparent outline, drawn in forced colors).                                                                                                                                                                                 | `utilities.css` l.6–9; 9a Focus row |
| R6  | New strings, routes, BFF calls?                                                                    | None.                                                                                                                                                                                                                                                                                       | story Notes                         |
| R7  | Mockups                                                                                            | Not edited by the story; `_shared/mockup.js` (l.53–54 `focus-ring` copy) and the Priority card strings are a Promote item at HUMAN_ACCEPTANCE.                                                                                                                                              | D-03-11 Promote; design README      |
| R8  | Does the ring touch a filled button's own color (ring 1.42:1 on `--primary`)?                      | No: the ring sits outside the control behind a 1px white offset gap, so it is measured against the white gap (3.64) and the surface around the control.                                                                                                                                     | Tailwind ring-offset default `#fff` |

## Questions for the human

### Q1 [design] — blocking

- **Question:** The Priority option card (`priority-field.tsx`) has its own focus ring with
  `ring-offset-2`. It takes the new color through the token. Does its offset become 1px too?
- **Why it matters:** yes → `priority-field.tsx` changes (one class), its Promote adds the
  Priority card strings in `epic-02-projects/projects.js` and `epic-03-goals/goals.js`, and the
  Goal forms copy it; no → the card keeps a 2px gap that differs from every button and link.
- **Recommended:** yes, 1px: one ring look on every focusable control is what D-03-11 aims at, and
  the card already uses the same `ring-2 ring-ring` pair. The card is a group of options, not a
  button, so it keeps its own classes rather than taking `focus-ring` (`has-focus-visible` on the
  label, not `focus-visible` on itself).

## Needs an ADR

None.

## Drift

None. D-01-19 and D-01-22 (AC-2) live in `docs/stories/epic-01/decisions.md`, not an input of
this story; what still binds from them (`--primary` `#c2410c` for fills, link text, the active
nav item and the required asterisk) is restated in the pinned `09-styles.md` "Two oranges"
bullet, and D-03-11 supersedes D-01-22's ring color and states that EPIC-01's decisions file is not
edited; `09-styles.md` and 9a still describe the old ring until AC-5 rewrites them.

## Mockups (web)

None to open: no mockup panel (story UI line). `docs/design/mockups/_shared/mockup.js` l.53–54
holds the old `focus-ring` copy, synced at HUMAN_ACCEPTANCE (D-03-11 Promote).
