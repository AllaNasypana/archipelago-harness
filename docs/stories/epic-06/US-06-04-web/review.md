---
artifact_type: review
story: US-06-04-web
layer: web
version: 2
status: APPROVED
updated_at: 2026-12-16T17:55:27Z
produced_by: story-reviewer
verdict: PASS
inputs:
  - { path: docs/stories/epic-06/US-06-04-web/story.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-04-web/context.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-04-web/spec.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-04-web/plan.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-04-web/tests.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-04-web/implementation.md, version: 3 }
  - { path: docs/stories/epic-06/US-06-04-api/spec.md, version: 2 }
---

# US-06-04-web — Review

Paths under `apps/web/src/`; `focus/` = `features/focus/`, `gate/` = `features/focus/components/week-tab-gate/`.

## Verdict

PASS. Every check passes, every AC has a passing test, behavior matches the spec, and F1–F4 of v1 are resolved; one non-blocking note (F6).

## Checks

| Command | Exit | Result |
| --- | --- | --- |
| `pnpm db:up` | 0 | postgres, mailpit healthy |
| `pnpm --filter @archipelago/api prisma:generate` | 0 | generated |
| `pnpm --filter @archipelago/web prisma:generate` | 0 | generated |
| `pnpm format:check` | 0 | all files formatted |
| `pnpm turbo run lint typecheck test build` | 0 | 12/12 tasks; web 649 files / 11848 tests, api 158 / 3599 passed; web lint 0 errors, 3 warnings, all in files the story did not touch (`priority-field`, `edit-goal.spec`, `edit-project.spec`) |
| `pnpm --filter @archipelago/web test:int` | 0 | 22 files / 379 tests passed |
| `node scripts/pattern-check.mjs 4911d3c` | 1 | 1 §9 line, `gate/plan-form-row.tsx:40`: covered by the §9 `.hint-line` bullet, which prescribes that icon set |
| `node scripts/pattern-check.mjs --gate` | 0 | 0 lines (comment width, lint) |
| Test hashes vs `tests.md` | — | all 10 match; no test repairs |

## AC coverage

| AC | Test | Passing |
| --- | --- | --- |
| AC-1 | `planned-attention-schema.spec.ts` (all `plannedAttention` vectors), `plan-allocation.spec.ts` `fieldStateOf`, `plan-form.spec.tsx` message / `aria-invalid` / described / empty none / clears / `uk` | yes |
| AC-2 | `plan-allocation.spec.ts` (`total`, `goals` vectors, order, valid-only sum), `plan-form.spec.tsx` Total `status`, six lines, refused plural en/uk | yes |
| AC-3 | `plan-allocation.spec.ts` `isBlocked`, `use-plan-form.spec.tsx` blocked submit, `plan-form.spec.tsx` `aria-disabled`, click / Enter / Space / Ctrl / Cmd+Enter send nothing, toast left | yes |
| AC-4 | `goal-refusals-of.spec.ts`, `confirm-weekly-plan.spec.ts`, `route.spec.ts`, `route.int-spec.ts`, `post-confirm-plan.spec.ts`, `use-plan-form.spec.tsx`, `plan-form.spec.tsx` (badge, warning, count, focus, no toast, blocked until removed), `weekly-plan-create.spec.tsx` (one refresh, draft kept) | yes |
| AC-5 | adapter / route / int / request specs (3 week codes), `plan-form.spec.tsx` toast per code en/uk, draft kept, Confirm and Cancel usable | yes |
| AC-6 | `plan-form.spec.tsx` Enter → next, last → Select or `aria-disabled` Confirm, Ctrl+Enter submits | yes |

## Findings

Previous round: F1 resolved (one warning branch; `PlanNoticeLine` + `.notice-line-icon`, tone by `cn()`), F2 resolved (`cn()`, `isOver` from `allocation.status.kind`), F3 resolved (`GOAL_REFUSAL_STATE` in `focus/constants.ts`, `Object.hasOwn`), F4 resolved (`MIN_` / `MAX_PLANNED_ATTENTION` used by schema, allocation, status line).

| # | Severity | Part | File:line | Finding | Fix |
| --- | --- | --- | --- | --- | --- |
| F5 | note | Contract | `lib/api/confirm-weekly-plan.ts:11-12` | `GOAL_REFUSALS` and `GOAL_KEY` repeat the feature's codes and key pattern | None: `lib` cannot import a feature and `lib/api` is server-only (§8), so the copy is the boundary |
| F6 | note | Readability | `focus/requests/post-confirm-plan.ts:28-30`, `focus/utils/goal-refusals-of.ts:5` | "is a Goal refusal code" (`typeof … === 'string' && Object.hasOwn(GOAL_REFUSAL_STATE, …)`) is written twice, once inline beside the `isWeekRefusal` guard | Optional: one exported guard beside `stateOf`; the two sites test different values (top-level `code`, field code), so it is a preference, not a loop |

