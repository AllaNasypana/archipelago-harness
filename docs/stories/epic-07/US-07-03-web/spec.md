---
artifact_type: specification
story: US-07-03-web
layer: web
version: 3
status: APPROVED
updated_at: 2026-12-23T16:56:00Z
produced_by: spec-writer
risk: normal
inputs:
  - { path: docs/stories/epic-07/US-07-03-web/story.md, version: 2 }
  - { path: docs/stories/epic-07/US-07-03-web/context.md, version: 1 }
  - { path: docs/stories/epic-07/US-07-03-web/clarification.md, version: 1 }
  - { path: docs/stories/epic-07/US-07-02-api/spec.md, version: 1 }
feedback:
  - { at: 2026-12-23T16:53:09Z, from: SPEC_REVIEW, key: changes_required }
  - { at: 2026-12-23T16:55:34Z, from: SPEC_REVIEW, key: changes_required }
---

# US-07-03-web — Show the Focus Goals with their recorded time and progress

## Feedback addressed

| Finding | Change |
| --- | --- |
| F5 | Tests: a new component row for the UI state "Plan, page read again"; the row of existing re-read tests now says it covers the version choice only |
| F2, F3 | no change: optional; the row header stays in the section (F2 a), `.data-table-figures` stays as it is |

## Summary

The Dashboard gets its third section, Focus Goals: a read-only table of the Goals of the chosen
plan version with Project, Priority, state, time in the selected week, time in all weeks and manual
Progress. Each name opens Goal Details. The data is already in the answer the page reads.

## Acceptance criteria

- **AC-1** Given a confirmed plan, then the section "Focus Goals (v‹n›)" stands under the Attention
  Comparison as a table with one row per Goal of the chosen version, in the api's order, also for
  inactive Goals: name, at most one state badge (Project archived, else Archived, else Completed;
  none for an Active Goal), Project, Priority and Progress in percent. Every value is readable at
  every width from 320 px, as the Table section places it. The section shows no Planned, no Actual
  share and no Progress of a Project.
  _(AD-AC-04, 05, 22; epic §2 decision 9, §10 edge case 3; FR-036; BR-010, BR-011, BR-016; D74; ONB-06; NFR-006; C1, C2; R1, R2, R6)_
- **AC-2** Given a Goal of the list, then it shows the time recorded on it in the selected week,
  named This week for the Current Week and That week for the Previous Week, and in all weeks, named
  All time, both as durations. None reads "0 min", also when the whole week has no time. A Goal of
  both versions has the same All time in both. _(AD-AC-54; D70, D73; ADR-020; R3, R4)_
- **AC-3** Given two versions, when Original Plan is chosen, then the list and the number in the
  heading are that version's; when Current Plan is chosen again, they are the Current's.
  _(AD-AC-21, 22; R7)_
- **AC-4** Given a Goal of the list, when its name is chosen, by pointer or keyboard, then its Goal
  Details open. Nothing else in the row reacts. _(AD-AC-07; AD-12; NFR-005)_
- **AC-5** Given no confirmed plan, then the section is not rendered. _(README → EPIC-07; R9)_
- **AC-6** Given the read is running, then a skeleton of the section stands under that of the
  comparison; given it fails or a row lacks a valid Priority, Progress or all-time value, then the
  one Load error of the page replaces all sections. _(D-07-06; epic §5; R8)_

AC-6 is from the clarification's Spec checklist.

## Out of scope

| Not here | Where, or why |
| --- | --- |
| Planned and Actual, which flow AD-05 still lists | FR-036, D74: they stand in the comparison above |
| Insights, the last section of FR-034 and AD-AC-04, and their change with the version (AD-AC-21) | US-07-05-web |
| Needs Review in this section | D-07-08: only the Total row of the comparison |
| Opening Add Contribution | US-07-04-web |
| Status badge and banner of the Previous Week | US-07-07-web |
| Sorting, filters, row actions | R1; no source asks for them |
| Cards, pills and the comparison (FR-035, README → baseline switch) | delivered by US-07-02-web; unchanged |
| Rules of completion, archive and progress (BR-010, BR-011, BR-016); AD-AC-18 and edge case 14 | the api's; here the values are only displayed |
| Real Safari | US-07-01-ops (D-07-01) |

