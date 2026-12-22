---
artifact_type: specification
story: US-06-09-web
layer: web
version: 6
status: APPROVED
updated_at: 2026-12-20T00:45:11Z
produced_by: spec-writer
risk: normal
inputs:
  - { path: docs/stories/epic-06/US-06-09-web/story.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-09-web/context.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-09-web/clarification.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-09-api/spec.md, version: 2 }
feedback:
  - { at: 2026-12-19T23:39:09Z, from: SPEC_REVIEW, key: changes_required }
  - { at: 2026-12-20T00:21:04Z, from: TEST_FIRST, key: specification_gap }
  - { at: 2026-12-20T00:29:02Z, from: SPEC_REVIEW, key: changes_required }
  - { at: 2026-12-20T00:32:14Z, from: SPEC_REVIEW, key: changes_required }
  - { at: 2026-12-20T00:44:30Z, from: HUMAN_SPEC_APPROVAL, comment: "додати назви Goal і Project у порівняння Equal (N2)" }
---

# US-06-09-web — Start a week from last week's plan

## Summary

An unplanned, plannable week whose preceding week has a confirmed plan opens on the plan form
filled from that plan, under a banner naming its week and version. Inactive carried Goals block
Confirm until removed; Start from Empty Plan and Cancel lead to the Create flow, where Carry
Forward Last Plan refills the draft. Nothing is stored before Confirm.

## Acceptance criteria

- **AC-1** Given the Plan tab of a week the gate treats as Create (plan read `plan: null`,
  `plannable && !finalized`) whose carry read returns a plan, when the page opens, then the form
  is open with the Draft badge, Start from Empty Plan in the heading row, the info banner
  `focus.plan.carried.title` with `focus.plan.carried.text`, and one row per carried Goal in the
  source order with its stored Planned Attention; Expected is computed live (D-06-15); no plan request
  (`POST` / `PUT`) is sent and the focus is not moved. Confirm on the untouched draft of eligible
  Goals is enabled, shows no Edit hint, and posts `version: 0` with the carried Goals and values in
  source order. _(WF-AC-21, 22, 23; FR-029; BR-021; Glossary Draft, Carry Forward Draft; epic §2.1 4, §2.2 17, 19, §4.1 order and
  confirmation, §4.2; WF-02; WF-12 step 2; D-06-19; README Carry Forward; C1, C4a; R6, R12)_
- **AC-2** Given a carried Goal that is Completed, archived or of an archived Project, then its row
  shows its state badge and the warning `form.refusedGoal`, the status line counts such rows
  (`form.status.refused`), and Confirm is `aria-disabled` and sends nothing until each is
  removed; then Confirm posts `version: 0` with the rows in order. This holds for a Goal that
  turns inactive while the draft is shown: an untouched draft the page opened does not hold the
  page re-read, and the re-read redraws it from the newer carry read (Re-read below), even at the
  same source version. _(WF-AC-24, 25; BR-021; FR-029; epic §2.2 18, §4.2, §9 inactive row,
  WF-03; §7 state 07; D-06-09; README Validation; R4, R5, R6; owner finding 1)_
- **AC-3** Given the carried draft, when Start from Empty Plan is pressed (rows untouched or
  edited), then no question is asked, every row, the banner and the button go, the form is the
  Create form with no rows, and the focus is on Add a goal, or on Cancel when none is offered.
  _(README Carry Forward; C3, C4b; R10)_
- **AC-4** Given a carried or started-from-empty form, when Cancel is pressed, then the Empty state
  shows Create Weekly Plan and Carry Forward Last Plan with the focus on Create Weekly Plan; Create
  Weekly Plan opens the empty Create form; Carry Forward Last Plan opens the carried draft of the
  latest successful carry read (banner, Start from Empty Plan, carried rows) with the focus on Add
  a goal, or Cancel when none is offered. Opening the week anew (a reload, another week and back,
  a return to the page through Activity) starts with the carried draft of the latest successful
  read again; a return while a Confirm is in flight, after the plan was stored or from the Load error
  (AC-7) keeps the block as it is. _(README Carry Forward; WF-AC-21; C4c; R7, R8)_
