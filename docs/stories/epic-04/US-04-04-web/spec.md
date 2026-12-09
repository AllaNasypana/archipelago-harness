---
artifact_type: specification
story: US-04-04-web
layer: web
version: 2
status: APPROVED
updated_at: 2026-12-09T22:20:52Z
produced_by: spec-writer
inputs:
  - { path: docs/stories/epic-04/US-04-04-web/story.md, version: 5 }
  - { path: docs/stories/epic-04/US-04-04-web/context.md, version: 2 }
  - { path: docs/stories/epic-04/US-04-04-web/clarification.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-16-api/spec.md, version: 1 }
feedback:
  - { at: 2026-12-09T22:14:23Z, from: SPEC_REVIEW, key: context_gap }
risk: normal
---

# US-04-04-web — Add a Contribution from the Contributions List

## Summary

`/contributions` gains Add Contribution: a page-level form dialog, a new BFF `POST` with a
`requestId` per opening, refusals under fields, other failures in the dialog, a dialog leave guard.

## Acceptance criteria

- **AC-1** Given an eligible Goal (R1), when I choose Add Contribution (page header or the "No
  contributions this week" block), then the form dialog opens with Goal (shared `Select`, "Goal —
  Project", API order, none chosen), Date (`DatePicker`, value and `max` = api today, no `min`, no
  Clear), Hours and Minutes (empty text inputs, numeric keyboard, `maxlength` 2) and Note with a
  "{count} / 500" counter. With no eligible Goal the header has no Add and an empty list shows the
  no-Goal block with Go to Goals; existing rows stay listed. _(CF-01, CON-AC-01, 03, 06, 07, BR-013,
  BR-014, epic §3, §4, §6, ADR-014, D-04-08, 14, 16, 21, R11, R12, C1)_
- **AC-2** Given a submit with no Goal, a Duration that breaks C4 (Form) or a Note that breaks
  D-04-22, then each error shows under its field (one under Duration), Add Contribution stays
  enabled, the first failing field is focused and nothing is sent. Zod rules are tested on
  `contributionVectors.durationMinutes` and `.note` (incl. `stored`). _(CON-AC-02…05, BR-012,
  D-04-22, epic §2, ADR-004, C4, R13)_
- **AC-3** Given a valid submit answered with success (`201` or `200`), then the dialog closes,
  `['contributions']` is invalidated (the list re-reads), no notification appears and the focus
  returns per AC-7. One opening sends one `requestId`; a new opening, a new one. _(FR-022 AC 1, FR-049,
  CON-AC-11, NFR-003, NFR-005, ADR-016 §3, §6, ADR-019, epic §11, D-04-12, 24, R2, R3, C5)_
- **AC-4** Given a date refusal (BFF and data → `date` codes), then its message shows under Date;
  given a Goal refusal (`goalId` codes), then `.goalUnavailable` shows under Goal and the choices
  are re-read; a `400` shows each field error under its field; anything else (timeout, network,
  `5xx`, unknown code, a `requestId` error) shows the banner `.saveFailed` above the actions, no
  toast. Values and `requestId` stay in every case, also when the re-read leaves no eligible Goal
  (dialog open, no Goal offered, Goal error kept) or the list re-read replaces the empty block.
  _(FR-022 AC 3, CON-AC-07, 10, 12…17, CF-06, ADR-011, ADR-016 §6, D-04-20, 23, 27, R4, R5, R17,
  C2)_
- **AC-5** Given the session ended during the save, then the page is replaced through
  `useSessionEndedRedirect` (it disarms the guard first) and the dialog shows no error. _(R6,
  patterns 07, 11)_
- **AC-6** Given values that differ from the opening ones, when I close by Esc, an outside click or
  the close control, or press Back, then Unsaved Changes asks Stay on Page / Discard Changes with
  `dialogDescription`; Stay returns the focus into the form; Discard drops the values, closes the
  dialog and completes a Back. Reload or tab close gets the browser's confirmation. Links, the
  navigation, the language toggle and Log out are unreachable behind the modal (pattern 03; the
  pattern 12 dialog checks). Cancel, an unchanged or just-saved dialog closes without a question.
  While saving, Esc, outside click, close and Cancel do nothing; the submit keeps the focus.
  _(FR-050 AC 1, 2, D35, NFR-005, R7, R10, R16, C3)_
- **AC-7** Enter in Goal or Date opens it (10a), in Hours or Minutes moves to the next field, never
  submits; Enter in Note adds a line; Ctrl/Cmd+Enter in any field submits. The dialog opens with the
  focus on Goal and traps it; on any close it returns to the Add that opened it, else the page
  title (R9). At 320 px it is full width minus 16 px margins and scrolls inside; no
  horizontal page scroll. _(FR-051 AC 1–4, NFR-005, NFR-006, D-04-05, R8, R9)_

