---
artifact_type: context
story: US-04-07-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-10T17:48:26Z
produced_by: context-builder
inputs:
  - { path: docs/stories/epic-04/US-04-07-web/story.md, version: 2 }
rules:
  - { path: AGENTS.md, commit: d9920eda5a3f }
  - { path: apps/web/AGENTS.md, commit: 6713c3d23d6b }
  - { path: apps/web/docs/web-patterns.md, commit: 8bf84095236b }
  - { path: docs/architecture/module-map.md, commit: 44db686ef3d6 }
  - { path: apps/web/docs/patterns/01-react-compiler.md, commit: 876a4643c716 }
  - { path: apps/web/docs/patterns/03-url-dialogs.md, commit: 608e095458ef }
  - { path: apps/web/docs/patterns/05-context.md, commit: e493a51aa9c2 }
  - { path: apps/web/docs/patterns/06-suspense.md, commit: 03e7e57b7fca }
  - { path: apps/web/docs/patterns/07-bff-errors.md, commit: e24705e4c579 }
  - { path: apps/web/docs/patterns/08-file-roles.md, commit: ff9a7380b0f6 }
  - { path: apps/web/docs/patterns/09-styles.md, commit: ce369fa0987e }
  - { path: apps/web/docs/patterns/09a-interactive-elements.md, commit: 03e7e57b7fca }
  - { path: apps/web/docs/patterns/10-localization.md, commit: 67143bdcdfef }
  - { path: apps/web/docs/patterns/10a-form-primitives.md, commit: 0c5ecc808d0a }
  - { path: apps/web/docs/patterns/11-bff-session.md, commit: 949331ff96fb }
  - { path: apps/web/docs/patterns/12-tests.md, commit: 1b09685ddeec }
---

# US-04-07-web — Context

## Story in one line

The Contributions List gets an Edit icon action on every row that can still change (open week,
Goal and Project not archived). It opens the Contribution form in a dialog, prefilled from the
stored values, with the Goal as fixed text. Save Changes sends `date`, `durationMinutes`, `note`
and the `version` the row was read with to a new BFF `PATCH /api/contributions/[id]`, which calls
the delivered `PATCH /api/v1/contributions/:id` (US-04-07-api).

- On success the dialog closes and the list and its total re-read, with no notification.
- A refused date shows under Date. Any other failure shows inside the dialog.

Out of this story, by `story.md` Notes and D-04-13:

- the cross-week status line and the conflict states (US-04-13-web);
- the day-total warning in Edit (US-04-18-web);
- Delete (US-04-08-web) and the Restore buttons of restricted rows.

## Sources

### docs/product/archipelago-business-requirements.md

#### FR-024 — Edit Contribution

> - **Acceptance criteria:** Goal locked; Date/Duration/Note editable; cross-week move only if both weeks open, else whole update rejected.

#### BR-012

> - **Rule:** Integer minutes 1–1440 per entry (UI: Hours 0–24 + Minutes 0–59); Note optional ≤500; multiple entries per Goal per day allowed; daily total >24 h shows a non-blocking warning.

#### BR-013

> - **Rule:** Not in the future; defaults to Today in the timezone of the current week (the profile timezone, except after a timezone change, which applies from the next week — BR-018); "not in the future" is judged by the same Today; week membership uses that week's fixed timezone.

#### BR-014 (rule, D24)

> - **Rule:** Current Goal Active (not Completed, not Archived) and current Project Active; target week unfinalized; for dates on/after Goal creation the Goal must have been Active and not archived during part of that date; for dates before Goal creation the historical check is waived (approved exception).

> - **Rule (cont., D24):** "Current Goal Active" applies to creating a Contribution. An existing Contribution of a Completed, non-archived Goal in an unfinalized week can still be edited and deleted; an Archived Goal or Project blocks both (BR-011).

#### BR-015

> - **Rule:** No create/edit/delete in a finalized week; cross-week date change requires both weeks unfinalized, else the whole update is rejected atomically. Restoring an entity never unlocks a finalized Contribution.

#### BR-009

