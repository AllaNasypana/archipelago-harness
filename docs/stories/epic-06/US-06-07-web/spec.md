---
artifact_type: specification
story: US-06-07-web
layer: web
version: 5
status: APPROVED
updated_at: 2026-12-16T22:04:58Z
produced_by: spec-writer
risk: normal
inputs:
  - { path: docs/stories/epic-06/US-06-07-web/story.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-07-web/context.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-07-web/clarification.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-07-api/spec.md, version: 3 }
feedback:
  - { at: 2026-12-16T21:05:22Z, from: SPEC_REVIEW, key: changes_required }
  - { at: 2026-12-16T21:10:38Z, from: SPEC_REVIEW, key: changes_required }
  - at: 2026-12-16T21:51:27Z
    from: HUMAN_ACCEPTANCE
    comment: '1) key за weekStart на WeeklyPlanEdit і WeeklyPlanCreate + тест зміни тижня з відкритою формою; 2) конфлікт визначати відносно opened.version, а не живої версії; 4) чернетка лишається, якщо після відхилених Goals не вдалося перечитати eligible Goals; 5) open() скидає прапорець конфлікту, пізній 409 закритої форми ігнорується; 6) поля, Remove і Add a goal не редагуються під час збереження, фокус не губиться; F1, F2 з review.md'
  - { at: 2026-12-16T22:04:32Z, from: SPEC_REVIEW, key: changes_required }
---

# US-06-07-web — Edit a confirmed plan and save a new version

## Summary

Edit Plan opens the one plan form on the Current version; Save Changes sends `PUT` with the
opened `version`, the page re-reads (vN + 1, or the same version for an order alone). Retained
inactive Goals stay with a warning; `409 stale_write` shows the conflict warning.

## Acceptance criteria

- **AC-1** Given a confirmed plan of a plannable, not finalized week (`plan && canPlan`), when
  Edit Plan is pressed, then the card shows the badge "Editing v{n}", the line under the heading
  and the plan form with the Current version's Goals, Planned values and order, and never the
  conflict warning; Save Changes ("Save Changes", `Save` icon) is `aria-disabled` with the hint
  "Nothing has changed yet." until the draft differs from that version and `planAllocationOf`
  does not block it; then it is enabled with no hint (substantive change). Removing a Goal and
  adding it back with the same number at the same position is unchanged. Ctrl/Cmd+Enter on an
  unchanged draft sends nothing. Cancel (also on a changed draft) closes the form with no
  question and no request, shows the closed card and puts the focus on Edit Plan, or on the page
  title when the eligible Goals read is `null` (AC-7 card, no Edit Plan). Edit is page
  state; the URL does not change. A change of `week` with the Edit or the Create form open
  drops the form and its draft and shows the new week's card (gate keys, 10a). _(WF-AC-15; epic
  §2.2 15, §7 state 09, WF-04; FR-050 Cancel; FR-051; R2, R13, R14; C4)_
- **AC-2** Given a substantive change (a Goal added, removed or replaced, or a Planned value
  changed), when Save Changes is pressed, then the BFF receives `PUT` with `version` = the
  opened version and the Goals in form order with parsed numbers; Save stays loading
  (`isLoading`, Cancel disabled) until the page re-read lands; then the form closes, the read
  view shows what the server read gives (Current vN + 1, the "Original Plan v1 is kept" line),
  the focus is on the page title and no toast is shown. Also on a confirmed future week. While
  any save of the form (edit or create) is pending, nothing changes the draft and the focus
  stays: Planned fields are `readOnly`, Remove and the handles `aria-disabled` (`keepFocus`) and
  ignore clicks, Add a goal is disabled and, if it held the focus, hands it to the submit button.
  _(WF-AC-12, 13, 14, 20; FR-030; FR-049; epic §2.1 12, §2.2 13, 24, §3 Current Plan, §7 states
  10, 15; README No success notification; D-06-18; D-06-25 extended, Q2)_
