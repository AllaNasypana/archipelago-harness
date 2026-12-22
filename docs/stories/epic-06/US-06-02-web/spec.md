---
artifact_type: specification
story: US-06-02-web
layer: web
version: 2
status: APPROVED
updated_at: 2026-12-16T16:14:59Z
produced_by: spec-writer
risk: normal
inputs:
  - { path: docs/stories/epic-06/US-06-02-web/story.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-02-web/context.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-02-web/clarification.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-02-api/spec.md, version: 2 }
feedback:
  - { at: 2026-12-16T16:12:38Z, from: SPEC_REVIEW, key: changes_required }
---

# US-06-02-web — Create and confirm a first weekly plan

## Summary

On a plannable week with no plan, Create Weekly Plan opens the plan form (page-state draft, Goals
from the gate's eligible list). Confirm posts `version: 0` through a new BFF route and re-reads the
page onto the confirmed view; a failure keeps the draft with a toast. Reusable by onboarding
(D-01-09).

## Acceptance criteria

- **AC-1** Given a week with no plan where `canPlan` holds (plannable, not finalized), when I press
  Create Weekly Plan:
  - The heading shows the "Draft · not saved" badge.
  - The Empty block gives way to the form: no row, Add a goal (the shared `Select`), Cancel and
    Confirm Weekly Plan. The focus is on Add a goal.
  - Given no eligible Goal at all, the form opens with the "All your active goals are in the plan."
    hint in place of Add a goal, and the focus is on Cancel.
  - The Select lists, as "Goal — Project", every eligible Goal of the gate's read that is not yet
    a row. Choosing one appends its row and focuses that row's Planned field.
  - A row has the Goal name (`th scope="row"`), the Project as a muted line, a text field named
    "Planned Attention: <goal>" (`inputMode="numeric"`, `%` beside it), and a `ghost` `icon`
    button named "Remove: <goal>".
  - Remove drops the row and focuses the next row's field, else Add a goal. The removed Goal is
    offered again.

  _(WF-AC-05; BR-022; README → Plan form, Tables, Actions; R3, R5, R6, R11; C1)_

- **AC-2** Given five rows, then the hint "A weekly plan has at most 5 goals. Remove one to add
  another." stands where Add a goal was. Given fewer rows but no Goal left to offer, then the hint
  "All your active goals are in the plan." stands there. A sixth Goal or a duplicate cannot be
  added. _(WF-AC-04; BRD A5; epic §9; README → Plan form; R4)_
- **AC-3** Given a draft, when I press Confirm Weekly Plan, or press Ctrl/Cmd+Enter in a field:
  - One `POST /api/focus/plans/<weekStart>` is sent with `{ version: 0, goals }`, the `goals` in
    row order. A whole-number text is sent as an integer, any other text as typed.
  - While it runs, Confirm shows its spinner and is `aria-disabled` (`keepFocus`); a second press
    sends nothing. Cancel is `aria-disabled` (`keepFocus`) too, and pressing it does nothing.
  - On `201`, `router.refresh()` runs in a transition and the form stays in Saving until the gate
    renders the confirmed view ("Original · Current v1"). The focus then moves to the page title
    (`h1#page-title`). No notification is shown.
  - Enter in a field or on the Select never submits (FR-051).

  _(WF-AC-11; FR-028; FR-049; FR-051; BR-020; Glossary Original Plan; §7 03; D-06-09; ADR-012 One
  name; D-06-25; README Confirmed view; README → No success notification;
  R9, R10, R12, R14; C2)_

- **AC-4** Given the confirm fails, by any refusal other than `409 stale_write` or a `session_*`
  code, a `5xx`, a timeout or a network error:
  - Every row and value stays, and Confirm and Cancel are usable again.
  - A `destructive` toast shows "Couldn't save the weekly plan" with "Your numbers are kept. Try
    again."
  - Nothing is resent and nothing is refreshed by itself.
  - The next press dismisses the toast first.

  _(epic §9 API validation/server error; FR-049; ADR-016 §6; NFR-003 D30; R13; C2, C4)_

- **AC-5** Given `409 stale_write` (the week was confirmed elsewhere), then a `warning` toast "This
  week already has a confirmed plan" / "It was confirmed elsewhere and is shown instead of your
  draft." is shown, then `router.refresh()` runs. Once the stored plan replaces the form, the focus
  moves to the page title. Given a `session_*` code, the page goes to Session Expired or Login
  (`useSessionEndedRedirect`) with no toast. _(ADR-012 Web; pattern 07; C3, A1)_
- **AC-6** Given the form, when I press Cancel, then the Empty state returns with no question and
  no request, and the focus is on Create Weekly Plan. A new Create opens an empty form. While the
  form is open or its own refresh is pending, the page re-read holds its `router.refresh()`.
  _(WF-AC-16; FR-050 Cancel; Glossary Draft; §7 01; epic §3 Draft, §2 decision 14; D-05-19; R2; C4)_
- **AC-7** Given a week with no plan where `canPlan` holds:
  - The gate reads every page of `GET /focus/eligible-goals`, following `nextCursor` (ADR-013).
  - A `session_*` failure redirects, as the plan read does.
  - Any other failure shows the heading and `WeekLoadError`, and no Create button.
  - Nothing reads the eligible Goals when the week has a plan, when `canPlan` fails, on a beyond
    week, or on the Comparison and History tabs.

  _(C1; ADR-019 Server gate; ADR-013 Unpaged lists; pattern 06 Errors)_

## Out of scope

Context quotes not met here:

- BR-019 bounds and total; §2 decisions 6, 7; FR-028 "total >100 disables"; §4.1 continuous total; §9 "0 selected
  Goals". These go to US-06-04-web (Total, status line, field message, Confirm `aria-disabled`,
  refusal mapping). Here the api refuses and AC-4 shows the toast (C2).
