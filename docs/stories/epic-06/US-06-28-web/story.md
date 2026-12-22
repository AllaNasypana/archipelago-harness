---
id: US-06-28-web
epic: EPIC-06
layer: web
title: Merge the two icon-box classes of hint and notice lines
risk: normal
depends_on: US-06-15-web
brd_refs: [NFR-007, BR-022, NFR-005, BR-032]
epic_refs: [EPIC_REVIEW F5]
version: 2
---

# US-06-28-web — Merge the two icon-box classes of hint and notice lines

**As** a developer of the web app **I want** the leading icon of a hint line and of a notice line
to use one icon-box style, with the tone added where it is used, **so that** one icon is styled in
one place and the next line with an icon does not add a third copy.

- **AC-1** Given the four icons that use the two styles today — the day-total warning of the
  Contribution form, the notice lines of the plan form, the inactive-Goal hint of a plan form row
  and the Needs Review lines of the week — then each keeps its size, its top offset beside the
  first line of text and the tone it has today (warning, success, or the color inherited from its
  line) as before. _(EPIC_REVIEW F5; NFR-007; BR-022)_
- **AC-2** Given the shared styles, then the icon box (size, offset, no shrink) is defined once
  and each caller adds its tone; no second style repeats the box with a tone built in.
  _(EPIC_REVIEW F5; AGENTS.md §5.2 Simplicity)_
- **AC-3** Given the four places, then nothing else changes: the same text, roles, `aria-hidden`
  icons and announcements, and no new or changed `en`/`uk` string. _(NFR-005; BR-032)_

UI: no new state, no mockup; the existing hint and notice lines. Corrections: none. Strings: none.

Notes:

- **Source:** EPIC-06 epic review v1, finding F5 (non-blocking): `.warning-icon` (US-06-15-web) is
  `.notice-line-icon` (US-06-04-web) plus `text-warning`, each promoted to
  `apps/web/docs/patterns/09-styles.md` (lines 48, 49). Owner: "add F5" (backlog v13).
- **Checked in the code:** `apps/web/src/styles/components.css` (both classes); callers
  `features/contributions/components/contribution-form-view/day-total-warning.tsx`,
  `features/focus/components/plan-form/plan-notice-line.tsx`,
  `features/focus/components/plan-form/plan-form-row.tsx`,
  `features/focus/components/week-tab-gate/plan-review-lines.tsx`. Which class survives and its
  name are settled at SPECIFICATION.
- **Out of scope:** the five raw copies of the same box in other hint and notice lines and the
  three in a `.readonly-field` stay as they are (clarification C1).
- **A refactoring, not a fix of an accepted story:** its commit carries no `Story:` /
  `Defect: escaped` trailers (AGENTS.md §8).
- **Size exception:** two feature folders (`focus`, `contributions`) and the shared styles, for
  one style; a few changed lines.
- **Promotion:** `09-styles.md` lines 48, 49 are updated to the one class at this story's
  `HUMAN_ACCEPTANCE`.
- **Checks:** the look is a property of the CSS that `jsdom` does not apply. If this story starts after
  US-00-38-ops is `DONE`, a browser check is possible (ADR-021, D65); otherwise a deferred manual
  row. SPECIFICATION chooses; a deferred row is run by US-06-27-ops.