- **AC-3** Given only the order differs from the opened version, then Save Changes is enabled
  with the hint "Only the order changed. Saving it does not create a new version."; the save
  sends the same `version` and the new order, and ends as AC-2 (form closed, read view of the
  server read with its unchanged badge and time, focus on the page title, no toast). A reorder
  together with a substantive change shows no hint. _(WF-AC-15; BR-020 D41; FR-030 D41; epic §3
  Order of Focus Goals, §4.3; README Where the order lives; D-06-16; R9)_
- **AC-4** Given a Goal of the opened version that the read marks Completed, archived or of an
  archived Project, then its row shows `GoalStateBadge` with that state and the warning "No
  longer active. It can stay in the plan because it was already confirmed."; it does not block
  Save, it can be kept (its number changed or not) or removed; the Add a goal Select offers only
  eligible Goals not in the rows, so a removed inactive Goal cannot come back. _(BR-022;
  GOAL-AC-31, 32; PRJ-BR-017; D-03-05, D-06-03, D-06-15, D-06-17; epic §4.3, §9; R3, R4, R5)_
- **AC-5** Given the save answers `409 stale_write`, also for an order-only save, then the form
  stays mounted with one warning "This plan was changed somewhere else and now has a newer
  version. Your changes were not saved." and Reload Current Plan; the Planned fields, Remove, the
  reorder handles and Add a goal are disabled, Save Changes stays `aria-disabled`, Cancel stays
  enabled; the page re-reads at once and nothing is sent again. The focus is on Save Changes
  whatever had it. Reload Current Plan closes the form, shows the read view of the re-read and
  puts the focus on the page title; while the re-read is pending it is loading and does nothing.
  Cancel closes the form with the focus as AC-1 Cancel. The conflict is judged against the
  **opened** version: when the re-read lands with a Current version other than the opened one
  the warning stays; only when it equals the opened one does the warning clear,
  `errors.unexpected` show as a toast, the draft become editable again and the focus stay on
  Save Changes. An outcome that arrives after its form closed (Cancel, Activity hide, week
  change, a new Edit) only re-reads the page (10a): no warning, no toast, no focus move.
  _(NFR-003; NFR-005; ADR-012 Refusal, Web; ADR-016 §6; README Conflict; epic §4.3, §9;
  web-patterns §7; C2)_
- **AC-6** Given a save refused otherwise, then the draft and its values stay and nothing
  retries: `409 project_archived | goal_archived | goal_completed` marks the rows of the newly
  added Goals named in `fieldErrors` with their state and "No longer active. Remove it or
  replace it to save the plan.", the status line counts them with the "save" wording, the focus
  goes to the first such row's field, the page re-reads the eligible Goals, no toast; if that
  re-read cannot read them, the form and its draft stay and the Select keeps the list it last
  had (the api still refuses an ineligible one), with no new message. `422 week_in_past |
  week_beyond_planning_range` and `409 week_finalized` are an error toast `saveFailed` with the
  week text (`weekRefused.*`); `400`, `5xx`, a timeout or a network error are the error toast
  `saveFailed` / `saveFailedText`; a `session_*` code redirects as the confirm does. _(BR-022;
  ADR-016 §6; FR-049; epic §9 "API validation/server error"; R10, R11, R12; C3)_
- **AC-7** Given a plan with `canPlan`, the gate reads the eligible Goals once with the locale
  and hands them to the edit block; given that read failed (`null`) and the form is closed, the
  card shows the heading (title only) and `WeekLoadError` once, with no badges, read view or
  Edit Plan. A week with a plan that cannot be planned reads none. _(ADR-019; C1; US-06-03-web
  AC-5)_

## Out of scope

- FR-050 / epic §2.2 14 Unsaved Changes on leaving: US-06-08-web. Cancel asks nothing (FR-050).
- FR-030 Version History, the History and Comparison tabs: other EPIC-06 stories.
- NFR-006 320 px of the edit form: deferred manual check → US-06-16-ops (R17).
- ADR-016 §6 / ADR-012 "invalidate the queries": the plan is a server-rendered prop, no TanStack
  query; the re-read is `router.refresh()` (§7 server-prop rule). A `5xx` or timeout keeps the
  draft and does not re-read.
- Epic §12 concurrency message and retry flow: decided by README Conflict and C2.
- The api contract: unchanged; D-06-11, D-06-12 are api-side.
- Create's failed eligible re-read after refused Goals: US-06-04-web behaviour, unchanged; item 4
  does not name Create.

