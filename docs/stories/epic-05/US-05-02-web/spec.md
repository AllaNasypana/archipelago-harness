---
artifact_type: specification
story: US-05-02-web
layer: web
version: 3
status: APPROVED
updated_at: 2026-12-12T17:13:29Z
produced_by: spec-writer
risk: normal
inputs:
  - { path: docs/stories/epic-05/US-05-02-web/story.md, version: 2 }
  - { path: docs/stories/epic-05/US-05-02-web/context.md, version: 1 }
  - { path: docs/stories/epic-05/US-05-02-web/clarification.md, version: 1 }
  - { path: docs/stories/epic-05/US-05-02-api/spec.md, version: 2 }
feedback:
  - { at: 2026-12-12T17:05:03Z, from: SPEC_REVIEW, key: changes_required }
  - {
      at: 2026-12-12T17:11:28Z,
      from: HUMAN_SPEC_APPROVAL,
      comment: "1-6. Owner's choices on the six chat-review points: (1, was F3) hasChanges compares the number, not the text: changed when the parsed number differs from the opening percentage (or the text is invalid), or the Note is not empty; '040' against an opening 40 is not a change. (2, was F4) Remove the 403/404/409/422 codes from the BFF adapter lib/api/update-goal-progress.ts until US-05-03-web: it knows only 401 session_*, everything else is unexpected. (3, 6) Keep C1 as is: no change. (4) Keep the Note length rule for US-05-06-web: no change. (5) The file is at 17961 of 18000 bytes: shorten the text if the edits do not fit.",
    }
---

# US-05-02-web — Update a Goal's progress from Goal Details

## Summary

Goal Details gets Update Progress, a local form dialog saving through the new BFF
`PATCH /api/goals/[id]/progress` → `updateGoalProgress`; a failure stays in the dialog.

## Acceptance criteria

- **AC-1** Given an Active Goal, not archived, whose Project is not archived, then the Progress
  heading row has an `outline` Update Progress (full width below `xs`). At 100% it stays, and Mark
  as Completed stays the one primary page action. With no Event, the empty history also shows a
  primary Update Progress. A Completed or archived Goal, or a Goal of an archived Project, has
  neither button; after Reopen or the needed Restore, the page re-read shows them.
  _(PRG-AC-03, 22, 23, 24, 26, 27, 28; §3.1; README → Goal Details, Empty history; §6 rows 01, 07,
  09–11, 13; BR-009, BR-010, BR-011)_
- **AC-2** Given either button, when it is activated, then the dialog opens without a URL change.
  It has the title "Update Progress" and shows, from the opening read:
  - the Goal with its Project and the current percentage;
  - New progress as a slider (0–100, step 1) and a numeric text field, both starting at the
    current value;
  - the Note (optional) with its "n / 500" counter.

  A valid value typed in the field moves the slider. Invalid text leaves the slider at the last
  valid value. Moving the slider replaces the text. The focus starts on the slider.
  _(PRG-AC-04, 05; §3.2; README → Update Progress dialog, Dialogs; §6 rows 02, 05; R4, R10)_

- **AC-3** Given a valid value that differs from the current one (higher or lower, to or from
  100), with or without a Note, when Save Progress is pressed, then:
  - it is sent once, with no confirmation;
  - the dialog closes;
  - the Progress value and bar and the history show the new value with no reload and no
    notification;
  - the focus returns to the Progress section's button, or goes to the page title when the dialog
    was opened from the empty history.

  _(PRG-AC-06, 07, 10, 11, 22; BR-016; FR-049; D-02-22; PF-01–03; §6 rows 05, 15; C2)_