> - **Rule:** Active ⇄ Archived; no Delete. Archived Project is read-only; blocks new Goals, new/edited/deleted Contributions and Progress updates for its Goals; does not change Goal status/flags or Weekly Focus; restore is immediate and does not restore archived Goals.

#### BR-011

> - **Rule:** A Goal under an archived Project cannot be edited, completed, reopened, restored, progressed or receive Contributions. If both are archived: Restore Project, then Restore Goal.

#### BR-032

> - **Rule:** UI available in English (default) and Ukrainian at first MVP launch; Ukrainian may be implemented after core epics but before launch; all strings externalized from the start; user-authored content never auto-translated; localization never changes calculations or stored values.

#### FR-049 — Notifications of action results

> - Given an action fails (a form-level, server or unexpected error), then a toast notification states the error; field errors stay under their fields.
> - Given an error notification is shown, then it disappears by itself after 10 seconds; the countdown pauses while the pointer or the keyboard focus is on it, and Close dismisses it earlier.
> - Given an action succeeds, then no notification is shown: the result itself is the confirmation (the page opened after a save, the closed dialog with refreshed data, the changed status).
> - The inline status of a page is not a notification and is not changed by this rule: banners, Saving… / Saved / Save Failed (FR-042), the "Updated" notice (FR-039).

#### FR-050 — Unsaved changes in create and edit forms

> - Given a create or edit form whose values differ from the ones it opened with, when the user starts to leave the page inside the application (a link, the navigation, the browser Back button, the language toggle, Log out), then an Unsaved Changes dialog offers **Stay on Page** and **Discard Changes**; Stay keeps the edits, Discard leaves and drops them. The dialog has no Save action.
> - Given the same form, when the user closes or reloads the tab or leaves the application, then the browser's own confirmation is shown.
> - Given the user presses **Cancel** on the form, then the form is left without a question.
> - Given the values equal the ones the form opened with, or the form has just been saved, then no question is asked.
> - Given a create or edit form in a dialog (Add / Edit Contribution, Update Progress) whose values differ from the ones it opened with, when the user closes the dialog by Esc, a click outside it or its close control, or starts to leave the page, then the same Unsaved Changes dialog is shown; the **Cancel** button of the form closes the dialog without a question (D35).

#### FR-051 — Enter in create and edit forms

> - Given a create or edit form, on a page or in a dialog, when the user presses Enter in a single-line field or in a group of options, then the focus moves to the next field of the form and the form is not submitted.
> - Given the last single-line field or group of options of the form with no field after it, when the user presses Enter, then the focus moves to the submit button and the form is not submitted; Enter on the button submits it (D37).
> - Given a multi-line text field, then Enter adds a new line.
> - Given any field of the form, when the user presses Ctrl+Enter (Cmd+Enter on macOS) or activates the submit button, then the form is submitted.
> - Sign in, registration and the password forms are not changed: Enter submits them.

#### NFR-005 — Accessibility (Forms, Dialogs, Tables)

> - **Requirement:** WCAG 2.2 AA target; keyboard operation, visible focus, status not conveyed by color alone, accessible charts/tables.

> - Forms: the Tab order follows the visual order; Enter follows FR-051.

