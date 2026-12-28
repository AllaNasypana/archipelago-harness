---
artifact_type: review
story: US-08-12-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-28T13:56:23Z
produced_by: story-reviewer
verdict: PASS
inputs:
  - { path: docs/stories/epic-08/US-08-12-web/story.md, version: 1 }
  - { path: docs/stories/epic-08/US-08-12-web/context.md, version: 1 }
  - { path: docs/stories/epic-08/US-08-12-web/spec.md, version: 1 }
  - { path: docs/stories/epic-08/US-08-12-web/plan.md, version: 1 }
  - { path: docs/stories/epic-08/US-08-12-web/tests.md, version: 1 }
  - { path: docs/stories/epic-08/US-08-12-web/implementation.md, version: 1 }
  - { path: docs/stories/epic-08/US-08-12-api/spec.md, version: 2 }
---

# US-08-12-web — Review

## Verdict

PASS — every check passes, every AC is covered by a passing test, and there is no blocking finding.

## Checks

| Command | Exit | Result |
| --- | --- | --- |
| `pnpm db:up` | 0 | PostgreSQL and Mailpit healthy |
| `pnpm --filter @archipelago/api prisma:generate` | 0 | generated |
| `pnpm --filter @archipelago/web prisma:generate` | 0 | generated |
| `pnpm format:check` | 0 | all files formatted |
| `pnpm turbo run lint typecheck test build` | 0 | 12 of 12 tasks, 11 from the Turborepo cache; web 816 files, 15096 tests; api 180 files, 4005 tests; 3 lint warnings, none in a file of the diff |
| `pnpm --filter @archipelago/web test:int` | 0 | 23 files, 383 tests |
| `caffeinate -d -u pnpm --filter @archipelago/web test:browser` | 0 | 537 passed in Chromium, Firefox and WebKit, the 18 of this story among them (they include the run of `plan.md` → Checks); app already running from this repository's `apps/web` |
| `node scripts/pattern-check.mjs ca213dc` and `--gate` | 0 | nothing found |

## AC coverage

| AC | Test | Passing |
| --- | --- | --- |
| AC-1 | `week-banner-gate/index.spec.tsx`: link in `en` / `uk` with the view's Monday, Comparison and History tabs; `theme.spec.ts`: two pairs on `info-soft`; `weekly-focus.browser-spec.ts`: keyboard path to the week page; `no-horizontal-scroll.browser-spec.ts`: 320 px | yes |
| AC-2 | `week-banner-gate/index.spec.tsx`: finalized with `reviewable: true`, not finalized with `reviewable: false`; `weekly-focus.browser-spec.ts`: Back after the finalization; `no-horizontal-scroll.browser-spec.ts`: finalized, and before the first week of use | yes |
| AC-3 | `get-week-planning-state.spec.ts`: `true` / `false` carried; missing, `null`, string → `unexpected`; the Load error by the existing specs that `spec.md` → Tests names | yes |

All six files of `tests.md` → Test file hashes match; no test repair was made or needed.

## Findings

| # | Severity | Part | File:line | Finding | Fix |
| --- | --- | --- | --- | --- | --- |
| F1 | non-blocking | Patterns | `week-banner-gate/index.tsx:22` | The link is about 20 px high; §9a asks for 24×24. The spec fixes this shared look (spec-review F1), and it stands alone on its line, which the spacing exception of WCAG 2.5.8 allows | Keep, or raise the height in the shared home in its own story |

## Promote

`P1` — `docs/architecture/module-map.md`, web features: replace the row `focus` with

