---
artifact_type: context
story: US-04-13-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-10T18:53:12Z
produced_by: context-builder
inputs:
  - { path: docs/stories/epic-04/US-04-13-web/story.md, version: 2 }
rules:
  - { path: AGENTS.md, commit: d9920eda5a3f }
  - { path: apps/web/AGENTS.md, commit: 6713c3d23d6b }
  - { path: apps/web/docs/web-patterns.md, commit: 8bf84095236b }
  - { path: docs/architecture/module-map.md, commit: a7e5d0d82f1a }
  - { path: apps/web/docs/patterns/01-react-compiler.md, commit: 876a4643c716 }
  - { path: apps/web/docs/patterns/03-url-dialogs.md, commit: a7e5d0d82f1a }
  - { path: apps/web/docs/patterns/05-context.md, commit: e493a51aa9c2 }
  - { path: apps/web/docs/patterns/07-bff-errors.md, commit: e24705e4c579 }
  - { path: apps/web/docs/patterns/08-file-roles.md, commit: ff9a7380b0f6 }
  - { path: apps/web/docs/patterns/09-styles.md, commit: ce369fa0987e }
  - { path: apps/web/docs/patterns/09a-interactive-elements.md, commit: 03e7e57b7fca }
  - { path: apps/web/docs/patterns/10-localization.md, commit: 67143bdcdfef }
  - { path: apps/web/docs/patterns/10a-form-primitives.md, commit: 0c5ecc808d0a }
  - { path: apps/web/docs/patterns/11-bff-session.md, commit: 949331ff96fb }
  - { path: apps/web/docs/patterns/12-tests.md, commit: 1b09685ddeec }
---

# US-04-13-web — Context

## Story in one line

The delivered Edit Contribution dialog (US-04-07-web) gains three states and one answer: a
status line naming both weeks (from the api) when the chosen Date leaves the entry's week, the
"changed somewhere else" reload after `409 stale_write`, the "no longer editable" lock after an
archive or finalize refusal, and close + list refresh + error toast when the entry was deleted
meanwhile (`404 contribution_not_found`, D-04-30).

## Sources

### docs/product/archipelago-business-requirements.md

#### BR-009

> - **Rule:** Active ⇄ Archived; no Delete. Archived Project is read-only; blocks new Goals, new/edited/deleted Contributions and Progress updates for its Goals; does not change Goal status/flags or Weekly Focus; restore is immediate and does not restore archived Goals.

#### BR-011

> - **Rule:** A Goal under an archived Project cannot be edited, completed, reopened, restored, progressed or receive Contributions. If both are archived: Restore Project, then Restore Goal.

#### BR-013

> - **Rule:** Not in the future; defaults to Today in the timezone of the current week (the profile timezone, except after a timezone change, which applies from the next week — BR-018); "not in the future" is judged by the same Today; week membership uses that week's fixed timezone.

#### BR-014 (D24)

> - **Rule (cont., D24):** "Current Goal Active" applies to creating a Contribution. An existing Contribution of a Completed, non-archived Goal in an unfinalized week can still be edited and deleted; an Archived Goal or Project blocks both (BR-011).

#### BR-015

> - **Rule:** No create/edit/delete in a finalized week; cross-week date change requires both weeks unfinalized, else the whole update is rejected atomically. Restoring an entity never unlocks a finalized Contribution.

#### BR-018

> - **Rule:** Week = [Monday 00:00, next Monday 00:00) in the week's snapshotted IANA timezone; profile timezone change applies from the next calendar week and never re-buckets history. Week ID = local Monday date.

#### BR-032

> - **Rule:** UI available in English (default) and Ukrainian at first MVP launch; Ukrainian may be implemented after core epics but before launch; all strings externalized from the start; user-authored content never auto-translated; localization never changes calculations or stored values.

#### FR-024

> - **Acceptance criteria:** Goal locked; Date/Duration/Note editable; cross-week move only if both weeks open, else whole update rejected.

#### FR-049

> - Given an action fails (a form-level, server or unexpected error), then a toast notification states the error; field errors stay under their fields.
> - Given an error notification is shown, then it disappears by itself after 10 seconds; the countdown pauses while the pointer or the keyboard focus is on it, and Close dismisses it earlier.
> - Given an action succeeds, then no notification is shown: the result itself is the confirmation (the page opened after a save, the closed dialog with refreshed data, the changed status).
> - The inline status of a page is not a notification and is not changed by this rule: banners, Saving… / Saved / Save Failed (FR-042), the "Updated" notice (FR-039).

