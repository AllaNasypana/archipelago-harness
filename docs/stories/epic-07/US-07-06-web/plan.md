---
artifact_type: implementation_plan
story: US-07-06-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-23T19:44:18Z
produced_by: implementation-planner
inputs:
  - { path: docs/stories/epic-07/US-07-06-web/story.md, version: 2 }
  - { path: docs/stories/epic-07/US-07-06-web/context.md, version: 2 }
  - { path: docs/stories/epic-07/US-07-06-web/spec.md, version: 2 }
  - { path: docs/stories/epic-07/US-07-06-web/spec-review.md, version: 2 }
  - { path: docs/stories/epic-07/US-07-05-web/spec.md, version: 1 }
---

# US-07-06-web — Implementation plan

## Approach

`DashboardGate`, in its branch without a plan and only for the Current Week, asks one server helper,
`requireNextStep`, which step can succeed (spec → The next step). One pure function, `nextStepView`,
turns that step into texts, icon and link; the comparison block (with time) and a new `EmptyDashboard`
(0 min) only draw it. All reads, helpers and addresses exist; four of them need an export from their
feature's `index.ts`. No client state, route, BFF handler or dependency is added.

## Changes

Paths under `apps/web/src/`; `an/` = `features/analytics/`, `gate/` = `an/components/dashboard-gate/`.

| # | File (create / modify) | What and why | AC |
| --- | --- | --- | --- |
| 1 | `an/types.ts` (modify) | `NextStep` = `{ kind: 'plan' \| 'first_project' \| 'goals' \| 'projects' }` \| `{ kind: 'first_goal'; projects: ProjectOption[] }` (`ProjectOption` of `@/types/project`, `{ id, name }` only, the Active ones); `NextStepView` = `{ icon: LucideIcon; title: string; text: string; link: { href: string; label: string; isCreate: boolean } }` | 1–5 |
| 2 | `features/i18n/messages/en.json`, `uk.json` (modify) | The keys of spec → Strings under `dashboard` (`comparison.noPlan.viewContributions`, `empty.*` with the plural `severalProjects.title`); remove `comparison.noPlan.withoutTime` | 1–5 |
| 3 | `features/goals/index.ts` (modify) | Also export `requireHasAnyGoal` and `goalListHref` | 1, 4, 5 |
| 4 | `features/projects/index.ts` (modify) | Also export `createGoalHref` and `projectListHref` | 1, 4, 5 |
| 5 | `an/utils/require-next-step.ts` (create) | `server-only`. `requireNextStep(locale: Locale, hasTime: boolean): Promise<NextStep \| null>`: the reads of spec → The next step in that order, stopping at the first answer; `null` = a read failed. The session redirect stays inside the three helpers. No guard for `first_project` with time. `first_goal.projects` are the Active ones mapped to `{ id, name }` (`requireAllProjects` items also carry `archived`) | 1–6 |
| 6 | `an/utils/next-step-view.ts` (create) | `nextStepView(locale: Locale, step: NextStep, weekStart: string): NextStepView`: texts, icon, address and `isCreate` of the five kinds (spec → Links, Design, Strings); `first_goal` picks one Project (name through `formatMessage`, `createGoalHref`) or several (`formatPlural`, `/goals/create`). Same shape as `insight-view.ts` | 1–5 |
| 7 | `components/ui/state-block/index.tsx` (modify) | `wrap-anywhere` on the `h2` | 4 |
| 8 | `gate/next-step-link.tsx` (create) | `NextStepLink({ link }: { link: NextStepView['link'] })`: `ButtonLink`; `isCreate` → `default` with `Plus` before the label, otherwise `outline` with `ArrowRight` after it; icons `aria-hidden` | 1–5 |
| 9 | `gate/empty-dashboard.tsx` (create) | `EmptyDashboard({ locale, view, canAddContribution })`: card-form `StateBlock`, tone `bg-muted text-muted-foreground`; action = `NextStepLink` and, when `canAddContribution`, an `outline` `ButtonLink` to `addContributionHref(locale)` with `Clock` (label `contributions.add.action`), in the wrapper of spec → Design | 2–5 |
| 10 | `gate/no-plan-comparison.tsx` (modify) | Prop `hasTime` → `link: NextStepView['link'] \| null`. Current Week: text `withTime`; action = `NextStepLink` when `link`, then the `p.mt-4` with the Contributions `Link` (`icon-link`, `ArrowRight`, `/<locale>/contributions`). Previous Week: no action, output as now | 1, 6 |
| 11 | `gate/index.tsx` (modify) | Branch without a plan. Previous Week: cards and block with `link={null}`, no read. Current Week: `requireNextStep(locale, trackedMinutes > 0)`; with time → cards, block with the view's link or `null`; 0 min and `null` → `DashboardLoadError` alone; 0 min → cards, `EmptyDashboard` (`canAddContribution` = `kind === 'plan'`). The doc comment names the Empty Dashboard | 1–6 |

