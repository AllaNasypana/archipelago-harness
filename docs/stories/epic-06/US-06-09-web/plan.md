---
artifact_type: implementation_plan
story: US-06-09-web
layer: web
version: 2
status: APPROVED
updated_at: 2026-12-20T00:48:45Z
produced_by: implementation-planner
inputs:
  - { path: docs/stories/epic-06/US-06-09-web/story.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-09-web/context.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-09-web/spec.md, version: 6 }
  - { path: docs/stories/epic-06/US-06-09-web/spec-review.md, version: 6 }
  - { path: docs/stories/epic-06/US-06-09-api/spec.md, version: 2 }
---

# US-06-09-web — Plan

## Approach

The gate (`WeekTabGate`, server) reads the carry plan only when it already treats the tab as Create
and hands the outcome (`CarryForward | null`, `null` = failed) to `WeeklyPlanCreate`, which now owns
AC-7. Its hook keeps the block (`failed | empty | create | carried`), the latest successful read and
the carried draft's baseline. Every arriving read, and the end of a hold, goes through one pure
function (`rereadCarry`, the spec's Re-read table) applied while rendering, as `useWeeklyPlanEdit`
adjusts `held`; the hook only wires it. `PlanForm` is reused: `opening` seeds its rows and its leave
guard, and it reports Saving and dirty to the block. Nothing is stored before Confirm (`POST`,
`version: 0`). No new component, route, query or class.

## Changes

| # | File (create / modify) | What and why | AC |
| --- | --- | --- | --- |
| 1 | `apps/web/src/lib/api/get-carry-forward.ts` (create, `server-only`) | `getCarryForward(week: string): Promise<Result<CarryForwardRead>>`, `CarryForwardRead = { weekStart: string; plan: PlanVersion \| null }`; as `getWeeklyPlan` (path `satisfies GetCarryForwardData['url']`, `toRead` from `get-weekly-plan.ts`, `isDateShape`); spec → BFF and data. Built, unchanged | 1, 6, 7 |
| 2 | `features/focus/types.ts` (modify) | `CarriedPlan`, `CarryForward` (built). `CreateBlock` becomes `{ kind: 'failed' } \| { kind: 'empty' } \| { kind: 'create' } \| { kind: 'carried'; baseline: CarriedPlan; isPageOpened: boolean }`. Create branch of `PlanFormProps`: `opening?: PlanGoal[]`, `isPageOpened?`, `onSavingChange?: (isSaving: boolean) => void`, new `onDirtyChange?: (isDirty: boolean) => void` | 1–5 |
| 3 | `features/focus/utils/carried-rows-of.ts` (create) | `carriedRowsOf(goals: PlanGoal[]): PlanRow[]` (built): order kept, `String(n)`, `refusal: planGoalState(goal)`, no `retained` | 1, 2 |
| 4 | `features/focus/utils/carried-equal.ts` (create) | `carriedEqual(a: CarriedPlan, b: CarriedPlan): boolean`: same `weekStart`, `version`, Goal IDs in order, per Goal `name`, `project.name`, Planned Attention and the fields `planGoalState` reads (spec → Re-read, N2). `weekEnd` follows `weekStart`, not compared | 2 |
| 5 | `features/focus/utils/reread-carry.ts` (create) | `rereadCarry(state: { block: CreateBlock; latest: CarryForward \| null }, carry: CarryForward \| null, isHeld: boolean): { block: CreateBlock; latest: CarryForward \| null; swap: boolean }`. The whole Re-read table: failure keeps `latest`; `failed` + success opens as a first load (`swap: false`); an untouched page-opened carried draft not held: `carriedEqual` vs its baseline → keep, else new baseline (`carried`) or `empty` (`carried: null`), `swap: true`; held draft (create, click-opened, dirty, Saving): `latest` only; `empty` + success: `latest` only (`swap` when the carry offer disappears), `empty` + failure: `failed` (`swap: true`); a failure under `create`/`carried`: unchanged. Pure; also used with `carry` = `latest` for the hold end | 2, 7 |
| 6 | `features/focus/utils/require-carry-forward.ts` (create, `server-only`) | `requireCarryForward(locale: Locale, week: string): Promise<CarryForward \| null>` (built): carry read, `getWeekOf(weekStart)` only for a plan; `redirectIfSessionEnded` then `null` | 1, 6, 7 |
| 7 | `features/focus/hooks/use-plan-form.ts` (modify) | rows start `carriedRowsOf(opening)`; guard flag `opening ? planChangeOf(opening, rows) !== 'unchanged' : rows.length > 0` in create; `planChange` stays `null` there; mount focus skipped on `isPageOpened`; `markSaving` also calls `onSavingChange` (built). New: an effect reports `isDirty` through `onDirtyChange` (cleanup reports `false`): the guard flag is derived from rows, so no event owns it | 1–5 |
| 8 | `features/focus/components/week-tab-gate/plan-form.tsx` (modify) | `DndContext id` from `useId()` (SSR-stable; built) | 1 |
| 9 | `features/focus/hooks/use-lost-focus.ts` (create) | `useLostFocus(): () => boolean`: a `focusin` listener (as `use-load-more-focus.ts`) remembers the focused element; the returned function is true when it is no longer connected. Lets the block tell that a swap removed the focused content | 2, 7 |
| 10 | `features/focus/hooks/use-weekly-plan-create.ts` (modify) | `useWeeklyPlanCreate(carry: CarryForward \| null)`. State: `{ block, latest }` (initial: `carry` null → `failed`; carried → page-opened `carried`; else `empty`), `seen` (`{ carry, wasHeld }`), `guard` (`{ isDirty, isSaving }` from the form), `draftKey`, `swapKey`. `isHeld` = `create` \| `carried` with (`!isPageOpened` \| dirty \| Saving); `useRereadHold(isHeld)`. In render, when `carry !== seen.carry` or the hold ended (`seen.wasHeld && !isHeld`, with `carry = latest`), apply `rereadCarry` and bump `draftKey` on a redraw, `swapKey` on `swap` (as the `held` pattern of `useWeeklyPlanEdit`). Layout effect on `swapKey`: when `useLostFocus()` is true → `createRef` when the block is `empty` and offers Create, else `focusPageTitle()`. `open` → `create`; `carryForward` → `carried` from `latest.carried`, `isPageOpened: false`; `startEmpty` async: a ref guards a second press, `await leave()`, then `create` only if no Confirm started and the block is still `carried` (ref copies of `guard.isSaving`/`block`, set in a layout effect); `cancel`, `discard`, `handleStored` (`isStored` ref), `refreshGoals` as today. Activity cleanup (copy of `useWeeklyPlanEdit`'s): unless `failed`, Saving or stored, and when `latest.carried` exists → page-opened `carried` of `latest`, bump `draftKey`, reset `guard`. Returns `{ block, latest, isOpen, draftKey, isSaving, createRef, open, carryForward, startEmpty, cancel, discard, handleStored, refreshGoals, setSaving, setDirty }` | 1–5, 7 |
| 11 | `features/focus/components/week-tab-gate/weekly-plan-create.tsx` (modify) | prop `carry: CarryForward \| null` (replaces `carried`). `failed`: `WeekTabHeading` (title only) + `WeekLoadError`. Else as built: Draft badge when `isOpen`; Start from Empty Plan `outline` `Button` (`Eraser`, `w-full xs:w-auto`, `keepFocus`, `disabled={isSaving}`) in `carried`; `Banner` from `block.baseline` (`formatCalendarRange`, `formatInteger`, `formatMessage`); `<PlanForm key={draftKey} opening isPageOpened onSavingChange onDirtyChange …>`; Empty action: Create Weekly Plan plus, when `latest?.carried`, Carry Forward Last Plan (`outline`, `Copy`) | 1–4, 7 |
| 12 | `features/focus/components/week-tab-gate/index.tsx` (modify) | `carry = isCreate ? await requireCarryForward(locale, view.weekStart) : null` after `requireEligibleGoals`; render `WeeklyPlanCreate` when `isCreate && eligibleGoals` with `carry={carry}`; the gate's Load error back to `isCreate && eligibleGoals === null` (a failed carry no longer adds one: the block draws it) | 1, 6, 7 |
| 13 | `apps/web/src/features/i18n/messages/en.json`, `uk.json` (modify) | four keys of spec → Strings (built) | 1, 3, 4 |

Order: 1 → 13 as listed. `packages/api-client` is not changed (`GetCarryForwardData` exists).

## Impact

- A build of plan v1 is in the tree (rows 1, 3, 6, 8, 13 hold as built). Rework: 2, 7, 10, 11, 12 (block `failed`, baseline and Re-read replace the `held` first-plan copy; a failed carry read moves from the gate to the block); new: 4, 5, 9.
- `useWeeklyPlanCreate` / `WeeklyPlanCreate` take `carry`; the only caller is the gate. Existing specs need setup only: `use-weekly-plan-create.spec.tsx` passes a `CarryForward`, `weekly-plan-create.spec.tsx` passes `{ carried: null }`, `index.spec.tsx` mocks `require-carry-forward` (default `{ carried: null }`). No base expectation changes, so no `update` row.
- `carry: { carried: null }` renders as today (Empty, Create only); `PlanForm` in edit mode and without `opening` is unchanged. Confirm, outcomes, toasts, `router.refresh()`: untouched.
- Pattern 13 holds a create form's re-read while open; the untouched page-opened carried draft is the owner's exception (spec → Open points), promoted at acceptance, not here.
- `module-map.md` `focus` row: at acceptance.

## Patterns

| § | Topic | How the plan follows it (Changes #) |
| --- | --- | --- |
| 01 | React Compiler | no `useMemo`/`useCallback`; `rereadCarry` is pure and applied in render by the `held` pattern, refs written only in effects/handlers: #5, #10 |
| 06 | Suspense | reads sit in the async gate inside its `<Suspense>`; no new boundary: #12 |
| 07 | BFF errors | adapter returns `Result`, never throws; no route handler: #1, #6 |
| 08 | File roles | adapter in `lib/api/`, pure logic in `utils/` (#3–#6), state in `hooks/` (#9, #10), types only in `types.ts`, none in `index.tsx` beyond the read: #1–#12 |
| 09 | Styles | no new class; `badge badge-neutral`, `section-heading-row`, `inline-row`, `w-full xs:w-auto` (already on the Empty Create button) reused: #11 |
| 09a | Interactive elements | new controls are `Button type="button"`, visible text, `aria-hidden` icon, disabled while Saving as Cancel: #11 |
| 10 | Localization | four keys `en`/`uk`; range and version via ADR-020 formatters; `messages.spec.ts` parity: #11, #13 |
| 10a | Form primitives | no new field or schema: #7 |
| 12 | Tests | Vitest + Testing Library, roles and names; adapter mocks `fetch`; hooks via `renderHook`: matrix |
| 13 | Browser navigation | `useLeaveGuard`/`useUnsavedChangesGuard` as in use; `startEmpty` awaits `leave()` as Cancel; `useRereadHold` only while held; no `history`/router call added: #7, #10 |

## Migration

None.

## Decisions

- **Re-read as a pure function** (`rereadCarry`) applied in render, not an effect: the table has ten cells and a hold end; a function with its own spec is checkable cell by cell, and render-time adjusting is the repo's pattern (`useWeeklyPlanEdit` `held`). Rejected: an effect syncing state from props (extra render, compiler rule).
- **Hold end** is detected by `seen.wasHeld && !isHeld`; the hook then re-runs `rereadCarry` with `latest` as the read, so a read that arrived during the hold redraws without a new read.
- **Form to block:** Saving by `onSavingChange` from `markSaving` (handlers); dirty by `onDirtyChange` from an effect, because it is derived from rows. Rejected: lifting `rows` into the block (a second owner).
- **Fresh rows** by `draftKey` remount; rejected: a "set rows" API on `usePlanForm`.
- **Focus after a swap** by `useLostFocus` (focused element no longer connected), so focus elsewhere is never moved (spec → Re-read, Focus).
- **Reads in the gate** stay sequential (eligible Goals, then carry).
- **Libraries / Next.js APIs:** none new. `<Activity>` preservation per `apps/web/node_modules/next/dist/docs/01-app/02-guides/preserving-ui-state.md` (model `useWeeklyPlanEdit`); `fetch` `cache: 'no-store'` as `getWeeklyPlan`; async Server Component unchanged (`01-app/01-getting-started/05-server-and-client-components.md`). No ADR needed (ADR-014, 017, 019, 020 followed).

## AC → test matrix

| AC | Test level | Test file | Cases (incl. boundaries) |
| --- | --- | --- | --- |
| 1, 6, 7 (adapter) | unit | `apps/web/src/lib/api/get-carry-forward.spec.ts` | `200` carried; `200` `plan: null`; bad body; bad `weekStart`; `400`; `401` ×2; timeout; path, bearer, `no-store`; never throws |
| 1, 6, 7 | unit | `features/focus/utils/require-carry-forward.spec.ts` | carried → `weekEnd` from `getWeekOf`; `plan: null` → no week read; carry fail → `null`; week fail → `null`; `session_*` on each → redirect |
| 1, 2 | unit | `features/focus/utils/carried-rows-of.spec.ts` | order; `String` values; `refusal` completed/archived/project-archived; eligible → `null`; no `retained`; empty list |
| 2 | unit | `features/focus/utils/carried-equal.spec.ts` | equal; other version; other `weekStart`; Goal added/removed/reordered; changed name, `project.name`, value, each state field |
| 2, 7 | unit | `features/focus/utils/reread-carry.spec.ts` | each cell of the Re-read table: Load error + success (carried / null); untouched page-opened: equal, differs, `null`, failure; held draft: only `latest`; Empty: offer added/removed, failure → `failed`; failure under create/carried; `swap` flags |
| 1, 6, 7 | component | `features/focus/components/week-tab-gate/index.spec.tsx` (existing, new describe) | read only when Create (not edit, past, finalized, beyond, other tabs, failed plan read); carried form; `{ carried: null }` Create-only; failed carry or week read → one Load error, no Create, no form; failed eligible + carry → one Load error; redirect propagates |
| 1 | component | `weekly-plan-create.spec.tsx` (existing, new describe "carried draft") | Confirm enabled, no Edit hint; `POST` `version: 0` carried Goals in order; no request on open; banner en/uk (range, version), Draft badge, Start from Empty Plan, rows; focus unmoved; page re-read not held |
| 1 (D-06-15, R12) | component | `weekly-plan-create.spec.tsx` | `getExpectedAttention` mocked as in `plan-form.spec.tsx`: called with carried IDs in order incl. ineligible; cell shows the read's percent |
| 1 (SSR) | component | `weekly-plan-create.spec.tsx` | `renderToString` then `hydrateRoot` of the carried block with handles: no recoverable error, focus unmoved |
| 2 | component | `weekly-plan-create.spec.tsx` | badge + `form.refusedGoal`; `refused` count; Confirm `aria-disabled`, no request; after Remove → `POST` `version: 0` in order |
| 2 (re-read) | component | `weekly-plan-create.spec.tsx` | new `carry`, same version, Goal now archived, untouched page-opened: badge, warning, Confirm disabled; newer version: its banner and rows; renamed Goal/Project: new names; equal: no remount; `carried: null` → Empty Create-only; focus in form → page title; edit then differing read (draft kept) then edit undone → that read's rows, no further read; Confirm in flight, differing read, Confirm fails → that read; equal read → no remount |
| 3 | component | `weekly-plan-create.spec.tsx` | untouched and edited: no dialog; rows, banner, button gone; empty Create form; focus Add a goal / Cancel; button disabled while Saving |
| 3 (pending) | unit | `hooks/use-weekly-plan-create.spec.tsx` (existing) | Confirm started or Cancel pressed while `startEmpty` awaits `leave` → unchanged; double press → one `leave()`, one new draft |
| 4 | component | `weekly-plan-create.spec.tsx` | Cancel → both actions, focus Create; Create → empty form; Carry Forward Last Plan → latest read's banner + rows, focus Add a goal / Cancel; `carried: null` → Create only |
| 4 (Activity) | component | `weekly-plan-create.spec.tsx` | `<Activity>` hidden → visible after Cancel, Start from Empty, edit, Discard Changes → carried draft of the latest read, focus unmoved; not while Confirm in flight, after stored, from Load error; new `carry` keeps an edited or click-opened draft, banner, opening |
| 7 | component | `weekly-plan-create.spec.tsx` | `carry={null}` first: heading + Load error, no Create, no form; then success → carried draft or Empty, no focus move; after success a `null` keeps untouched, edited and Create form; under Empty `null` → Load error (focus in Empty → page title), then success opens as first load; Empty ↔ offer on re-read, focused offer removed → Create |
| 5 | component | `weekly-plan-guard.spec.tsx` (existing, new describe) | untouched: `GuardedLink` leaves, no dialog; value, add, remove, order-only: dialog; after Start from Empty none until a row is added |
| 1–5, 7 (hooks) | unit | `hooks/use-plan-form.spec.tsx` (existing), `hooks/use-lost-focus.spec.tsx` (new) | `opening` seeds rows; guard dirty only on change; mount focus skipped on `isPageOpened`; `onSavingChange` true/false; `onDirtyChange` true on edit, false on undo and unmount; lost focus true only when the focused element is removed |
| strings | unit | `features/i18n/utils/messages.spec.ts` (existing) | parity with the four keys |
| NFR-005, NFR-006 | manual, deferred | → `tests.md` Deferred manual checks | keyboard pass (Tab order; Empty: Create then Carry Forward Last Plan; focus ring) and 320 px view of `carried` and `carry-offer`: no horizontal scroll |

## Checks

- `pnpm --filter @archipelago/web prisma:generate`, then `pnpm turbo run lint typecheck test --filter=@archipelago/web` and `pnpm --filter @archipelago/web build`
- `pnpm exec prettier --check` on changed files; `node scripts/pattern-check.mjs --gate`
- `rg "DndDescribedBy" apps/web/src`: no test asserts the old counter id.

## Spec change addressed (spec v2 → v6)

Re-read, baseline, hold and hold end (#5, #10), Equal with names (#4), `failed` block and `carry: CarryForward | null` (#2, #10–#12), dirty report (#7), focus after a swap (#9), pending `startEmpty` (#10), new matrix rows.