#### FR-050

> - Given a create or edit form whose values differ from the ones it opened with, when the user starts to leave the page inside the application (a link, the navigation, the browser Back button, the language toggle, Log out), then an Unsaved Changes dialog offers **Stay on Page** and **Discard Changes**; Stay keeps the edits, Discard leaves and drops them. The dialog has no Save action.
> - Given the same form, when the user closes or reloads the tab or leaves the application, then the browser's own confirmation is shown.
> - Given the user presses **Cancel** on the form, then the form is left without a question.
> - Given the values equal the ones the form opened with, or the form has just been saved, then no question is asked.
> - Given a create or edit form in a dialog (Add / Edit Contribution, Update Progress) whose values differ from the ones it opened with, when the user closes the dialog by Esc, a click outside it or its close control, or starts to leave the page, then the same Unsaved Changes dialog is shown; the **Cancel** button of the form closes the dialog without a question (D35).

#### FR-051

> - Given a create or edit form, on a page or in a dialog, when the user presses Enter in a single-line field or in a group of options, then the focus moves to the next field of the form and the form is not submitted.
> - Given the last single-line field or group of options of the form with no field after it, when the user presses Enter, then the focus moves to the submit button and the form is not submitted; Enter on the button submits it (D37).
> - Given a multi-line text field, then Enter adds a new line.
> - Given any field of the form, when the user presses Ctrl+Enter (Cmd+Enter on macOS) or activates the submit button, then the form is submitted.

#### NFR-003

> - **Requirement:** Name uniqueness, progress updates, plan versions, reflection drafts and finalization are safe under concurrent requests; stale writes are rejected, never silently overwritten; finalized history cannot be modified by a race.
> - **Requirement (cont., D30):** Repeating an action after an unclear failure never applies it twice: a repeated save creates no duplicate Contribution, and repeating Archive, Restore, Complete, Reopen or Finalize on an item already in that state succeeds without any further effect. The application never repeats a change on its own; the user sees the current state and decides.

#### NFR-005 — Forms, Dialogs

> - **Requirement:** WCAG 2.2 AA target; keyboard operation, visible focus, status not conveyed by color alone, accessible charts/tables.

> - Forms: the Tab order follows the visual order; Enter follows FR-051.

> - Dialogs: while a dialog is open the focus stays inside it and the page behind it cannot be reached; when it closes, the focus returns to the control that opened it, or to the page title when that control no longer exists.

#### NFR-006

> - **Requirement:** Responsive web. Login, Add Contribution, Dashboard and Reflection fully usable at 320 px width; no screen has horizontal page scroll at 320 px.

#### NFR-007

> - **Requirement:** Light theme only; white/gray surfaces with orange accent; compact Grafana-inspired hierarchy; orange is not an error color.

#### D35 (extends FR-050)

> - **Decision:** D35 — A dialog form with changed values asks Stay on Page / Discard Changes when it is closed by Esc, an outside click or the close control, or when the user leaves the page; Cancel closes it without a question. Extends FR-050. Affects EPIC-04, EPIC-05.

#### D37 (extends FR-051)

> - **Decision:** D37 — Enter in the last single-line field or group of options moves the focus to the submit button and does not submit. Extends FR-051.

### docs/epics/EPIC-04_Contributions_Management.md

#### §3 Edit

> - Goal ID is immutable; only Date, Duration, and Note may change.
> - Current Archived Goal or Archived Project blocks editing until the appropriate Restore action.
> - Both the source week and destination week must be unfinalized (including when the edit crosses weeks).
> - Date eligibility must be revalidated on Save using the same pre-creation exception and post-creation historical rules as Create, alongside current Goal/Project status.
> - If a target week is finalized, reject the entire update; the original record stays unchanged.

#### §4 items 5–7

> 5. Once a week is finalized, all its Contributions are read-only: no Edit or Delete.
> 6. Cross-week Date changes require **both** source and destination weeks to be open.
> 7. Week boundaries are determined using the timezone fixed for each respective week; changing profile timezone affects future weeks only and never migrates historical Contributions between weeks.

#### §6 Edit Contribution dialog