- **AC-5** Given the carried draft untouched, when the user leaves the page, then no question is
  asked; given any change of its rows (a value, a Goal added or removed, the order alone), then
  Unsaved Changes asks; after Start from Empty Plan it asks only once a row is added.
  _(FR-050; WF-AC-16, 17; epic §2.2 14; D-06-32; C3; R9)_
- **AC-6** Given the carry read returns `plan: null`, then the Empty state shows Create Weekly
  Plan only (no Carry Forward Last Plan, no banner) and no week read is made.
  _(WF-AC-26; BR-021; FR-029; epic §2.2 20, §9; R3)_
- **AC-7** Given the carry read or the source-week read fails while no form is open (first
  load, Try again, the Empty state), then the tab shows its heading and Load error, with no Empty
  state, no Create button and no form (C2); the first later successful read opens the block as a
  first load does (AC-1 or AC-6). Given a form is open (the carried draft, untouched or edited, or
  the Create form), a failed read changes nothing. A `session_invalid` / `session_expired` answer
  redirects as the other gate reads do. _(C2; WF-AC-26; FR-049; owner finding 5)_

## Out of scope

- Any api change; `weekEnd` on the carry response (clarification → Out of scope).
- Weeks older than the preceding one (BR-021; epic §2.2 20): never asked.
- Keeping Cancel / Start from Empty across openings (R7).
- Retention of inactive Goals in later versions (BR-022, epic §2.3 30): the Edit form
  (US-06-07-web); a carried row is never `retained`.
- Confirm outcomes, toasts, refused Goals on Confirm, `router.refresh()` after a `201` (FR-049,
  §9 API row, D-06-25, D-06-09): unchanged from US-06-02-web / US-06-04-web (R13).
- Enter handling (FR-051), dialog focus (NFR-005 Dialogs), the Unsaved Changes dialog itself:
  unchanged (`handleFormEnterKeyDown`, leave guard of US-06-08-web).
- The mockup's `bg-warning-soft` row tint: decorative per the mockup, absent from the refused row
  of US-06-04-web, no asserted contrast pair (`theme.spec.ts`); badge, icon and text carry the state.