## Design — web

### Route

`/[locale]/weekly-focus?week=…` (Plan tab), unchanged; Edit is client state (C4). Re-read:
`router.refresh()` in `useRefreshTransition` (`use-router.md` → `refresh()`: client `useState`
survives). BFF: `PUT` export beside `POST` in `app/api/focus/plans/[week]/route.ts`
(`01-app/03-api-reference/03-file-conventions/route.md`). Next.js keeps the page across a
`week` change, so the gate keys the plan blocks by the week (10a, search-param opening value).

### Components and files (`features/focus/`, web-patterns §8)

`WTG` = `components/week-tab-gate/`.

- `WTG/index.tsx` (`WeekTabGate`): `eligibleGoals` read when `isCreate` or `plan && canPlan`.
  `WeeklyPlanCreate` gets `key={view.weekStart}`. With a plan and `canPlan` it always renders
  `WeeklyPlanEdit key={view.weekStart}` with `title`, `week`, `plan`, `eligibleGoals`
  (`EligibleGoal[] | null`) and the server slots `badges={<PlanVersionBadges …/>}`,
  `view={<WeeklyPlanView …/>}` (§8 slot props), so a `null` re-read never unmounts an open form.
  The gate's eligible-read `WeekLoadError` is for `isCreate` only; the edit block renders its own.
- `WTG/weekly-plan-edit.tsx` (new, client): one call `useWeeklyPlanEdit(plan, eligibleGoals)`.
  Closed with Goals: `WeekTabHeading` (badges slot, `EditPlanButton` with `onClick`, `ref`), then
  the `view` slot. Closed with `null`: `WeekTabHeading` (title only) and `WeekLoadError`
  (`../week-load-error`). Open: heading with badge `editForm.badge`, the `editForm.line`
  paragraph (`text-sm text-muted-foreground`), both from `opened.version`; `PlanForm` with `edit`
  and the held Goals.
- `hooks/use-weekly-plan-edit.ts` (new) — the one owner of the edit state and every re-read:
  - `opened: PlanVersion | null`: snapshot of the live `plan` taken in `open()`; the badge, the
    line and `edit.current` read it, never the live prop.
  - Held Goals: the last non-null `eligibleGoals` (state adjusted during render, React "storing
    information from previous renders"); the form gets `eligibleGoals ?? held` (AC-6).
  - Edit session: `open()` starts one and clears the conflict flag; Cancel, Reload, the close
    after a save, the Activity hide (`useLayoutEffect` cleanup, 10a version-bound form) and
    unmount end it. `edit.onSaved`, `edit.onStale` and `onGoalsRefused` of an ended session
    only re-read (AC-5).
  - `useStaleEdit(plan.version)` (live version): `edit.onStale` calls `onStale(opened.version)`,
    so the end-of-re-read check compares the live version with the opened one (AC-5). Exposed as
    `edit.isStale`, `edit.isRereading`.
  - Own `useRefreshTransition` for `onSaved` and `onGoalsRefused`; `onSaved` alone sets an
    `isSaved` ref; where that transition stops pending with `isSaved` set: clear it, close, then
    `focusPageTitle()`. A goals-refused re-read leaves the form open.
  - `onReload`: close, then `focusPageTitle()`; no request. `cancel`: close, then focus Edit
    Plan, or `focusPageTitle()` when the live `eligibleGoals` is `null` (AC-1, AC-7).
  - close = `opened` null, session ended, flag cleared (`onSubmitStart`); `useRereadHold(isOpen)`
    (R16).
- `src/hooks/use-stale-edit.ts` (changed, shared): `onStale(baseline?: number)` — the end check
  compares the live `version` with `baseline ?? version` at `onStale`; `onSubmitStart` also drops
  a pending toast check (not `custom`). No caller passes an argument or clears mid-re-read;
  `use-stale-edit.spec.tsx` gains both cases.
- `WTG/edit-plan-button.tsx`: gains `onClick` and `ref`; look unchanged.
- `WTG/plan-form.tsx`: edit mode when `edit` is given: label `editForm.save`, `Save` icon; the
  change hint (`PlanFormHint`) in the actions row before Cancel (mockup `edit`); the conflict
  `Banner` above `.form-actions` while `isStale`; Select `disabled` while `isStale` or saving.
  Reads `isStale` from `usePlanForm` (F2), no `edit?.isStale` of its own.
- `hooks/use-plan-form.ts`: rows copied once at mount from `edit.current`; the change kind; Save
  blocked by `allocation.isBlocked`, `unchanged`, `isStale` or saving, and `onSubmit` refuses
  the same; returns `isStale`. At submit start, focus on Add a goal moves to the submit button.
  `add`, `remove`, `change` ignore calls while saving. Outcomes: `saved` → `edit.onSaved()`, lock
  and loading held; `stale` → `edit.onStale()`, loading ends, lock held, released when `isStale`
  goes true → false with the form open; others as AC-6. `saveRef` on the submit `Button`; an
  effect on `isStale` turning true focuses it (AC-5). Create mode otherwise unchanged.
- `WTG/plan-form-row.tsx`: badge from `refusal ?? retained`; renders `warning` from
  `usePlanFormRow` (F1), its id in `aria-describedby`; Planned field `readOnly` while saving,
  `disabled` in conflict; Remove `keepFocus` while saving, `disabled` while saving or in conflict;
  handle as today plus disabled in conflict.
- `hooks/use-plan-form-row.ts`: also returns `warning: string | null` — retained text, the edit
  or create refused text, or `null` (F1).
- `WTG/plan-status-line.tsx`: edit wording for `over`, `refused`, `needsReview` when editing.
- `utils/plan-change.ts` (new): `planChangeOf(opened: PlanGoal[], rows: PlanRow[]): PlanChange`
  — `substantive` when the Goal ID sets differ or a row's parsed value differs (unparsable text
  differs); else `order_only` when the ID sequence differs; else `unchanged` (R2).