- **AC-4** Given a save that ends in a `5xx`, a timeout, a network error, a BFF `400`, or an api
  `400`, `403`, `404`, `409` or `422`, then:
  - the dialog stays open with the percentage text, the slider and the Note kept;
  - a destructive banner "Couldn't save the progress. Try again." shows above the actions;
  - the focus is on Save Progress, which stays enabled;
  - nothing is repeated on its own;
  - the next press sends the same opening `version` again.

  A `session_*` answer takes the session-ended redirect, with no banner. _(PRG-AC-38; PF-10;
  ADR-012; ADR-016 §6; D-04-27; C1)_

- **AC-5** Given changed values (the parsed number differs from the opening percentage, the text
  is invalid, or the Note is not empty; `040` against 40 is unchanged), when the dialog is closed by Esc, an outside click or the close control, or the
  page is left, then Unsaved Changes asks Stay on Page / Discard Changes.
  - Unchanged values close with no question; a value moved away and back is unchanged.
  - Cancel closes with no question.
  - While saving, Cancel, the close control, Esc and an outside click do nothing.
  - Enter moves from the slider to the field and from the field to the Note, and never saves; in
    the Note it adds a new line.
  - Ctrl/Cmd+Enter in any field saves.

  _(FR-050 D35, FR-051 D37; README → Forms; NFR-005; C3; R5, R7)_

- **AC-6** Given `PATCH /api/goals/[id]/progress`, then:
  - a foreign `Origin` gets `403 origin_not_allowed`;
  - a `progress` that is not a JSON integer 0–100, a `note` that is neither a string nor `null`,
    or a `version` that is not an integer 1–2147483647 gets `400 validation_failed`, with no call
    to NestJS;
  - a valid body is rebuilt as `{ progress, note, version }` (absent `note` → `null`, the Note as
    sent, unknown keys dropped) and sent to `updateGoalProgress`;
  - `200` answers `200 { id }`; a failure answers the mapped `BffError` with its status, and a
    `session_*` code also ends the session.

  _(patterns 07, 11; AGENTS.md §3.3, §3.5; C1, C4)_

## Out of scope

- Validation messages, Save disabled, the "current value" line, the form-level Zod schema and
  the Note mirror (`progressVectors.note`): US-05-06-web.
- The stale and refused dialog states: US-05-03-web; until then every `409`/`422` is AC-4 (C1).
- No `requestId`: `version` makes a repeat safe (ADR-016 Consequences; NFR-003 D30).
- The epic-wide keyboard pass in Chrome, Firefox and Safari: US-05-07-ops (D-05-06; NFR-005 (4)).
- No `/progress` route (epic §1, §6).

## Design — web

### Route

- No new page; Goal Details' gate still reads the Goal (pattern 06).
- New `app/api/goals/[id]/progress/route.ts`, `PATCH` with `withSameOrigin`, `params` a promise
  (`01-app/03-api-reference/03-file-conventions/route.md`), as `app/api/goals/[id]/route.ts`.
- The Goal re-read is `router.refresh()` in `startTransition`
  (`01-app/03-api-reference/04-functions/use-router.md`; pattern 13).

### Components (pattern 08; flat in `goal-details-gate/`, the only importers)

- `goal-details.tsx` (change): wraps `GoalProgress` and `GoalProgressHistory` in `UpdateProgressDialog`; passes both `canUpdateGoalProgress(goal)`.
- `update-progress-dialog.tsx` (new, client): `FormDialog` above its `children` (both triggers), then a part reading `useFormDialog().isOpen` that mounts `UpdateProgressForm` per opening (as `GoalContributionDialog`). Props: `goal: { id, name, projectName, progress, version }`.
- `update-progress-trigger.tsx` (new, client): `FormDialogTrigger asChild` + `Button` (`SlidersHorizontal` icon). `isEmptyHistory` picks the look: section `variant="outline"` `w-full xs:w-auto`; empty history `variant="default"` + `data-empty-history`.
- `update-progress-form.tsx` (new, client): UI only: `FormDialogContent` (title `updateProgress`, `isBusy`, `onDismiss`) + `<form noValidate onKeyDown={handleFormEnterKeyDown}>`; one `useUpdateProgressForm` call.
- `goal-progress.tsx` (change, server): New heading row with the h2 and an optional `action` slot (the trigger when eligible).
- `goal-progress-history.tsx` (change): New optional `emptyAction` prop, passed to the `view === 'none'` `StateBlock` as `action`.

