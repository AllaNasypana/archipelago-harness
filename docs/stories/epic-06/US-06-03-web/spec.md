---
artifact_type: specification
story: US-06-03-web
layer: web
version: 2
status: APPROVED
updated_at: 2026-12-16T15:20:00Z
produced_by: spec-writer
risk: normal
inputs:
  - { path: docs/stories/epic-06/US-06-03-web/story.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-03-web/context.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-03-web/clarification.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-03-api/spec.md, version: 2 }
feedback:
  - { at: 2026-12-16T15:19:34Z, from: SPEC_REVIEW, key: changes_required }
---

# US-06-03-web — Show the plan of a week

## Summary

The Plan tab of `/weekly-focus` reads the week's plan (`GET /api/v1/focus/plans/{week}`,
US-06-03-api) in its server gate. With a plan it shows the Current version read-only: version
badge, Needs Review, confirmation time, rows in plan order with a state badge for an inactive Goal,
and the total. Without one it shows the Empty state on a week that can be planned, or "No confirmed
plan" on a past week. Create Weekly Plan and Edit Plan are placed here without an action (C1).

## Acceptance criteria

- **AC-1** Given a week with a confirmed plan, when the Plan tab opens, then the card shows: beside
  the `h2` "Weekly Plan" (not inside it, C2) the version badge "Original · Current v1" when
  `version` is 1, else "Current v{version}"; the line "Confirmed {time}" with `confirmedAt`
  formatted by `formatDateTime(locale, confirmedAt, timeZone)` in the response's `timeZone`, plus
  "· Original Plan v1 is kept in Version History" when `version` > 1; a table named "Weekly Plan"
  with one row per Goal in the order of `goals` (no client sort), each a Goal name link to Goal
  Details, its Project name and its `plannedAttention` as a percentage; a Total row with
  `totalPlannedAttention`; columns Focus Goal and Planned Attention only (no Expected).
  _(WF-AC-14; BR-020 D41; epic §3, §4.3; README Confirmed view, Tables; ADR-020; R6, R9–R11; C2)_
- **AC-2** Given `needsReview` true, then a Needs Review badge (icon + text) stands beside the
  version badge and the Total row shows "Not allocated: {unallocated}%"; given `needsReview` false,
  neither is shown. The web compares no total itself. _(WF-AC-09, 10; BR-019; epic §2 28, §9; R7)_
- **AC-3** Given a Focus Goal whose `project.archived`, `archived` or `completed` is true, then its
  row shows one badge, the first of: Project archived, Archived, Completed; one warning line with
  an icon under the table says a Goal of the plan is no longer active and stays as confirmed; the
  row's Planned Attention and the Total stay as the response gives them. No line when no row has a
  badge. _(GOAL-AC-31, 32; EPIC-03 §2.4; PRJ-AC-027; PRJ-BR-017; BR-022; epic §2 30, §8; D-02-03; D-03-05;
  D-06-03; R8)_
- **AC-4** Given `plan: null` on a week that is `plannable` and not `finalized`, then the card shows
  the Empty state "No weekly plan yet" with Create Weekly Plan, an enabled `<button type="button">`
  of the `default` variant without an action (C1). Given `plan: null` on any other week the gate
  reaches (past, finalized), then it shows "No confirmed plan" with no action. _(WF-AC-03, 27, 29;
  WF-12; epic §2 21, 23; D-06-13; BR-020; FR-032; epic §4.4, §9; README Past weeks; R5; C1)_
- **AC-5** Given a plan on a week that is `plannable` and not `finalized`, then Edit Plan is an
  enabled `<button type="button">` of the `outline` variant in the heading row, without an action
  (C1); on a past or finalized week with a plan there is none. _(WF-AC-27, 28; epic §2 21; README Confirmed view,
  Actions; R5; C1)_
- **AC-6** Given the plan read answers `session_invalid` or `session_expired`, then
  `redirectIfSessionEnded` runs; given any other failure (timeout, `5xx`, `400`, a body that fails
  the shape check), then the card keeps its `h2` and shows the existing Load error; neither badges
  nor buttons are shown. The beyond block (US-06-19-web) and the Comparison and History tabs make no
  plan read. _(pattern 06, 07; D-06-13; README Messages; R1–R4)_

