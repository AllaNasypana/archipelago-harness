---
artifact_type: specification
story: US-08-03-web
layer: web
version: 2
status: APPROVED
updated_at: 2026-12-27T13:19:19Z
produced_by: spec-writer
inputs:
  - { path: docs/stories/epic-08/US-08-03-web/story.md, version: 1 }
  - { path: docs/stories/epic-08/US-08-03-web/context.md, version: 1 }
  - { path: docs/stories/epic-08/US-08-03-web/clarification.md, version: 1 }
  - { path: docs/stories/epic-08/US-08-03-api/spec.md, version: 2 }
feedback:
  - { at: 2026-12-27T13:18:49Z, from: SPEC_REVIEW, key: changes_required }
risk: normal
---

# US-08-03-web — Show how the Goals progressed in a past week

## Summary

The page of a past week gets a last section, Goal Progress: each reviewed Goal with its Start, End and
Change of that week, exactly as the api gives them. It is the same for both plan versions and for a
pending and a finalized week. It only reads, from the request the page already makes.

Terms: **V/** = `src/features/reflections/components/reflection-view/`; paths without a root are under
`apps/web/`. **Table** and **Line** are the two forms of the section (UI states).

## Acceptance criteria

- **AC-1** Given a read week whose `progress` has Goals, then the section Goal Progress stands under the
  Attention Comparison with one row per Goal, in the api's order: the Goal, Start and End as whole
  percent, and the api's Change in whole percentage points, signed ("+15 pp", "−10 pp"), 0 without a
  sign. A rise is `text-info`, a fall `text-warning-text`, 0 pp muted. The Goal is a link to its
  Details with its Project and at most one state badge; a Completed or archived Goal keeps its row. The description says which Goals are listed and
  that the values are not today's progress. _(WR-AC-11…14, 42; FR-041; BR-030; D06, D13–D15, D30; WR-04;
  Screen 04; epic §5.2, §11; R1–R4, R6, R7)_
- **AC-2** Given two plan versions, when the other pill is chosen, then the Goals, their order and all
  values of this section stay the same, a Goal of the Original Plan only among them. _(WR-AC-15, 41;
  D16, D29)_
- **AC-3** Given no confirmed plan, then the section shows the Goals the api lists, also when no time
  is recorded, with the description of that case; when the list is empty, one line says that no Goal
  had activity, with no table and no description. _(WR-AC-16; D16; epic §10.1; C1, R5)_
- **AC-4** Given a viewport below 640 px, then Start and End stand under the Goal instead of in columns,
  and Change stays in its column; at 320 px a long unbroken name wraps, the table fits its card and the
  page has no horizontal scroll, in `en` and `uk`. A screen reader gets both values with their names.
  _(NFR-005, NFR-006, BR-032; R8)_
- **AC-5** Given a `200` whose `progress` is missing or malformed, then the page shows the load error of
  the week, not a page without the section. _(R10; D-08-11)_
- **AC-6** Given the week is being read, then two section skeletons stand under the three cards.
  _(R11)_

## Out of scope

| What | Where it belongs |
| --- | --- |
| Start, End, Change, the Goal set and its order; the week of an Event around a timezone change (WR-AC-52); boundaries and "today" | the api (US-08-03-api AC-1…5; ADR-014); the web shows what it gets |
| Any change of the api contract, a second request | D-08-11; none is needed |
| Names and states kept for a finalized week (D-08-02) | US-08-10-api, delivered; the web shows the names it gets |
| `weeklyAttention`, `reviewVersion`, `finalizedAt` of the same response; Finalize (Screen 08) | later stories of the week page; the adapter goes on ignoring them |
| The epic's pass in real Safari | US-08-01-ops (D-08-01 item 4). This story defers no row to it: its keyboard path is checked in WebKit |
| 320 px of a finalized week | US-08-01-ops AC-2 |
| One decimal and "<0.1%" (BR-026) | not for progress, a stored integer (R3) |

## Design — web

### Route

Unchanged: `/[locale]/reflection?week=<Monday>`, `WeekReviewGate` in its `<Suspense>`. No new Next.js API,
file convention or redirect. The section is a Server Component; nothing in it needs the client.

### Components

| File | What |
| --- | --- |
| `V/goal-progress-section.tsx` (new; flat, its one importer is `week-content.tsx`) | `GoalProgressSection({ locale, hasPlan, goals })`: heading, then Table or Line. UI only |
| `V/week-content.tsx` | renders the section last in both branches: after `NoPlanComparison`, and as a sibling after `WeekSections`. It is not part of `WeekVersionView`, so the pills cannot reach it (AC-2) |
| `src/features/reflections/constants.ts` | `GOAL_PROGRESS_TITLE_ID`, the `id` of the `h2` |
| `src/features/reflections/components/week-review-fallback/` | `SummarySkeleton sections={2}` |
| `src/lib/utils/deviation-tone.ts` | `deviationTone` moved from `components/ui/comparison-table/`, unchanged; used there and by the section (§8: no copy) |
| Reused as they are | `PlanGoalCell` with `children` (link, one badge by `planGoalState`, Project), `WeekLoadError`, `cn` |

No hook, store, schema or client file.

### Form

None.

### UI states

What selects the form: Table or Line by the length of `progress` only, never by the tracked time; the
description by the plan only (`current` is `null` or not).

| State | Section shows |
| --- | --- |
| With a plan, with or without time | description "with a plan", Table |
| Without a plan, `progress` has Goals (time, or only a progress update) | description "without a plan", Table |
| Without a plan, `progress` is `[]` | Line: the empty text with an info icon; no description, no table |
| Pending, finalized | the same section (R12) |
| Loading | the second section skeleton (AC-6) |
| Load error, also of `progress` alone | the section is absent: the error block of the week replaces all content (AC-5) |

An empty list with a plan cannot occur (a version has at least one Focus Goal), so it has no branch.
Nothing here is disabled or saved.

### Design

| Topic | Fact |
| --- | --- |
| Mockup | `02-reflection-week.html`, states `progress`, `original`, `no-plan`, `no-plan-no-data`, `no-actual`, `loading`; only this section of it |
| Corrections applied | README → EPIC-08 Goal Progress (colour by sign, under the Goal below 640 px), One page; EPIC-07 (Δ colours); Foundations → Tables, Mobile; NFR-007 |
| Where the mockup does not win | "that week" (C1); one state badge, also Project archived (R6); table wrapper, paddings and the weight of the Change follow `comparison-table/index.tsx`, so the columns match `PlanGoalCell` and the Change looks like Δ, 0 pp included |
| Section | `card section-card`, `h2.section-title`, description `text-sm text-muted-foreground` |
| Table | `card data-table-card` > `table.data-table`, `data-table-head`, rows `group data-table-row align-top` |
| Columns | Goal; Start and End right-aligned, `hidden sm:table-cell`; Change right-aligned, always shown, `whitespace-nowrap` |
| Under the Goal | `data-table-figures` with `sm:hidden`: Start, an arrow, End. On a hovered row the whole line takes the foreground colour (`group-hover:text-foreground`), as the same line of `comparison-table/index.tsx` (§9a Contrast); the arrow has no colour of its own and inherits it |
| Line | `hint-line` with `Info` as `line-icon`, `aria-hidden` |
| New token or class | none |

### Strings

New, under `reflections.week.goalProgress` (BR-032; Goal and Project names are shown as written):

| Key | en | uk |
| --- | --- | --- |
| `title` | Goal Progress | Прогрес цілей |
| `start` | Start | Початок |
| `end` | End | Кінець |
| `description.withPlan` | The goals of the Original and the Current Plan. Start and End are the progress recorded before the week began and before it ended, not the progress of the goal today. | Цілі початкового та поточного планів. Початок і кінець — це прогрес, записаний до початку тижня і до його завершення, а не прогрес цілі сьогодні. |
| `description.withoutPlan` | The goals with time recorded or progress updated in that week. Start and End are the progress recorded before the week began and before it ended, not the progress of the goal today. | Цілі, на які того тижня записано час або оновлено прогрес. Початок і кінець — це прогрес, записаний до початку тижня і до його завершення, а не прогрес цілі сьогодні. |
| `empty` | No goal had time recorded or progress updated in that week. | Того тижня на жодну ціль не записано часу й не оновлено прогрес. |

Reused: column Goal `contributions.list.columns.goal` ("Goal" / «Ціль»; `focus.plan.columns.goal` reads
"Focus Goal", which is wrong without a plan); column Change `goals.details.history.columns.change`
("Change" / «Зміна»); `common.percentagePoints`; the texts of `WeekLoadError` and of the badges.

New named style in `src/features/i18n/utils/format-number.ts`, exported from `index.ts` (ADR-020):
`formatWholePercentagePoints(locale: Locale, value: number): string`, for an integer. The minus is
U+2212, spaces are plain, as in `formatPercentagePoints`, which stays as it is for its callers.

| Value | en | uk |
| --- | --- | --- |
| 15 | +15 pp | +15 в. п. |
| -10 | −10 pp | −10 в. п. |
| 0 | 0 pp | 0 в. п. |
| 100, -100 | +100 pp, −100 pp | +100 в. п., −100 в. п. |

Start and End: `formatPercent`.

### BFF and data

| Topic | Fact |
| --- | --- |
| Request | unchanged: one `GET /api/v1/reflections/weeks/{week}` through `getWeekReview` (`src/lib/api/get-week-review.ts`), `no-store`. No route handler |
| `WeekReview` | gains `progress: WeekGoalProgress[]`, in the api's order, with and without a plan |
| `WeekGoalProgress` | `goalId`, `name`, `completed`, `archived`, `project { name, archived }`, `start`, `end`, `change`; no other field of the response passes |
| Shape check | `progress` is an array; per item the common Goal fields, `start` and `end` by `isCount`, `change` an integer. Any other shape → `unexpectedFailure` for the whole read. `change` is not compared with `end − start`: the web does not repeat the rule |
| Common Goal fields | the check inside `toGoal` (`src/lib/api/version-attention.ts`) becomes an exported function there, used by `toGoal` and by the new item; same accepted values |
| Errors, session | unchanged: `session_*`, `400` on `week` and every other failure behave as in US-08-02-web |

### Accessibility

- The section is a region named by its `h2`; the native table is named by the same heading
  (`aria-labelledby`), with `th scope="col"` and the Goal as `th scope="row"` (NFR-005, D-03-08).
- The link of each Goal is the only control of its row. Tab order with a plan: … the rounding button of
  the comparison (when time is recorded), then the Goals of this section from top to bottom. Without a
  plan: the Contributions link of the comparison (when time is recorded), then the Goals. The Line has no
  stop. Enter on a Goal opens its Details.
- Under the Goal below 640 px each value has its word before it as `sr-only` (`start`, `end`); the arrow is
  `aria-hidden`. Only one of the two forms is displayed at a width, so no value is read twice.
- The sign says what the colour says.

## Tests

| Case | Level | The test asserts |
| --- | --- | --- |
| Adapter: body | unit | `progress` has only the fields of `WeekGoalProgress`, in the order given, with a plan and without; `[]` stays `[]`; a `change` that is not `end − start` is passed on as given |
| AC-5: shape | unit | `unexpected` for: no `progress`; not an array; an item without `name`; without `project`; a `start` of 7.5; a negative `end`; a `change` that is `null`. One of them also without a plan |
| AC-5: page | component, existing | `week-review-gate.spec.tsx`: "stands under the back link and the title in %s (AC-6)" shows the error block, with no table, for any failed read |
| Format | unit | the rows of the format table, exact, in `en` and `uk` |
| Tone | unit | the present values of `deviation-tone.spec.ts`, unchanged; 1 and -1 are a rise and a fall |
| AC-1: content | component | `en` and `uk`: the region and the table have the name; four column headers; for a rise, a fall and an unchanged Goal with Start above 0 the row has Start, End and Change as formatted, in the given order; the description "with a plan" |
| AC-1: colour | component | the Change of the rise has `text-info`, of the fall `text-warning-text`, of 0 pp `text-muted-foreground` |
| AC-1: Goal cell | component | the row header has the link `/<locale>/goals/<id>`, the Project and, for an archived and completed Goal, only the badge Archived |
| AC-1: place; finalized | component | the region comes after Attention Comparison in the document, for a pending and for a finalized week, with a plan and without |
| AC-2 | component | with a Goal only in the Original: the rows of the section read the same before and after Original is chosen, while the comparison changes |
| AC-3: with activity | component | without a plan, `en` and `uk`: the Table and the description "without a plan"; the same with 0 tracked minutes |
| AC-3: none | component | without a plan and with `[]`, `en` and `uk`: the empty text; no table and neither description in the section |
| With a plan, without time | component | the Table and the description "with a plan" |
| AC-4: words | component | the line under the Goal holds "Start", "20%", "End", "35%" in this order (`uk` with its words), and its arrow is `aria-hidden` |
| AC-6 | component | the fallback of a date has three cards and two section skeletons under one status |
| Strings | unit, existing | `messages.spec.ts`: "en and uk have the same keys (AC-5)" |
| AC-1, AC-2: real data, keyboard | browser | two plan versions, time and one progress update in the week: from the rounding button Tab goes to the Goals of this section in order; the updated Goal reads its End and a rise; choosing Original leaves the rows; Enter on a Goal opens its Details |
| AC-3: keyboard without a plan | browser | with time: Tab goes from the Contributions link to the Goal of this section |
| AC-4: one form per width | browser | `en` and `uk`: at 320 px the line under the Goal is visible and the Start and End columns are not; at 640 and 768 px the reverse; Change is visible at each, and the table fits its card |
| AC-4: 320 px | browser | `en` and `uk`, no horizontal page scroll and, where there is one, the table fits its card: two versions with a progress update; a plan without time; an archived Project; no plan with time; no plan and no time with a progress update of a Goal whose name is 100 characters without a space; the Line; Loading |

Browser checks run in Chromium, Firefox and WebKit (ADR-021), with `Alt+Tab` in WebKit as the present
checks do. Data is made through the BFF from the signed-in page and then moved (D-08-04): the progress
update is `PATCH /api/goals/{id}/progress` in `beforeMove` of `pastWeekData`, where the Goal with the long name
is also created (`POST /api/goals`). Load error has no
browser check, since the read is on the server; its block is unchanged. No manual check is deferred.

## Feedback addressed

Round of 2026-12-27T13:18:49Z, `spec-review.md` version 1.

| Finding | Change |
| --- | --- |
| F1 | Design → "Under the Goal": the line and its arrow take the foreground colour on a hovered row, as in `comparison-table` |

## Open points

- `deviation-tone.spec.ts` also compares the tone with the sign of `formatPercentagePoints` from
  `@/features/i18n`. `lib` imports no feature (§8), so PLANNING gives that comparison another home and
  keeps it.
- Existing tests that change by design: `get-week-review.spec.ts` (its body has no `progress`), the
  fixture `src/test/fixtures/week-review.ts`, the skeleton counts and title of
  `reflection-fallback/index.spec.tsx`, and in `week-review-gate.spec.tsx` the queries that expect one
  table: row lookups by Goal name, the last row as the Total, no table without a plan. In
  `e2e/no-horizontal-scroll.browser-spec.ts` `openWeek` returns only the comparison region.
- At acceptance: `10-localization.md` (the whole-pp style beside `formatPercentagePoints`) and the
  `reflections` row of the web features in the module map.
