---
artifact_type: review
story: US-06-05-web
layer: web
version: 2
status: APPROVED
updated_at: 2026-12-16T18:39:20Z
produced_by: story-reviewer
inputs:
  - { path: docs/stories/epic-06/US-06-05-web/story.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-05-web/context.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-05-web/spec.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-05-web/plan.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-05-web/tests.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-05-web/implementation.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-05-api/spec.md, version: 2 }
verdict: PASS
---

# US-06-05-web — Review

## Verdict

PASS: every check passes, every AC has a passing test, the behaviour matches the spec, and
F1 and F2 of v1 are resolved; no blocking finding is left.

## Previous findings

| # | Status | Evidence |
| --- | --- | --- |
| F1 | resolved | `plan-form-row.tsx:61` composes `` `${CELL} hidden text-muted-foreground numeric sm:table-cell` `` |
| F2 | resolved | `expected-unavailable.tsx` (`ExpectedUnavailable({ visible })`) used once in the line (l.44) and once in the cell (l.66); inline prop type matches `edit-plan-button.tsx` |

## Checks

| Command | Exit | Result |
| --- | --- | --- |
| `pnpm db:up` | 0 | postgres, mailpit healthy |
| `pnpm --filter @archipelago/api prisma:generate` | 0 | generated |
| `pnpm --filter @archipelago/web prisma:generate` | 0 | generated |
| `pnpm format:check` | 0 | all files match |
| `pnpm turbo run lint typecheck test build` | 0 | 12/12 tasks (11 replayed from cache); web 654 files / 11963 tests passed, api 158 / 3599 passed; lint 0 errors, 3 warnings, all outside the diff (`priority-field/index.tsx`, `edit-goal.spec.tsx`, `edit-project.spec.tsx`) |
| `pnpm --filter @archipelago/web test:int` | 0 | 22 files / 379 tests passed |
| `node scripts/pattern-check.mjs 20eb241` | 0 | 0 lines (§8, §9, comment width, lint) |
| `node scripts/pattern-check.mjs --gate` (plan → Checks) | 0 | 0 lines |
| plan → Checks: `server-only.spec.ts`, `server-entries.spec.ts`, `features/i18n` | 0 | covered by the full web test run above |

Test hashes: all 8 files in `tests.md` match (re-checked on v2). No test repairs were recorded, and none were found.
The 3 existing specs (`plan-form`, `weekly-plan-create`, `use-plan-form`) add only the
`vi.mock` of the request, and no line was removed except one widened import.

## AC coverage

| AC | Test | Passing |
| --- | --- | --- |
| AC-1 values from api, ordered read, none at 0 rows | `use-expected-attention.spec.tsx` (no Goal, values); `plan-form.spec.tsx` (header order, cell + line per row en/uk, invalid row); `requests/get-expected-attention.spec.ts` (URL order) | yes |
| AC-2 re-read on add/remove/reorder, no old or cached number, mismatch = failed, typing and refusal do not read | `use-expected-attention.spec.tsx` (reorder, remove/add, cached key, evicted key, refetch); `requests/…spec.ts` (reordered, missing, extra); `use-plan-form.spec.tsx` (typing, refusal) | yes |
| AC-3 never fills Planned or the body | `plan-form.spec.tsx` (typed and empty fields kept, no copy button, confirm body without Expected); `use-plan-form.spec.tsx` | yes |
| AC-4 loading "—", accessible text, `aria-busy` | `plan-form.spec.tsx` loading (en, uk); hook loading cases | yes |
| AC-5 failure "—", no toast/Retry/redirect, Confirm unaffected | `plan-form.spec.tsx` (failed, Confirm posts after a failure and while the read is pending); hook failed and throw; request 400/401/403/404/500/network | yes |
| AC-6 hint with rows only, no live region | `plan-form.spec.tsx` (hint while loading, with values, after failure, absent with no row; no Expected text in `aria-live`, `status` or `alert`) | yes |
| AC-7 BFF `GET` | `route.spec.ts` (order, other keys, 0/6 → 400 with no fetch, no-store, session codes passed through without `endSession` or a cookie, throw → 500); `lib/api/get-expected-attention.spec.ts`; `parse-expected-attention-query.spec.ts` | yes |

## Findings

| # | Severity | Part | File:line | Finding | Fix |
| --- | --- | --- | --- | --- | --- |
| F3 | non-blocking | Readability | `lib/api/get-expected-attention.ts:13`, `requests/get-expected-attention.ts:5` | Two near-identical `toItems` shape checks, one on each side of the BFF boundary. | Keep them: this matches the day-total precedent (`get-contribution-total` in both places). A shared `lib/utils` helper is a choice for the owner. |

Boundaries, security and contract checked:
- The adapter is `server-only`, gets its token only from `getLiveAccessToken`, and sends `Bearer`, `no-store` and a timeout. It has no `X-Client-Ip` and logs nothing.
- `ExpectedUnavailable` is UI only (§8) and adds no class set (§9).
- The route has no `withSameOrigin` (a read, §11). It answers with `bffErrorResponse` only, never `endSession` or a cookie (§7). The browser never sees a token.
- The query and errors match the dependency spec: repeated `goalId`, 400 `fieldErrors.goalId`, `401 session_*`, `403 forbidden`, `404 goal_not_found`.
- No `useMemo`/`useCallback` was added (§1). Strings exist in `en` and `uk`, and numbers go through `formatPercent` (§10, ADR-020).
- The Route Handler follows `apps/web/node_modules/next/dist/docs/01-app/03-api-reference/03-file-conventions/route.md` (`request.nextUrl.searchParams`), and that doc exists.
- No file is outside `apps/web`.