- WF-01 step 3, §7 state 02 "recommendations" → US-06-05-web.
- BR-020 D41, README "Where the order lives", the drag handle → US-06-06-web. The order sent here
  is the add order (R9).
- FR-050 Unsaved Changes dialog and the browser prompt; the Foundations → Forms leave rule →
  US-06-08-web.
- README Conflict, ADR-012 Web "conflict state" → Edit, US-06-07-web (first confirm: AC-5, C3).
- BR-020 Save Changes, §7 state 08 → US-06-07-web, US-06-10-web; BR-022 retained → US-06-07/09-web.
- §2 decision 3, §4.1 atomic Original, §8 server validation, BR-020 past weeks: the api enforces
  them. The web shows Create only when `canPlan` holds (R1).
- The epic's "Carried over" onboarding and D-01-09: the form takes callbacks (Components); the
  wizard step is US-06-15-web.
- NFR-005 visible focus, real Tab order; NFR-006 and the mobile gate at 320 px: real-browser rows
  deferred to US-06-16-ops (its AC-1, AC-3).
- README Plan form "Below `sm` a row stacks": not built (Design → Table; Open points).
- Met by the design: README Precedence, BR-032 (Strings), ADR-001 Decision 2 (Tests), D-06-13,
  ADR-014 Web (R14), NFR-007, Foundations → Templates, Messages, Mobile.

## Design — web

### Route

- The page `/[locale]/weekly-focus` under `(protected)` is unchanged. No URL state is added, since
  a draft is page state (R2).
- New BFF route `app/api/focus/plans/[week]/route.ts`, `POST`, with `RouteContext` params
  (`apps/web/node_modules/next/dist/docs/01-app/03-api-reference/03-file-conventions/route.md`).
- The re-read is `router.refresh()`, which keeps unaffected client state
  (`01-app/03-api-reference/04-functions/use-router.md`; `01-app/02-guides/preserving-ui-state.md`).

### Components (`features/focus/`, pattern 08)

- `components/week-tab-gate/index.tsx` (changed): when there is no plan and `canPlan` holds, the
  gate calls `requireEligibleGoals(locale)`.
  - `null` → the heading and `WeekLoadError`.
  - Otherwise → `<WeeklyPlanCreate title week={view.weekStart} eligibleGoals />`, in place of its
    own `WeekTabHeading` and Empty block.
  - Every other branch is unchanged.
- `components/week-tab-gate/weekly-plan-create.tsx` (`'use client'`): owns the Empty ↔ form switch.
  It renders `WeekTabHeading` (with the Draft badge while the form is open), then either the Empty
  `StateBlock` with Create Weekly Plan (moved here from `WeeklyPlanEmpty`, texts via `useI18n`), or
  `PlanForm`. One hook call.
