---
artifact_type: specification
story: US-03-12-web
layer: web
version: 3
status: APPROVED
updated_at: 2026-12-04T13:59:52Z
produced_by: spec-writer
risk: normal
inputs:
  - { path: docs/stories/epic-03/US-03-12-web/story.md, version: 2 }
  - { path: docs/stories/epic-03/US-03-12-web/context.md, version: 2 }
  - { path: docs/stories/epic-03/US-03-12-web/clarification.md, version: 1 }
  - { path: docs/stories/epic-03/US-03-12-api/spec.md, version: 1 }
feedback:
  - {
      at: 2026-12-04T13:50:50Z,
      from: HUMAN_SPEC_APPROVAL,
      comment: "F1: deadline null + overdue true is invalid (load Error); F2: GoalRead = Goal & Pick<GoalReadResponseDto, 'overdue'>; F3: theme.css header clause for --warning-text",
    }
  - {
      at: 2026-12-04T13:59:24Z,
      from: HUMAN_SPEC_APPROVAL,
      comment: 'F4: promote --warning-text and .inline-row to pattern 09-styles.md only, drop module-map. F5: .inline-row is exactly flex flex-wrap items-center gap-2; mockup gap-x-2 gap-y-1 deliberately not adopted',
    }
---

# US-03-12-web — Show Overdue on Goal Details

## Summary

Goal Details shows an "Overdue" / "Прострочено" `badge-warning` badge with a clock icon next to the
Deadline when `GET /api/v1/goals/:id` reports `overdue: true` (US-03-12-api). The web never works
Overdue out from the date or status (ADR-014, ADR-020). The badge text moves to a badge-only token
that reaches 4.5:1 on `--warning-soft` (D-03-35); this also recolors the P2 Priority badge.

## Acceptance criteria

- **AC-1** Given the api reports `overdue: true` for a Goal, when Goal Details renders, then an
  "Overdue" badge (`badge badge-warning`, `Clock` icon `aria-hidden`, text label) is shown next to
  the Deadline value in the Details section, and nowhere else (not in the title badges). _(FR-021,
  NFR-005, D-03-35)_
- **AC-2** Given the api reports `overdue: false`, then no badge and no "Overdue" text are shown,
  whatever the Goal's `deadline`, `status` or `archived` (including a Goal of an archived Project
  with a past Deadline: the web follows the flag). _(FR-021, GOAL-AC-38, ADR-014, ADR-020)_
- **AC-3** Given `en` and `uk`, then the badge text is "Overdue" / "Прострочено" from the messages
  (parity spec passes), and the Deadline row wraps instead of overflowing at 320 px. _(BR-032,
  FR-044, NFR-006)_