Security, boundaries, BFF and framework hold: the adapter is the one mapping place (§7), it answers `{ code, fieldErrors? }` only and keeps a `goals.<i>.goalId` field only when it is under the sent count and holds Goal codes. Nothing is logged, the route is unchanged (`withSameOrigin`), and there is no new Next.js API (`router.refresh()` through `useRefreshTransition`; the cited `use-router.md` exists). The new `PlanNoticeLine` is a flat part with one importer folder (§8); `.notice-line-icon` is a token-only class (§9).

## Promote

`P1` — `apps/web/docs/patterns/09-styles.md`, the `.notice-line` bullet (US-04-13-web): append "Its leading icon uses `.notice-line-icon` (`components.css`: `mt-0.5 size-4 shrink-0`) plus the tone color (`text-warning`, `text-info`). (US-06-04-web)" No new index entry.

`P2` — module map, `docs/architecture/module-map.md` line 70 (web `focus` row), replaced by:

| `focus` | Weekly Focus page `/weekly-focus` (US-06-19-web): `?week=<Monday>` (the current week without it) and `&tab=plan\|comparison\|history` in one Zod schema; `requireWeekView` (`React.cache`, `server-only`) reads `GET /weeks/today` and `GET /focus/planning-state` (`lib/api/get-week-planning-state.ts`) and corrects a refused `week` through `GET /weeks/of` (`redirect` replace, tab kept, D-06-06); badge, past-week banners, week control (Previous / Next from `previousWeekStart` / `nextWeekStart`, Next `aria-disabled` from the last plannable week, the `DatePicker` week calendar capped at `lastPlannableWeekEnd`, "Go to the current week"), the beyond-range block, tab links with section cards; focus returns to the control used after a week or tab change (`pending-week-focus`); the Plan tab reads `GET /focus/plans/{week}` in the gate (`requireWeeklyPlan`, `lib/api/get-weekly-plan.ts`; not on beyond, Comparison, History) and shows the Current version read-only (version badge and Needs Review beside the `h2`, confirmation time in the week's zone, rows in plan order with a Project archived / Archived / Completed badge and one warning line, Total and Not allocated from the response), or Empty with Create Weekly Plan on a plannable, non-finalized week, else "No confirmed plan"; Edit Plan only on such a week (US-06-03-web); on such a week with no plan the gate also reads every page of `GET /focus/eligible-goals` (`requireEligibleGoals`, `lib/api/list-eligible-goals.ts`; Load error on failure), and `WeeklyPlanCreate` swaps Empty for the reusable `PlanForm` (page-state draft, rows from the shared `Select`, at most 5, Cancel stores nothing; props `week`, `eligibleGoals`, `onConfirmed`, `onPlanExists`, `onCancel`, no navigation inside, D-01-09); Confirm posts `{ version: 0, goals }` through `POST /api/focus/plans/[week]` (`withSameOrigin`, `lib/api/confirm-weekly-plan.ts`, `201` empty body), then `router.refresh()` in `useRefreshTransition` and the focus on the page title; `409 stale_write` → warning toast, then the same refresh; other failures keep the draft with an error toast (US-06-02-web); each Planned field checked while typing by `plannedAttentionSchema` (`errors.planned_attention_range`, `weeklyPlanVectors`), a live Total and one status line (`planAllocationOf`: no Goal → over 100% → refused Goals → missing value → Needs Review → full), Confirm `aria-disabled` while blocked; `409 project_archived` / `goal_archived` / `goal_completed` marks the refused rows from `fieldErrors` `goals.<i>.goalId` (adapter `withRefusedGoals`), focus on the first, `onGoalsRefused` → `router.refresh()` with the draft kept, no toast; `422 week_in_past` / `week_beyond_planning_range` and `409 week_finalized` → error toast naming the reason, draft kept (US-06-04-web); later Weekly Focus parts | delivered | EPIC-06 |

## For the human

- Deferred to the epic's verification pass: 2 check(s), `tests.md` → Deferred manual checks.
- Git writes by earlier stages: TEST_FIRST and IMPLEMENTATION (round 2) each ran `git rm --cached`, so the deletions of `focus/utils/to-planned-attention.ts` and its spec are staged. The working tree is as intended; the index is left for the orchestrator.
- `PlanRow.refusal` survives an edit of the value; a refused row leaves only by Remove (spec AC-4).
- Inline props types (`{ status: PlanStatus }`, `{ total; isOver }`) follow `GoalStateBadge` and `EditPlanButton` in the same folder. They are not `<Component>Props`; that is a naming preference, not a finding.
- `DayTotalWarning` (`contributions`) and `weekly-plan-view.tsx` still spell the notice icon set inline; after P1 a later story touching them can move to `.notice-line-icon`.