## Design — web

### Route

`(protected)/dashboard/page.tsx` does not change: same gate, `PeriodBoundary` and fallback. No new
route, param, redirect or Next.js API. The version choice stays page state, held by
`DashboardSections`.

### Components

`features/analytics/`:

| File | Change |
| --- | --- |
| `components/dashboard-gate/focus-goals-section.tsx` | new, server-rendered, UI only. Props `{ locale, period, version }`. `section.card.section-card` named by its `h2`, the explaining line, the table |
| `components/dashboard-gate/index.tsx` | `viewOf` also renders `FocusGoalsSection` of the version. The no-plan branch does not change (AC-5) |
| `components/dashboard-gate/dashboard-sections.tsx` | draws the chosen version's part after `ComparisonSection`. No new state or hook |
| `types.ts` | `DashboardVersionView` gets `focusGoals: ReactNode` |
| `constants.ts` | `FOCUS_GOALS_TITLE_ID`, beside `COMPARISON_TITLE_ID` |
| `components/dashboard-fallback/index.tsx` | a second `card section-card` like the one there: a heading bar and three row bars, in the same `role="status"` |

- The whole section is rendered per version because its heading holds the version number.
- Reused: `planGoalState` with `GoalStateBadge`, `PriorityBadge`, `ProgressBar` (`size="sm"`).
- The row header is written in the section, not with `PlanGoalCell`: that component always prints the
  Project line and has no place beside it for the Priority; the tables that use it stay as they
  are.

### Table

| Value | Own column | Below that width |
| --- | --- | --- |
| Goal: name link, state badge | always, `th scope="row"` | |
| Project | from `xl` | muted line under the name |
| Priority (`PriorityBadge`) | from `lg` | on the Project's line, before the Project |
| This week / That week (`minutes`) | from `sm`, right-aligned | line "This week: 1 h 30 min" under the name |
| All time (`allTimeMinutes`) | from `sm`, right-aligned | line "All time: 12 h" under it |
| Progress | always, right-aligned: percent text (`formatPercent`) | the bar before it only from `lg` |

- Both times go through `formatDuration`; there is no "—" in this table, unlike the comparison.
- An archived Project is named by the state badge alone; its Project cell has no second badge (C2).
- Names of Goals and Projects use `wrap-anywhere`; durations in cells do not wrap.

### UI states

| State | The section |
| --- | --- |
| Loading, first or after a period change | skeleton card, third after cards and comparison |
| Load error, Try again pending, session ended | none; as delivered, the error block or the redirect |
| Plan, one version | the Current version's Goals |
| Plan, two versions | the chosen version's Goals; the choice behaves as delivered over a re-read, a new week and a period change |
| Plan, page read again | the new Progress, state and times of the chosen version's Goals (epic §3) |
| Plan, no time in the week | same table, "0 min" for the week; All time keeps its value |
| Previous Week with a plan | "That week" and its explaining line |
| No plan, either week | not rendered |

An empty list cannot occur: the api refuses a plan without Goals (`@ArrayMinSize(MIN_FOCUS_GOALS)`
in `confirm-weekly-plan.request.dto.ts`).

### Design

- Mockups: `01-dashboard.html` (Default, Original vs Actual, Focus Goals Overview, Loading),
  `09-dashboard-previous.html` (Not Finalized, only this section), `focusGoals` in `dashboard.js`.
- Over the mockup: the Priority column, the bar and the wide Progress column start at `lg`, not
  `md`, and Priority has a place below it (C1); one state badge (C2); the explaining line says "that
  week" on the Previous Week (R5).
- Heading: `h2.section-title` with the title, a space and the version in
  `numeric text-sm font-normal text-muted-foreground`, as drawn.
- Table in `card data-table-card` with the `.data-table*` classes, like the comparison, in place of
  the mockup's bordered box. Cell paddings are the comparison's (`px-2 sm:px-4 md:px-2 lg:px-4`), so
  that it fits beside the sidebar at 768 px.
