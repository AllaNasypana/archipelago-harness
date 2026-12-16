---
artifact_type: implementation_plan
story: US-06-03-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-16T15:40:00Z
produced_by: implementation-planner
inputs:
  - { path: docs/stories/epic-06/US-06-03-web/story.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-03-web/context.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-03-web/spec.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-03-web/spec-review.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-03-api/spec.md, version: 2 }
---

# US-06-03-web — Plan

Paths are under `apps/web/src/`. `WTG` = `features/focus/components/week-tab-gate`.

## Approach

`WeekTabGate` already reads the week view and draws the card. It gains one server read on the Plan
tab (`requireWeeklyPlan`, after `requireWeekView`, skipped for beyond, Comparison, History) and the
branch order of spec → Route. The read copies the `getWeekPlanningState` template (server-only
adapter, shape check, `apiFailure`): no BFF handler, no TanStack query (ADR-019). The card is made
of small flat Server Components in `WTG` (one importer each, pattern 8); the client leaves are the
existing `Button`, `GoalStatusBadge`, `WeekLoadError`. All rules (total, Needs Review, unallocated,
order) stay in the api; the web renders what it is given. Create and Edit Plan are real
`<button type="button">` with no handler (C1).

## Changes

| #   | File                                                | What and why                                                                                                                                                                                          | AC      |
| --- | --------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------- |
| 1   | `lib/api/get-weekly-plan.ts` (new)                  | `getWeeklyPlan(week: string): Promise<Result<WeeklyPlanRead>>`; types `WeeklyPlanRead`, `PlanVersion`, `PlanGoal`; spec → BFF and data                                                                | 1-4, 6  |
| 2   | `features/focus/utils/require-weekly-plan.ts` (new) | `server-only`; `requireWeeklyPlan(locale: Locale, week: string): Promise<WeeklyPlanRead \| null>`; `session_*` → `redirectIfSessionEnded`, other failure `null`                                       | 6       |
| 3   | `features/focus/utils/plan-goal-state.ts` (new)     | `planGoalState(goal: PlanGoal): 'project-archived' \| 'archived' \| 'completed' \| null`                                                                                                              | 3       |
| 4   | `features/i18n/messages/en.json`, `uk.json`         | New group `focus.plan`, keys and texts of spec → Strings; no new key for Archived, Completed, Project archived                                                                                        | 1-5     |
| 5   | `WTG/week-tab-heading.tsx` (new)                    | `WeekTabHeading({ title, badges?, action? })`: `.section-heading-row` > `div.inline-row` with `h2#WEEK_TAB_TITLE_ID` and badges as siblings (C2), then action; every tab uses it                      | 1, 2, 5 |
| 6   | `WTG/plan-version-badges.tsx` (new)                 | `PlanVersionBadges({ version, needsReview, locale })`: version badge, Needs Review badge + icon only when true                                                                                        | 1, 2    |
| 7   | `WTG/edit-plan-button.tsx` (new)                    | `EditPlanButton({ label })`: `Button type="button" variant="outline"`, no `onClick` (C1)                                                                                                              | 5       |
| 8   | `WTG/goal-state-badge.tsx` (new)                    | `GoalStateBadge({ state })`: Completed via `GoalStatusBadge`; Archived, Project archived `badge badge-neutral`                                                                                        | 3       |
| 9   | `WTG/plan-table.tsx` (new)                          | `PlanTable({ plan, locale })`: table of spec → Table; Goal `Link` to `/${locale}/goals/${goalId}`; uses #3, #8                                                                                        | 1-3     |
| 10  | `WTG/weekly-plan-view.tsx` (new)                    | `WeeklyPlanView({ read, locale })`: confirmation line with `<time>`, #9, warning `p.hint-line` when any row has a state                                                                               | 1-3     |
| 11  | `WTG/weekly-plan-empty.tsx` (new)                   | `WeeklyPlanEmpty({ canPlan, locale })`: Empty with Create, or "No confirmed plan" without action                                                                                                      | 4       |
| 12  | `WTG/index.tsx` (modify)                            | `WeekTabHeading` replaces the inline `h2`; reads the plan as in Approach; `canPlan = view.plannable && !view.finalized`; badges and Edit Plan only on a confirmed view, Edit Plan only when `canPlan` | 1-6     |
| 13  | `test/fixtures/weekly-plan.ts` (new)                | `weeklyPlan(overrides?): WeeklyPlanRead`, `planGoal(overrides?): PlanGoal`, as `weekView()`; made at TEST_FIRST                                                                                       | 1-5     |