- `utils/plan-rows-of.ts` (new): `planRowsOf(goals: PlanGoal[]): PlanRow[]` — value as text,
  `projectName` = `project.name`, `refusal: null`, `retained: planGoalState(goal)`.
- `utils/plan-refusal-of.ts` (new): `planRefusalOf(status, json, sent: ConfirmPlanBody,
redirectIfEnded): PlanRefusal` — `401` + `redirectIfEnded` → `session_ended`; `409` Goal code
  with `goalRefusalsOf` → `goals_refused`; a `WEEK_REFUSAL_TEXT` code → `week_refused`; else
  `failed`.
- `requests/post-confirm-plan.ts` (changed): `201` → `confirmed`, `409 stale_write` →
  `plan_exists`, the rest → `planRefusalOf`; its spec unchanged and green.
- `requests/put-save-plan.ts` (new): `putSavePlan(week, body: SavePlanBody, redirectIfEnded):
Promise<SavePlanOutcome>`; `200` → `saved`, `409 stale_write` → `stale`, the rest →
  `planRefusalOf`; a thrown `fetch` → `failed`.
- `schemas/save-plan-body-schema.ts` (new): the confirm body schema with `version` an integer
  ≥ 1. `utils/parse-save-plan-body.ts` (new), exported from `server.ts`.
- `types.ts`: `PlanRow.retained?: PlanGoalState | null`; `PlanChange`; `PlanRefusal` =
  `session_ended | goals_refused | week_refused | failed`; `ConfirmPlanOutcome` = `confirmed |
plan_exists | PlanRefusal`; `SavePlanOutcome` = `saved | stale | PlanRefusal`; `SavePlanBody`;
  `PlanEdit = { current; isStale; isRereading; onSaved; onStale; onReload }`; `PlanFormProps`
  = base & (create: `onConfirmed`, `onPlanExists` | `{ edit: PlanEdit }`).
- `lib/api/plan-refusals.ts` (new, `server-only`): `PLAN_EXPECTED`, `GOAL_REFUSALS`,
  `withRefusedGoals`, moved from `confirm-weekly-plan.ts` (its spec unchanged).
- `lib/api/save-weekly-plan.ts` (new): `saveWeeklyPlan(week, body):
Promise<Result<WeeklyPlanRead>>`, `PUT` on `SaveWeeklyPlanData['url']`, `200` checked with
  `toRead`.