- `components/week-tab-gate/weekly-plan-empty.tsx` (changed): keeps only the read-only "No
  confirmed plan" block (`canPlan` prop dropped) and stays a Server Component. Its spec's Create
  case moves to `weekly-plan-create.spec.tsx`.
- `components/week-tab-gate/plan-form.tsx` (`'use client'`): the reusable form. It is
  `<form noValidate onKeyDown={handleFormEnterKeyDown}>` holding the rows table, Add a goal or its
  hint, and `.form-actions`. It has no surface: the page that places it owns that (pattern 08).
- `components/week-tab-gate/plan-form-row.tsx`: one row.
- `hooks/use-weekly-plan-create.ts`:
  - `isOpen`, with `open()` (focus to Add a goal, else Cancel) and `cancel()` (focus to Create).
  - `useRereadHold(isOpen)` and `useRefreshTransition()`.
  - `handleStored()`: sets a `stored` ref, then `startRefresh(() => router.refresh())`. A
    `useLayoutEffect` cleanup guarded by that ref calls `focusPageTitle()` when the gate swaps in
    the plan. `h1#page-title` lives in `PageHeader`, outside the refreshed gate.
- `hooks/use-plan-form.ts`:
  - Rows state; add and remove, each with its focus move.
  - `useMutation` → `postConfirmPlan`, behind a synchronous `useRef` lock.
  - Toasts: `useErrorToast` for AC-4. For AC-5, `showErrorToast` directly, because the refresh
    unmounts the form (pattern 07).
  - The lock and `isSaving` hold from the press until the form unmounts after `confirmed` or
    `plan_exists`; they are released after `failed`. Cancel is guarded by `isSaving` (`keepFocus disabled`, click
    guarded, as `complete-goal-dialog.tsx`), so the form cannot unmount while
    a confirm runs.
- `requests/post-confirm-plan.ts`: `postConfirmPlan(week, body, redirectIfEnded):
Promise<ConfirmPlanOutcome>`; never rejects.
- `utils/to-planned-attention.ts`: `toPlannedAttention(text): number | string`. Text that is only
  digits after trimming becomes `Number(text)`; anything else is returned as typed.
- `utils/require-eligible-goals.ts` (`server-only`): `requireEligibleGoals(locale):
Promise<EligibleGoal[] | null>`, built like `requireWeeklyPlan` (`redirectIfSessionEnded`; `null`
  is the Load error).
- `schemas/confirm-plan-body-schema.ts` (Zod): `version` an integer; `goals` an array of
  `{ goalId: string, plannedAttention: number | string }`; unknown keys stripped.
- `utils/parse-confirm-plan-body.ts`: on a parse failure it returns
  `{ ok: false, error: { code: 'validation_failed' } }`.
- `server.ts` (new): re-exports `parseConfirmPlanBody`.
- `types.ts` (changed): `PlanRow = { goalId; name; projectName; plannedAttention: string }`;
  `ConfirmPlanOutcome` kinds `confirmed | plan_exists | session_ended | failed`.
- `constants.ts` (changed): `MAX_PLAN_GOALS = 5`, the README's UI limit (the api stays
  authoritative).