> - Prepopulate existing Goal (read-only), Date, Hours, Minutes, Note.
> - Validate source and target week finalization and historical date eligibility.
> - Show explanatory state when changing Date crosses weeks.
> - On failure, preserve original persisted record and dialog input; show error.

#### CF-07

> 1. Open Edit and choose a date in a different week.
> 2. Verify source and destination weeks are both unfinalized.
> 3. If eligible, save and refresh both weeks' aggregates.
> 4. If not, reject the update and preserve the original Contribution.

#### CON-AC-18, 19, 20

> - **CON-AC-18:** Finalized Contributions are read-only and cannot be edited or deleted.
> - **CON-AC-19:** Cross-week Date changes require both weeks to be unfinalized.
> - **CON-AC-20:** A finalized destination week causes an atomic rejection; original record is unchanged.

#### CON-AC-23…26, 28

> - **CON-AC-23:** Edit dialog is prefilled with stored values.
> - **CON-AC-24:** Goal is immutable after Contribution creation.
> - **CON-AC-25:** Eligible edits can modify Date, Duration, and Note.
> - **CON-AC-26:** Current Archived Goal or Project blocks Edit and Delete until restored.

> - **CON-AC-28:** Restoring an entity never unlocks a finalized Contribution.

#### CON-AC-32

> - **CON-AC-32:** Edit/Delete server failures preserve dialog context/input and show an error.

#### §11 version

> - A Contribution has a `version` (ADR-012, amended 2026-12-07): Edit sends the version it read and a stale edit is refused with `409 stale_write`; the dialog reloads the saved values and shows the conflict. Delete sends no version.

### docs/adr/ADR-011-workspace-scoping.md

#### Decision — single resource by ID

> - **A single resource by ID** is loaded by ID, then checked:
>   1. no row → `404 <resource>_not_found`;
>   2. a row of another Workspace → `403 forbidden`, with no detail about the resource;
>   3. otherwise the use case continues.

### docs/adr/ADR-012-optimistic-concurrency.md

#### Decision — Refusal, Web

> - **Refusal.** A stale write is `409 stale_write` in the ADR-008 format, with no `fieldErrors`
>   and no copy of the current state. The client reads the resource again and shows the conflict.
>   Where an epic requires the conflict to show the current value (EPIC-05 PRG-AC-37) the web
>   layer satisfies it by that re-read; the save stays blocked until it completes.

> - **Web.** A `409 stale_write` never auto-retries. The hook invalidates the resource's query, the
>   form or dialog shows the conflict state the epic defines, and a new save uses the new `version`.

### docs/adr/ADR-014-weeks-module.md

#### Decision — Web

> The browser and the BFF never compute week boundaries or "today". They send local dates
> (`YYYY-MM-DD`) and receive the week and its status from the API read models.

### docs/adr/ADR-016-idempotent-mutations.md

#### §5 Deletes

> A repeated delete finds nothing and answers `404 <resource>_not_found`. The web treats a `404`
> on a delete as "already deleted": it closes the dialog and refreshes the list. _(detail)_

#### §6 Web: no automatic retry

> - Neither the BFF nor a mutation hook repeats a mutation on its own. Queries (`GET`) are not
>   affected.
> - After an ambiguous failure — a timeout, a network error, a `5xx` — the form or dialog stays
>   open with the entered values and shows the error; the queries of the affected resource are
>   invalidated so the user sees the authoritative state; the user repeats the action. The repeat
>   is safe by rules 1–5.

### docs/adr/ADR-020-locale-aware-formatting.md

#### Decision — calendar dates, what the web does not do