- `app/api/focus/plans/[week]/route.ts`: `PUT = withSameOrigin(…)` (§11).
- `features/i18n/messages/en.json`, `uk.json`: `focus.plan.editForm.*`.

Reused: `PlanVersionBadges`, `WeeklyPlanView`, `WeekLoadError`, `GoalStateBadge`,
`PlanFormHint`, `planAllocationOf` (counts `refusal` only), `planGoalState`, `goalRefusalsOf`,
`useExpectedAttention`, `usePlanReorder`, `handleFormEnterKeyDown`, `useRefreshTransition`,
`useRereadHold`, `useErrorToast`, `focusPageTitle`, `Banner`, `Button`.

### Form

- Fields as US-06-02-web: `plannedAttentionSchema` (BR-019, D-06-10; spec iterates
  `weeklyPlanVectors.plannedAttention`; no new set).
- Body: `{ version: opened version, goals: rows in order, plannedAttention parsed }` (D-06-09,
  D-06-18). Initial focus: as Create (Add a goal, else Cancel).
- Submit lock: synchronous ref; released after `goals_refused`, `week_refused`, `failed`, and
  when `isStale` ends with the form open; held after `saved` until the form closes.

### UI states

- Read (closed): heading, badges, Edit Plan, read view. Edit · unchanged / order only /
  substantive / blocked: AC-1, AC-3 (blocked: the status line says why).
- Saving: AC-2. Conflict: AC-5. Refused / failed: AC-6. Eligible read failed, closed: AC-7.

Conflict: `Banner tone="warning"` (`role="alert"`, `TriangleAlert`), `title` =
`editForm.conflict`, no description, `action` = Reload (`Button` `outline` `sm`, `RefreshCw`,
`isLoading` = `edit.isRereading`); web-patterns §9, §7.

### Design

- Mockup `08-plan-confirmed.html` states `edit`, `edit-changed`, `edit-reordered`, `saved`,
  `inactive`, `edit-inactive`, `conflict`, `future-confirmed`; `weekly-focus.js` `planForm`.
- README: Plan form (one form), Where the order lives, Validation, Confirmed view, No success
  notification, Conflict, Messages; Actions: Save Changes the one primary, Cancel and Edit Plan
  `outline`. Epic §7 state 10 "confirmation feedback" → no toast (FR-049).
- Retained rows have no tint (R3). A read-only field keeps the `fieldSurface` look (as
  `DescriptionField readOnly`, US-05-03-web). No new token or class.

### Strings (`focus.plan.editForm`, `en` · `uk`)

- `badge`: "Editing v{version}" · "Редагування v{version}"
- `line`: "Saving a change of goals or numbers creates version {next}; version {version} and
  the Original Plan stay as they are. A new order alone is saved without a new version." ·
  "Збереження зміни цілей або чисел створить версію {next}; версія {version} і початковий план
  залишаться без змін. Сам лише новий порядок зберігається без нової версії."
- `save`: "Save Changes" · "Зберегти зміни"
- `unchanged`: "Nothing has changed yet." · "Ще нічого не змінено."
- `orderOnly`: "Only the order changed. Saving it does not create a new version." · "Змінено
  лише порядок. Його збереження не створює нової версії."
- `retainedGoal`: "No longer active. It can stay in the plan because it was already
  confirmed." · "Більше не активна. Може залишитися в плані, бо вже була підтверджена."
- `refusedGoal`: "No longer active. Remove it or replace it to save the plan." · "Більше не
  активна. Вилучіть або замініть її, щоб зберегти план."
- `status.over`: "The total is {percent}. Reduce it to {max} or less to save the plan." ·
  "Разом {percent}. Зменште до {max} або менше, щоб зберегти план."
- `status.refused` (plural): en `one` "{count} goal can no longer be planned. Remove or replace
  it to save the plan.", `other` "{count} goals can no longer be planned. Remove or replace
  them to save the plan." · uk `one` "{count} ціль", `few` "{count} цілі", `many` "{count}
  цілей", `other` "{count} цілі", each followed by " більше не можна планувати. Вилучіть або
  замініть, щоб зберегти план."
