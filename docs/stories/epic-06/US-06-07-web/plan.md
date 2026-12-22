---
artifact_type: implementation_plan
story: US-06-07-web
layer: web
version: 2
status: APPROVED
updated_at: 2026-12-16T22:20:00Z
produced_by: implementation-planner
inputs:
  - { path: docs/stories/epic-06/US-06-07-web/story.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-07-web/context.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-07-web/spec.md, version: 5 }
  - { path: docs/stories/epic-06/US-06-07-web/spec-review.md, version: 5 }
  - { path: docs/stories/epic-06/US-06-07-api/spec.md, version: 3 }
---

# US-06-07-web — Plan

## Approach

Edit reuses the one `PlanForm`: an optional `edit` prop (a discriminated union in `PlanFormProps`)
leaves create callers as they are. A client block `WeeklyPlanEdit` owns the read ↔ edit switch
through `useWeeklyPlanEdit(plan, eligibleGoals)`: the opened snapshot, the held Goals, the edit
session (a late outcome of an ended session only re-reads), the conflict state (`useStaleEdit`
with the opened version as baseline) and every `router.refresh()`. The gate always renders the
block for `plan && canPlan`, keyed by week, with the badges and read view as server slots, so a
`null` Goals re-read never unmounts an open form. The form saves through `putSavePlan` → BFF
`PUT` → `saveWeeklyPlan`; the refusal mapping both requests share moves to `planRefusalOf` /
`plan-refusals.ts`. While a save is pending the draft is frozen (create and edit). No new query,
route file or class.

## Changes

`WTG` = `components/week-tab-gate/`, `F` = `features/focus/`, both under `apps/web/src/`.