- Project and Priority line: `.data-table-meta` with `.data-table-tags`. Time lines:
  `.data-table-figures` with `group-hover:text-foreground`, because muted text on the hovered row is
  below 4.5:1 (§9a).
- No new token, shared class or dependency. Light theme only (NFR-007).

### Strings

New keys under `dashboard.focusGoals` (BR-032):

| Key | en | uk |
| --- | --- | --- |
| `title` | Focus Goals | Фокусні цілі |
| `version` | (v{version}) | (v{version}) |
| `description.current` | The goals of the compared plan version, with the time recorded on each in this week and in all weeks. Progress is set by hand on each goal and is not part of Actual attention. | Цілі порівнюваної версії плану з часом, записаним на кожну за цей тиждень і за всі тижні. Прогрес задається вручну для кожної цілі й не входить до фактичної уваги. |
| `description.previous` | The goals of the compared plan version, with the time recorded on each in that week and in all weeks. Progress is set by hand on each goal and is not part of Actual attention. | Цілі порівнюваної версії плану з часом, записаним на кожну за той тиждень і за всі тижні. Прогрес задається вручну для кожної цілі й не входить до фактичної уваги. |
| `weekTime.current` | This week | Цього тижня |
| `weekTime.previous` | That week | Того тижня |
| `allTime` | All time | За весь час |
| `timeLine` | {label}: {duration} | {label}: {duration} |

`{version}` is filled through `formatInteger`; `{label}` is the name of the same time's column.

Reused: `contributions.list.columns.goal` (Goal); `goals.list.columns.project`, `.priority`,
`.progress`; the badge texts of `GoalStateBadge`.

### BFF and data

- No BFF route, no TanStack Query, no new request (ADR-019): `requireDashboard` has the data.
- `lib/api/get-dashboard.ts`: a row of `DashboardVersion['goals']` gets three fields, typed from
  `DashboardFocusGoalResponseDto` and checked in `toDashboardVersion`. A wrong or missing one is
  `unexpectedFailure`, so the Load error:

| Field | Accepted |
| --- | --- |
| `priority` | a member of `PRIORITIES` of `lib/utils/form-fields.ts`; no new copy of the list |
| `progress` | an integer from 0 to 100 |
| `allTimeMinutes` | `isCount` |

- They are read on `goals` only; `unplannedGoals` does not have them (dependency spec).
  `version-attention.ts`, shared with Weekly Focus, does not change. Insights stay dropped.
- Other failures as delivered: `session_*` redirects, the rest is the Load error.

### Accessibility

| Topic | Rule |
| --- | --- |
| Names | section and table `aria-labelledby` the `h2`, "Focus Goals (v2)"; `th scope="col"` for every column, `th scope="row"` for the Goal |
| Tab order | after the last control of the comparison, the name link of each Goal in row order; nothing else in the section takes focus. That last control is About rounding when the week has time; in a week without time the comparison has no such button, and it is the name link of its last Goal |
| Enter on a name | opens that Goal's Details |
| Not colour alone | Priority, state and Progress are text; the bar is decorative (`aria-hidden`) (NFR-005) |
| Hidden values | a value is shown either in its column or under the name, never both, so it is read once |
| 320 px | two columns, Goal and Progress; no horizontal page scroll, no cut-off column (NFR-006) |

## Tests