## Out of scope

- Daily-total warning (CON-AC-09): US-04-10-web. Status line for an entry outside the list
  (CON-AC-11, D-04-09): US-04-19-web. Add from Goal Details (FR-022, epic §5): US-04-12-web, no
  hook or prop for it now (R14). Total line refresh: US-04-06-web (C5). BR-015: Edit stories.
- Calendar marks, an earlier-week explanation box, a client future-date check beyond `max`
  (design Refused dates, D-04-23).
- FR-049 failure toast: replaced by the in-dialog banner (D-04-27).

## Design — web

### Route

- `(protected)/contributions/(list)/layout.tsx`; the dialog is local state (03, epic §5). The
  layout awaits only `resolveLocale` (06) and calls `preloadContributionForm()`.
- Tree: `AddContribution` (client root, no data) wraps `PageHeader`, `children` and the list.
  Slots, each a gate in `<Suspense>`: its `dialog` → `ContributionFormGate` (fallback `null`);
  header `actions` → `ContributionAddAction` (`null`); the list's new `empty` slot →
  `ContributionListEmptyGate` (`ContributionTableFallback`), shown on view `none` (as
  `GoalListEmptyGate`).
- Gates share the cached `requireContributionForm(locale)` → `{ today, goals } | null` (React
  `cache`, `redirectIfSessionEnded`; 06, 11): `requireToday` + `listGoals` `active`/`active` minus
  `project.archived`, API order (ADR-018). `requireToday` moves to shared code, not `lib/` (08).
- Goal refusal: `router.refresh()` in a transition (13; `03-api-reference/04-functions/use-router.md`: keeps the
  state of what stays mounted). BFF `POST` in `app/api/contributions/route.ts`
  (`03-api-reference/03-file-conventions/route.md`).

### Components

The open dialog has one owner per page, at a position no re-read changes (R17): `refresh()` and
the list's `none` → `rows` swap replace triggers and blocks, never the owner or the content. A
compound component (web AGENTS → Composition patterns): Radix Root/Trigger plus the `FormDialog`
close handle; no app Provider, server data as props only (05).

`features/contributions/components/` (08):

- `add-contribution.tsx` — client root: `FormDialog` around `children` and `dialog`.
- `add-contribution-trigger.tsx` — client: `FormDialogTrigger` + `Button` (`Plus`).
- `contribution-add-action.tsx` — server gate: trigger (`w-full sm:w-auto`) when Goals exist.
- `contribution-list-empty-gate.tsx` — server gate: Goals → `ContributionListEmpty` with the
  trigger as `action`; no Goal → `ContributionNoGoal`; `null` read → empty block, no action.
- `contribution-no-goal.tsx` — `StateBlock` (`Target`) + `ButtonLink outline` to Goals.
- `contribution-form-gate.tsx` — server gate: always `AddContributionDialog` (`form` or `null`).
- `add-contribution-dialog.tsx` — client: `ContributionForm` only while open (its hook mounts per
  opening); Goal options from the current `form` (`null` → none).
- `contribution-form.tsx` — `FormDialogContent`, fields, banner, `.form-actions`.

Also: `hooks/use-contribution-form.ts` (RHF + Zod, opening values, `requestId`, mutation,
outcomes, guard, lock, dismiss), `requests/post-create-contribution.ts`,
`schemas/contribution-form-schema.ts` (form + BFF body), `utils/to-duration-minutes.ts`,
`utils/parse-create-contribution-body.ts`, `utils/require-contribution-form.ts` +
`preload-contribution-form.ts` (`server-only`), `types.ts` (`GoalOption { id, label }`),
`constants.ts` (`GOAL_REFUSAL_CODES`), `index.ts`, new `server.ts` (for the route).

Shared:

- `components/ui/form-dialog.tsx` (new): `FormDialog` (Radix Root, open state, opener captured at
  open, `useFormDialog()` → `{ isOpen, close }`), `FormDialogTrigger`, `FormDialogContent`
  (`aria-modal`, `max-w-lg`, `w-[calc(100vw-2rem)]`, `max-h-[calc(100dvh-2rem)] overflow-y-auto`,
  `p-4 xs:p-6`; title row with close control `ghost iconSm` `X`; `isBusy` blocks Esc, outside click,
  close; `onDismiss` for the guarded close; initial focus on the first field, not
  `focusFirstControl`; on close `restoreFocus(opener)`: trigger, else page title).
- `DescriptionField` gains optional `max` and any field name; `form-fields.ts` gains
  `boundedTextField(max)` (`descriptionField` uses it).