`next-step-view.ts` and the gate import other features through their `index.ts` only.

## Impact

**Existing tests, setup only** (no expectation changes): `gate/index.spec.tsx` mocks
`../../utils/require-next-step` and, in its `beforeEach` after the resets, answers
`{ kind: 'plan' }`, so these Current Week cases without a plan still render: "DashboardGate without a
value (AC-3)" ("no plan, no time" included: it asserts only the Summary region) and "section order"
without a plan. The spec's Open points expected a change in the AC-3 case; with the mock none is
needed. The expectation changes are the `update` rows of the matrix.

**Test helper:** `e2e/dashboard-data.ts` gets one same-origin call from the signed-in page,
`bffCall(page: Page, method: string, path: string, expected: number, body?: unknown): Promise<Record<string, string>>`,
for the states `dashboardData` cannot make (TEST_FIRST writes it): `POST /api/projects`,
`POST /api/goals`, `POST /api/goals/[id]/archive` or `/complete`, `POST /api/projects/[id]/archive`
(no body). `dashboardData` keeps its behaviour.

**Behaviour that must not change:** Previous Week without a plan (no read, no link); weeks with a
plan, including the eligible Goals read of Missing Activity; a failed Dashboard read; the skeleton;
other uses of `StateBlock` (the class only lets a long word wrap).

**Requests** (Current Week without a plan only, after the Dashboard read, one after another):

| State | Reads | Grows with |
| --- | --- | --- |
| eligible Goal, or that read fails | 1 | eligible Goals reads every page (delivered read, D-07-03) |
| with time, none eligible | 2 | all Projects, the delivered cached list |
| 0 min, no Project or none Active | 2 | all Projects |
| 0 min, none eligible, an Active Project | 3 | "any Goal" is one row |

- Spec review F1 (sequential reads): kept as specified; no parallel start.
- Spec review F2 (`uk` wording of `empty.noActiveGoals.text`): the plan follows the spec's string; the
  other wording is the human's choice and would change spec → Strings first.
- No write is made by the page; a change made elsewhere shows at the next page re-read (R10).
- `add-contribution-link.browser-spec.ts` and `offline-actions.browser-spec.ts` open this Dashboard
  state: the new "Add Contribution" is a link, their locators ask for a button or the Summary region.
- For acceptance: the `analytics` web row of `docs/architecture/module-map.md` names the next step, its
  reads and the Empty Dashboard (it still says "the Empty states … follow").

## Patterns