## Promote

- **P1** — `apps/web/docs/patterns/07-bff-errors.md`, the bullet "A BFF `GET` read (a TanStack list page)…". Replace the sentence
  `Exception: a background hint read inside an open form dialog (the day's total of Add and Edit Contribution) never redirects. (D-04-28, US-04-10-web)`
  with
  `Exception: a background hint read inside an open form, in a dialog or on a page (the day's total of Add and Edit Contribution, the Expected Attention of the plan form), never redirects; every failure is no answer. (D-04-28, US-04-10-web, US-06-05-web)`
  The index needs no new entry.
- **P2** — `docs/architecture/module-map.md`, web-feature row `focus` (line 70). The full replacement row (status `delivered`):

| `focus` | Weekly Focus page `/weekly-focus` (US-06-19-web): `?week=<Monday>` (the current week without it) and `&tab=plan\|comparison\|history` in one Zod schema; `requireWeekView` (`React.cache`, `server-only`) reads `GET /weeks/today` and `GET /focus/planning-state` (`lib/api/get-week-planning-state.ts`) and corrects a refused `week` through `GET /weeks/of` (`redirect` replace, tab kept, D-06-06); badge, past-week banners, week control (Previous / Next from `previousWeekStart` / `nextWeekStart`, Next `aria-disabled` from the last plannable week, the `DatePicker` week calendar capped at `lastPlannableWeekEnd`, "Go to the current week"), the beyond-range block, tab links with section cards; focus returns to the control used after a week or tab change (`pending-week-focus`); the Plan tab reads `GET /focus/plans/{week}` in the gate (`requireWeeklyPlan`, `lib/api/get-weekly-plan.ts`; not on beyond, Comparison, History) and shows the Current version read-only (version badge and Needs Review beside the `h2`, confirmation time in the week's zone, rows in plan order with a Project archived / Archived / Completed badge and one warning line, Total and Not allocated from the response), or Empty with Create Weekly Plan on a plannable, non-finalized week, else "No confirmed plan"; Edit Plan only on such a week (US-06-03-web); on such a week with no plan the gate also reads every page of `GET /focus/eligible-goals` (`requireEligibleGoals`, `lib/api/list-eligible-goals.ts`; Load error on failure), and `WeeklyPlanCreate` swaps Empty for the reusable `PlanForm` (page-state draft, rows from the shared `Select`, at most 5, Cancel stores nothing; props `week`, `eligibleGoals`, `onConfirmed`, `onPlanExists`, `onCancel`, no navigation inside, D-01-09); Confirm posts `{ version: 0, goals }` through `POST /api/focus/plans/[week]` (`withSameOrigin`, `lib/api/confirm-weekly-plan.ts`, `201` empty body), then `router.refresh()` in `useRefreshTransition` and the focus on the page title; `409 stale_write` → warning toast, then the same refresh; other failures keep the draft with an error toast (US-06-02-web); each Planned field checked while typing by `plannedAttentionSchema` (`errors.planned_attention_range`, `weeklyPlanVectors`), a live Total and one status line (`planAllocationOf`: no Goal → over 100% → refused Goals → missing value → Needs Review → full), Confirm `aria-disabled` while blocked; `409 project_archived` / `goal_archived` / `goal_completed` marks the refused rows from `fieldErrors` `goals.<i>.goalId` (adapter `withRefusedGoals`), focus on the first, `onGoalsRefused` → `router.refresh()` with the draft kept, no toast; `422 week_in_past` / `week_beyond_planning_range` and `409 week_finalized` → error toast naming the reason, draft kept (US-06-04-web); the plan form shows Expected Attention per row (a `hidden sm:table-cell` column, below `sm` a muted "Expected: N%" line under the Goal, a `Lightbulb` hint while rows exist) from `useExpectedAttention` (TanStack, key on the ordered Goal IDs, `staleTime`/`gcTime` 0, `loading` while fetching) through `GET /api/focus/expected-attention?goalId=…` (no `withSameOrigin`, `no-store`, `lib/api/get-expected-attention.ts`, `bffErrorResponse` only); the web never computes it; a failure or an answer not in the asked order shows "—", no toast, no redirect, Confirm unaffected (US-06-05-web); later Weekly Focus parts | delivered | EPIC-06 |

## For the human

- Deferred to the epic's verification pass: 1 check(s), `tests.md` → Deferred manual checks.
- Spec open points left to the owner, built as written: the mockup's `pt-5` alignment of the Expected number versus the row padding (spec F3), and the loading state reusing "Expected: not available" (spec F4).
- In the diff, look at `use-expected-attention.ts`. Every cell shows `loading` while `isFetching`, so a reconnect refetch briefly shows "—" (spec Open points).
- F3 above is a design choice and does not block.