- `status.needsReview`: "{percent} of your attention is not allocated. You can save the plan;
  it will be marked Needs Review." · "{percent} уваги не розподілено. План можна зберегти; він
  матиме позначку «Потребує перегляду»."
- `conflict`: "This plan was changed somewhere else and now has a newer version. Your changes
  were not saved." · "Цей план змінено в іншому місці, і він має новішу версію. Ваші зміни не
  збережено."
- `reload`: "Reload Current Plan" · "Завантажити поточний план"

`{version}` = the opened version, `{next}` = it + 1, both `formatInteger`; `{percent}`, `{max}`
`formatPercent`; `{count}` `formatPlural` (ADR-020). Reused: `focus.plan.edit`, `form.cancel`,
`form.saveFailed`, `form.saveFailedText`, `form.weekRefused.*`, `form.status.missing`, `.full`,
`.noGoals`, `errors.unexpected`. Every key in both files (BR-032, §10).

### BFF and data

- Browser → BFF: `PUT /api/focus/plans/{week}`, JSON `{ version, goals[{ goalId,
plannedAttention }] }`; unknown keys stripped; `version` not an integer ≥ 1 or a bad shape →
  `400 { code: 'validation_failed' }`, no NestJS call.
- BFF → NestJS: `PUT /api/v1/focus/plans/{week}` (`saveWeeklyPlan`), Bearer from
  `getLiveAccessToken`, `no-store`, `API_TIMEOUT_MS`, body rebuilt from parsed fields (§7, §11).
- `200`: body shape-checked (`toRead`, plan present; D-06-13); the BFF answers `200` with no
  body (Q2); unreadable → `500 unexpected`. The page re-reads (D-06-25 extended).
- `409 stale_write` → `stale` (ADR-012; D-06-16, D-06-17). `409` Goal codes: `fieldErrors`
  `goals.<i>.goalId` kept only when every key is a sent index with a refusal code, else
  `unexpected` (D-06-14). `422` week codes, `409 week_finalized` → `week_refused` (D-06-08,
  D-06-14). `401 session_*`: `sessionFailureResponse`; client `useSessionEndedRedirect` (§7).
  `400`, `403`, `404`, `5xx`, timeout, network → `failed`. Session: no change on success.

### Accessibility

- Keyboard: Tab follows the visual order; Enter moves on, Ctrl/Cmd+Enter submits (FR-051);
  reorder by keyboard as US-06-06-web. Focus targets: AC-1, AC-2, AC-5.
- Save Changes uses `keepFocus`; the hint states in text why it is disabled.
- States are badge text plus a sentence, never colour alone (NFR-005, NFR-007); the conflict is
  `role="alert"`; the form table keeps US-06-02-web semantics.

## Open points

- Tests to add (ADR-001 Decision 2): `WTG/index.spec.tsx` — Edit (and Create) open on week A,
  `rerender` with the gate of week B → B's card, no form (AC-1); open edit block kept with its
  draft on a `null` re-read (AC-6); closed with `null` → one `WeekLoadError` (AC-7); open →
  goals refused → `null` re-read → Cancel → focus on the page title, one `WeekLoadError`, no Edit
  Plan (AC-1, AC-6, AC-7).
  `use-weekly-plan-edit.spec` — re-read with a version other than / equal to the opened one;
  `open()` after a hidden conflict; a late `stale` / `saved` after Cancel or hide (AC-5).
  `use-stale-edit.spec` — `baseline`, `onSubmitStart` dropping the check. `plan-form.spec` —
  while saving: field `readOnly` keeps focus, Remove `aria-disabled` and ignored, Add a goal
  disabled, its focus to the submit button (AC-2).
- A conflict re-read that makes the week unplannable or unreadable (plan read `null`) unmounts
  the edit block; the gate shows what its read gives. Accepted.

## Feedback addressed

SPEC_REVIEW v4:

- **F11** Cancel when the closed card has no Edit Plan (eligible read `null`, after goals refused
  or a conflict re-read): focus on the page title. AC-1 Cancel, AC-5 Cancel refers to it, hook
  `cancel`, test in Open points (`WTG/index.spec.tsx`).
- **F4, F5, F7, F12**: non-blocking, unchanged.