Form markup, in tab order:

1. **Goal.** As `ContributionFormView`'s fixed Goal (`role="group"`, `readonly-field`, `Target`
   icon, Project in a muted `text-xs` line); then "Current progress:" `formatPercent(current)`.
2. **New progress.** `fieldset.field-group` with legend "New progress" and the required asterisk.
   - A native `input type="range"` (`min 0`, `max 100`, `step 1`, `aria-labelledby` the legend),
     with classes `focus-ring block h-5 w-full cursor-pointer rounded-full accent-primary`.
     Under it, `formatPercent(0)` and `formatPercent(100)`, `aria-hidden`.
   - An `Input`: `inputMode="numeric"`, `autoComplete="off"`, class `numeric`, `aria-label`
     "New progress, percent", with the `%` suffix `aria-hidden` (mockup 02).
3. **Note.** `DescriptionField` (`max={NOTE_MAX}`, label "Note (optional)", placeholder "What
   changed?").
4. **Banner.** `Banner tone="destructive"` when the save failed.
5. **Actions.** `.form-actions`: Cancel (`outline`, `keepFocus`, disabled while busy), then Save
   Progress (`type="submit"`, `isLoading` while busy, `keepFocus`).

Hooks, utils, requests (feature `goals`):

- `hooks/use-update-progress-form.ts`: `useUpdateProgressForm(goal)` →
  `{ register, sliderValue, handleSliderChange, noteLength, isNoteOverLimit, hasSaveFailed, isBusy, submitRef, onSubmit, handleCancel, handleDismiss }`.
  - `useForm` holds `progress` (text) and `note`.
  - The opening `id`, `progress` and `version` are fixed in `useState` initializers: a refresh
    never swaps them (R9).
  - `sliderValue` is the last value `parseProgressText` accepted.
  - The guard is `useUnsavedChangesGuard(hasChanges, close, 'dialog')`; `hasChanges` (C3) is
    `parseProgressText(text) !== openingProgress || note !== ''` (invalid text → `null` counts).
  - A synchronous `useRef` submit lock (pattern 10a).
- `utils/parse-progress-text.ts`: `parseProgressText(text: string): number | null`. Only
  `^\d{1,3}$` with a value ≤ 100 gives a number. `''`, `'1.5'`, `'-1'`, `'1e2'`, `' 5'`, `'0x10'`
  and `'101'` give `null`; `'040'` gives 40. Nothing is rounded. Its spec iterates `progressVectors.progress`
  on `String(value)`: every accept gives the value, every reject gives `null` (ADR-004).
- `utils/goal-view-state.ts` (change): `canUpdateGoalProgress(goal: Goal): boolean` =
  `status === 'active' && isGoalEditable(goal)`.
- `requests/patch-update-goal-progress.ts`:
  `patchUpdateGoalProgress(id, body, redirectIfEnded): Promise<UpdateGoalProgressOutcome>`.
  It never rejects. The outcome is `updated` on `200`; `session_ended` on a `401` that
  `redirectIfEnded` accepts; `unexpected` otherwise.
- `types.ts` (change): `UpdateGoalProgressOutcome` (`kind`: `updated`, `session_ended`,
  `unexpected`); `UpdateGoalProgressBody` (`progress: number | string`, `note: string | null`,
  `version: number`).
- `schemas/update-goal-progress-schema.ts`: `updateGoalProgressRequestSchema` (Zod) with:
  - `progress`: `z.number().int().min(0).max(100)`;
  - `note`: `z.string().nullable()`, where absent → `null`;
  - `version`: as `updateGoalRequestSchema`, `1..GOAL_VERSION_MAX`.

  Unknown keys are stripped. Its spec iterates `progressVectors.progress` (accept and reject, valid
  `version`; ADR-004). `note` has no length or control rule, so `progressVectors.note` does not
  apply: the api is the authority (D-05-05); the Note mirror is US-05-06-web's.

- `utils/parse-update-goal-progress-body.ts`: `parseUpdateGoalProgressBody(json)` →
  `{ ok: true; data } | { ok: false; error: { code: 'validation_failed' } }`, exported from
  `server.ts`.

Shared move (pattern 08, "≥2 features"): `NOTE_MAX = 500` moves from `contributions/constants.ts`
to `lib/utils/description-length.ts`, beside `DESCRIPTION_MAX`. Its four importers in
`contributions` follow: `schemas/contribution-form-schema.ts`,
`components/contribution-form-view/index.tsx`, `hooks/use-contribution-form.ts`,
`hooks/use-edit-contribution-form.ts`.

### Form and save

- **Body.**
  - `progress` = `parseProgressText(text)` when it is not `null`; otherwise the raw text, which the
    BFF refuses with `400` (C1).
  - `note` = `null` for `''`, otherwise the text as typed, with no trim (C4).
  - `version` = the opening `version`.
- **Submit.** The hook ignores the press when it is locked or already succeeded. It clears the
  banner, then `mutateAsync`. While pending, `isBusy` blocks every close (R7). The unchanged value
  and invalid text are sent too (C1).
- **Settled.** After every outcome but `session_ended`, the hook invalidates
  `goalProgressEventsQueryKey(id)` and `GOAL_LIST_QUERY_KEY` and calls `router.refresh()` in
  `startTransition` (ADR-016 §6, ADR-019).

- **`updated`**, in order:
  1. Mark the save succeeded, so `isBusy` stays true.
  2. `await leave()`.
  3. If `openerRef.current` has `data-empty-history`, call `forgetOpener()` (`useFormDialogValue`).
  4. `close()`.

  The close auto-focus runs `restoreFocus`: the section button, or `main h1` when the opener was
  forgotten (a save always appends an Event, so the empty-history button goes away; C2).

- **`unexpected`.** `hasSaveFailed` on, focus to Save Progress (D-04-27). `session_ended`:
  nothing, the page is replaced (`useSessionEndedRedirect`, pattern 07).
- **Cancel.** `await leave()`, then `close()`. **Dismiss** (Esc, outside click, close control):
  `request(close)` (pattern 10a, Forms under Activity).

### UI states (mockups 01, 02)

- Eligible / not eligible / empty history (01): per AC-1; hints and banners unchanged
- Default, Changed, Decrease (02): Save always enabled
- Saving (02): Save `isLoading`; Cancel disabled; every close inert
- Server error (02): per AC-4
- Unsaved changes (02): `UnsavedChangesDialog`; Stay returns to the form
- After a save (01): per AC-3

### Design

- **Mockups.** `01-goal-details.html`, `02-update-progress.html`: the UI states above.
- **README corrections:** Goal Details, Empty history, Update Progress dialog (native range),
  Dialogs, Forms, Actions. The mockup's `p[aria-labelledby]` Goal
  becomes the `role="group"` of `ContributionFormView` (a valid name).
- **Reused:** `FormDialog*`, `Button`, `Input`, `DescriptionField`, `Banner`, `ProgressBar`;
  classes `readonly-field`, `field-group`, `form-actions`, `numeric`; `formatPercent` (ADR-020).
- **New class** `.section-heading-row` in `components.css` (`flex flex-wrap items-center
justify-between gap-3`) for `GoalProgress`; the two existing uses of this set stay as they are.
- **No new token.** The slider's classes are used in this one component only (pattern 09).

### Strings (`en` / `uk`, both files; keys under `goals.details`)

- `updateProgress`: Update Progress / Оновити прогрес
- `progressDialog.goal`: Goal / Ціль
- `progressDialog.current`: Current progress: / Поточний прогрес:
- `progressDialog.newProgress`: New progress / Новий прогрес
- `progressDialog.percentLabel`: New progress, percent / Новий прогрес, відсотки
- `progressDialog.note`: Note (optional) / Нотатка (необов'язково)
- `progressDialog.notePlaceholder`: What changed? / Що змінилося?
- `progressDialog.cancel`: Cancel / Скасувати
- `progressDialog.close`: Close / Закрити
- `progressDialog.save`: Save Progress / Зберегти прогрес
- `progressDialog.saveFailed`: Couldn't save the progress. Try again. / Не вдалося зберегти
  прогрес. Спробуйте ще раз.

`updateProgress` is both the button label and the dialog title. The counter uses the existing
`fields.descriptionCounter`.

### BFF and data

- **`lib/api/update-goal-progress.ts`** (server-only, a template of `update-goal.ts`):
  `updateGoalProgress(id, { progress, note, version }: UpdateGoalProgressRequestDto):
Promise<Result<{ id: string }>>`.
  - `PATCH /api/v1/goals/{id}/progress` (`UpdateGoalProgressData['url']`), live token,
    `cache: 'no-store'`, `AbortSignal.timeout(API_TIMEOUT_MS)`.
  - A `200` body is checked with `isGoalBody` and answers `{ id }`; any other `200` body is
    `unexpected`.
  - `expected` is only `401` `session_invalid`, `session_expired`; `fields` is `[]`. Every other
    answer, an api `400` included, is `unexpectedFailure` (`500 unexpected`); US-05-03-web and
    US-05-06-web add their codes. It never throws, retries or logs.
- **Route:** per AC-6, `sessionFailureResponse(result)` on failure, a throw →
  `bffErrorResponse(unexpectedFailure)`. Client: every non-`2xx` except a session end is
  `unexpected` (C1).

### Accessibility

- Path: slider → field → Note → Cancel → Save Progress → close control; trapped focus; return
  per AC-3, else to the opener (R12).
- Slider named by the legend, field by `percentLabel`; `%`, 0/100 ends, bar `aria-hidden`. The
  banner is `role="alert"`; pending Save has `aria-busy` + `common.loading` (NFR-005).
- 320 px: `FormDialogContent` width and `p-4`, trigger full width below `xs`, `wrap-anywhere`
  names (NFR-006).
- Manual at acceptance (D-05-06, pattern 12), Chrome: visible slider and field focus, real Tab
  and Enter path, 320 px with no horizontal scroll.

### Tests (ADR-001, pattern 12)

- A spec beside each new file; the dialog spec has pattern 12's checks, both AC-3 endings, `en`
  and `uk`.
- Made wrong by AC-1 (Update Progress joins the buttons), updated at TEST_FIRST, in
  `goal-details.spec.tsx`: "shows no banner, tab, Activity feed or Delete, only the Archive button
  and the back, Edit and Project links (AC-1)"; "shows Mark as Completed, then Edit, then Archive
  in the header of an Active Goal at 100 in %s (AC-1)"; "shows Edit inside the actions of a Goal
  with no lifecycle button, and nothing for an archived Project (AC-1, AC-4)".
- `goal-progress-history.spec.tsx` renders without `emptyAction`, so it stays valid.

## Open points

- A retry after an ambiguous failure that did commit gets `409` → the banner while the page shows
  the saved value, until US-05-03-web's stale state.

## Feedback addressed

- **1 (F3):** `hasChanges` compares `parseProgressText(text)` with the opening number; AC-5 says so.
- **2 (F4):** the adapter knows only `401 session_*`; `fields` is `[]` too, so an api `400` is
  `unexpected` as well ("everything else").
- **3, 4, 6:** no change. **5:** trimmed to fit.