- Leave guard (C3): `LeaveGuard.arm(onDiscard, scope: 'page' | 'dialog' = 'page')`,
  `useUnsavedChangesGuard(isDirty, onDiscard, scope?)`; `useLeaveGuardState` passes the scope to
  `UnsavedChangesDialog` (`description` / `dialogDescription`). No second guard.

### Form

Zod message = code; text `errors.<code>`; tests per ADR-001.

- `goalId` — `''` or not a UUID → `goal_required`.
- `date` — `YYYY-MM-DD` else `calendar_date`; a future day is the api's (`date_in_future`).
- `hours`, `minutes` — raw text → `durationMinutes` by C4: each trimmed, empty = 0 → not `^\d+$`
  or Hours > 24 → `duration_range` → Minutes > 59 → `minutes_range` → total not 1–1440 (vectors
  `durationMinutes`) → `duration_range`. Oracle: `2`/empty → 120; `24`/`00` → 1440; `24`/`01`,
  `0`/empty, `2.5`/`0`, `1a`/`0`, `-1`/`0`, `25`/`60` → `duration_range`; `1`/`60` →
  `minutes_range`.
- `note` — `boundedTextField(500)`: trim, ≤ 500 UTF-16 → `max_length`, `\p{Cc}` but tab/LF/CR →
  `control_characters`, `''` → `null` (vectors `note`, `stored`; D-04-22).
- `goalId` code in `GOAL_REFUSAL_CODES` → `.goalUnavailable` (C2); unknown → `errors.unexpected`.
- Register order Goal, Date, Hours, Minutes, Note (10a); Goal, Date via `Controller` + bare
  `register` slot. One Duration error under its `fieldset`; both inputs `aria-invalid` and
  `aria-describedby` it (else the hint).
- Editing a field clears its error (Hours/Minutes clear `durationMinutes`); `reValidateMode:
'onSubmit'`.
- `hasChanges` (R10): `goalId !== ''`, `date !==` opening today, or Hours, Minutes, Note not empty;
  arms the guard with scope `dialog`.
- Submit: `handleFormEnterKeyDown`; sync `useRef` lock; `Button isLoading keepFocus` until the
  dialog closes (R7); the banner clears at the next submit.
- `requestId` = `crypto.randomUUID()` when the form mounts (each opening, R2), kept on failure.
- BFF body, rebuilt, unknown keys stripped: `goalId` UUID, `date` calendar date, `durationMinutes`
  int 1–1440, `note` via `boundedTextField(500)` (absent/`null` → `null`), `requestId` UUID.
  Issues → `400 validation_failed` + `fieldErrors` (form codes); `requestId` or non-object → none.

### UI states

- Gates loading: no header Add; list skeleton. Gate read `null`: no Add anywhere (Open points).
- Default: Date = today, others empty, focus on Goal.
- Validation: errors under fields, submit enabled; counter `text-destructive` over 500.
- Saving: submit `isLoading`, focus kept; Cancel and close `aria-disabled`; Esc/outside ignored.
- Date refused: message under Date, focus on Date.
- Goal refused: message under Goal, focus on Goal, `router.refresh()`; the value stays until the
  new choices lack it, then `''`; the error stays until Goal changes. No eligible Goal left: the
  triggers go, the no-Goal block may replace the empty block, the open dialog stays (no Goal
  offered, error kept); its close focuses the page title.
- Save failed: `Banner tone="destructive"` (title only) above `.form-actions`; focus on submit.
- Success: `leave()`, dialog closes, focus per AC-3; when the re-read then replaces the empty
  block, the focus ends on the page title.
- Each settled outcome but `session_ended` invalidates `['contributions']` (ADR-016 §6).

### Design

- Mockups: `06-add-contribution.html` all states but Daily total; `01-contributions-list.html`
  Empty · this week, Empty · no active goal, Default. Layout classes from mockup 06 `form()`; no
  new token or shared class.
- Corrections: design README → Foundations Dialogs, Messages, Forms, Dates; EPIC-04 Form dialog,
  Refused dates, Empty states.

### Strings

`key` — `en` / `uk` (BR-032):

