---
artifact_type: implementation_plan
story: US-06-02-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-16T16:40:00Z
produced_by: implementation-planner
inputs:
  - { path: docs/stories/epic-06/US-06-02-web/story.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-02-web/context.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-02-web/spec.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-02-web/spec-review.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-02-api/spec.md, version: 2 }
---

# US-06-02-web — Plan

Paths are under `apps/web/src/`; `focus/` is `features/focus/`, `gate/` is
`features/focus/components/week-tab-gate/`. Strings, fields and behavior are in `spec.md`; this plan
only places them.

## Approach

The gate (a Server Component) reads the eligible Goals when the week has no plan and `canPlan`
holds, and hands them to one client component, `WeeklyPlanCreate`, that switches Empty ↔ form. The
form (`PlanForm`) keeps its rows in `useState`, posts through a new same-origin BFF route
(`POST /api/focus/plans/[week]`) to a new `lib/api` function, and on `201` or `409 stale_write` the
page hook runs `router.refresh()` in a transition, so the gate re-renders the confirmed view. No
TanStack query, no react-hook-form and no Zod form schema: the story has no client check (C2); only
the BFF body is parsed with Zod. The form takes callbacks and neither navigates nor refreshes, so
onboarding can reuse it (D-01-09). The BFF and `lib/api` follow `goals/[id]/progress` and
`get-weekly-plan`; the hooks follow `use-update-progress-form` and `use-edit-goal-form`.

## Changes

Order: types → constants → utils → schemas → lib/api → requests → hooks → components → BFF.