| § | Topic | How the plan follows it (Changes #) |
| --- | --- | --- |
| 6 | Suspense | Reads stay in the gate inside `PeriodBoundary`; a failed read is a value, not a throw (#5, #11) |
| 7 | BFF errors | No route handler; session codes redirect inside the delivered helpers, any other failure is `null`, no toast (#5) |
| 8 | File roles | Types in `types.ts`, reads and mapping in `utils/`, UI only in `components/`; other features through `index.ts` (#1, #3–#6, #8–#11) |
| 9 | Styles | `StateBlock`, `icon-link`, `buttonVariants` reused; no class set gets a second copy; `wrap-anywhere` for the user's name (#7–#10) |
| 9a | Interactive elements | Every action is a link with its visible label; one primary at most; icons `aria-hidden` (#8–#10) |
| 10 | Localization | Both files in one change; plural through `formatPlural`, `{project}` through `formatMessage`; links keep the prefix (#2, #6) |
| 12 | Tests | Server reads mocked with `vi.mock`; browser data through same-origin BFF calls after `signUp` (matrix) |

## Decisions

No library, Next.js API, file convention or config flag is new. No ADR is needed. The next step is a
server helper and a pure view function, as `requireDashboard` and `insightView` already are, so each
state is tested without rendering.

## AC → test matrix

`an/` = `apps/web/src/features/analytics/`; `e2e/` = `apps/web/e2e/`.

| AC | Test level | Test file | Cases (incl. boundaries) |
| --- | --- | --- | --- |
| 1–5 | unit | `an/utils/require-next-step.spec.ts` (new) | each row of the spec's table; with time only `plan`, `goals`, `projects` or `null`; archived Goals count ("any Goal" `true` → `goals`); `first_goal` holds only Active Projects beside archived ones |
| 6 | unit | `an/utils/require-next-step.spec.ts` | `null` for each of the three failed reads; no further read after an eligible Goal or a failed first read; no "any Goal" read with time, with no Project, or with none Active |
| 1–5 | unit | `an/utils/next-step-view.spec.ts` (new) | five kinds in `en` and `uk`: title, text, label, address, `isCreate`, icon not asserted; one Project → name and `projectId`; several → number, no `projectId`; `uk` 2, 5, 21; a name holding `{count}` shown as written |
| 1 | component | update `an/components/dashboard-gate/index.spec.tsx`: "…shows the block and two disabled pills (AC-5)" | keep the Previous Week cases as they are (both locales, 1230 and 0 min). The Current Week cases leave this table: the `withoutTime` text and "no link" no longer hold (AC-1, AC-2) |
| 1 | component | `an/components/dashboard-gate/index.spec.tsx` | Create Weekly Plan, Go to Goals, Go to Projects, each: cards with the time, region with title, text and disabled pills, the step link then the Contributions link with their addresses, no other next step; `uk` once; asked with `hasTime` true |
| 2 | component | same | "0 min" card, then `h2`, Create Weekly Plan and Add Contribution (`?dialog=add`); no comparison region, no pills; asked with `hasTime` false |
| 3, 4, 5 | component | same | `first_project`, one Project, several, `goals`, `projects`: cards, `h2`, exactly one link in the block; no Create Weekly Plan, no Add Contribution; no other Project name |
| 6 | component | same | `null` with time: cards and block, the Contributions link only, no alert, no Load error; `null` at 0 min: Load error with Try again, no cards, no Empty Dashboard; no next-step read on the Previous Week without a plan, a week with a plan, a failed Dashboard read |
| 6 | component | update `an/components/dashboard-gate/index.spec.tsx`: "draws no Insights and reads no eligible Goal without a plan, %s week (AC-3, AC-5)" | Previous Week: no Insights region, no eligible Goals read, and `requireNextStep` not called. Current Week: only "no Insights region", the title says so: the gate now reads eligible Goals there, inside `requireNextStep` (AC-6) |
| 6 | unit, existing | `features/focus/utils/require-eligible-goals.spec.ts`, `features/goals/utils/require-all-projects.spec.ts`, `require-has-any-goal.spec.ts` | session redirect propagates (no change) |
| 1–5 | unit | update `apps/web/src/features/i18n/utils/app-shell-messages.spec.ts`: whole `dashboard` object | `en` and `uk` hold the spec's new keys (AC-1…5); `comparison.noPlan.withoutTime` gone (AC-2). Key parity and plural categories: existing `messages.spec.ts` |
| 1 | browser | `e2e/dashboard.browser-spec.ts` | with time: from pill Previous Week, Tab → Create Weekly Plan, Tab → Contributions link; Enter on each opens Weekly Focus on that week and `/contributions` |
| 2 | browser | same | 0 min: Tab → Create Weekly Plan, Tab → Add Contribution; Enter opens Contributions with the dialog |
| 4 | browser | same | one Project without a Goal: Tab → Create First Goal; Enter opens Create Goal with that Project chosen |
| 1, 2 | browser | update `e2e/no-horizontal-scroll.browser-spec.ts`: "Dashboard without a plan ${state} … (US-07-02-web AC-5)" | "with time" also waits for Create Weekly Plan and the Contributions link (AC-1, eligible Goal); "without time" waits for the `ready` Empty Dashboard `h2` instead of the comparison region (AC-2) |
| 1 | browser | `e2e/no-horizontal-scroll.browser-spec.ts` | 320 px, `en`/`uk`, with time and no eligible Goal: Go to Goals visible |
| 3–5 | browser | `e2e/no-horizontal-scroll.browser-spec.ts` | 320 px, `en`/`uk`, 0 min: `noProject`, `oneProject` with a Project name of 100 characters (`nameField`) and no space, `severalProjects`, `noActiveGoals`, `noActiveProjects` (`ready` is the update row above) |

In WebKit Tab takes Alt, as in the delivered keyboard checks. Not measured at 320 px: as spec → Tests.

## Checks

- `pnpm --filter @archipelago/web test:browser` (needs `pnpm db:up` and `pnpm dev`).
- `pnpm turbo run build --filter=@archipelago/web`.