| # | File (create / modify) | What and why | AC |
| --- | --- | --- | --- |
| 1 | `F/types.ts` (modify) | `PlanRow.retained?`; `PlanChange`; `PlanRefusal`; `ConfirmPlanOutcome`; `SavePlanOutcome`; `SavePlanBody`; `PlanEdit`; `PlanFormProps` as the union | 1–6 |
| 2 | `F/utils/plan-change.ts` (create) | `planChangeOf(opened: PlanGoal[], rows: PlanRow[]): PlanChange`; Goal ID sets differ or a parsed value differs (unparsable text differs) → `substantive`; ID sequence differs → `order_only`; else `unchanged` | 1, 2, 3 |
| 3 | `F/utils/plan-rows-of.ts` (create) | `planRowsOf(goals: PlanGoal[]): PlanRow[]`; text value, `projectName`, `refusal: null`, `retained: planGoalState(goal)` | 1, 4 |
| 4 | `F/utils/plan-refusal-of.ts` (create) | `planRefusalOf(status: number, json: unknown, sent: ConfirmPlanBody, redirectIfEnded: (body: unknown) => boolean): PlanRefusal`; `isWeekRefusal` moves here from `post-confirm-plan.ts` | 5, 6 |
| 5 | `F/requests/post-confirm-plan.ts` (modify) | `201` → `confirmed`, `409 stale_write` → `plan_exists`, rest → `planRefusalOf`; its spec stays green and unchanged | (regression) |
| 6 | `F/requests/put-save-plan.ts` (create) | `putSavePlan(week: string, body: SavePlanBody, redirectIfEnded): Promise<SavePlanOutcome>`; `PUT`, `200` → `saved`, `409 stale_write` → `stale`, rest → `planRefusalOf`, thrown `fetch` → `failed` | 2, 3, 5, 6 |
| 7 | `F/schemas/save-plan-body-schema.ts` (create) | confirm body schema with `version: z.number().int().min(1)`; reuse the goal shape of `confirm-plan-body-schema.ts` (export the goals schema from it, no copy) | 2 |
| 8 | `F/utils/parse-save-plan-body.ts` (create) | `parseSavePlanBody(json: unknown): { ok: true; data: SavePlanBody } \| { ok: false; error: BffError }`, as `parseConfirmPlanBody` | 2 |
| 9 | `F/server.ts` (modify) | export `parseSavePlanBody` | 2 |
| 10 | `lib/api/plan-refusals.ts` (create, `server-only`) | `PLAN_EXPECTED` (the list of `confirmWeeklyPlan` today), `GOAL_REFUSALS`, `withRefusedGoals(failure, response, sentCount)`; moved unchanged | 6 |
| 11 | `lib/api/confirm-weekly-plan.ts` (modify) | imports the three from `plan-refusals.ts`; behaviour unchanged, its spec untouched | (regression) |
| 12 | `lib/api/save-weekly-plan.ts` (create) | `saveWeeklyPlan(week: string, body: ConfirmBody): Promise<Result<WeeklyPlanRead>>`; `PUT` on `SaveWeeklyPlanData['url']`, `200` checked with `toRead` (plan present), else `apiFailure` with `PLAN_EXPECTED` (the api spec → Errors list; `404 goal_not_found` is not expected, so it maps to `failed`); shape as #11 | 2, 6 |
| 13 | `app/api/focus/plans/[week]/route.ts` (modify) | `PUT = withSameOrigin(…)`: `parseSavePlanBody` → `400 validation_failed`; `saveWeeklyPlan`; ok → `Response(null, { status: 200 })`; else `sessionFailureResponse`; catch → `unexpectedFailure` | 2, 5, 6 |
| 14 | `src/hooks/use-stale-edit.ts` (modify, shared) | `onStale(baseline?: number)`: `staleVersion = baseline ?? version`, so the end-of-re-read check compares the live version with it; `onSubmitStart` also drops a pending toast check (not `custom`) | 5 |
| 15 | `F/hooks/use-weekly-plan-edit.ts` (create) | `useWeeklyPlanEdit(plan: PlanVersion, eligibleGoals: EligibleGoal[] \| null)`: `opened` snapshot taken in `open()`; held Goals (last non-null, state adjusted in render) → `goals`; edit session (`open()` starts it and clears the conflict flag; Cancel, Reload, close after save, Activity hide cleanup, unmount end it); `edit: PlanEdit`; `onGoalsRefused`; `onStale` calls `stale.onStale(opened.version)` on `useStaleEdit(plan.version)`; own `useRefreshTransition` for saved / goals-refused, `isSaved` ref → close + `focusPageTitle()` when it stops pending; `onReload`; `cancel` (focus Edit Plan via `editRef`, else `focusPageTitle()` when live `eligibleGoals` is `null`); `useRereadHold(isOpen)` | 1–3, 5–7 |
| 16 | `F/hooks/use-plan-form.ts` (modify) | edit mode: rows from `planRowsOf(edit.current.goals)` once; `planChangeOf`; body `version` = `edit.current.version`, `putSavePlan`; outcomes per spec; Save blocked by `allocation.isBlocked`, unchanged, `isStale`, saving (`onSubmit` refuses the same); while saving `add`/`remove`/`change` ignore calls and, at submit start, focus on Add a goal moves to `saveRef` (create too); lock released when `isStale` true → false; focus effect on `isStale`; returns `isStale`, `change`, `isSaveDisabled`, `saveRef` | 1–6 |
| 17 | `F/hooks/use-plan-form-row.ts` (modify) | `usePlanFormRow(row: PlanRow, isEdit: boolean, isDisabled, registerHandle)` also returns `warning: string \| null` (retained text, edit or create refused text, else `null`) | 4, 6 |
| 18 | `WTG/plan-form-row.tsx` (modify) | badge from `refusal ?? retained`; renders `warning`, its id in `aria-describedby`; Planned field `readOnly` while saving, `disabled` in conflict; Remove `keepFocus` while saving, `disabled` while saving or in conflict; handle `disabled` in conflict too | 2, 4, 5, 6 |
| 19 | `WTG/plan-status-line.tsx` (modify) | prop `isEdit`: `editForm.status.*` for `over`, `refused`, `needsReview` | 1, 6 |
| 20 | `WTG/plan-form.tsx` (modify) | edit mode: label `editForm.save` + `Save` icon, `aria-disabled` Save via `disabled`+`keepFocus` with `ref={saveRef}`; hint (`PlanFormHint`) before Cancel; `Banner` + Reload above `.form-actions` while `isStale`; Select `disabled` while `isStale` or saving; reads `isStale` from `usePlanForm`; passes `isEdit` / `isLocked` to rows and status line | 1–6 |
| 21 | `WTG/edit-plan-button.tsx` (modify) | props `onClick`, `ref`; look unchanged | 1 |
| 22 | `WTG/weekly-plan-edit.tsx` (create, client) | `WeeklyPlanEdit({ title, week, plan, eligibleGoals: EligibleGoal[] \| null, badges, view })`: closed with Goals → `WeekTabHeading` (badges) + `EditPlanButton` + `view`; closed with `null` → `WeekTabHeading` (title only) + `WeekLoadError`, no badges, view or Edit; open → badge `editForm.badge`, line `editForm.line` (both from `opened.version`), `PlanForm edit` with the held Goals | 1–2, 5–7 |
| 23 | `WTG/index.tsx` (modify) | `eligibleGoals` read when `isCreate \|\| (plan && canPlan)`; `WeeklyPlanCreate key={view.weekStart}`; with plan + `canPlan` always `WeeklyPlanEdit key={view.weekStart}` with `eligibleGoals` (nullable) and the `PlanVersionBadges` / `WeeklyPlanView` slots; the gate's eligible-read `WeekLoadError` only when `isCreate` | 1, 7 |
| 24 | `features/i18n/messages/en.json`, `uk.json` (modify) | `focus.plan.editForm.*` (spec → Strings, both locales, uk plurals `one/few/many/other`) | 1–6 |