| # | File (create / modify) | What and why | AC |
|---|---|---|---|
| 1 | `focus/types.ts` (modify) | Add `PlanRow = { goalId; name; projectName; plannedAttention: string }`, `ConfirmPlanOutcome` (`confirmed \| plan_exists \| session_ended \| failed`), `EligibleGoal` re-exported from `lib/api/list-eligible-goals`, `PlanFormProps` (spec → Components) | 1–6 |
| 2 | `focus/constants.ts` (modify) | `MAX_PLAN_GOALS = 5` with a comment that the api stays authoritative | 2 |
| 3 | `focus/utils/to-planned-attention.ts` (create) | `toPlannedAttention(text: string): number \| string`: trimmed digits-only → `Number`, else as typed | 3 |
| 4 | `focus/schemas/confirm-plan-body-schema.ts` (create) | Zod: `version` integer, `goals` of `{ goalId: string, plannedAttention: number \| string }`; unknown keys stripped | 3 |
| 5 | `focus/utils/parse-confirm-plan-body.ts` (create) | `parseConfirmPlanBody(json: unknown)`: `{ ok: true, data } \| { ok: false, error: BffError }` (`validation_failed`), as `parse-update-goal-progress-body.ts` | 3 |
| 6 | `focus/server.ts` (create) | Re-exports `parseConfirmPlanBody` (pattern 08: the route handler's import path) | 3 |
| 7 | `lib/api/get-weekly-plan.ts` (modify) | Export `toRead` only; no other change | 3 |
| 8 | `lib/api/list-eligible-goals.ts` (create) | `listEligibleGoals(): Promise<Result<EligibleGoal[]>>`; `server-only`; follows `nextCursor` like `listProjects` (repeated cursor → `unexpectedFailure`); path `satisfies ListEligibleGoalsData['url']`; expected `401 session_*`; maps `{ goalId, name, projectName }` | 7 |
| 9 | `lib/api/confirm-weekly-plan.ts` (create) | `confirmWeeklyPlan(week: string, body: { version: number; goals: { goalId: string; plannedAttention: number \| string }[] }): Promise<Result<WeeklyPlanRead>>`; body typed `satisfies ConfirmWeeklyPlanRequestDto`; `encodeURIComponent(week)`; `201` through `toRead`, `plan: null` or unreadable → `unexpectedFailure`; expected `401 session_*`, `409 stale_write`, `fields: []` | 3–5 |
| 10 | `focus/utils/require-eligible-goals.ts` (create) | `requireEligibleGoals(locale: Locale): Promise<EligibleGoal[] \| null>`; `server-only`; same shape as `require-weekly-plan.ts` | 7 |
| 11 | `focus/requests/post-confirm-plan.ts` (create) | `postConfirmPlan(week, body, redirectIfEnded): Promise<ConfirmPlanOutcome>`: `201` → `confirmed`; `409` + `code: 'stale_write'` → `plan_exists`; `401` with `redirectIfEnded(json)` → `session_ended`; else/throw → `failed`; body is `JSON.stringify`, `Content-Type` JSON | 3–5 |
| 12 | `focus/hooks/use-plan-form.ts` (create) | `usePlanForm(props: PlanFormProps)`: rows state, `add(goalId)` / `remove(goalId)` with focus moves (refs per row field, Add trigger), `options` (eligible minus rows, `"Goal — Project"`), `isAtMax`, `isSaving`, `onSubmit`, `handleCancel`; `useMutation` → `postConfirmPlan` behind a `useRef` lock held until unmount after `confirmed` / `plan_exists`, released on `failed`; `useErrorToast` for AC-4, `showErrorToast` for AC-5; `useSessionEndedRedirect`; Cancel guarded by `isSaving` | 1–5 |
| 13 | `focus/hooks/use-weekly-plan-create.ts` (create) | `useWeeklyPlanCreate()`: `isOpen`, `open()`, `cancel()` (focus Create), `handleStored()` (`stored` ref, `startRefresh(() => router.refresh())` from `useRefreshTransition`), `useRereadHold(isOpen)`; a `useLayoutEffect` cleanup guarded by the ref calls `focusPageTitle()` when the gate swaps the plan in | 3, 5, 6 |
| 14 | `gate/plan-form-row.tsx` (create) | `PlanFormRow` (`<tr>`): Goal `th scope="row"` with Project as `data-table-meta`, `Input` (`aria-label` = `plannedFor`, `inputMode="numeric"`, `w-20`) + `aria-hidden` `%`, `ghost` `icon` Remove button; cell padding `px-2 sm:px-4` (spec-review F8a); props `{ row; onChange; onRemove; fieldRef }` | 1 |
| 15 | `gate/plan-form.tsx` (create, `'use client'`) | `PlanForm(props: PlanFormProps)`: `<form noValidate onKeyDown={handleFormEnterKeyDown}>`; rows table in `card data-table-card`, Add a goal (`Label` + `Select`, `value=""`) or hint (`hint-line`, `Info`), `.form-actions` Cancel (`outline`, `keepFocus`, `aria-disabled` while saving) + Confirm (`Check`, `isLoading`, `keepFocus`); one hook call; no surface | 1–5 |
| 16 | `gate/weekly-plan-create.tsx` (create, `'use client'`) | `WeeklyPlanCreate({ title, week, eligibleGoals })`: `WeekTabHeading` (Draft `badge badge-neutral` while open) then Empty `StateBlock` + Create (moved from `weekly-plan-empty`) or `PlanForm` with `onConfirmed` / `onPlanExists` = `handleStored`, `onCancel` = `cancel`; one hook call | 1, 3, 5, 6 |
| 17 | `gate/weekly-plan-empty.tsx` (modify) | Drop `canPlan` and the Create branch; keep the read-only "No confirmed plan" block; stays a Server Component | 6 |
| 18 | `gate/index.tsx` (modify) | When `read && !read.plan && canPlan`: `requireEligibleGoals(locale)`; `null` → heading + `<WeekLoadError />`; else `<WeeklyPlanCreate title={text.sections[tab]} week={view.weekStart} eligibleGoals />` in place of the gate's own heading and Empty; other branches unchanged. No read on a plan, `!canPlan`, beyond, or other tabs | 7 |
| 19 | `app/api/focus/plans/[week]/route.ts` (create) | `POST = withSameOrigin(...)` with `RouteContext`: parse body (`400 validation_failed`, no api call), `confirmWeeklyPlan(week, data)`, `ok` → `new Response(null, { status: 201 })`, else `sessionFailureResponse(result)`; catch → `bffErrorResponse(unexpectedFailure)` | 3–5 |
| 20 | `features/i18n/messages/en.json`, `uk.json` (modify) | Add `focus.plan.form.*` (spec → Strings) in both files, same key order; `{count}` uses `formatInteger` in the component | 1–5 |

Generated files: none (the api client already has
`ConfirmWeeklyPlanData`, `ListEligibleGoalsData`; no regenerate).

## Impact

- `WeekTabGate` now calls `requireEligibleGoals` on the Empty (plannable) branch; its tests mock
  that util (new setup) and the Create case renders the client component (see `update` rows).
- `WeeklyPlanEmpty` loses `canPlan`; its Create test moves to `weekly-plan-create.spec.tsx`.
- `get-weekly-plan.ts` gains an export; its behavior and tests do not change.
- `useRereadHold` / `useRefreshTransition` are reused unchanged; a page re-read waits while the
  form is open or its refresh is pending (AC-6). If the form's own refresh fails after a `201`
  (spec-review F9), nothing releases Saving; recovery is the D-05-18 re-read, which the hold lets
  through once the transition ends. A hook test pins that the hold does not block the form's own
  `router.refresh()`.
- `features/server-entries.spec.ts` and `features/i18n/utils/messages.spec.ts` must still pass:
  `focus/server.ts` is a new server entry; the en/uk key sets must match.

## Patterns

| § | Topic | How the plan follows it (Changes #) |
|---|---|---|
| 1 | React Compiler | No `useMemo` / `useCallback`; `options` and `isAtMax` are derived in render: #12 |
| 6 | Suspense | The eligible read sits in the gate inside its existing `<Suspense>`; failure is `WeekLoadError`, session end redirects through `redirectIfSessionEnded`: #10, #18 |
| 7 | BFF errors | Mapped once in `lib/api`; the client maps by `code` only; any other api failure is `500 unexpected`; `showErrorToast` directly for AC-5 because the refresh unmounts the form: #9, #11, #12, #19 |
| 8 | File roles | One role per file: request in `requests/`, helpers in `utils/`, hooks without JSX, components with one hook call, `server.ts` entry for the route, flat in `week-tab-gate/` (single importer): #3–6, #11–19 |
| 9 | Styles | Reuse `card data-table-card`, `data-table`, `data-table-meta`, `data-table-skeleton-row`, `form-actions`, `hint-line`, `badge badge-neutral`; no new class set (a second use moves to `components.css`): #14–16 |
| 9a | Interactive elements | `Button` variants, `keepFocus` + `aria-disabled` while saving, icon button with accessible name, focus moves per action, `focusPageTitle` after the swap: #12–16 |
| 10 | Localization | All strings from `focus.plan.form.*` in en and uk; `formatInteger`; no literal text: #15, #16, #20 |
| 10a | Form primitives | `Label` + `Select` (search above 8 options) and `Input`; the Planned field is a bare `Input` named by `aria-label`, as the Update Progress field: #14, #15 |
| 11 | BFF session | The mutating handler is `withSameOrigin`; `sessionFailureResponse` on `session_*`; body rebuilt from parsed keys: #19 |
| 12 | Tests | `server-only` and `next/navigation` mocked; Select spec setup (`pointerEventsCheck: 0`, `hidden: true`, listbox-scoped options, `I18nProvider` above 8 options); `route.int-spec.ts` stubs `fetch` |
| 13 | Browser navigation | `router.refresh()` in a transition for the re-read; `session_*` goes through `useSessionEndedRedirect`; no `window.location` here: #12, #13 |

## Migration

None. No Prisma change (`bff` schema untouched); the plan is held by the api.

## Decisions

- **No library added.** `useMutation` (TanStack) for the confirm; no react-hook-form (C2).
- **Re-read by `router.refresh()`** in `useRefreshTransition`, not a TanStack invalidation: the
  gate is a Server Component (ADR-019 Server gate). Guides:
  `apps/web/node_modules/next/dist/docs/01-app/03-api-reference/04-functions/use-router.md`,
  `01-app/02-guides/preserving-ui-state.md` (client state of the form survives the refresh).
- **Route handler** `app/api/focus/plans/[week]/route.ts` with an awaited `params` `RouteContext`:
  `01-app/03-api-reference/03-file-conventions/route.md`.
- **`201` with an empty body**: the page re-reads (D-06-25), so no plan JSON crosses to the
  browser (spec → BFF and data).
- **Narrow-screen table (spec-review F8, option a).** Three columns kept (README Foundations →
  Tables); cells use `px-2 sm:px-4` below `sm` so the Goal column stays readable at 320 px
  (real-browser check deferred to US-06-16-ops). The README "row stacks" line stays an owner point.
- **Focus after Add.** The row field is focused in an effect on the new row (after the Select's
  close auto-focus), keyed by the added `goalId` held in a ref; the same ref pattern serves Remove.

## AC → test matrix

Paths under `apps/web/src/`. New files unless marked `update`.

| AC | Test level | Test file | Cases |
|---|---|---|---|
| 1 | component | `features/focus/components/week-tab-gate/weekly-plan-create.spec.tsx` | Create opens form, Draft badge shown, focus on Add a goal; zero eligible → hint and focus on Cancel; en and uk |
| 1 | component | `features/focus/components/week-tab-gate/plan-form.spec.tsx` | options are "Goal — Project" and exclude rows; choose appends a row and focuses its field; row has `th scope="row"`, Project line, field named "Planned Attention: <goal>", `inputMode="numeric"`, `%`, button "Remove: <goal>"; Remove drops the row, focuses the next field else Add a goal, Goal offered again; no Select when no eligible Goal |
| 1 | unit (hook) | `features/focus/hooks/use-plan-form.spec.tsx` | add, remove, order, options minus rows, focus targets, `renderHook` |
| 2 | component | `features/focus/components/week-tab-gate/plan-form.spec.tsx` | five rows → "at most 5" hint, no Select; fewer rows and none left → "All your active goals…" hint; a sixth or duplicate cannot be added; en and uk |
| 3 | unit | `features/focus/utils/to-planned-attention.spec.ts` | `'50'` → 50, `' 7 '` → 7, `'050'` → 50, `''` → `''`, `'0.5'`, `'5%'`, `'abc'` as typed |
| 3 | unit | `features/focus/requests/post-confirm-plan.spec.ts` | `201` → confirmed; `409 stale_write` → plan_exists; `409` other → failed; `401 session_*` → session_ended and `redirectIfEnded` called; `401` unknown → failed; `500`, throw → failed; request shape (method, URL-encoded week, JSON body) |
| 3 | component | `features/focus/components/week-tab-gate/plan-form.spec.tsx` | body `{ version: 0, goals }` in row order with integer conversion; double press sends one request; Enter in a field does not submit, Ctrl+Enter does; Confirm shows spinner and `aria-disabled`; Cancel `aria-disabled="true"` and click does not call `onCancel` while pending |
| 3 | component | `features/focus/components/week-tab-gate/weekly-plan-create.spec.tsx` | `201` → `router.refresh()` in a transition, page title focused once the plan swaps in, no toast |
| 3 | unit | `features/focus/utils/parse-confirm-plan-body.spec.ts` | valid body; missing `version`; non-array `goals`; bad goal item; unknown keys stripped; `validation_failed` on failure |
| 3 | route handler | `app/api/focus/plans/[week]/route.spec.ts` | cross-origin → 403; invalid body → 400 and no api call; `ok` → 201 empty body; `session_*` → `sessionFailureResponse`; other api failure → 500 `unexpected`; throw → 500 |
| 3 | integration | `app/api/focus/plans/[week]/route.int-spec.ts` | `fetch` stubbed (pattern 12): NestJS gets `POST` with Bearer, encoded week, rebuilt body; `201` → `201` empty; `409 stale_write` and other api failures map as in Changes #19 |
| 3–5 | unit | `lib/api/confirm-weekly-plan.spec.ts` | `week` with `/` and `?` stays one encoded segment; `201` parsed; `201` with `plan: null` → `unexpected`; unreadable body → `unexpected`; `401 session_*`, `409 stale_write` expected; other code → `unexpected`; timeout and network → `unexpected`; no token → failure |
| 4 | component | `features/focus/components/week-tab-gate/plan-form.spec.tsx` | `failed` → destructive toast "Couldn't save the weekly plan" / "Your numbers are kept. Try again."; rows and values kept; Confirm and Cancel usable; no second `fetch`, no refresh; next press dismisses the toast first; en and uk |
| 5 | component | `features/focus/components/week-tab-gate/plan-form.spec.tsx` | `409 stale_write` → warning toast with its text, then `onPlanExists`; `session_ended` → no toast |
| 5 | component | `features/focus/components/week-tab-gate/weekly-plan-create.spec.tsx` | `plan_exists` → toast then refresh; focus moves to the page title when the plan replaces the form; `session_ended` → no refresh |
| 6 | component | `features/focus/components/week-tab-gate/weekly-plan-create.spec.tsx` | Cancel returns Empty, focuses Create, sends no `fetch`; a new Create opens an empty form; the re-read hold is set while open and released on Cancel; the form's own refresh is not blocked by the hold (F9) |
| 6 | component | `features/focus/components/week-tab-gate/weekly-plan-empty.spec.tsx` | `update`: drop the `canPlan` Create case (moved); keep both locales of "No confirmed plan" without any action, rendered without `canPlan` |
| 7 | component | `features/focus/components/week-tab-gate/index.spec.tsx` | `update`: "Empty state with Create on a plannable week" (en, uk, future week) now mocks `requireEligibleGoals` and shows the Create button from `WeeklyPlanCreate`; new: eligible read once with `locale`; `null` → heading and load-error, no Create; redirect propagates; not read with a plan, past or finalized week, beyond week, or tab other than Plan |
| 7 | unit | `features/focus/utils/require-eligible-goals.spec.ts` | ok → goals; `session_*` → `redirectIfSessionEnded` called and `null`; other → `null` |
| 7 | unit | `lib/api/list-eligible-goals.spec.ts` | one page; follows `nextCursor` across pages in order; repeated cursor → `unexpected`; `401 session_*`; other status, bad shape, timeout → `unexpected`; no token |
| 1–5 | unit | `features/server-entries.spec.ts`, `features/i18n/utils/messages.spec.ts` | existing, must pass with `focus/server.ts` and the new keys (en and uk key sets equal) |
| 1–5 | manual, deferred | `tests.md` → Deferred manual checks (US-06-16-ops AC-1, AC-3) | real keyboard path and visible focus (NFR-005); five-Goal form at 320 px in en and uk (NFR-006): steps in `tests.md`; evidence: screenshots |

## Checks

- `pnpm --filter @archipelago/web prisma:generate`, then
  `pnpm turbo run lint typecheck test --filter=@archipelago/web`.
- `pnpm --filter @archipelago/web test:int` (needs DB and `apps/web/.env`) for `route.int-spec.ts`.
- `pnpm format:check`; `node scripts/pattern-check.mjs --gate`.
- Read the lint warnings for the files the story added, not only the exit code.