## Out of scope

| Source quote (context.md)                                     | Why not here                                                                                      |
| ------------------------------------------------------------- | ------------------------------------------------------------------------------------------------- |
| What Create Weekly Plan and Edit Plan open; FR-028 confirm    | US-06-02-web, US-06-07-web add the handlers (C1)                                                  |
| WF-12 step 2, carry-forward offer                             | US-06-09-web (R13)                                                                                |
| BR-020 versions and saves, D41 order writes, epic §4.3        | US-06-07-web; here only the order of `goals` is kept (AC-1)                                       |
| README "Where the order lives"                                | Order-only save is US-06-07-web; the read view shows the badge and time it is given               |
| Epic §7 state 08 "Version History"                            | A tab, not a button (context → Drift); History content is US-06-10-web                            |
| Comparison / History without a plan                           | US-06-10-web AC-3, US-06-11-web AC-4 (R13)                                                        |
| WF-09 "Version History read-only"                             | US-06-10-web                                                                                      |
| FR-020 Restore, PRJ-BR-017 archive behavior                   | Delivered by EPIC-02/03 stories; shown here only as the live flags (AC-3)                         |
| FR-049 inline status                                          | No toast, no status line here: the story has no mutation                                          |
| Epic §7 states 14 banners and title badge (Past weeks)        | Already built by US-06-19-web; here only "No confirmed plan"                                      |
| BR-032                                                        | Met by the `en`/`uk` keys below; no user content is translated                                    |
| NFR-007, README Badges                                        | Met by the existing badge classes; no new token                                                   |
| D-05-18                                                       | `PageRereadListener` already refreshes the server gate; nothing to add                            |
| ADR-001, ADR-006, ADR-014, ADR-019, ADR-020, epic §8 thin BFF | Met by the design (tests by role, time from the server, no week math, gate read, `features/i18n`) |

## Design — web

### Route

- Path `app/[locale]/(protected)/weekly-focus/page.tsx`, unchanged: `WeekTabGate` already sits in
  `<Suspense fallback={<WeekTabFallback />}>`.
- `WeekTabGate` and the new parts are Server Components
  (`01-app/01-getting-started/05-server-and-client-components.md`); `Button`, `GoalStatusBadge`,
  `WeekLoadError` are the client leaves.
- Read in the gate, after `requireWeekView`, only on Plan and not beyond:
  `requireWeeklyPlan(locale, view.weekStart)` (R1, R2). No BFF route handler, no TanStack query
  (ADR-019 Server gate).
- Goal name: `next/link` `Link` to `/${locale}/goals/${goalId}`, as `GoalTable`
  (`01-app/03-api-reference/02-components/link.md`).
- `session_*` → `redirectIfSessionEnded(locale, code)` (`@/features/auth`, pattern 06).

Branch order on Plan: `view` null → Load error; beyond → beyond block; plan read failed → Load
error; plan present → read view; `plan` null and `canPlan` → Empty; else → No confirmed plan.
`canPlan` = `view.plannable && !view.finalized` (R5).

### Components (`features/focus/` unless rooted, pattern 08)

- `lib/api/get-weekly-plan.ts` (new): `getWeeklyPlan(week: string):
Promise<Result<WeeklyPlanRead>>`; exports `WeeklyPlanRead`, `PlanVersion`, `PlanGoal`.
- `utils/require-weekly-plan.ts` (new, `server-only`): `requireWeeklyPlan(locale, week):
Promise<WeeklyPlanRead | null>`; `session_*` redirects, other failure `null` (Load error).
- `utils/plan-goal-state.ts` (new, pure): `planGoalState(goal: PlanGoal): 'project-archived' |
'archived' | 'completed' | null`, the precedence of AC-3.
  Every new part has one importer, so it sits flat in `components/week-tab-gate/` (pattern 08,
  as `week-control/week-step-link.tsx`), each with its `*.spec.tsx` beside it:

- `index.tsx` (changed): the branch order; renders the card with `WeekTabHeading` and one
  content part.
- `week-tab-heading.tsx`: `.section-heading-row` > `div.inline-row` with
  `h2#week-tab-title.section-title` and the `badges` slot as siblings (C2), then the `action`
  slot; props `{ title, badges?, action? }`.
- `plan-version-badges.tsx`: `badge badge-accent numeric` version badge; Needs Review
  `badge badge-warning` with `TriangleAlert` (`size-3`, `aria-hidden`) when `needsReview`.
- `edit-plan-button.tsx`: `Button type="button" variant="outline"`, `Pencil` icon,
  `w-full xs:w-auto`, no `onClick` (C1).
- `weekly-plan-view.tsx`: confirmation line (`p.text-sm.text-muted-foreground`,
  `<time dateTime={confirmedAt} className="numeric">`), the table, the warning `p.hint-line`
  (`TriangleAlert` `mt-0.5 size-4 shrink-0 text-warning`).
- `plan-table.tsx`: the table below. `goal-state-badge.tsx`: Completed =
  `GoalStatusBadge status="completed"`; Archived, Project archived = `badge badge-neutral`.
- `weekly-plan-empty.tsx`: `StateBlock inline`; `canPlan` → `AlarmClockCheck`
  (`bg-muted text-muted-foreground`), Empty texts, Create `Button type="button"` (`default`,
  `Plus`) without `onClick`; else `CalendarX`, No confirmed plan texts, no action.

Reused: `StateBlock`, `Button`, `GoalStatusBadge`, `WeekLoadError`, `WEEK_TAB_TITLE_ID`,
`WeekTabFallback` (Loading), `formatDateTime`, `formatPercent`, `formatMessage`, `getMessages`.
The beyond block stays as built. No new class or token.

### Table (`plan-table.tsx`, mockup 08 `snapshotTable`, `goalCell`)