- `contributions.add.action` — Add Contribution / Додати внесок (trigger, title, submit)
- `contributions.form.close` — Close / Закрити
- `contributions.form.cancel` — Cancel / Скасувати
- `contributions.form.goal` — Goal / Ціль
- `contributions.form.goalPlaceholder` — Select a goal / Оберіть ціль
- `contributions.form.goalOption` — {goal} — {project} (both)
- `contributions.form.date` — Date / Дата
- `contributions.form.duration` — Duration / Тривалість
- `contributions.form.hours` — Hours / Години
- `contributions.form.minutes` — Minutes / Хвилини
- `contributions.form.durationHint` — From 1 minute to 24 hours. / Від 1 хвилини до 24 годин.
- `contributions.form.note` — Note (optional) / Нотатка (необов'язково)
- `contributions.form.notePlaceholder` — What did you work on? / Над чим ви працювали?
- `contributions.form.saveFailed` — Couldn't save the contribution. Try again. / Не вдалося
  зберегти внесок. Спробуйте ще раз.
- `contributions.form.goalUnavailable` — This goal can no longer receive contributions. Choose
  another goal. / До цієї цілі більше не можна додавати внески. Оберіть іншу ціль.
- `contributions.list.noGoal.title` — No active goal to add time to / Немає активної цілі, до
  якої можна додати час
- `contributions.list.noGoal.text` — A contribution belongs to an active goal of an active
  project. Create a goal, or reopen or restore one. / Внесок належить до активної цілі активного
  проєкту. Створіть ціль або відкрийте чи відновіть наявну.
- `contributions.list.noGoal.action` — Go to Goals / Перейти до цілей
- `errors.goal_required` — Select a goal. / Оберіть ціль.
- `errors.duration_range` — Enter a duration from 1 minute to 24 hours. / Вкажіть тривалість від
  1 хвилини до 24 годин.
- `errors.minutes_range` — Minutes must be from 0 to 59. / Хвилини мають бути від 0 до 59.
- `errors.date_in_future` — Future dates are not allowed. / Дати в майбутньому не дозволені.
- `errors.week_finalized` — The week of this date is finalized. Choose a date in an open week. /
  Тиждень цієї дати фіналізовано. Оберіть дату у відкритому тижні.
- `errors.goal_not_active_on_date` — The goal was not active on this date. / Ціль не була
  активною цієї дати.
- `unsavedChanges.dialogDescription` — You have changes that are not saved. If you close this
  form, they will be lost. / Ви маєте незбережені зміни. Якщо ви закриєте цю форму, їх буде
  втрачено.
- Reused: `fields.descriptionCounter`, `common.loading`, `errors.calendar_date`, `max_length`,
  `control_characters`, `unexpected`, `unsavedChanges.title|stay|discard`.

### BFF and data

`createContribution(body: CreateContributionRequestDto): Promise<Result<{ id: string }>>`
(`lib/api/create-contribution.ts`): `POST /api/v1/contributions` (`satisfies
CreateContributionData['url']`), `getLiveAccessToken`, `no-store`, `API_TIMEOUT_MS`; `201`/`200`
with a string `id` → ok (D-04-24); other body → `unexpected`. `apiFailure` `expected`:

- `400 validation_failed` (`goalId`, `date`, `durationMinutes`, `note`, `requestId`) → same, with
  `durationMinutes` codes → `duration_range`, `goalId` codes → `goal_required`.
- `401 session_invalid` / `session_expired` → `sessionFailureResponse` (AC-5).
- `422 date_in_future`, `409 week_finalized`, `422 goal_not_active_on_date` → same status,
  `fieldErrors: { date: [code] }`.
- `409 project_archived` / `goal_archived` / `goal_completed`, `404 goal_not_found`, `403 forbidden`
  → same status, `fieldErrors: { goalId: [code] }`.
- Anything else, timeout, network → `500 unexpected`.

Route `POST`: `withSameOrigin`; bad JSON or body → `400`; ok → `201 { id }`; `session_*` →
`sessionFailureResponse`; else `bffErrorResponse`; a throw → `unexpected`; nothing logged. Request:
`201` → `created`; `401` → `redirectIfEnded(json)` → `session_ended`; `fieldErrors` →
`field_errors`; else `unexpected`.

### Accessibility

- Tab order: close, Goal, Date, Hours, Minutes, Note, Cancel, submit (NFR-005); pattern 12 dialog
  checks, incl. the page-title fallback.
- Duration: `fieldset` + `legend` with the required mark; Hours, Minutes `label`s. Errors are text +
  `aria-invalid`; the banner is `role="alert"`.

## Open points

- The plan settles the `empty` slot, the `preload` read, the `requireToday` home and where
  `focusPageTitle` runs when a focused trigger unmounts.
- Assumption: a failed gate read hides Add with no message (no rule asks for an Error state).
- Promote at HUMAN_ACCEPTANCE: `FormDialog` (page-level owner, opener focus) and the dialog leave
  guard (03 / 10a); the in-dialog save failure (07, D-04-27); `boundedTextField` and the adapter's
  client-only codes `goal_required`, `duration_range`, `minutes_range` for Edit (US-04-07-web) (10a).

## Feedback addressed

- **F1** AC-6 names each FR-050 AC 1–2 exit: guarded or unreachable (R16).
- **F2** One page-level owner; gates swap triggers only; AC-4 adds the case (R17).
- **F3** Client-only codes in Promote (10a).
- **F4** UI states → Success: page-title end state; the plan names the mechanism.
- **F5** Named an assumption under Open points.