| Case | Level | The test asserts |
| --- | --- | --- |
| AC-1: table, both locales | component | region and table named with the title and version; the six column headers; per Goal, in the given order: link, Project, Priority and percent; the explaining line; no Planned column and no share |
| AC-1: progress 0 and 100 | component | "0%" and "100%" as text; no `progressbar` role |
| AC-1: inactive Goals | component | each keeps its row; Completed → Completed; archived and Completed → only Archived; in an archived Project → only Project archived, once in the row; Active → none |
| AC-1: badge rule | unit, existing | `plan-goal-state.spec.ts`, "answers for an attention Goal: %s (US-06-11-web AC-1)" |
| AC-1: section order | component | in `DashboardGate` the section follows the comparison |
| AC-1, Table: every value at every width, `en` and `uk` | browser | two versions, at 320, 640, 768, 1024 and 1280 px: each row shows Project, Priority, both times and percent, each exactly once; the time columns are shown from 640, the Priority column and the bar at 1024 and not at 768, the Project column at 1280. At each width the table fits its card, which would hide a cut-off column |
| AC-1: 320 and 768 px, `en` and `uk` | browser | on Current and on Original: `scrollWidth <= clientWidth` of the page |
| AC-2: both times, both locales | component | a Goal whose all-time value differs from the week's: both durations in their cells and in the lines under the name; column and line say This week |
| AC-2: Previous Week | component, both locales | That week in the column and the line; the explaining line of the Previous Week |
| AC-2: no time | component | a Goal without minutes in a week with time, and every Goal in a week without: "0 min" for the week, no "—"; All time keeps its value, "0 min" for a Goal without any |
| AC-3 | component | a Goal only in v1 and one in both: Original changes rows and heading number, the shared Goal keeps its All time; Current brings the first list back |
| AC-3: re-read, new week, failed re-read | component, existing | `dashboard-sections.spec.tsx`, "keeps Original over a re-read and shows its new values (AC-3)", "returns to Current when a re-read brings a new week (AC-3)", "returns to Current after a failed re-read and a later success (AC-3)": the version choice only, one for all sections |
| UI state "Plan, page read again" | component | Original chosen, then a re-read in which one of its Goals has another Progress, state (Active → Completed), week time and all-time value: its row in this section shows the four new values and none of the old ones; the heading keeps the Original's number |
| AC-3: period changed | browser, existing | `dashboard.browser-spec.ts`, "a change of the period returns to the Current Plan (US-07-02-web AC-3)" |
| AC-4: links | component | each name is a link to `/<locale>/goals/<id>`, the only link or button of its row |
| AC-4, Accessibility: keyboard path | browser | two versions with time, Original chosen: from About rounding, Tab reaches the first Goal's link in this table, Tab the second's, Enter opens that Goal's Details with its name as `h1` |
| AC-5 | component, existing | `dashboard-gate/index.spec.tsx`, "in %s on the %s week with %d minutes shows the block and two disabled pills (AC-5)": no table on the page. It holds before the code |
| AC-6: skeleton | component | three cards, then two section skeletons, in one status |
| AC-6: skeleton at 320 px | browser, existing | `no-horizontal-scroll.browser-spec.ts`, "Dashboard loading has no horizontal scroll at 320 px (${locale}) (AC-5)" |
| 320 px: one version with and without time; no plan | browser, existing | same file, "Dashboard with ${state} has no horizontal scroll at 320 px (${locale}) (AC-2, AC-3)", "Dashboard without a plan ${state} has no horizontal scroll at 320 px (${locale}) (US-07-02-web AC-5)" |
| 320 px: Load error | manual, deferred | the same block as before: the row in `US-07-01-web/tests.md` → Deferred manual checks |
| AC-6: failed read | component, existing | `dashboard-gate/index.spec.tsx`, "has no table, no pills and no comparison (AC-7)". It holds before the code |
| Load error: Try again pending | component, existing | `dashboard-load-error.spec.tsx`, "reads the page again once, busy and keeping the focus while pending (AC-6)" |
| AC-6: `getDashboard` | unit | returns the three fields on the rows of both versions, 0 and 100 progress and 0 minutes included; refuses each field when missing, `P4`, progress −1, 101 and 1.5, all-time −1 and 1.5; an outside Goal without them is accepted |
| Session ended | unit, existing | `require-dashboard.spec.ts`, "runs the session redirect for %s (AC-6)" |
| Strings | unit | the new texts in both files |

The Previous Week with a plan is proven in component tests only: the BFF cannot plan a past week.

## Open points

- A Goal name is now a link in two tables of the page, and the page has two tables with Goal rows:
  existing checks that take every row header, link or skeleton card of the page need a scope or a
  new count. PLANNING lists them.
- `dashboardData` gives both Goals the same Priority, no progress and equal week and all-time
  values; the browser rows tell the values apart by their labels and places. PLANNING decides
  whether it needs distinct values.
- WebKit: Tab takes Alt, as in the delivered keyboard checks.
- For acceptance: the `analytics` web row of the module map names the new section.