- Wrapper `card data-table-card` (the mockup's bordered box) around `table.data-table`
  `aria-labelledby={WEEK_TAB_TITLE_ID}`.
- Head `tr.data-table-head`: `th scope="col"` Focus Goal; `th scope="col"` `w-24 sm:w-44
text-right` with Planned (`sm:hidden`) and Planned Attention (`hidden sm:inline`).
- Row `tr.group.data-table-row.align-top`: `th scope="row"` `text-left font-normal` with
  `span.data-table-tags` (Link `link font-medium wrap-anywhere`, badge) and
  `p.data-table-meta wrap-anywhere` (Project name); `td.numeric.text-right.font-medium`
  `formatPercent(locale, plannedAttention)`.
- `tfoot tr.bg-muted`: `th scope="row"` Total, plus `p.data-table-figures.font-normal` Not
  allocated when `needsReview`; `td.numeric.text-right.font-semibold` the total.

### Form

None: the story has no input.

### UI states

| State             | Shows                                                                     |
| ----------------- | ------------------------------------------------------------------------- |
| Loading           | Existing `WeekTabFallback` (skeletons, `role="status"`)                   |
| Load error        | `h2` + existing `WeekLoadError` (Try again); no badges, no buttons (AC-6) |
| Beyond            | Unchanged beyond block; no plan read                                      |
| Confirmed         | AC-1..AC-3; Edit Plan when `canPlan` (AC-5)                               |
| Empty             | `h2` + Empty block, Create Weekly Plan (AC-4)                             |
| No confirmed plan | `h2` + block, no action (AC-4)                                            |
| Disabled          | None: both buttons enabled (C1)                                           |

### Design

- Mockups: `08-plan-confirmed.html` `confirmed`, `needs-review`, `inactive`, `saved` (v2 line),
  `future-confirmed`; `01-plan-draft.html` `empty`, `future`, `loading`, `error`;
  `11-history-comparison.html` `past`, `past-finalized`, `past-empty`.
- README corrections: Confirmed view; Past weeks; Tables; Badges; Actions (Create is the one
  `default`; the read view has none); Messages (state blocks); Mobile.
- Departures: badges beside, not inside, the `h2` (C2); real `<button type="button">` for Create
  and Edit Plan instead of the mockup's `role="button"` anchors (C1, pattern 9a); no Carry
  Forward button (US-06-09-web).
- Shell and page frame unchanged (US-06-19-web).

### Strings (`focus.plan`, new): key — en / uk

- `versionOriginal` — Original · Current v1 / Початковий · Поточний v1
- `versionCurrent` — Current v{version} / Поточний v{version}
- `needsReview` — Needs Review / Потребує перегляду
- `confirmed` — Confirmed / Підтверджено
- `originalKept` — Original Plan v1 is kept in Version History / Початковий план v1 збережено в
  історії версій
- `columns.goal` — Focus Goal / Фокусна ціль
- `columns.planned` — Planned Attention / Запланована увага
- `columns.plannedShort` — Planned / План
- `total` — Total / Усього
- `notAllocated` — Not allocated: {percent} / Не розподілено: {percent}
- `inactiveHint` — A goal of this plan is no longer active. It stays in the plan as it was
  confirmed. / Одна з цілей цього плану більше не активна. Вона залишається в плані, як його було
  підтверджено.
- `edit` — Edit Plan / Редагувати план
- `empty.title` — No weekly plan yet / Тижневого плану ще немає
- `empty.text` — Choose 1–5 goals for this week and decide how much of your attention each one
  gets. / Оберіть 1–5 цілей на цей тиждень і визначте, скільки уваги отримає кожна.
- `empty.create` — Create Weekly Plan / Створити тижневий план
- `noPlan.title` — No confirmed plan / Немає підтвердженого плану
- `noPlan.text` — No weekly plan was confirmed for this week. A plan cannot be added to a past
  week. / Для цього тижня тижневий план не підтверджено. До минулого тижня план додати не можна.

Reused: `focus.page.sections.plan` (heading, table name); `goals.details.archived` (Archived /
Архівна); `goals.details.statusCompleted` via `GoalStatusBadge` (Completed / Виконана);
`contributions.list.restriction.projectArchived` (Project archived / Проєкт в архіві, the mockup
`reasonBadge` text; one home per string, `apps/web/AGENTS.md` → DRY). `{version}` and `{percent}`
via `formatMessage`, filled with `formatInteger(locale, version)` and `formatPercent` (ADR-020
Numbers).

### BFF and data

- Call: `GET ${API_BASE_URL}/api/v1/focus/plans/${encodeURIComponent(week)}`, path template
  `satisfies GetWeeklyPlanData['url']`, token from `getLiveAccessToken`, `cache: 'no-store'`,
  `AbortSignal.timeout(API_TIMEOUT_MS)`; `import 'server-only'`; never throws, retries or logs
  (template `lib/api/get-week-planning-state.ts`, pattern 07).
- Non-`200` → `apiFailure(response, { expected: [[401, 'session_invalid'], [401,
'session_expired']], fields: ['week'] })`; thrown or aborted → `unexpectedFailure`.
- Shape check, any miss → `unexpectedFailure`: `timeZone` non-empty string; `plan` `null` or
  integer `version` ≥ 1, string `confirmedAt`, integers `totalPlannedAttention`, `unallocated`,
  boolean `needsReview`, array `goals`; each goal string `goalId`, `name`, integer
  `plannedAttention`, booleans `completed`, `archived`, `project` with string `name`, boolean
  `archived`.
- Returned: `WeeklyPlanRead` `{ timeZone, plan: PlanVersion | null }`; `PlanVersion` `{ version,
confirmedAt, goals, totalPlannedAttention, unallocated, needsReview }`; `PlanGoal` `{ goalId,
name, plannedAttention, completed, archived, project: { name, archived } }`. Dropped as unused:
  `weekStart`, `originalVersion`, `project.id`.
- No session or cookie change. `PageRereadListener` (`router.refresh()`) re-runs the gate
  (D-05-18).

### Accessibility

- Card `section` and table named "Weekly Plan" (`aria-labelledby` the `h2`); badges outside the
  `h2` (C2).
- Native table, `th scope="col"`, Goal and Total cells `th scope="row"`; no row click, no arrow
  keys (NFR-005 Tables).
- Tab order: Edit Plan, then each Goal link in plan order; Empty: Create Weekly Plan.
- Every badge has text; Needs Review and the warning line add an icon (not color alone, NFR-005).
- 320 px: names `wrap-anywhere`, badges wrap in `.inline-row`, Edit Plan `w-full xs:w-auto`,
  Planned column `w-24` below `sm` (NFR-006, epic Mobile gate).

## Tests (for plan and test stages)

Unit and component specs next to their files (pattern 12, ADR-001), by role and accessible name,
both locales where text is asserted:

- **changed** `components/week-tab-gate/index.spec.tsx`: mocks `../../utils/require-weekly-plan`
  as it mocks `requireWeekView`; `beforeEach` resets it and sets its default resolved value to
  `{ timeZone: 'UTC', plan: null }`. With the default `weekView()` (current, plannable) that is
  the Empty state: a `<p>` title, so still one `h2` and no `load-error`, and the existing cases
  keep their expectations unchanged. Adds: branch order
  (AC-4, AC-5, AC-6), no plan read on beyond, Comparison, History; `requireWeeklyPlan` called with
  `view.weekStart`.
- **new** `lib/api/get-weekly-plan.spec.ts`: path, header, `no-store`, `plan: null` and a plan
  mapped to the returned fields only, each shape-check miss, `401` codes, `5xx`, abort (AC-6).
- **new** `utils/require-weekly-plan.spec.ts`: `session_*` → `redirectIfSessionEnded`; other → `null`.
- **new** `utils/plan-goal-state.spec.ts`: the precedence, all-false → `null` (AC-3).
- **new** specs beside each new part in `components/week-tab-gate/` (`week-tab-heading`,
  `plan-version-badges`, `edit-plan-button`, `weekly-plan-view`, `plan-table`, `goal-state-badge`,
  `weekly-plan-empty`): AC-1..AC-5 texts in `en` and `uk`, table named "Weekly
  Plan" / "Тижневий план", row order as given, no Expected column header, buttons `type="button"`
  and enabled. Named cases:
  - `weekly-plan-view` (AC-1, ADR-020 Instants): `timeZone` `Europe/Kyiv` and `confirmedAt`
    `2026-11-27T22:30:00Z` (day and hour differ from UTC); the line holds "Confirmed" /
    "Підтверджено" and its `<time>` reads en "Nov 28, 2026, 12:30 AM", uk "28 лист. 2026 р.,
    00:30", with `dateTime` equal to `confirmedAt`.
  - `plan-table` (AC-1): each Goal name is `getByRole('link', { name })` with `href`
    `/{locale}/goals/{goalId}`, in `en` and `uk`.
- `messages.spec.ts` parity covers the new keys.

## Feedback addressed

| Finding | Change                                                                                        |
| ------- | --------------------------------------------------------------------------------------------- |
| F1      | Tests: named `weekly-plan-view` case in `Europe/Kyiv`, an instant on another UTC day          |
| F2      | Tests: named `plan-table` case, each Goal name a link to `/{locale}/goals/{goalId}`           |
| F3      | Tests: `requireWeeklyPlan` mock defaults to `{ timeZone: 'UTC', plan: null }` in `beforeEach` |
| F4      | Non-blocking; reuse kept as specified (Open points)                                           |
| F5      | Non-blocking; no spec change, PLANNING marks 320 px and keyboard rows `deferred`              |

## Open points

- Edit Plan and Create Weekly Plan do nothing until US-06-07-web and US-06-02-web; the epic merges
  only after both (C1).
- "Project archived" reuses `contributions.list.restriction.projectArchived`, not
  `goals.details.projectArchived` ("Archived" / "Архівний"), the label context → Existing code names ("same labels as Goals pages"). Beside a
  Goal name that label would read as the Goal's own state (AC-3); the mockup `reasonBadge` text
  decides copy (README Precedence).
- `plannable` already excludes past weeks; `!finalized` is kept as R5 states it.