> - Dialogs: while a dialog is open the focus stays inside it and the page behind it cannot be reached; when it closes, the focus returns to the control that opened it, or to the page title when that control no longer exists.
> - Tables: a data table is a semantic table with a name, column headers and a row header (the name of the row's item); its links and actions are reached with Tab. Cells are not navigated with arrow keys.

#### NFR-006 — Devices

> - **Requirement:** Responsive web. Login, Add Contribution, Dashboard and Reflection fully usable at 320 px width; no screen has horizontal page scroll at 320 px.

#### NFR-007 — Visual direction

> - **Requirement:** Light theme only; white/gray surfaces with orange accent; compact Grafana-inspired hierarchy; orange is not an error color.

### docs/epics/EPIC-04_Contributions_Management.md

#### §2 Duration UI — Edit

> - Edit prepopulates both inputs from the stored duration.

#### §3 Edit

> - Goal ID is immutable; only Date, Duration, and Note may change.
> - Current Archived Goal or Archived Project blocks editing until the appropriate Restore action.
> - Both the source week and destination week must be unfinalized (including when the edit crosses weeks).
> - Date eligibility must be revalidated on Save using the same pre-creation exception and post-creation historical rules as Create, alongside current Goal/Project status.
> - If a target week is finalized, reject the entire update; the original record stays unchanged.

#### §4 Approved inline error messages

> - `Week finalized`
> - `Goal was not active on this date`
> - `Future dates are not allowed`
>
> Other failures should give actionable messages without exposing internal details.

#### §5 Routes

> - No `/contributions/create`, `/contributions/[id]`, or `/contributions/[id]/edit` page in MVP.

#### §6 Edit Contribution dialog

> - Prepopulate existing Goal (read-only), Date, Hours, Minutes, Note.
> - Validate source and target week finalization and historical date eligibility.
> - Show explanatory state when changing Date crosses weeks.
> - On failure, preserve original persisted record and dialog input; show error.

#### CF-04 — Edit Contribution

> 1. Select an editable Contribution.
> 2. Open prefilled Edit dialog.
> 3. Change Date, Duration, or Note; Goal remains locked.
> 4. Validate both weeks, historical date, and entity restrictions.
> 5. Save atomically and update aggregates; otherwise retain data and show error.

#### CON-AC-18, CON-AC-20

> - **CON-AC-18:** Finalized Contributions are read-only and cannot be edited or deleted.

> - **CON-AC-20:** A finalized destination week causes an atomic rejection; original record is unchanged.

#### CON-AC-23 … CON-AC-26

> - **CON-AC-23:** Edit dialog is prefilled with stored values.
> - **CON-AC-24:** Goal is immutable after Contribution creation.
> - **CON-AC-25:** Eligible edits can modify Date, Duration, and Note.
> - **CON-AC-26:** Current Archived Goal or Project blocks Edit and Delete until restored.

#### CON-AC-32

> - **CON-AC-32:** Edit/Delete server failures preserve dialog context/input and show an error.

#### §11 version

> - A Contribution has a `version` (ADR-012, amended 2026-12-07): Edit sends the version it read and a stale edit is refused with `409 stale_write`; the dialog reloads the saved values and shows the conflict. Delete sends no version.

### docs/stories/epic-04/decisions.md

#### D-04-03 — A Contribution has a `version`; Delete sends none

> - **Decision:** Every Contribution response carries `version`. Edit sends the version it read; a
>   stale edit is `409 stale_write`, after which the dialog stays open, reloads the saved values and
>   shows the "changed somewhere else" banner of Edit Goal; nothing is retried. Delete sends no
>   version.

#### D-04-05 — A filled `destructive` button and a form dialog

> A dialog that holds a form is
> `max-w-lg`, has a close control in the title row, opens with the focus on its first field that
> needs input, and has 16 px padding below 360 px; first used by Add Contribution
> (US-04-04-web).

#### D-04-13 — The daily-total warning in Edit Contribution

> The Edit dialog shows the warning in its own web story, US-04-18-web, which
> depends on that read and extends the Edit dialog (US-04-07-web) with the warning of Add
> (US-04-10-web). It never blocks the save.

#### D-04-14 — "Today" is the date in the timezone of the current week

> - **Decision:** BR-013 vs ADR-014 is settled by wording only: "Today" (the default Create date and
>   the limit of "not in the future") and the current week are the date and the week in the
>   timezone of the current week, as ADR-014 and the delivered US-03-11-api already do.

#### D-04-16 — The DatePicker's "today"

> - **Decision:** The shared `DatePicker` marks today and opens an empty date on today's month only
>   from the api's today (D-04-08), never the browser clock, including in Create Goal and Edit Goal.

#### D-04-20 — Goal eligibility refusals: codes

> It throws domain errors with codes that every caller (Create,
> Edit, Delete) maps the same way: `409 project_archived`, `409 goal_archived`,
> `409 goal_completed`, `422 goal_not_active_on_date`. Web stories show the matching messages.

#### D-04-21 — A Contribution date has no lower bound

> - **Decision:** A Contribution's date (Create, and the new date of Edit) is any valid calendar
>   date not after today; there is no lower bound, also before the Workspace's registration or
>   first timezone entry (such a week takes the earliest entry's timezone, D-04-17). No extra
>   refusal, code or vector.

#### D-04-22 — The Contribution Note follows the Description rules

> - **Decision:** The Note (Create and Edit) follows the Description rules (PRJ-BR-010, D-02-07,
>   D-02-12) with the bound 500: both ends trimmed, empty or blank after trim stored as `null`,
>   `\p{Cc}` other than tab/LF/CR refused (`control_characters`), length in UTF-16 units counted
>   after trim, no NFC; `null` or absent = no note.

#### D-04-23 — A future Contribution date

> Web stories
> show "Future dates are not allowed" for `date_in_future`.

#### D-04-27 — A failed save of a form dialog is shown inside the dialog

> - **Decision:** A failed save of a form dialog (Add / Edit Contribution) that is not a field
>   error — `5xx`, timeout, network, an unknown code — is shown inside the dialog as a banner above
>   the actions ("Couldn't save the contribution. Try again."), with the values kept and the same
>   `requestId` on the next save; no toast, which a modal dialog would hide. Field errors stay under
>   their fields.

#### D-04-30 — Edit Contribution: precedence of refusals and an edit racing a delete

> - **Decision:** Edit Contribution answers its refusals in this order: `400 validation_failed` →
>   `404 contribution_not_found` / `403 forbidden` (the Contribution is loaded by ID and checked
>   first, ADR-011; nothing is locked yet, so a foreign Contribution's week is never revealed) →
>   `422 date_in_future` (the new date, before any week lock, D-04-23) → `409 week_finalized`
>   (source or destination week) → the D-04-20 order (`409 project_archived` → `409 goal_archived`
>   → `422 goal_not_active_on_date`) → `409 stale_write` last, from the conditional write (a
>   blocking state wins over a stale version, as Update Goal).

> Web stories map both codes.

### docs/adr/ADR-012-optimistic-concurrency.md

#### Decision — Write, Refusal, Web

> - **Write.** A request that changes field values (edit a Project or Goal, update progress, save a
>   plan, autosave a draft) carries the `version` the client read (required integer ≥ 1).

> - **Refusal.** A stale write is `409 stale_write` in the ADR-008 format, with no `fieldErrors`
>   and no copy of the current state. The client reads the resource again and shows the conflict.

> - **Web.** A `409 stale_write` never auto-retries. The hook invalidates the resource's query, the
>   form or dialog shows the conflict state the epic defines, and a new save uses the new `version`.

### docs/adr/ADR-016-idempotent-mutations.md

#### §1 Edits

> A repeated edit is handled by ADR-012. If the first attempt was applied, the repeat is
> `409 stale_write`; the client re-reads the resource and sees the change. Nothing is applied twice.

#### §6 Web: no automatic retry

> - Neither the BFF nor a mutation hook repeats a mutation on its own. Queries (`GET`) are not
>   affected.
> - After an ambiguous failure — a timeout, a network error, a `5xx` — the form or dialog stays
>   open with the entered values and shows the error; the queries of the affected resource are
>   invalidated so the user sees the authoritative state; the user repeats the action. The repeat
>   is safe by rules 1–5.

### docs/adr/ADR-008-api-error-format.md

#### Decision — status → code

> - **Status → typical code:** `400 validation_failed` (with `fieldErrors`), `401` for
>   authentication failures (`invalid_credentials`, `session_invalid`), `403 forbidden`,
>   `404 <resource>_not_found`, `409` for conflicts (`email_already_registered`), `422` for a
>   business rule refusing a valid request, `429 rate_limited`, `500 internal_error`.

### docs/adr/ADR-014-weeks-module.md

#### Web

> The browser and the BFF never compute week boundaries or "today". They send local dates
> (`YYYY-MM-DD`) and receive the week and its status from the API read models.

### docs/adr/ADR-019-list-reads.md

#### Decision — TanStack Query

> - **TanStack Query** — a list that is paged (Load More), or that must change in place after a
>   mutation made on the same page without a navigation (a dialog that adds, edits or deletes a
>   row): Contributions (EPIC-04), Progress History (EPIC-05). The parsed filters go into the
>   query key, a filter change runs in `useTransition`, and a mutation invalidates the list's keys.

### docs/adr/ADR-020-locale-aware-formatting.md

#### Decision — calendar dates, numbers

> - **Calendar dates** (`YYYY-MM-DD`, ADR-006: a Deadline, a Contribution date, a week's Monday)
>   are formatted as that day, with no timezone conversion: the string is parsed as a UTC date and
>   formatted with `timeZone: 'UTC'`. They are never passed through `new Date(string)` in local
>   time.

> A duration ("2 h 30 min") is a message with two numbers, not a number format.

### docs/design/README.md

#### Foundations — Actions, Tables

> icon actions in a table row are `ghost` `icon` links with an accessible name.

> Links and actions are reached with Tab; cells have no arrow-key navigation
> and a row is never clickable as a whole.

#### Foundations — Dialogs

> On close the focus returns to the
> control that opened the dialog, or to the page title when the action removed that control;
> Unsaved Changes opened over a dialog form returns it to that form. A dialog that holds a form
> (owner, 2026-12-07; first used by Add / Edit Contribution) is wider (`max-w-lg`), has a close
> control in the title row and opens with the focus on its first field that needs input; its
> padding is 16 px below 360 px.

#### Foundations — Forms

> Leaving a changed create or edit form by anything but Cancel opens the Unsaved
> Changes dialog, Stay on Page / Discard Changes (BRD FR-050, D-02-23…25).

#### Foundations — Dates

> Options of the one component: the first and last day that can be chosen ("today" is the
> date the server gives, in the timezone of the current week — BRD BR-013 — never the browser clock);

#### Foundations — Mobile

> - **Mobile.** The design is supported from 320 px (BRD NFR-006, D33): one column below `sm`, no
>   horizontal page scroll at 320 px on any screen.

#### EPIC-04 — List (row actions)

> Row actions Edit and Delete open dialogs on the page.

#### EPIC-04 — Form dialog

> - **Form dialog.** Add and Edit are one form in a dialog wider than a confirmation (`max-w-lg`),
>   with a close control in the title row, one column, Cancel left of the one primary button; at
>   320 px it fills the width with a 16 px margin and scrolls inside.

> Errors appear on submit under
> their fields and the button is not disabled; one message under Duration names the allowed
> total. Enter and Unsaved Changes follow Foundations → Forms. A failed save is shown inside the
> dialog. No success notification (BRD FR-049).

#### EPIC-04 — Refused dates

> - **Refused dates.** "Week finalized", "Goal was not active on this date" and "Future dates are
>   not allowed" are answers of the api, shown under Date with the values kept.

#### EPIC-04 — Edit

> - **Edit.** The Goal is text that cannot be changed. A Date in another week shows a status line
>   that names both weeks. An entry that stopped being editable while the dialog was open shows
>   one warning, the fields disabled and Close as the only action. A Contribution has a
>   `version` (owner, 2026-12-07; ADR-012 as amended): after `409 stale_write` the dialog stays
>   open, reloads the saved values and shows the "changed somewhere else" banner of Edit Goal;
>   nothing is retried. An entry deleted in another tab closes the dialog with the error toast.

#### EPIC-04 — Restricted rows

> - **Restricted rows.** A row of a finalized week has a "Finalized" badge under the Goal and no
>   actions. A row of an archived Goal or Project has the badge and a **Restore Goal** / **Restore
>   Project** button in the row (Project first when both are archived) that restores at once, with
>   no confirmation; a failure is the error toast.

## Existing code

Dependency: `docs/stories/epic-04/US-04-07-api/spec.md` (APPROVED) — `PATCH /api/v1/contributions/:id`,
`operationId: updateContribution`. Body `{ date, durationMinutes, note?, version }` (unknown keys
such as `goalId`, `requestId` → `400`). `200` = `ContributionResponseDto`, no `fieldErrors` on any
refusal except `400`. Codes and their order: spec → Errors and D-04-30. No new vector set
(`contributionVectors.durationMinutes`, `.note` of US-04-04-api apply).

Each item: what — where — use.

- Generated `UpdateContributionData/RequestDto/Errors/Responses` — `packages/api-client/src/generated/types.gen.ts` — type-only imports in the new adapter.
- `ContributionRow` drops `version`, `goal.archived`, `project.archived`, `project.id` (the api's `ContributionListItemDto` has all) — `lib/api/list-contributions.ts` — must widen: AC-1 needs the archived flags, D-04-03 the `version`.
- Row actions cell is empty (`<td className="px-2 py-1.5 sm:px-4" />`); the Finalized badge exists — `features/contributions/components/contribution-table.tsx` — the Edit action goes here.
- No BFF `PATCH /api/contributions/[id]`, no `lib/api/update-contribution.ts` — new; precedents `app/api/goals/[id]/route.ts` + `lib/api/update-goal.ts` (`withSameOrigin`, rebuilt body, `sessionFailureResponse`).
- `withRefusedField` moves `date_in_future`, `week_finalized`, `goal_not_active_on_date` into `fieldErrors.date`; `withFormCodes` maps `durationMinutes` to `duration_range` — `lib/api/create-contribution.ts` — the same mapping for Edit (AC-4).
- `ContributionForm` + `useContributionForm` are Add-only in three places: default and "changed" baseline are `today` / empty, a `requestId` per opening, `DayTotalWarning` always rendered — `features/contributions/components/contribution-form.tsx`, `hooks/use-contribution-form.ts` — reuse the fields (story Notes); Edit baseline = stored values, no `requestId`, no warning (D-04-13).
- Fixed-Goal display (`fixedGoal`, `readonly-field`, `Target` icon) — same form, Goal Details mode (US-04-12-web) — the Goal as text (AC-2).
- `FormDialog`, `FormDialogTrigger` (remembers the opener), `FormDialogContent` (`isBusy`, `onDismiss`, focus on the first field) — `components/ui/form-dialog.tsx`, `hooks/use-form-dialog*.ts` — one modal per owner; `AddContribution` already owns one in the `(list)` layout.
- `useUnsavedChangesGuard(hasChanges, close, 'dialog')`, `useLeaveGuard` — `src/hooks/` — FR-050 D35 (AC-5).
- `handleFormEnterKeyDown` — `lib/utils/form-enter-keydown` — FR-051 (AC-5).
- `contributionFormSchema`, `toDurationMinutes`, `NOTE_MAX` — `features/contributions/schemas/`, `utils/`, `constants.ts` — the same field rules.
- `CONTRIBUTIONS_QUERY_KEY` = `['contributions']` covers list, total, day-total, latest — `features/contributions/constants.ts` — invalidate on settle (AC-3).
- `requireToday(locale)` (the api's today, cached per request), `requireContributionForm` — `features/goals/utils/require-today.ts`, `features/contributions/utils/` — DatePicker `today` / `max` (D-04-16).
- `useStaleEdit(version)` — `src/hooks/use-stale-edit.ts` — the stale state, US-04-13-web, not here.
- Messages: `contributions.form.*` (`saveFailed` = "Couldn't save the contribution. Try again."); `errors.week_finalized`, `date_in_future`, `goal_not_active_on_date` exist; `errors.stale_write`, `contribution_not_found`, `goal_archived`, `forbidden` do not — `features/i18n/messages/en.json`, `uk.json` — new keys: title, Save Changes, row action label, Goal hint.
- `formatCalendarDate`, `formatDuration` — `features/i18n` — the row action's accessible name.

## Answered by the repository

| #   | Question                                                    | Answer                                                                                                                                                                   | Source                                                       |
| --- | ----------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------ |
| R1  | A page or a route for Edit?                                 | No: local dialog state, no URL change                                                                                                                                    | epic §5; pattern 03; mockup 10 note                          |
| R2  | When does a row have Edit?                                  | Not `weekFinalized`, not `goal.archived`, not `project.archived`; a Completed Goal's row has it                                                                          | CON-AC-18, 26, BR-014 D24; design README → Restricted rows   |
| R3  | The action's look and name?                                 | `ghost` `icon` button with a pencil; name "Edit: {duration}, {date}, {goal}" / "Редагувати: …"                                                                           | Foundations → Actions; mockup `contributions.js` row actions |
| R4  | Title, submit label, Goal hint?                             | "Edit Contribution" / "Редагувати внесок"; "Save Changes" / "Зберегти зміни"; under the Goal "A contribution's goal can't be changed." / "Ціль внеску змінити не можна." | mockup 10, `contributions.js` `form({ mode: 'edit' })`       |
| R5  | Prefill of Hours / Minutes?                                 | From the stored minutes: Hours = whole hours, Minutes = rest; the mockup writes Minutes with two digits (Hours "2", Minutes "00" or "05")                                | epic §2; mockup 10 `valuesOf`                                |
| R6  | Where does the focus start?                                 | On Date (first field that needs input; Goal is text)                                                                                                                     | D-04-05; mockup 10 note                                      |
| R7  | Which date range may be picked?                             | Up to the api's today, no lower bound; no browser clock                                                                                                                  | D-04-16, D-04-21, ADR-014 → Web                              |
| R8  | "Changed" baseline for FR-050?                              | The stored values the dialog opened with; Cancel closes with no question                                                                                                 | FR-050                                                       |
| R9  | What refreshes after a save?                                | Invalidate `['contributions']`: rows, range total, Goal Details reads; no toast                                                                                          | AC-3, FR-049, ADR-019                                        |
| R10 | Daily-total warning in Edit?                                | Not in this story; the shared form must not show Add's warning in Edit (it would count the stored entry too)                                                             | D-04-13 (US-04-18-web)                                       |
| R11 | Cross-week status line, stale banner, "No longer editable"? | US-04-13-web                                                                                                                                                             | `story.md` Notes                                             |
| R12 | Does the web check week or eligibility before Save?         | No; the api decides on Save, the web shows its answer                                                                                                                    | epic §3 "revalidated on Save"; ADR-014 → Web                 |
| R13 | Field rules and their tests?                                | Create's: Duration 1–1440, Note per D-04-22; reuse `contributionFormSchema` and the existing vector tests                                                                | spec US-04-07-api → Shared vectors                           |
| R14 | Timeout or `5xx`?                                           | Banner inside the dialog, values kept, no retry, no re-read of the form                                                                                                  | D-04-27, ADR-016 §6, pattern 07                              |
| R15 | Session ended on Save?                                      | `useSessionEndedRedirect` as Add                                                                                                                                         | pattern 07                                                   |
| R16 | Browser checks (320 px, focus)?                             | Manual checks: ADR-021 is Proposed, not binding                                                                                                                          | ADR-021 Status                                               |

## Questions for the human

### Q1 [errors] — blocking

- **Question:** `409 week_finalized` is one code for "source or destination week"
  (D-04-30), and the web cannot tell which (ADR-014 → Web). The source week is finalized only when
  this happens after the dialog opened. AC-4 shows "Week finalized" under Date "for the target
  week". Mockup 10 "No longer editable" (US-04-13-web) covers the source week. What does this
  story show for `week_finalized`?
- **Why it matters:** decides the BFF mapping and an AC-4 test. With an unchanged Date, "The week
  of this date is finalized. Choose a date in an open week." would be misleading.
- **Recommended:** always under Date, as AC-4 and the Refused-dates correction say. US-04-13-web
  then tells the source week apart. It could read the stored date's week from the api, or treat
  an unchanged Date as the source.

### Q2 [scope] — blocking

- **Question:** what does this story show for `409 stale_write`, `404 contribution_not_found`,
  `409 goal_archived`, `409 project_archived` and `403 forbidden`? D-04-30 says "Web stories map
  both codes" and names this story. The design README says a deleted entry "closes the dialog with
  the error toast". `story.md` puts the conflict states in US-04-13-web.
- **Why it matters:** these codes need either the generic banner or the US-04-13-web states, and
  the spec and the tests depend on which.
- **Recommended:** AC-4 "any other failure": in this story, the D-04-27 banner inside the dialog,
  values kept; the mutation invalidates `['contributions']` on settle, as Add does (ADR-012 → Web,
  ADR-016 §6). US-04-13-web replaces each with its own state: stale banner with reloaded values,
  "No longer editable", close with a toast.
- **Trade-off to decide:** the open dialog keeps the `version` it opened with, so after a
  `stale_write` a second Save is stale again until US-04-13-web. Either accept "close and reopen"
  until then (recommended, keeps the boundary of `story.md`), or move the reload of the saved
  values into this story.

### Q3 [copy]

- **Question:** which failure banner text does Edit show? D-04-27 says "Couldn't save the
  contribution. Try again." for Add and Edit. Mockup 10 says "Couldn't save the changes. Try
  again." / "Не вдалося зберегти зміни. Спробуйте ще раз."
- **Why it matters:** a new message key or the existing `contributions.form.saveFailed`.
- **Recommended:** reuse `saveFailed`. D-04-27 is an owner decision and outranks the mockup copy.

### Q4 [design]

- **Question:** where does the Edit dialog live? Pattern 03 says a form dialog has "one owner per
  page, placed above every trigger". Add already owns a `FormDialog` in the `(list)` layout, and
  each row's Edit opens the same form for a different entry.
- **Why it matters:** decides the component tree and whether a list re-read (after Save, Load
  More, or an invalidation) can unmount the open form.
- **Recommended:** a second owner, `EditContribution`, in the `(list)` layout around the list. It
  holds the chosen row (values, `version`, Goal and Project names) in local state, given to the
  rows through a Context (pattern 05). The form mounts per opening with that row. This is the
  spec's choice, unless the owner prefers one dialog owner for Add and Edit.

### Q5 [a11y]

- **Question:** where does the focus go on close when the row's Edit control no longer exists?
  This happens after a save that moves the entry out of the shown range, or a re-read that made
  the row read-only.
- **Why it matters:** an AC-5 test, and a manual check in three browsers (NFR-005).
- **Recommended:** the page title, per NFR-005 Dialogs and the design README → Dialogs (FormDialog
  already falls back to it). Otherwise the focus returns to that row's Edit action.

## Needs an ADR

None. Every convention used is settled: ADR-008, ADR-012, ADR-014, ADR-016, ADR-019, ADR-020.
ADR-021 is Proposed and does not bind this story.

## Drift

- `PRD §7 CT-02 vs BR-013`: the PRD judges "today" in the profile timezone. BR-013 (v1.7) and
  D-04-14 judge it in the timezone of the current week. BR-013 wins.
- Mockup 10's failure copy vs D-04-27: Q3.

## Mockups (web)

- `docs/design/mockups/epic-04-contributions/10-edit-contribution.html`. States:
  - Default (prefilled, focus on Date);
  - Completed goal;
  - Cross-week change (US-04-13-web);
  - Finalized target week;
  - Goal not active on the date;
  - Changed elsewhere (US-04-13-web);
  - No longer editable (US-04-13-web);
  - Saving;
  - Server error;
  - Unsaved changes.
- `docs/design/mockups/epic-04-contributions/01-contributions-list.html`. States: Default (row
  Edit action), Finalized rows, Archived Goal / Project (no Edit).
- `docs/design/mockups/epic-04-contributions/06-add-contribution.html`: the shared form, Future
  date refused, Validation, Duration 24 h 01 min.
- `docs/design/mockups/epic-04-contributions/contributions.js`: `form({ mode: 'edit' })` and the
  table's row actions (labels and accessible names).