- **AC-4** Given the Details read, when the api body lacks `overdue`, or it is not a boolean, or
  it is `true` with `deadline: null` (a pair the api never sends, api AC-2), then `getGoal` returns
  `unexpectedFailure` (the page's load Error state), never a default `false`; `overdue` is
  returned as sent otherwise. The list read and the mutation reads (no `overdue`,
  D-03-34) still accept their bodies unchanged. _(D-03-34, US-03-12-api AC-2, AC-5)_
- **AC-5** Given the badge, then its text color is a badge-only token at 4.5:1 or more on
  `--warning-soft`, asserted in `theme.spec.ts`; `--warning` is unchanged. _(NFR-005, D-03-35)_

## Out of scope

- `.badge-success` text contrast (2.99:1): EPIC-11 accessibility gate (D-03-35).
- Any change of `--warning`, warning banners, toasts, state icons.
- A badge in the Goals list, the title badges, Edit Goal or the mutation responses (D-03-34; README
  EPIC-03 "Overdue").
- Mockup copies (`_shared/mockup.js`) follow at the next mockup sync (D-03-35).
- Context quotes not met here: Q14/D13 and epic §2.5/§7 "today" are enforced by the api; ADR-001 is
  applied in Tests below.

## Design — web

| Section       | Content                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| ------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Route         | No new route, file convention or Next.js API. `/[locale]/goals/[id]` stays a Server Component read (`GoalDetailsGate` → `requireGoal` → `GoalDetails`); no BFF route handler (ADR-019, context R9). Fresh state already holds: `getGoal` is `cache: 'no-store'`, transitions `router.refresh()`.                                                                                                                                                                      |
| Read adapter  | `lib/api/get-goal.ts`: add `export type GoalRead = Goal & Pick<GoalReadResponseDto, 'overdue'>` (generated type) and `isGoalReadBody(body): body is GoalRead` (`isGoalBody(body)`, `typeof overdue === 'boolean'`, and not `overdue === true && deadline === null`). `getGoal` returns `Result<GoalRead>`, using the new check and copying `overdue`. `Goal` and `isGoalBody` stay as they are, so `list-goals`, `update-goal`, `call-goal-transition` are untouched. |
| Components    | See the tree below.                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| Form          | None.                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| UI states     | Overdue: Deadline value + badge in one wrapping row. Not overdue: Deadline value only (unchanged). No Deadline (`noDeadline`): no badge. Load error: `GoalLoadError` for an invalid body, including `deadline: null` with `overdue: true` (AC-4). Loading/not-found/forbidden: unchanged.                                                                                                                                                                             |
| Design        | Mockup `09-goal-details.html`, state "Active · overdue" (row `formatted date + overdueBadge`); README Foundations "Badges, Goal statuses" (`badge-warning` + clock) and EPIC-03 "Overdue" (Details only). New token below; no other new class except `.inline-row`.                                                                                                                                                                                                   |
| Strings       | `goals.details.overdue`: en "Overdue", uk "Прострочено" (copy from `goals.js` `overdueBadge`; context R6). Added to `en.json` and `uk.json` next to `statusCompleted`.                                                                                                                                                                                                                                                                                                |
| BFF and data  | One read: `GET /api/v1/goals/:id` (`getGoal`, generated `GoalReadResponseDto` with required `overdue: boolean`). No new error code (api spec Errors); the existing `expected` list in `getGoal` stands. Nothing reaches the browser except the rendered badge.                                                                                                                                                                                                        |
| Accessibility | The label carries the meaning; the icon is `aria-hidden="true"`; text at 4.5:1 (AC-5); keyboard path unchanged (the badge is not interactive); 320 px via the wrapping row (NFR-006).                                                                                                                                                                                                                                                                                 |

### Components (`features/goals/`, file roles per pattern 08)

| File                                | Change                                                                                                                                                                                                                                                                                                                                                                                         |
| ----------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `components/goal-overdue-badge.tsx` | New, UI only, no `'use client'`: `GoalOverdueBadgeProps = { label: string }`; `<span className="badge badge-warning"><Clock aria-hidden="true" className="size-3" />{label}</span>` (mirrors `GoalStatusBadge`, which is client only because it calls `useI18n`; here the Server Component passes the text).                                                                                   |
| `components/goal-details.tsx`       | Prop `goal: GoalRead`. Deadline `DetailRow`: when `goal.deadline === null` the `noDeadline` text, else a `<div className="inline-row">` with the formatted date and, only when `goal.overdue`, `<GoalOverdueBadge label={text.overdue} />`. The existing rows at lines 58 and 75 swap `flex flex-wrap items-center gap-2` for `inline-row`. Overdue is not decided here beyond `goal.overdue`. |
| `utils/require-goal.ts`             | Return type `Promise<GoalRead \| null>` (Edit Goal ignores the flag; `GoalRead` is assignable to `Goal`). No logic change.                                                                                                                                                                                                                                                                     |
| `components/goal-details-gate.tsx`  | No change (passes the value through).                                                                                                                                                                                                                                                                                                                                                          |
| `types.ts`, `index.ts`              | No change: the badge is internal to the feature.                                                                                                                                                                                                                                                                                                                                               |

Other files type against `Goal` and stay as they are (`goal-table`, `edit-goal*`, `goal-progress`,
`goal-banner`, `goal-view-state`).

### Styles (pattern 09, D-03-35)

| File                    | Change                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| ----------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `styles/theme.css`      | New token `--warning-text: #b45309;` (comment: badge text only, 4.67:1 on `--warning-soft`; `--warning` is the fill/icon orange) and `--color-warning-text: var(--warning-text);` in `@theme inline`. The file header comment gains one clause naming `--warning-text` as the badge-only text color; its "three oranges" sentence stays. Clarification A1: the value is kept, 4.67:1 computed on `#fef6e7`; the test below is the proof. |
| `styles/components.css` | `.badge-warning` → `@apply bg-warning-soft text-warning-text;`. New `.inline-row { @apply flex flex-wrap items-center gap-2; }`, exactly the set the two existing rows use, so their look does not change; the mockup's `gap-x-2 gap-y-1` is deliberately not adopted. Used three times in `goal-details.tsx` (Project, Status, Deadline rows); its home per pattern 09.                                                                 |
| `styles/theme.spec.ts`  | Add `['warning-text', 'warning-soft', 4.5]` to the `it.each` pairs, plus a test that `--warning` is still `#d97706` (D-03-35).                                                                                                                                                                                                                                                                                                           |

Visible change, named: the P2 Priority badge (`PriorityBadge`, Projects and Goals pages) text turns
darker orange `#b45309`; the Overdue badge uses the same. Banners, toasts and state icons keep
`--warning`. The mockup copies are not touched.

## Tests (web-patterns §12; query by role and text, not class except where the class is the AC)

| AC   | Test                                                                                                                                                                                                                                                                                 |
| ---- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| AC-1 | `goal-details.spec.tsx`: `overdue: true` → the Deadline `dd` contains the date and "Overdue" (`badge-warning`, `svg[aria-hidden=true]`); the title badges do not. `goal-overdue-badge.spec.tsx`: renders label and hidden icon.                                                      |
| AC-2 | `goal-details.spec.tsx`: `overdue: false` with a past `deadline` / completed / archived / archived Project → no `/overdue/i` text (extend the existing assertion at "shows no banner…"); `deadline: null` + `overdue: false` → no badge.                                             |
| AC-3 | `goal-details.spec.tsx` `it.each(['en','uk'])`: text "Overdue" / "Прострочено"; the badge row has `inline-row`. Existing messages parity spec covers key parity. 320 px: manual (below).                                                                                             |
| AC-4 | `lib/api/get-goal.spec.ts`: body with `overdue: true` / `false` → returned; missing, `null`, `"true"`, and `deadline: null` + `overdue: true` → `unexpectedFailure`; existing success expectations carry `overdue`. `list-goals.spec.ts` unchanged and green (list items have none). |
| AC-5 | `theme.spec.ts` pair at 4.5 and `--warning` unchanged; `components.css` check not needed (the pair is the assertion).                                                                                                                                                                |

Fixtures that need `overdue`: `goal-details.spec.tsx` (`active`), `goal-details-gate.spec.tsx`,
`require-goal.spec.ts`, `get-goal.spec.ts`, `route.int-spec.ts` where it reads through `getGoal`
(api returns the flag after US-03-12-api).

### Manual check (HUMAN_ACCEPTANCE, evidence: screenshots or a note per width)

1. Create an Active Goal with a past Deadline in the UI (GOAL-AC-06); open Goal Details.
2. At 320, 360, 640, 1024 and 1440 px, in `en` and `uk`: the badge sits next to the date, wraps under
   it when narrow, no horizontal page scroll, text legible.
3. Complete or archive the Goal and reload: the badge is gone, the status unchanged (GOAL-AC-38).
4. Open a P2 Goal on Projects/Goals pages: the badge text is the darker orange.

## Open points

- `--warning-text` and `.inline-row`: promote at HUMAN_ACCEPTANCE to
  `apps/web/docs/patterns/09-styles.md` only (D-03-35 token rule; one home for the row).
- `.badge-success` keeps 2.99:1 until EPIC-11.

## Feedback addressed

- **F4:** Open points name `apps/web/docs/patterns/09-styles.md` as the only promotion target;
  module map dropped.
- **F5:** Styles → `.inline-row` is exactly `flex flex-wrap items-center gap-2` (the existing rows'
  set, look unchanged); the mockup's `gap-x-2 gap-y-1` is deliberately not adopted.