Order: 1, 2, 3, 4, 8, 6, 7, 5, 9, 10, 11, 12. `packages/api-client` is read, never edited
(`GetWeeklyPlanData` exists).

## Impact

- `WTG/index.spec.tsx` (existing): mocks `../../utils/require-weekly-plan`, default
  `{ timeZone: 'UTC', plan: null }` in `beforeEach`. Setup only: the default `weekView()` becomes the
  Empty state (a `<p>` title), so each existing expectation (one `h2`, no `load-error`, beyond)
  holds. No `update` row.
- `weekly-focus/page.spec.tsx` mocks `WeekTabGate` whole: unaffected. `WeekTabFallback`,
  `WeekLoadError`, beyond block, tabs, banners unchanged; Comparison and History make no plan read.
- `intl-scan.spec.ts`: no `Intl.*` added. `messages.spec.ts` parity covers `focus.plan`.
- `docs/architecture/module-map.md` (web `focus` row) is updated at HUMAN_ACCEPTANCE, not here.
- Create and Edit Plan stay idle until US-06-02-web and US-06-07-web (C1).

## Patterns

| §   | Topic        | How the plan follows it (Changes #)                                                                                                                                       |
| --- | ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | Compiler     | No hook or memo; Server Components, client leaves reused: 5-12                                                                                                            |
| 6   | Suspense     | Read inside the page's existing `<Suspense>`; no new boundary; redirect in the gate: 2, 12                                                                                |
| 7   | BFF errors   | Adapter never throws, retries, logs; `apiFailure` + `unexpectedFailure`; else Load error: 1, 2                                                                            |
| 8   | File roles   | Adapter in `lib/api` (template's home; no feature import); flat single-importer parts, specs beside, no new export of `features/focus/index.ts`: 1-3, 5-12                |
| 9   | Styles       | Existing `.section-heading-row`, `.inline-row`, `.data-table*`, `.hint-line`, `.badge-*`; `w-24 sm:w-44` has no second use (grep), stays local; no new class: 5, 6, 9, 10 |
| 9a  | Interactive  | `Button type="button"`, links by Tab, no row click: 7, 9, 11                                                                                                              |
| 10  | Localization | All text via `getMessages` / `useI18n`, `en` + `uk`, `formatMessage`; one home per string: 4-11                                                                           |
| 12  | Tests        | Specs beside files, by role and name, both locales, `vi.mock` of server utils: matrix                                                                                     |
| 13  | Navigation   | Goal names are `Link`s; no router call: 9                                                                                                                                 |

## Migration

None: no `bff` schema, no environment variable.

## Decisions

- No library, ADR or convention is introduced. Plan read in the server gate (ADR-019, R1), week
  from `view.weekStart` (ADR-014, R2).
- Next.js docs relied on (`apps/web/node_modules/next/dist/docs/`): Server and Client Components
  `01-app/01-getting-started/05-server-and-client-components.md`; `Link`
  `01-app/03-api-reference/02-components/link.md`. No new file convention, route or flag.
- "Project archived" reuses `contributions.list.restriction.projectArchived` (spec Open points;
  review F4 kept as specified).
- "Not read" versus Load error is held in the gate (read only on a non-beyond Plan tab); no wrapper
  type.

## AC → test matrix

| AC   | Level            | Test file                                          | Cases                                                                                                                                                                                                                                                                                                                                  |
| ---- | ---------------- | -------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 6    | unit             | `lib/api/get-weekly-plan.spec.ts`                  | URL, Bearer, `no-store`; `plan: null`; mapped fields only; each shape miss (empty `timeZone`, `version` 0, non-integer allocation, no `project`); `401` codes; `5xx`; `400`; abort; token failure                                                                                                                                      |
| 6    | unit             | `features/focus/utils/require-weekly-plan.spec.ts` | ok; `session_invalid`, `session_expired` redirect; `5xx` → `null`                                                                                                                                                                                                                                                                      |
| 3    | unit             | `features/focus/utils/plan-goal-state.spec.ts`     | each flag; all three → project-archived; archived + completed → archived; none → `null`                                                                                                                                                                                                                                                |
| 1, 5 | component        | `WTG/week-tab-heading.spec.tsx`                    | h2 name without badge text (C2); slots beside it; none without slots; en, uk                                                                                                                                                                                                                                                           |
| 1, 2 | component        | `WTG/plan-version-badges.spec.tsx`                 | v1 Original; v2 Current v2; Needs Review only when true, icon hidden; uk                                                                                                                                                                                                                                                               |
| 5    | component        | `WTG/edit-plan-button.spec.tsx`                    | button "Edit Plan" / "Редагувати план", `type="button"`, enabled                                                                                                                                                                                                                                                                       |
| 3    | component        | `WTG/goal-state-badge.spec.tsx`                    | three states, en and uk                                                                                                                                                                                                                                                                                                                |
| 1-3  | component        | `WTG/plan-table.spec.tsx`                          | table named "Weekly Plan" / "Тижневий план"; Goal link name + `href` `/{locale}/goals/{goalId}`; given order; Project; percent; Total; no Expected column; Not allocated only when `needsReview`; one badge for several flags; allocation unchanged                                                                                    |
| 1-3  | component        | `WTG/weekly-plan-view.spec.tsx`                    | `Europe/Kyiv` + `2026-11-27T22:30:00Z`: `<time>` "Nov 28, 2026, 12:30 AM" / "28 лист. 2026 р., 00:30", `dateTime` = instant; "Confirmed"; `originalKept` only for version > 1; warning line only with a badge                                                                                                                          |
| 4    | component        | `WTG/weekly-plan-empty.spec.tsx`                   | `canPlan`: title + Create (`type="button"`, enabled); else "No confirmed plan", no button; en, uk                                                                                                                                                                                                                                      |
| 1-6  | component        | `WTG/index.spec.tsx` (mock setup, new cases)       | confirmed plannable week has Edit Plan; past and finalized with plan: none; future plannable; `needsReview` true/false; `plan: null` plannable → Empty + Create; past, finalized → No confirmed plan; `null` read → `load-error`, no badge, no button, one h2; beyond, Comparison, History: no plan read; called with `view.weekStart` |
| 1-5  | unit             | `features/i18n/utils/messages.spec.ts` (no edit)   | `en`/`uk` parity of `focus.plan`                                                                                                                                                                                                                                                                                                       |
| 1, 3 | manual, deferred | none                                               | 320 px, long Goal and Project names, a badge: no horizontal page scroll (NFR-006). Evidence: screenshots at 320, 360 px                                                                                                                                                                                                                |
| 1, 5 | manual, deferred | none                                               | Keyboard only: Tab reaches Edit Plan, then each Goal link in order, visible ring; Empty: Create. Evidence: note per state                                                                                                                                                                                                              |

## Checks

- `pnpm --filter @archipelago/web prisma:generate`, then
  `pnpm turbo run lint typecheck test --filter=@archipelago/web`.
- `pnpm --filter @archipelago/web exec vitest run src/features/i18n src/lib/api src/features/focus`
  (parity, `server-only` check of `lib/api`, intl scan, new specs).
- `node scripts/pattern-check.mjs --gate`; `pnpm format:check` on changed files.