- §7 state 07 "selector must show Nov 16–22": the week control is unchanged (US-06-19-web).
- NFR-005 Tables: the plan table (`PlanForm`) is unchanged.
- A failed eligible-Goals read on a re-read: unchanged (the gate's Load error, US-06-04-web); owner
  finding 5 covers the carry and source-week reads only.
- Pattern index entries: at acceptance.

## Design — web

### Route

`/[locale]/weekly-focus?week=…&tab=plan` unchanged. Only the server gate `WeekTabGate` (async
Server Component inside its `<Suspense>`, pattern 06) gains reads; the page and fallbacks do not
change. No route handler, no TanStack query (R1, ADR-019).

### BFF and data

| Piece | Role |
| --- | --- |
| `lib/api/get-carry-forward.ts` (new, `server-only`) | `getCarryForward(week: string): Promise<Result<CarryForwardRead>>`, `CarryForwardRead = { weekStart: string; plan: PlanVersion \| null }`; `GET /api/v1/focus/plans/{week}/carry-forward` (`GetCarryForwardData['url']`) as `getWeeklyPlan` (D-06-19): `getLiveAccessToken`, `cache: 'no-store'`, `API_TIMEOUT_MS`; body parsed with the exported `toRead` of `get-weekly-plan.ts` plus `weekStart` checked by `isDateShape`; a bad shape → `unexpectedFailure` |
| its failures | `apiFailure` with expected `[400, validation_failed]`, `[401, session_invalid]`, `[401, session_expired]`, `fields: ['week']` (US-06-09-api Errors); never throws, retries or logs |
| `features/focus/utils/require-carry-forward.ts` (new, `server-only`; ADR-014, ADR-017: the range comes from the api, C1) | `requireCarryForward(locale, week): Promise<CarryForward \| null>`; carry read; `plan: null` → `{ carried: null }`; else `getWeekOf(weekStart)` → `{ carried: { weekStart, weekEnd, version, goals } }`; any failure: `redirectIfSessionEnded(locale, code)` then `null` (as `requireEligibleGoals`) |
| `WeekTabGate` | calls it only when `isCreate` (R2), with `view.weekStart`; renders `WeeklyPlanCreate` whenever `eligibleGoals` is non-null and passes the carry outcome as `carry: CarryForward \| null` (`null` = failed); its own Load error only for a failed eligible read. The block decides AC-7, since the server cannot tell a first load from a re-read |

Session effects: none; tokens stay server-side.

### Re-read (owner findings 1, 2, 5)

The block keeps the **latest successful read** (`CarryForward`); a failed read never replaces it.
A carried draft keeps its **baseline**: the plan it was drawn from (its opening). Equal: same
`weekStart` and `version`, same Goal IDs in order, per Goal the same `name`, `project.name`,
Planned Attention and the state fields `planGoalState` reads (`utils/plan-goal-state.ts`) (N2). An untouched page-opened draft
compares the latest read with its baseline, never with an earlier read: when a read arrives and
when a hold ends.

| Block state when a carry outcome arrives | Success | Failure (`null`) |
| --- | --- | --- |
| Load error (no successful read yet, or a failure under Empty) | opens as a first load: the page-opened carried draft, or Empty Create-only; no focus move | stays Load error |
| untouched page-opened carried draft (not held) | equal to the baseline: nothing changes; else `carried` → drawn anew from it (rows via `carriedRowsOf`, banner week and version, new baseline), `carried: null` → Empty Create-only; no question | unchanged |
| held draft (below) | unchanged; the read is kept as the latest | unchanged |
| Empty | Carry Forward Last Plan shown and filled per the read, or removed on `carried: null`; no form opens | Load error (C2) |

Held (the page re-read waits, pattern 13): the leave guard is armed (`isDirty`), a Confirm is in
flight, or the form was opened by a click (Create Weekly Plan, Carry Forward Last Plan, the form
after Start from Empty Plan). An untouched carried draft the page opened (first load, Activity
return, a redraw) holds nothing. **Hold ends** on a page-opened draft (the change undone, a Confirm
that fails ends): the latest read is compared with the baseline at once, as an arriving read is,
so a plan read during the hold redraws it without waiting for another read. A click-opened form
stays held until it closes.

Focus: a redraw or the Empty → Load error swap keeps it, unless it was inside the replaced content:
then the page title (`focusPageTitle`, NFR-005). A focused Carry Forward Last Plan that a read
removes → Create Weekly Plan.

### Components

`features/focus/` (pattern 08):

| File | Change |
| --- | --- |
| `types.ts` | `CarriedPlan = { weekStart: string; weekEnd: string; version: number; goals: PlanGoal[] }`; `CarryForward = { carried: CarriedPlan \| null }`; the create branch of `PlanFormProps` takes the carried opening (`PlanGoal[]`), whether the page (not a click) opened the form, and reports its leave-guard state to the block |
| `utils/carried-rows-of.ts` (new) | `carriedRowsOf(goals: PlanGoal[]): PlanRow[]`: source order, `plannedAttention: String(n)`, `refusal: planGoalState(goal)`, no `retained` (R4) |
| `hooks/use-weekly-plan-create.ts` | takes `carry`; block state `failed \| empty \| create \| carried`, starting `failed` / `carried` / `empty` from the first outcome; the carried baseline; the Re-read table and hold end; `useRereadHold` only while held; `startEmpty`, `carryForward` (latest read); a `useLayoutEffect` cleanup (Activity hides the block) returns it to the page-opened carried draft of the latest read when it has a plan, remounting the form, unless `failed`, a Confirm is in flight or the plan was stored (then it stays); Discard Changes closes the form (`discard`) and the hide that follows restores the carried draft (`02-guides/preserving-ui-state.md`, model `useWeeklyPlanEdit`) |
| `components/week-tab-gate/weekly-plan-create.tsx` | prop `carry: CarryForward \| null`; renders heading (Draft badge; Start from Empty Plan as `action` in `carried`), `Banner` in `carried`, `PlanForm`, the Empty `StateBlock` with one or two actions, or in `failed` the heading and `WeekLoadError` |
| `hooks/use-plan-form.ts` | rows start `carriedRowsOf(opening)` when given; the guard flag is its own value, `planChangeOf(opening, rows) !== 'unchanged'` with an opening, `rows.length > 0` without; the returned `planChange` stays `null` in create, so no Edit hint and no `unchanged` block; mount focus skipped when the page opened the form |
| `components/week-tab-gate/plan-form.tsx` | SSR safety (the carried draft puts `PlanForm` in the server HTML for the first time): `DndContext` gets a stable `id` from `useId`, instead of dnd-kit's module counter (`useUniqueId`, `@dnd-kit/core` `core.esm.js`). Read: dnd-kit's `Accessibility` renders only after mount; `usePlanFormRow` spreads no `useSortable` `attributes`; the other ids are `useId`; Expected cells are `loading` in the server HTML and first client render (TanStack Query 5.107.1 `QueryObserver.createResult`) |
| `components/week-tab-gate/index.tsx` | the carry read; the block rendered when `eligibleGoals` is read |
| `i18n/messages/en.json`, `uk.json` | keys below |

Reused: `PlanForm`, `PlanFormRow` / `usePlanFormRow` (badge + `form.refusedGoal`),
`planAllocationOf` (`refused` blocks), `planChangeOf`, `planGoalState`, `useExpectedAttention`,
`WeekTabHeading`, `Banner`, `StateBlock`, `Button`, `useUnsavedChangesGuard`, `useLeaveGuard`.

### Form

No new field and no new Zod schema; no vector set (US-06-09-api → Shared vectors: none).

| Behaviour | Rule |
| --- | --- |
| opening | the rows of the baseline (Re-read), the guard's comparison; only a redraw changes it |
| Confirm | unchanged: `version: 0`, rows in order, `plannedAttentionSchema` (D-06-09, R6); blocked by `planAllocationOf` only |
| Start from Empty Plan | `outline` `Button`, `Eraser` icon, `w-full xs:w-auto`; disabled while Saving (as Cancel); one run at a time (a second press is ignored); awaits `leave()`, then the empty Create form opens (fresh rows) only if no Confirm started and the block is still `carried`, else nothing changes |
| Cancel | as today (`leave()`, then Empty); the Empty state now offers Carry Forward Last Plan whenever `carried` is non-null |
| Carry Forward Last Plan | `outline` `Button` (README Actions: one primary), `Copy` icon, after Create Weekly Plan; opens the carried draft of the latest successful read (R8), no request; click-opened (held) |
| `refusal` rows | count in `form.status.refused`; Remove drops them; an api `goals_refused` still sets `refusal` as today |

### UI states

| State | Shows |
| --- | --- |
| Loading | `WeekTabFallback` unchanged |
| Carried draft | heading: title, Draft badge, Start from Empty Plan; info `Banner` (`role="status"`); `PlanForm` with carried rows |
| Ineligible carried rows | as Carried draft; per row `GoalStateBadge` + warning; status line `refused`; Confirm `aria-disabled` |
| Started from empty / Create | heading: title, Draft badge; no banner, no Start from Empty Plan; empty `PlanForm` |
| Empty, carry offered | `StateBlock` `empty.title` / `empty.text`; Create Weekly Plan (`default`) and Carry Forward Last Plan (`outline`), stacked below `xs`, side by side from `xs` |
| Empty, nothing to carry | today's Empty state (Create only) |
| Load error | heading + `WeekLoadError`: by the block for a failed carry or week read with no form open, by the gate for a failed eligible read (AC-7) |
| Saving / refused / failed | unchanged |

Focus (C4): the page-opened carried draft (first render, week change, Activity return, a first
successful read after the Load error) moves no focus; a redraw per Re-read; Start from Empty Plan and Carry Forward Last Plan → Add a goal, else Cancel; Cancel →
Create Weekly Plan (`createRef`, today); a stored plan → page title (today).

### Design

Epic §7 states 06 and 07. Mockup `01-plan-draft.html` states `carried`, `ineligible`, `carried-cleared`, `carry-offer`,
`empty`; `weekly-focus.js` draft section for copy, icons and the action row. README → EPIC-06 →
Carry Forward, Plan form, Validation applied; README → Messages: the banner reports a lasting
state, the state block replaces content. Tokens and classes reused (`badge badge-neutral`,
`section-heading-row`, `inline-row`); no new token, class or colour; orange is no error colour
(NFR-007). README Mobile: one column below `sm`, no horizontal scroll at 320 px. The `Banner` title is an
`h2`; the section stays named by the tab heading.

### Strings

| Key | en | uk |
| --- | --- | --- |
| `focus.plan.carried.title` | Carried forward from {week} (v{version}) | Перенесено з {week} (v{version}) |
| `focus.plan.carried.text` | The goals and numbers of your last plan are filled in. Nothing is saved until you confirm the plan. | Цілі й числа вашого останнього плану вже заповнено. Нічого не зберігається, доки ви не підтвердите план. |
| `focus.plan.carried.startEmpty` | Start from Empty Plan | Почати з порожнього плану |
| `focus.plan.empty.carryForward` | Carry Forward Last Plan | Перенести останній план |

`{week}` = `formatCalendarRange(locale, weekStart, weekEnd)`, `{version}` =
`formatInteger(locale, version)`, filled by `formatMessage` (ADR-020). Reused:
`form.draftBadge`, `form.refusedGoal`, `form.status.refused`, `empty.*`.

### Accessibility

- Every new control is a `<button type="button">` with visible text and an `aria-hidden` icon;
  Tab order: heading action, banner (not focusable), form as today; Empty: Create, then Carry
  Forward Last Plan.
- Ineligible state is badge text + icon + warning text, not colour (NFR-005); the warning is in
  the field's `aria-describedby` (today).
- 320 px: the heading action and the two Empty actions take full width below `xs` (NFR-006).

## Tests

Levels per ADR-001 (pure functions, hooks, components by role and name).

| Case | Level | The test asserts |
| --- | --- | --- |
| adapter: `200` carried, `200` `plan: null`, bad shape / bad `weekStart`, `400`, `401` ×2, timeout | unit | path and `no-store`; `{ weekStart, plan }`; `unexpectedFailure`; mapped `BffError`; never throws |
| `requireCarryForward`: carried, nothing to carry, carry fail, week fail, `session_*` on each | unit | `{ carried }` with `weekEnd` from `getWeekOf`; `{ carried: null }` with no week read; `null`; redirect |
| AC-1, AC-6, AC-7 gate | component | read only when `isCreate` (not on edit, past, finalized, beyond, other tabs, failed plan read); carried form; Empty Create-only; on a first load with a failed carry or week read one Load error and no Create/form; failed eligible and carry reads: one Load error; redirect propagates |
| AC-1 untouched Confirm | component | Confirm enabled, no `editForm.unchanged` / `orderOnly` hint; the `POST` body is `version: 0` with the carried Goals and values in source order |
| AC-1 Expected (D-06-15, R12) | component | the Expected read (`getExpectedAttention`, mocked as in `plan-form.spec.tsx`) is called with the carried Goal IDs in source order, an ineligible Goal included; each carried row's Expected cell shows the percent that read answered, not a stored or copied value |
| AC-1 block | component | banner title/text en and uk with range and version, Draft badge, Start from Empty Plan, rows in source order with values; no `POST`; focus unchanged; the page re-read is **not** held |
| Re-read hold | component | untouched page-opened draft: not held; held after the first edit (released when undone), while Confirm is in flight, after Carry Forward Last Plan, after Start from Empty Plan; untouched page-opened draft, Confirm in flight, a differing `carry` arrives (draft kept), the Confirm fails → that read's rows, banner and badges with no further read; an equal read instead → no remount |
| AC-2 re-read | component | a new `carry` at the same version with a carried Goal now archived under the untouched page-opened draft: badge, `form.refusedGoal`, Confirm `aria-disabled`; a newer version: banner and rows of it; a renamed Goal or Project at the same version: the new names; an equal read: no remount; `carried: null`: Empty Create-only; focus inside the form → page title; an edit, then a read with a Goal now archived (draft kept), then the edit undone → that read's rows, badge, Confirm `aria-disabled`, with no further read; a later equal read: no remount |
| AC-7 block | component | `carry={null}` first: heading + Load error, no Create, no form; then a successful `carry` → carried draft (or Empty), no focus move; after a successful read a `null` keeps the untouched draft, an edited draft and the Create form; under Empty a `null` → Load error (focus in the Empty state → page title), then a successful read opens as a first load |
| Empty re-read | component | Empty with Carry Forward Last Plan + `carried: null` → Create only; Empty Create-only + a carried plan → Carry Forward Last Plan, opening that plan; neither opens a form or moves the focus, except a focused Carry Forward Last Plan removed → Create Weekly Plan |
| AC-2 | component | badge + `form.refusedGoal`, `refused` count, Confirm `aria-disabled` and no request; after Remove, Confirm posts `version: 0` and the rows in order |
| `carriedRowsOf` | unit | order, names, `String` values, `refusal` per state, eligible → `null` |
| AC-3 untouched and edited | component | no dialog; no rows, banner, button; Create form; focus on Add a goal, Cancel when no Goal is offered; disabled while Saving |
| AC-4 | component | Cancel → two actions, focus Create; Create → empty form; Carry Forward Last Plan → banner + carried rows, focus rule |
| AC-1 server render | component | the carried block (with handles, so `DndContext` renders) rendered with `renderToString` then `hydrateRoot` shows no hydration mismatch (no recoverable error) and moves no focus |
| AC-4 Activity | component | `<Activity mode>` hidden → visible after Cancel, after Start from Empty, after an edit and after Discard Changes → carried draft of the latest read with its values, focus not moved; not while Confirm is in flight, after the plan was stored or from the Load error; a new `carry` keeps an edited or click-opened draft, its banner and its opening; Carry Forward Last Plan after a newer read opens that plan |
| AC-3 leave pending | hook | a Confirm started or Cancel pressed while `startEmpty` awaits `leave()` → block unchanged; a double press → one `leave()`, one new draft |
| AC-5 | component | untouched: a `GuardedLink` leaves with no dialog; value, add, remove, order-only: dialog; after Start from Empty: none until a row is added |
| strings | unit | `features/i18n/utils/messages.spec.ts` (existing parity) passes with the four keys |
| NFR-005, NFR-006: Start from Empty Plan, Carry Forward Last Plan focus ring, Tab order, 320 px | manual, deferred | keyboard pass and 320 px view of states `carried` and `carry-offer`: visible focus, no horizontal scroll |

Existing tests that keep covering reused behaviour: `plan-form.spec.tsx` "PlanForm refused Goals
(AC-4)" (row warning and blocked Confirm), `index.spec.tsx` "reads them once with the locale and
hands them to the create block, whose heading is the only h2 (AC-7)" (holds with
`{ carried: null }`).

## Open points

- PLANNING picks how "opened by the page", Saving and the leave-guard state reach the block.
- Pattern 13 says a create form holds the page re-read while open; the untouched page-opened
  carried draft is the exception (owner finding 1). A candidate for the pattern at acceptance.

## Feedback addressed

| Finding | Change |
| --- | --- |
| N2 (owner) | Re-read → Equal adds Goal `name` and `project.name`, so a rename redraws an untouched page-opened draft; Tests "AC-2 re-read" asserts it; the Open point is removed. |