## Impact

- `PlanFormProps` becomes a union; create callers and existing specs still type-check (no `edit`). Create wording, `version: 0`, Confirm label unchanged.
- The `confirm-weekly-plan.ts` / `post-confirm-plan.ts` refactor (#4, #5, #10, #11) keeps behaviour; their specs stay unchanged and green.
- `PlanRow.retained` optional: existing `PlanRow` fixtures need no setup change.
- `EditPlanButton` gets a required `onClick`: its first spec case needs it as setup (listed below).
- Gate reads eligible Goals for a plannable confirmed week: other `index.spec.tsx` mocks already resolve `ELIGIBLE`.
- `use-stale-edit.ts` (#14) is shared: `use-edit-page.ts`, `use-edit-contribution-reload.ts` pass no baseline; their specs stay green.
- `usePlanFormRow` (#17) has one caller. The saving freeze (#16, #18) also covers create; create cases keep their expectations.
- A conflict re-read that makes the week unplannable or unreadable unmounts the edit block (spec, accepted). Leave guard: US-06-08-web.
- The working tree holds an earlier draft of the edit files; revise it to this plan.

## Patterns

| § | Topic | How the plan follows it (Changes #) |
| --- | --- | --- |
| 1 | React Compiler | no `useMemo`/`useCallback`; `change`, `isSaveDisabled`, `isStale`, `warning` plain values: #15–#17 |
| 6 | Suspense | the gate stays the only read, inside its `<Suspense>`; re-reads are `useRefreshTransition` with `useRereadHold`: #14, #15, #23 |
| 7 | BFF errors | NestJS body mapped once in `lib/api` (#10, #12); browser outcomes are values: #4, #6 |
| 8 | File roles | hooks state/effects (#14–#17), utils pure (#2–#4, #8), `requests/` one fetch (#5, #6), `schemas/` (#7), components render (#18–#23); `server.ts` export (#9) |
| 9 | Styles | no new class; `.form-actions`, `.hint-line`, `Banner`, `badge badge-neutral`, `text-sm text-muted-foreground` reused: #18, #20, #22 |
| 9a | Interactive | Save `disabled`+`keepFocus`; Edit Plan `ref`; Remove/handle/field frozen while saving, `disabled` in conflict: #18, #20, #21 |
| 10 | Localization | every string a `focus.plan.editForm.*` key in `en` and `uk`; `formatInteger`/`formatPercent`/`formatPlural`: #19, #22, #24 |
| 10a | Form primitives | version-bound state closes in a layout-effect cleanup under Activity; blocks keyed by week: #15, #23 |
| 11 | BFF session | `PUT` in `withSameOrigin`; `session_*` → `sessionFailureResponse`, `useSessionEndedRedirect`: #13, #16 |
| 12 | Tests | Vitest + Testing Library, mocks as neighbours; Zod spec iterates `weeklyPlanVectors` |
| 13 | Browser navigation | `router.refresh()` only, in a transition: #15 |

## Migration

None (no Prisma, no `bff` schema change).

## Decisions

- **Re-read:** `router.refresh()` in `useRefreshTransition` (D-06-25 extended, Q2); it keeps client
  `useState`, so the open form survives the conflict re-read — `01-app/03-api-reference/04-functions/use-router.md`
  (`refresh()`). Chosen over rendering the `200` body: badges, time and Edit Plan come from the gate.
- **`PUT` handler:** exported beside `POST` in `route.ts` — `01-app/03-api-reference/03-file-conventions/route.md`
  (guides under `apps/web/node_modules/next/dist/docs/`).
- **Eligible Goals:** read once in the gate (ADR-019, Q1 option a); no new route or query.
- **Spec F13, F4, F5, F7, F12:** accepted as the spec leaves them (`Banner`, hint not linked); no code.
- No new library, ADR or convention. A late outcome of an ended session is a ref flag, no abort.

## AC → test matrix

Test files sit beside their source (ADR-001 Decision 2).

| AC | Test level | Test file | Cases (incl. boundaries) |
| --- | --- | --- | --- |
| 1, 2, 3 | unit | `F/utils/plan-change.spec.ts` | same rows → unchanged; remove + add back same number same place → unchanged; value changed → substantive; Goal replaced → substantive; unparsable → substantive; only order → order_only; order + value → substantive |
| 1, 4 | unit | `F/utils/plan-rows-of.spec.ts` | text values and order kept; `projectName`; `refusal` null; `retained` for completed / archived / project-archived / active |
| 5, 6 | unit | `F/utils/plan-refusal-of.spec.ts` | 401 + redirect → session_ended; 401 not session → failed; 409 goal code with fieldErrors → goals_refused; 409 goal code unusable → failed; each week code → week_refused; 400, 500, null body → failed |
| 2 | unit | `F/utils/parse-save-plan-body.spec.ts` | valid; `version` 0 / 1.5 / string → 400 shape; missing goals; unknown keys stripped; version 1 boundary |
| 2, 3, 5, 6 | unit | `F/requests/put-save-plan.spec.ts` | 200 → saved, PUT url/body; 409 stale_write → stale; 409 goal code → goals_refused; 422 → week_refused; 409 week_finalized; 401 session_* → session_ended; 400 / 500 / thrown → failed |
| 5 | unit | `src/hooks/use-stale-edit.spec.tsx` (add cases) | `onStale(baseline)`: re-read ends with the live version equal to `baseline` → toast, flag cleared; other version → no toast; `onSubmitStart` mid-re-read drops the toast check; existing cases unchanged |
| (reg.) | unit | `F/requests/post-confirm-plan.spec.ts` (unchanged) | stays green after #4, #5 |
| 6 | unit | `lib/api/save-weekly-plan.spec.ts` | 200 → read; 200 bad body → unexpected; PUT, Bearer, no-store, body rebuilt from fields; each expected `[status, code]`; goal refusal keeps usable `goals.<i>.goalId`, unusable → unexpected; stale_write no fieldErrors; timeout / throw → unexpected |
| (reg.) | unit | `lib/api/confirm-weekly-plan.spec.ts` (unchanged) | stays green after #10, #11 |
| 2, 5, 6 | route handler | `app/api/focus/plans/[week]/route.spec.ts` (add `PUT` cases) | cross-origin → 403; bad body → 400, no NestJS call; 200 → empty 200; `stale_write` → 409; goal refusal with fieldErrors; session failure ends the session; unexpected → 500 |
| 1 | component | `WTG/edit-plan-button.spec.tsx` — `update` | case "does nothing when clicked, no action yet (C1)" → "calls `onClick` once when clicked"; the other case passes `onClick` as setup |
| 1, 2, 3, 4 | hook | `F/hooks/use-plan-form.spec.tsx` (add edit cases) | rows from the opened version in order; unchanged → disabled, submit sends nothing; substantive → enabled, body `version` = opened, goals in form order with parsed numbers; order only → enabled, same version; retained inactive row does not block; Select offers eligible not in rows; removed inactive Goal not offered; while saving (edit and create) `add` / `remove` / `change` ignored, focus on Add a goal moves to the submit button |
| 2, 3, 5, 6 | hook | `F/hooks/use-plan-form.spec.tsx` | `saved` → `onSaved`, lock and loading held; `stale` → `onStale`, loading ends, lock held; lock released when `isStale` true → false; goals_refused marks only named rows, keeps draft; week_refused / failed toasts, no retry; Save focused when `isStale` turns true |
| 1, 2, 5, 6 | hook | `F/hooks/use-weekly-plan-edit.spec.tsx` | `open` snapshots the version (badge/line keep it after a re-read); `cancel` closes with Edit Plan focus, with the page title when Goals are `null`; `onSaved` refresh then close + `focusPageTitle` only after it ends; goals-refused refresh keeps the form open, `null` re-read keeps the held Goals; `onReload` closes + title focus, no request; re-read lands another version than the opened one → warning stays; same as opened → `errors.unexpected`, flag cleared; `open()` after a hidden conflict starts clean; late `stale` / `saved` after Cancel, hide: re-read only, no warning, toast or focus; Activity hide closes |
| 1, 4, 5, 6 | component | `WTG/plan-form.spec.tsx` (add edit cases) | "Save Changes" label and `Save` icon, `aria-disabled` + "Nothing has changed yet."; order-only hint; no hint when substantive; Ctrl/Cmd+Enter on unchanged sends nothing; retained badge + warning, state badge; refused row text, status line "to save the plan" (en, uk plural); conflict banner, Reload, disabled fields/Remove/handles/Select, Cancel enabled; while saving: field `readOnly` keeps focus, Remove `aria-disabled` and ignores clicks, Add a goal disabled; warning linked by `aria-describedby`; en and uk |
| 1, 2, 3, 5, 7 | component | `WTG/weekly-plan-edit.spec.tsx` | closed shows badges, Edit Plan, view; Edit opens badge "Editing v2" + line with next version; Cancel on changed draft closes, no request, focus on Edit Plan; saved → read view of the refreshed props, focus on title, no toast; order-only keeps badge; 409 → Reload shows the new version with title focus; closed with `null` Goals → one `WeekLoadError`, no Edit Plan, no badges or view; open form kept with its draft on a `null` re-read; en and uk |
| 1, 6, 7 | component | `WTG/index.spec.tsx` — `update` | row "a week with a plan" leaves the `reads no eligible Goal for %s` table; new cases: plan + `canPlan` reads Goals once with the locale and renders Edit Plan; plan + past / finalized reads none; read `null` → heading only + one `load-error`, no badges, view or Edit Plan; Edit open on week A, rerender week B → B's card, no form; Create open likewise; open edit block keeps its draft on a `null` re-read; open → goals refused → `null` re-read → Cancel → focus on page title, one `WeekLoadError`, no Edit Plan |
| 1–6 | unit | `features/i18n` parity spec (existing) | `editForm.*` in `en` and `uk` |
| 1, 5 | manual, deferred | `US-06-16-ops` pass (R17) | 320 px: open Edit Plan and the conflict banner, no horizontal scroll; screenshot |

## Checks

- `pnpm --filter @archipelago/web prisma:generate` then
  `pnpm turbo run lint typecheck test --filter=@archipelago/web`.
- `pnpm --filter @archipelago/web test:int` (the `POST` case in `route.int-spec.ts` stays green).
- `pnpm format:check`; `node scripts/pattern-check.mjs --gate`.
- `packages/api-client` has `SaveWeeklyPlanData` and its `200`.