The form's props are `PlanFormProps = { week; eligibleGoals; onConfirmed(); onPlanExists();
onCancel() }`. The form neither navigates nor refreshes (D-01-09, R15). On this page,
`onConfirmed` and `onPlanExists` are both `handleStored`, and `onCancel` is `cancel`.

Placement: flat in `week-tab-gate/`, its only importer (pattern 08); US-06-15-web moves `plan-form`.

Reused: `Select`, `Input`, `Label`, `Button`, `StateBlock`, `WeekTabHeading`, `WeekLoadError`,
`useSessionEndedRedirect` and the helpers named above.

The Planned field is a bare `Input` named by `aria-label`, with `%` beside it as an `aria-hidden`
`text-sm text-muted-foreground` span, as the Update Progress field (`update-progress-form.tsx`;
R5). US-06-04-web adds its message and `aria-describedby`.

### Form

- **State.** A `PlanRow[]` in `useState`, empty at first. There is no react-hook-form and no Zod
  form schema, because the story has no client check (C2). US-06-04-web adds the Zod mirror of
  `weeklyPlanVectors` (US-06-02-api → Shared vectors).
- **Add a goal.**
  - A `Label` and a `Select`. `value` is always `""` and the placeholder is "Choose an active goal".
  - The options are `{ value: goalId, label: "Goal — Project" }` for every eligible Goal not in the
    rows. Above 8 options the list has search (pattern 10a).
  - Under it, the hint "{count} of 5 goals selected. Only active goals of active projects are
    listed."
  - At `MAX_PLAN_GOALS` rows, or when no option is left, the AC-2 hint replaces it.
- **Planned field.** Raw text; `toPlannedAttention` converts it in the request body only.
- **Submit.**
  - Confirm is `type="submit"`, `isLoading` and `keepFocus` from the press until the form unmounts
    after a `201` (pattern 10a).
  - The guard is a `useRef` lock.
  - Ctrl/Cmd+Enter calls `requestSubmit()`. Enter follows `handleFormEnterKeyDown`; on the Select
    trigger it opens the list (D-03-37).
- **Focus.** Each action moves the focus as follows:
  - Create → Add a goal, or Cancel when no Goal is offered (AC-1). The form is the trigger's
    target, not a state change, so 9a's page-title rule does not apply.
  - Add → the new row's field, after the Select's close auto-focus.
  - Remove → the next row's field, else Add a goal.
  - Cancel → Create Weekly Plan. Its trigger is back on the page (pattern 9a).
  - `201` and `409 stale_write` → the page title, once the gate shows the plan.

### UI states

- **Loading:** `WeekTabFallback` (unchanged). **Empty (`canPlan`):** Create opens the form.
- **Draft, no Goal:** the heading with the Draft badge, Add a goal and its hint, Cancel, and
  Confirm (enabled, C2). No table.
- **Draft:** the rows table above Add a goal; five Goals or none left → the AC-2 hint.
- **Saving:** Confirm has a spinner and is `aria-disabled` and `aria-busy`; Cancel is
  `aria-disabled`.
- **Save failed / Plan exists:** AC-4 / AC-5. **Confirmed:** the US-06-03-web read view.
- **Eligible read failed:** the heading and `WeekLoadError` (AC-7).

### Design

- **Mockups.** `01-plan-draft.html` (`empty`, `draft-empty`, `draft`, `max`, `full`, `saving`,
  `save-error`, `future-draft`), `08-plan-confirmed.html` (`confirmed`); markup and copy from
  `weekly-focus.js` (`planForm`, `planSection`, `text`).
- **Table.** Follows `planForm`, without the order handle and Expected columns (R7), and without
  its `max-sm:block` / `max-sm:grid` stacking (README Foundations → Tables wins).
  - `div.overflow-hidden.rounded-lg.border` around `table.data-table`, which has
    `aria-labelledby={WEEK_TAB_TITLE_ID}`.
  - Three columns at every width; `table`, `thead`, `tr`, `th`, `td` keep their table display,
    and the header row stays visible, as `plan-table.tsx`.
  - Headers: `columns.goal` (Focus Goal), `form.planned` (`w-24`), and `form.actions` (`sr-only`,
    `w-11`).
  - Rows: `data-table-skeleton-row align-top`. The Goal `th` uses `wrap-anywhere` with the Project
    as `data-table-meta`; the field is `w-20`; Remove is the icon button.
  - At 320 px the Goal column takes the rest and wraps, so nothing scrolls horizontally.
- **Add a goal.** Sits in `flex w-full flex-col gap-1.5 sm:max-w-sm`. The hints are `.hint-line`
  with an `Info` icon.
- **Actions.** `.form-actions`: Cancel (`outline`), then Confirm Weekly Plan (`default`, `Check`
  icon). The Draft badge is `badge badge-neutral` in the heading's badges slot (R11).
- **Later stories.** Status line and Total (US-06-04-web); Expected hint (US-06-05-web).
- **Styles.** No new token; a repeated class set moves to `components.css` (pattern 09).

### Strings (`focus.plan.form.*`, en / uk)

- `draftBadge`: Draft · not saved / Чернетка · не збережено
- `addGoal`: Add a goal / Додати ціль
- `addGoalPlaceholder`: Choose an active goal / Оберіть активну ціль
- `addGoalHint`: {count} of 5 goals selected. Only active goals of active projects are listed. /
  Обрано {count} з 5 цілей. У списку лише активні цілі активних проєктів.
- `goalOption`: {goal} — {project} / {goal} — {project}
- `maxGoals`: A weekly plan has at most 5 goals. Remove one to add another. / Тижневий план містить
  щонайбільше 5 цілей. Вилучіть одну, щоб додати іншу.
- `noGoalsLeft`: All your active goals are in the plan. / Усі ваші активні цілі вже в плані.
- `planned`: Planned / Заплановано
- `plannedFor`: Planned Attention: {goal} / Запланована увага: {goal}
- `remove`: Remove: {goal} / Вилучити: {goal}
- `actions`: Actions / Дії
- `cancel`: Cancel / Скасувати
- `confirm`: Confirm Weekly Plan / Підтвердити тижневий план
- `saveFailed`: Couldn't save the weekly plan / Не вдалося зберегти тижневий план
- `saveFailedText`: Your numbers are kept. Try again. / Ваші числа збережено у формі. Спробуйте ще
  раз.
- `planExists`: This week already has a confirmed plan / Цей тиждень уже має підтверджений план
- `planExistsText`: It was confirmed elsewhere and is shown instead of your draft. / Його
  підтверджено в іншому місці, і він показаний замість вашої чернетки.

`{count}` uses `formatInteger`. `planned` is the form's column header (mockup uk "Заплановано";
the read view's `columns.plannedShort` is "План"). The Goal header reuses `columns.goal`. Other copy
is the mockup's; `planExists*` is new (C3).

### BFF and data

- `lib/api/list-eligible-goals.ts`: `listEligibleGoals(): Promise<Result<EligibleGoal[]>>`.
  - Follows `nextCursor` as `listProjects` does; a repeated cursor is `unexpected`.
  - `EligibleGoal = { goalId; name; projectName }`, from `EligibleGoalResponseDto`.
  - Its path `satisfies ListEligibleGoalsData['url']`.
  - Expected failures: `401 session_*` only.
- `lib/api/confirm-weekly-plan.ts`: `confirmWeeklyPlan(week, { version, goals }):
Promise<Result<WeeklyPlanRead>>`.
  - `POST` with JSON, the body rebuilt from those keys; its path
    `satisfies ConfirmWeeklyPlanData['url']`, with `week` inserted through `encodeURIComponent`,
    as `get-weekly-plan.ts` does.
  - A `201` is parsed with `toRead`; an unreadable one, or one with `plan: null`, is `unexpected`
    (D-06-13).
  - Expected: `401 session_invalid` / `session_expired` and `409 stale_write`; `fields: []`.
- `lib/api/get-weekly-plan.ts` (changed): exports `toRead`. Nothing else changes.
- `app/api/focus/plans/[week]/route.ts`: `POST = withSameOrigin(...)`.
  - It parses the body; an invalid one gets `400 { code: 'validation_failed' }` with no NestJS
    call.
  - The awaited `week` param goes to `confirmWeeklyPlan`, which encodes it; the api validates it.
  - `ok` → `201` with an empty body, since the page re-reads (D-06-25).
  - A failure → `sessionFailureResponse(result)`; a throw → `500 unexpected`.
- `requests/post-confirm-plan.ts` maps the answer to an outcome:
  - `201` → `confirmed`.
  - `409` with `code: 'stale_write'` → `plan_exists`.
  - `401` where `redirectIfEnded(json)` is true → `session_ended`.
  - Anything else, or a throw → `failed`.

Rules the BFF follows:

- **Errors.** The client maps by `code` (pattern 07). Every other api failure (`400` with keys
  such as `goals.0.plannedAttention`, `403`, `404`, `422`, other `409` codes) reaches the browser
  as `500 unexpected`. US-06-04-web widens `expected` and `fields`.
- **Planned text.** Sent as typed (C2); shape only, no BR-019 bound (epic §8).
- **Session.** `sessionFailureResponse` on `session_*`; full-page redirect (patterns 07, 13).
- **Cache.** No TanStack query to invalidate (ADR-019 Server gate); a pending `useMutation`
  holds the re-read (`useIsMutating`).

### Accessibility

- **Keyboard path.** DOM order: Add a goal, each row's field and Remove, Cancel, Confirm (FR-051).
- **No color alone.** Saving is `aria-busy` with `common.loading`; the Draft badge is text.
- **320 px.** See Design → Table (NFR-006); real-browser check in US-06-16-ops.

## Tests (for planning)

New unless marked existing; under `features/focus/` unless `lib/` or `app/`.

- **AC-1**
  - `week-tab-gate/weekly-plan-create.spec.tsx`: Create focuses Add a goal; with zero eligible
    Goals it focuses Cancel.
  - `week-tab-gate/plan-form.spec.tsx`, using the pattern 12 Select setup: names, rows, focus;
    zero eligible Goals shows the `noGoalsLeft` hint and no Select.
  - `hooks/use-plan-form.spec.tsx` (`renderHook`).
- **AC-2**
  - `plan-form.spec.tsx`: both hints, in `en` and `uk`.
- **AC-3**
  - `utils/to-planned-attention.spec.ts`: `'50'`, `' 7 '`, `'050'`, `''`, `'0.5'`, `'5%'`, `'abc'`.
  - `requests/post-confirm-plan.spec.ts`.
  - `plan-form.spec.tsx`: the body in row order; one request on a double press; Enter does not
    submit and Ctrl+Enter does; while the confirm is pending, Cancel has `aria-disabled="true"`
    and a click does not call `onCancel`.
  - `weekly-plan-create.spec.tsx`: the refresh runs in a transition, the page title is focused,
    no toast is shown.
- **AC-4**
  - `plan-form.spec.tsx`: the toast text; the rows are kept; Confirm and Cancel are usable again;
    no second `fetch` and no refresh; the next press dismisses the toast.
- **AC-5**
  - `plan-form.spec.tsx` and `weekly-plan-create.spec.tsx`: a warning toast, then the refresh; no
    toast on `session_ended`.
- **AC-6**
  - `weekly-plan-create.spec.tsx`: Cancel returns Empty, focuses Create and sends no `fetch`; the
    form reopens empty; the re-read hold is set while the form is open.
  - `week-tab-gate/weekly-plan-empty.spec.tsx` (existing): keeps the read-only case only.
- **AC-7**
  - `week-tab-gate/index.spec.tsx` (existing): when the eligible Goals are read, the failure case,
    and the redirect.
  - `utils/require-eligible-goals.spec.ts`.
  - `lib/api/list-eligible-goals.spec.ts`: pages, a repeated cursor, errors.
- **BFF**
  - `lib/api/confirm-weekly-plan.spec.ts`: a `week` with a `/` (and a `?`) stays one encoded path
    segment, as the `getWeeklyPlan` case "URL-encodes the week so it cannot add a path segment or
    a parameter"; a `201` with `plan: null` is `unexpected`; the error mapping.
  - `app/api/focus/plans/[week]/route.spec.ts`: the same-origin `403`, the body parse, the error
    mapping.
  - `app/api/focus/plans/[week]/route.int-spec.ts`: `fetch` stubbed (pattern 12).
  - `utils/parse-confirm-plan-body.spec.ts`.
  - `features/server-entries.spec.ts`, `features/i18n/utils/messages.spec.ts` (existing) pass.
- **Deferred** (to `tests.md` → Deferred manual checks, US-06-16-ops AC-1 and AC-3)
  - The real keyboard path and visible focus.
  - The five-Goal form at 320 px, in `en` and `uk`.

## Open points

- **No eligible Goal at all.** The form opens with the "All your active goals are in the plan."
  hint, which reads oddly for an empty plan. No copy is invented; the owner may ask at acceptance.
- **Row stacking below `sm` (owner).** README Plan form says a row stacks below `sm` (field under
  the Goal); Foundations → Tables says table elements keep their display. Stacking needs `tr`/`td`
  to leave table display, so both cannot hold; this spec keeps the table display (three columns).
- **`MAX_PLAN_GOALS`** mirrors the api's `MAX_FOCUS_GOALS`; US-06-04-web may move it to its Zod
  schema.

## Feedback addressed

- **F1** (b): Cancel `aria-disabled` while saving (AC-3, AC-4, hook); tested; poll claim removed.
- **F2** Design → Table: three columns, table display kept, no stacking; conflict under Open points.
- **F3** `confirmWeeklyPlan` encodes `week`; `confirm-weekly-plan.spec.ts` case with `/`.
- **F4** AC-1 zero-eligible case; tests in both spec files.
- **F5** Goal header is `columns.goal`.
- **F6** Taken: `201` with `plan: null` → `unexpected`, tested.
- **F7** Kept as Open point for the owner.