> - **Calendar dates** (`YYYY-MM-DD`, ADR-006: a Deadline, a Contribution date, a week's Monday)
>   are formatted as that day, with no timezone conversion: the string is parsed as a UTC date and
>   formatted with `timeZone: 'UTC'`. They are never passed through `new Date(string)` in local
>   time.

> - **What the web still does not do.** It computes no week boundary, no "today" and no Overdue
>   state: those come from the api (ADR-014). Formatting is display only.

### docs/stories/epic-04/decisions.md

#### D-04-03

> - **Decision:** Every Contribution response carries `version`. Edit sends the version it read; a
>   stale edit is `409 stale_write`, after which the dialog stays open, reloads the saved values and
>   shows the "changed somewhere else" banner of Edit Goal; nothing is retried. Delete sends no
>   version.

#### D-04-08 (web part)

> The web never computes "today" or a week (ADR-014 →
> Web, ADR-017), so an api read returns today, the current week and the week of a given date
> (US-04-02-api); the Add dialog, the DatePicker limit, the default range line, the Goal Details
> link and the cross-week status line use it.

#### D-04-20

> - **Decision:** The `goals` eligibility contract (US-04-03-api) checks, in order: Project archived
>   → Goal archived → Goal Completed (creating only, BR-014 D24) → Goal not active on the date
>   (historical, on/after creation). It throws domain errors with codes that every caller (Create,
>   Edit, Delete) maps the same way: `409 project_archived`, `409 goal_archived`,
>   `409 goal_completed`, `422 goal_not_active_on_date`. Web stories show the matching messages.

#### D-04-27

> - **Decision:** A failed save of a form dialog (Add / Edit Contribution) that is not a field
>   error — `5xx`, timeout, network, an unknown code — is shown inside the dialog as a banner above
>   the actions ("Couldn't save the contribution. Try again."), with the values kept and the same
>   `requestId` on the next save; no toast, which a modal dialog would hide. Field errors stay under
>   their fields.

#### D-04-28 (order above the actions)

> When a save has failed (D-04-27), the warning and the failure banner are both shown above the
> actions, the warning first.

#### D-04-30

> - **Decision:** Edit Contribution answers its refusals in this order: `400 validation_failed` →
>   `404 contribution_not_found` / `403 forbidden` (the Contribution is loaded by ID and checked
>   first, ADR-011; nothing is locked yet, so a foreign Contribution's week is never revealed) →
>   `422 date_in_future` (the new date, before any week lock, D-04-23) → `409 week_finalized`
>   (source or destination week) → the D-04-20 order (`409 project_archived` → `409 goal_archived`
>   → `422 goal_not_active_on_date`) → `409 stale_write` last, from the conditional write (a
>   blocking state wins over a stale version, as Update Goal). When the conditional write matches no
>   row and the re-read in the same transaction finds the Contribution gone (a concurrent delete),
>   the answer is `404 contribution_not_found`, as for a deleted ID and a repeated delete
>   (ADR-016 §5); a row still present means `409 stale_write`. Web stories map both codes.

### docs/design/README.md

#### Foundations — Dialogs

> On close the focus returns to the
> control that opened the dialog, or to the page title when the action removed that control;
> Unsaved Changes opened over a dialog form returns it to that form.

#### Foundations — Messages

> - **Messages.** A toast (top right, just below the header, on every page; D-02-14) reports a
>   failed action only and disappears after 10 seconds (pause on hover and focus, Close stays); a
>   success shows no toast and no mockup draws one (BRD FR-049). A failure of a confirmation is
>   shown inside its dialog. A banner reports a lasting state of the page and may carry one link
>   under its text; a state block (icon, title, text, optional action) replaces the content for
>   Empty and load Error, and skeleton rows for Loading.

#### Foundations — Forms (Unsaved Changes)

> - **Forms.** Leaving a changed create or edit form by anything but Cancel opens the Unsaved
>   Changes dialog, Stay on Page / Discard Changes (BRD FR-050, D-02-23…25).

#### EPIC-04 — Refused dates

> - **Refused dates.** "Week finalized", "Goal was not active on this date" and "Future dates are
>   not allowed" are answers of the api, shown under Date with the values kept. The calendar does
>   not mark finalized weeks or the days before the Goal existed.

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

| What                                    | Where                                                                                                                                                                                                                                                                                                                         | Use                                                                                             |
| --------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------- |
| Edit dialog owner, row snapshot, opener | `features/contributions/components/edit-contribution.tsx`, `hooks/use-edit-contribution-state.ts` (`row` is the list row captured at open)                                                                                                                                                                                    | extend; the reload of AC-2 must replace this snapshot                                           |
| Edit form hook                          | `hooks/use-edit-contribution-form.ts` (`opening` values, `hasSaveFailed` banner, guard, `onSettled` invalidates `['contributions']` except on `session_ended`)                                                                                                                                                                | extend with the new outcomes and states                                                         |
| Form markup                             | `components/contribution-form-view.tsx` (shared with Add; `ContributionFormState` in `types.ts`, `dayTotalWarning` absent in Edit)                                                                                                                                                                                            | add the status line / banners / locked actions                                                  |
| BFF PATCH                               | `app/api/contributions/[id]/route.ts` → `lib/api/update-contribution.ts`; `expected` already lists `409 stale_write`, `project_archived`, `goal_archived`, `week_finalized`, `404 contribution_not_found`, `403 forbidden`; `withDateRefusal` puts `date_in_future`, `week_finalized`, `goal_not_active_on_date` under `date` | reuse; codes pass through to the browser                                                        |
| Browser outcome map                     | `utils/to-update-contribution-outcome.ts`: every code but `validation_failed` and the date refusals → `unexpected`                                                                                                                                                                                                            | add outcome kinds for `stale_write`, archive codes, `contribution_not_found`                    |
| Editable rule                           | `utils/is-editable-contribution.ts` (`!weekFinalized && !goal.archived && !project.archived`)                                                                                                                                                                                                                                 | reuse for "no longer editable" checks on a re-read row                                          |
| List row fields                         | `lib/api/list-contributions.ts` `ContributionRow`: `id, date, durationMinutes, note, weekFinalized, version, goal{id,name,archived}, project{name,archived}`                                                                                                                                                                  | the only source of saved values: the api has no `GET /contributions/:id` (OpenAPI operationIds) |
| Week of a date                          | api `GET /api/v1/weeks/of?date=` → `{ weekStart, weekEnd }` (`getWeekOfDate`); server adapter `lib/api/get-week-of.ts`; no BFF route for it (only `app/api/weeks/today/route.ts`)                                                                                                                                             | a BFF `GET` route + query for AC-1                                                              |
| Stale handling                          | `src/hooks/use-stale-edit.ts` (`useStaleEdit(version)`: flag, `errors.unexpected` on same version, re-read only by `router.refresh()`); users: Edit Goal, Edit Project                                                                                                                                                        | pattern 07 says reuse, not rebuild; it has no TanStack re-read yet                              |
| Range formatting                        | `formatCalendarRange` in `features/i18n` (ADR-020)                                                                                                                                                                                                                                                                            | the two week ranges of the status line                                                          |
| Banner, dialog, focus                   | `components/ui/banner.tsx`, `form-dialog.tsx` + `hooks/use-form-dialog-content.ts` (`restoreFocus(opener)`), `lib/utils/focus-page-title.ts`                                                                                                                                                                                  | reuse                                                                                           |
| Toast                                   | `components/ui/error-toast.tsx` `showErrorToast` (direct call when the caller unmounts, pattern 07)                                                                                                                                                                                                                           | AC-4 toast after close                                                                          |
| Dependency contract                     | `docs/stories/epic-04/US-04-07-api/spec.md` → Errors, AC-5 order (D-04-30)                                                                                                                                                                                                                                                    | codes this story maps                                                                           |

## Answered by the repository

| #   | Question                                                                               | Answer                                                                                                                     | Source                                     |
| --- | -------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------ |
| R1  | Can the browser compute the weeks for AC-1?                                            | No; read `GET /api/v1/weeks/of` through a new BFF `GET` route for both the stored and the chosen date; compare `weekStart` | ADR-014 → Web, ADR-020, D-04-08            |
| R2  | Does that week read redirect on an ended session?                                      | No: a background hint read inside an open form dialog; `session_*` = unreadable, no line; Save handles the ended session   | pattern 07 (D-04-28 exception), pattern 11 |
| R3  | What does the line show while unreadable?                                              | Nothing; it never blocks Save (the api checks both weeks on Save)                                                          | mockup 10 note, CON-AC-19                  |
| R4  | Retry after `stale_write` or a failure?                                                | Never; a new save uses the new `version`                                                                                   | ADR-012 Web, ADR-016 §6, D-04-03           |
| R5  | Can Edit return `goal_completed`?                                                      | No; a Completed Goal stays editable                                                                                        | BR-014 D24, US-04-07-api spec Errors       |
| R6  | `week_finalized` of the destination week, `date_in_future`, `goal_not_active_on_date`? | Stay under Date, values kept (delivered)                                                                                   | design README → Refused dates, CON-AC-20   |
| R7  | `403 forbidden` on Edit?                                                               | Not reachable from own rows; stays `unexpected` (dialog banner)                                                            | ADR-011, D-04-27                           |
| R8  | Toast or banner for AC-4?                                                              | Toast, because the dialog closes first; D-04-27's "no toast" is for a dialog that stays open                               | design README → Edit, FR-049, D-04-27      |
| R9  | Strings                                                                                | `en` + `uk` under `contributions.edit`; copy from mockup 10 (status line, stale and locked banners)                        | BR-032, pattern 10                         |
| R10 | Real-browser checks                                                                    | ADR-021 is Proposed; 320 px and keyboard stay manual checks per stage contract                                             | ADR-021 status                             |

## Questions for the human

### Q1 [states] — blocking

- **Question:** `409 week_finalized` does not say which week (D-04-30: "source or destination").
  The delivered code always shows it under Date (state 12, Finalized target week). AC-3 needs the
  locked state when the **entry's** week was finalized. How does the dialog tell them apart?
- **Why it matters:** the outcome mapping, a re-read, and tests for both states.
- **Recommended:** (a) after `week_finalized`, re-read the list (already invalidated) and look
  up the row: `weekFinalized: true` → locked state (AC-3); otherwise → under Date. Alternatives:
  (b) same week → locked, other week → under Date (wrong when the source week was finalized
  during a cross-week edit); (c) a distinct api code (backlog amend, api story).

### Q2 [states/bff] — blocking

- **Question:** Where do the "reloaded saved values" (AC-2) come from? There is no
  `GET /contributions/:id`; the dialog holds a row snapshot; `useStaleEdit` only runs
  `router.refresh()` and pattern 07 says it "is not rebuilt per feature". And what if the
  re-read list no longer holds the row (another tab moved its date or the filters exclude it)?
- **Why it matters:** a change to the shared `src/hooks/use-stale-edit.ts` (and its users) vs a
  feature hook; a new state with copy.
- **Recommended:** extend `useStaleEdit` with an optional re-read (`() => Promise<unknown>`,
  default `router.refresh()`), used with a refetch of `['contributions']`; the dialog takes the
  fresh row by `id` from the list cache and keys the form by its `version`. If the row is gone
  from the re-read list: close the dialog with the error toast of Q4 (as AC-4); if it is there but
  no longer editable: the locked state (AC-3).

### Q3 [states] — blocking

- **Question:** In the locked state Close is the only action and the values "were not saved".
  FR-050 / D35 ask Stay/Discard when changed values are dismissed by Esc, outside click or the
  close control. Ask in the locked state?
- **Why it matters:** the guard in `useEditContributionForm`, tests.
- **Recommended:** no question: Close, Esc, an outside click and the title-row close control all
  close at once, as Cancel; the changes cannot be saved anyway (mockup: "Your changes were not
  saved").

### Q4 [copy] — blocking

- **Question:** AC-4's toast text: no mockup string and no `errors.contribution_not_found`.
- **Recommended:** "This contribution was deleted somewhere else." / "Цей внесок видалили в
  іншому місці." as `errors.contribution_not_found` (destructive tone).

### Q5 [a11y]

- **Question:** Focus (a) in the locked state, where the focused Save is removed; (b) after AC-4,
  when the dialog closes onto the row's Edit button and the re-read then removes that row.
- **Recommended:** (a) Close (the only action), the banner announced as `role="alert"`/warning
  banner; (b) the page title once the row is gone (Foundations → Dialogs, NFR-005), as after a
  Delete.

### Q6 [states]

- **Question:** Order of notices above the actions when several apply: cross-week status line,
  stale or locked banner, save-failed banner, and the day-total warning US-04-18-web adds. And is
  the lock shown only after a refusal on Save, or also when a background list refetch shows the
  row non-editable while the dialog is open?
- **Recommended:** status line, then the one banner (locked replaces the rest; stale and
  save-failed are exclusive), the day-total warning first when it arrives (D-04-28). Lock only on
  a Save answer (mockup: "Your changes were not saved").

## Needs an ADR

None.

## Drift

- PRD §7 CT-02 ("today or earlier in the profile timezone") vs BRD BR-013 (timezone of the
  current week): the BRD wins.

## Mockups (web)

- `docs/design/mockups/epic-04-contributions/10-edit-contribution.html` — states **11
  Cross-week change** (info status line above the actions, en/uk copy), **12 Finalized target
  week** (under Date, delivered), **Changed elsewhere** (warning banner, en/uk copy), **No longer
  editable** (warning banner, fields disabled, Close only), Default, Server error for reference.
- `docs/design/mockups/epic-04-contributions/01-contributions-list.html` — states **Finalized
  rows** (14) and **Archived Goal / Project** (15): what the row shows after the locked dialog
  closes.