| `focus` | Weekly Focus page `/weekly-focus` (US-06-19-web): `?week=<Monday>` (the current week without it) and `&tab=plan\|comparison\|history` in one Zod schema; `requireWeekView` (`React.cache`, `server-only`) reads `GET /weeks/today` and `GET /focus/planning-state` (`lib/api/get-week-planning-state.ts`) and corrects a refused `week` through `GET /weeks/of` (`redirect` replace, tab kept, D-06-06); badge, past-week banners (a past week that is `reviewable` and not finalized links to its Reflection page through `reflectionWeekHref` of `reflections`, on every tab; a finalized week or one before the first week of use has no link; the api's flag decides, US-08-12-web, D61, D-08-06), week control (Previous / Next from `previousWeekStart` / `nextWeekStart`, Next `aria-disabled` from the last plannable week, the `DatePicker` week calendar capped at `lastPlannableWeekEnd`, "Go to the current week"), the beyond-range block, tab links with section cards; focus returns to the control used after a week or tab change (`pending-week-focus`); the Plan tab reads `GET /focus/plans/{week}` in the gate (`requireWeeklyPlan`, `lib/api/get-weekly-plan.ts`; not on beyond, Comparison, History) and shows the Current version read-only (version badge and Needs Review beside the `h2`, confirmation time in the week's zone, rows in plan order with a Project archived / Archived / Completed badge, Needs Review reason lines under the table and highlighted causing rows from the api's `needsReviewReasons` / `causesNeedsReview` (the web derives no reason), Total, and Not allocated on `unallocated > 0` (US-06-20-web, BR-019, WF-AC-41)), or Empty with Create Weekly Plan on a plannable, non-finalized week, else "No confirmed plan"; Edit Plan only on such a week (US-06-03-web); on such a week with no plan the gate also reads every page of `GET /focus/eligible-goals` (`requireEligibleGoals`, `lib/api/list-eligible-goals.ts`; Load error on failure), and `WeeklyPlanCreate` swaps Empty for the reusable `PlanForm` (page-state draft, rows from the shared `Select`, at most 100, the lines under it naming no upper limit (US-06-26-web, D-06-37, D-06-38), Cancel stores nothing; props `week`, `eligibleGoals`, `onConfirmed`, `onPlanExists`, `onCancel`, no navigation inside, D-01-09); Confirm posts `{ version: 0, goals }` through `POST /api/focus/plans/[week]` (`withSameOrigin`, `lib/api/confirm-weekly-plan.ts`, `201` empty body), then `router.refresh()` in `useRefreshTransition` and the focus on the page title; `409 stale_write` → warning toast, then the same refresh; other failures keep the draft with an error toast (US-06-02-web); each Planned field checked while typing by `plannedAttentionSchema` (`errors.planned_attention_range`, `weeklyPlanVectors`), a live Total and one status line (`planAllocationOf`: no Goal → over 100% → refused Goals → missing value → Needs Review → full), Confirm `aria-disabled` while blocked; `409 project_archived` / `goal_archived` / `goal_completed` marks the refused rows from `fieldErrors` `goals.<i>.goalId` (adapter `withRefusedGoals`), focus on the first, `onGoalsRefused` → `router.refresh()` with the draft kept, no toast; `422 week_in_past` / `week_beyond_planning_range` and `409 week_finalized` → error toast naming the reason, draft kept (US-06-04-web); the plan form shows Expected Attention per row (a `hidden sm:table-cell` column, below `sm` a muted "Expected: N%" line under the Goal, a `Lightbulb` hint while rows exist) from `useExpectedAttention` (TanStack, key on the ordered Goal IDs, `staleTime`/`gcTime` 0, `loading` while fetching) through `GET /api/focus/expected-attention?goalId=…` (1 to 100 Goal IDs, no `withSameOrigin`, `no-store`, `lib/api/get-expected-attention.ts`, `bffErrorResponse` only); the web never computes it; a failure or an answer not in the asked order shows "—", no toast, no redirect, Confirm unaffected (US-06-05-web); the plan form reorders rows by a `grip` handle per row (`usePlanReorder`, `planReorderStep`; `@dnd-kit/core` + `sortable` for pointer and touch only, its announcer silenced and portalled to `body`). Keyboard pick-up, arrows, drop and Esc are shown in one `role="status"` line under the table. Only a changing drop reorders `rows`, so the Expected key and the Confirm body follow (US-06-06-web); on a plannable, non-finalized week with a plan the gate also reads the eligible Goals and renders `WeeklyPlanEdit` keyed by week (Load error while closed when that read fails). Edit Plan swaps the read view for the same `PlanForm` in edit mode (`edit` prop: rows from the opened version, unchanged / order-only / substantive, retained inactive Goals with a warning). Save sends `PUT /api/focus/plans/[week]` (`withSameOrigin`, `lib/api/save-weekly-plan.ts`, empty `200`) with the opened `version`, then `router.refresh()`, closes and focuses the page title; `409 stale_write` locks the draft under the conflict `Banner` judged against the opened version (US-06-07-web); `PlanForm` (Create and Edit) arms the shared leave guard while its draft differs from what it opened with (Create: any row; Edit: `planChangeOf` not `unchanged`), lets it go (`leave()`) before Cancel, Reload Current Plan and a stored save, keeps it through a pending save, refusals and the conflict; Discard closes the form through `onDiscard`; the owner hooks call `remarkSentinel()` when a page re-read ends (US-06-08-web, D-02-23, D-02-24, D-02-25); on a Create week the gate also reads `GET /focus/plans/{week}/carry-forward` (`requireCarryForward`, `lib/api/get-carry-forward.ts`, `server-only`) and the source week's range through `GET /weeks/of`, and hands the outcome to `WeeklyPlanCreate` (`null` = failed); the block owns the carry Load error, keeps the latest successful read and redraws an untouched page-opened carried draft from a differing read (`rereadCarry`, `carriedEqual`), while an edited, saving or click-opened form holds the page re-read; a carried plan opens `PlanForm` with `opening` (rows from `carriedRowsOf`, inactive Goals refused, leave guard against the opening) under an info `Banner` naming week and version; Start from Empty Plan and Cancel → Empty with Carry Forward Last Plan; an Activity return reopens the carried draft of the latest read; nothing stored before Confirm (US-06-09-web, BR-021, D-06-19, D-06-32); the History tab reads `GET /focus/plans/{week}/versions` in the gate (`requirePlanHistory`, `lib/api/list-weekly-plan-versions.ts`, `server-only`; only on History, Load error on failure, session codes redirect): every version newest first, not paged, with Version N, the Original / Current badges, the confirmation time formatted on the server in the week's zone, Goals, Total and the api's `needsReview`, and "N versions" beside the `h2`; View/Hide (`useVersionSnapshot`, one open at a time, page state only, focus on the snapshot `h3`) shows the server-rendered read-only `PlanTable` with the item's own reasons and causes (US-06-20-web); without versions a no-plan block (Go to Plan on a current, future or beyond week; none on a past or finalized week) (US-06-10-web, D-06-20, D-06-11); the Comparison tab reads `GET /analytics/weeks/{week}/attention` in the gate (`requireWeekAttention`, `lib/api/get-week-attention.ts`, `server-only`; only on Comparison, Load error on failure, session codes redirect) and renders both versions on the server; `WeekComparison` switches Current / Original by toggle pills (page state, reset per week, none when the versions are equal); one table per version: each Focus Goal's stored Planned and the api's unrounded Actual through `formatShare` with its time, the Unplanned Attention row always present with the outside Goals, a Total of the stored Planned sum and "100.0%" with the rounding Tooltip (`RoundingInfo`, `useTapTooltip`: hover, focus, tap); No Actual Data at 0 tracked minutes (Go to Contributions on the current week only); without a plan the no-plan block shared with History (`NoPlanBlock`); the web computes no share (US-06-11-web, BR-024, BR-025, BR-026, D-06-23); later Weekly Focus parts | delivered | EPIC-06, EPIC-08 |

No pattern to promote.

## For the human

- Look at `week-banner-gate/index.tsx`: the whole behaviour is one condition, `reviewable` and not
  `finalized`; the web computes no week and makes no new request.
- Accepted by the spec, no action: a week before the first week of use keeps the text "not finalized
  yet" without a link (C1); Back pressed before the server answered a finalization may show the old
  banner until the next read.
- F1: keep the link height or plan a shared change.
- No deferred manual check. Real Safari is covered by US-08-01-ops.
