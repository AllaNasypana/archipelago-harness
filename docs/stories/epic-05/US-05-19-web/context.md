---
artifact_type: context
story: US-05-19-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-14T21:37:40Z
produced_by: context-builder
inputs:
  - { path: docs/stories/epic-05/US-05-19-web/story.md, version: 2 }
rules:
  - { path: AGENTS.md, commit: d9920eda5a3f }
  - { path: apps/web/AGENTS.md, commit: f8554d983c04 }
  - { path: apps/web/docs/web-patterns.md, commit: ebd7a4510479 }
  - { path: docs/architecture/module-map.md, commit: 3e906f4d21db }
  - { path: apps/web/docs/patterns/01-react-compiler.md, commit: 876a4643c716 }
  - { path: apps/web/docs/patterns/03-url-dialogs.md, commit: 7a400c55fabc }
  - { path: apps/web/docs/patterns/05-context.md, commit: ebd7a4510479 }
  - { path: apps/web/docs/patterns/07-bff-errors.md, commit: d118e075f8d6 }
  - { path: apps/web/docs/patterns/08-file-roles.md, commit: 0f88fa5c3b23 }
  - { path: apps/web/docs/patterns/09-styles.md, commit: 3e906f4d21db }
  - { path: apps/web/docs/patterns/09a-interactive-elements.md, commit: 0dcdc5a02b73 }
  - { path: apps/web/docs/patterns/10-localization.md, commit: 67143bdcdfef }
  - { path: apps/web/docs/patterns/10a-form-primitives.md, commit: f8554d983c04 }
  - { path: apps/web/docs/patterns/12-tests.md, commit: 1b09685ddeec }
  - { path: apps/web/docs/patterns/13-browser-navigation.md, commit: d118e075f8d6 }
---

# US-05-19-web — Context

## Story in one line

Give each editable row of the Goal Details Contributions section (five newest entries) the
list's Edit action next to Delete, opening the existing Edit Contribution dialog, and make that
dialog's conflict and finalized-week classification read the row from the section's own data
(`latest`) instead of the URL-filtered list query — as US-05-18-web did for Delete (D-05-17).

## Sources

### docs/product/archipelago-business-requirements.md

#### BR-011

> - **Rule:** A Goal under an archived Project cannot be edited, completed, reopened, restored, progressed or receive Contributions. If both are archived: Restore Project, then Restore Goal.

#### BR-012

> - **Rule:** Integer minutes 1–1440 per entry (UI: Hours 0–24 + Minutes 0–59); Note optional ≤500; multiple entries per Goal per day allowed; daily total >24 h shows a non-blocking warning.

#### BR-013

> - **Rule:** Not in the future; defaults to Today in the timezone of the current week (the profile timezone, except after a timezone change, which applies from the next week — BR-018); "not in the future" is judged by the same Today; week membership uses that week's fixed timezone.

#### BR-014

> - **Rule:** Current Goal Active (not Completed, not Archived) and current Project Active; target week unfinalized; for dates on/after Goal creation the Goal must have been Active and not archived during part of that date; for dates before Goal creation the historical check is waived (approved exception).
> - **Rule (cont., D23):** The historical check reads only the Goal's own state. The Project must be Active now; periods in which the Project was archived in the past are not checked and no Project archive history is kept for this rule.

#### BR-015

> - **Rule:** No create/edit/delete in a finalized week; cross-week date change requires both weeks unfinalized, else the whole update is rejected atomically. Restoring an entity never unlocks a finalized Contribution.

#### FR-024

> - **Acceptance criteria:** Goal locked; Date/Duration/Note editable; cross-week move only if both weeks open, else whole update rejected.

#### FR-049

> - **Acceptance criteria:**
>   - Given an action fails (a form-level, server or unexpected error), then a toast notification states the error; field errors stay under their fields.
>   - Given an error notification is shown, then it disappears by itself after 10 seconds; the countdown pauses while the pointer or the keyboard focus is on it, and Close dismisses it earlier.
>   - Given an action succeeds, then no notification is shown: the result itself is the confirmation (the page opened after a save, the closed dialog with refreshed data, the changed status).
>   - The inline status of a page is not a notification and is not changed by this rule: banners, Saving… / Saved / Save Failed (FR-042), the "Updated" notice (FR-039).

#### FR-050

> - **Acceptance criteria:**
>   - Given a create or edit form whose values differ from the ones it opened with, when the user starts to leave the page inside the application (a link, the navigation, the browser Back button, the language toggle, Log out), then an Unsaved Changes dialog offers **Stay on Page** and **Discard Changes**; Stay keeps the edits, Discard leaves and drops them. The dialog has no Save action.
>   - Given the same form, when the user closes or reloads the tab or leaves the application, then the browser's own confirmation is shown.
>   - Given the user presses **Cancel** on the form, then the form is left without a question.
>   - Given the values equal the ones the form opened with, or the form has just been saved, then no question is asked.
>   - Given a create or edit form in a dialog (Add / Edit Contribution, Update Progress) whose values differ from the ones it opened with, when the user closes the dialog by Esc, a click outside it or its close control, or starts to leave the page, then the same Unsaved Changes dialog is shown; the **Cancel** button of the form closes the dialog without a question (D35).

#### FR-051

> - **Acceptance criteria:**
>   - Given a create or edit form, on a page or in a dialog, when the user presses Enter in a single-line field or in a group of options, then the focus moves to the next field of the form and the form is not submitted.
>   - Given the last single-line field or group of options of the form with no field after it, when the user presses Enter, then the focus moves to the submit button and the form is not submitted; Enter on the button submits it (D37).
>   - Given a multi-line text field, then Enter adds a new line.
>   - Given any field of the form, when the user presses Ctrl+Enter (Cmd+Enter on macOS) or activates the submit button, then the form is submitted.

#### NFR-003

> - **Requirement:** Name uniqueness, progress updates, plan versions, reflection drafts and finalization are safe under concurrent requests; stale writes are rejected, never silently overwritten; finalized history cannot be modified by a race.
> - **Requirement (cont., D30):** Repeating an action after an unclear failure never applies it twice: a repeated save creates no duplicate Contribution, and repeating Archive, Restore, Complete, Reopen or Finalize on an item already in that state succeeds without any further effect. The application never repeats a change on its own; the user sees the current state and decides.

#### NFR-005

> - **Requirement:** WCAG 2.2 AA target; keyboard operation, visible focus, status not conveyed by color alone, accessible charts/tables.
> - **Keyboard operation (D38, D39):**
>   - Forms: the Tab order follows the visual order; Enter follows FR-051.
>   - Menus: arrow-key navigation as in FR-045.
>   - Dialogs: while a dialog is open the focus stays inside it and the page behind it cannot be reached; when it closes, the focus returns to the control that opened it, or to the page title when that control no longer exists.
>   - Tables: a data table is a semantic table with a name, column headers and a row header (the name of the row's item); its links and actions are reached with Tab. Cells are not navigated with arrow keys.

#### NFR-006

> - **Requirement:** Responsive web. Login, Add Contribution, Dashboard and Reflection fully usable at 320 px width; no screen has horizontal page scroll at 320 px.

#### NFR-007

> - **Requirement:** Light theme only; white/gray surfaces with orange accent; compact Grafana-inspired hierarchy; orange is not an error color.

#### BR-032

> - **Rule:** UI available in English (default) and Ukrainian at first MVP launch; Ukrainian may be implemented after core epics but before launch; all strings externalized from the start; user-authored content never auto-translated; localization never changes calculations or stored values.

### docs/epics/EPIC-04_Contributions_Management.md

#### §3 Edit

> - Goal ID is immutable; only Date, Duration, and Note may change.
> - Current Archived Goal or Archived Project blocks editing until the appropriate Restore action.
> - Both the source week and destination week must be unfinalized (including when the edit crosses weeks).
> - Date eligibility must be revalidated on Save using the same pre-creation exception and post-creation historical rules as Create, alongside current Goal/Project status.
> - If a target week is finalized, reject the entire update; the original record stays unchanged.

#### §6 Contributions List

> Columns: **Date | Goal | Project | Duration | Note | Actions**. Show relevant Edit/Delete actions only when eligible. Provide Empty, Loading, and Server Error states, with retry on load error.

#### CON-AC-18

> - **CON-AC-18:** Finalized Contributions are read-only and cannot be edited or deleted.

#### CON-AC-19

> - **CON-AC-19:** Cross-week Date changes require both weeks to be unfinalized.

#### CON-AC-20

> - **CON-AC-20:** A finalized destination week causes an atomic rejection; original record is unchanged.

#### CON-AC-23

> - **CON-AC-23:** Edit dialog is prefilled with stored values.

#### CON-AC-24

> - **CON-AC-24:** Goal is immutable after Contribution creation.

#### CON-AC-25

> - **CON-AC-25:** Eligible edits can modify Date, Duration, and Note.

#### CON-AC-26

> - **CON-AC-26:** Current Archived Goal or Project blocks Edit and Delete until restored.

#### CON-AC-32

> - **CON-AC-32:** Edit/Delete server failures preserve dialog context/input and show an error.

#### CON-AC-40

> - **CON-AC-40:** Backend validates Workspace access, lifecycle restrictions, dates, duration, and week finalization independently of UI.

### docs/stories/epic-05/decisions.md

#### D-05-16

> - **Decision:** A Contribution whose Goal is Completed can be neither edited nor deleted, on Goal
>   Details and on the Contributions List alike. NestJS enforces it (authoritative); the web shows
>   such rows read-only with a restriction reason, as a finalized week or an archived Goal or
>   Project (EPIC-04 CON-AC-18, CON-AC-26…28). Reopen Goal lifts it; creating a Contribution keeps
>   its own Completed refusal (CON-AC-15). It supersedes BRD BR-014 (cont., D24) "An existing
>   Contribution of a Completed, non-archived Goal in an unfinalized week can still be edited and
>   deleted" and EPIC-04 Q-04-2 "Allowed" and §13 item 6.

#### D-05-17

> - **Decision:** The Contributions section of Goal Details (`/goals/[id]`) gets the row actions
>   Edit and Delete for its entries, with the restrictions of the Contributions List: a row of a
>   finalized week, of an archived Goal or Project, or of a Completed Goal (D-05-16) has none. The
>   dialogs are the list's. It amends EPIC-04, which gives Actions to the list only (CON-AC-33),
>   and the design README → EPIC-04 → From Goal Details ("with no row actions").

#### D-05-19

> - **Decision:** The `router.refresh()` of a re-read is held while the tab has unsaved changes
>   (the leave guard armed), any modal dialog is open (a form or a confirmation), or a mutation or
>   a hook's own re-read is pending; it runs once when all of them have ended. TanStack queries are
>   not held.

#### D-05-25

> - **Decision:** A Contribution row of a Completed Goal has no Edit and no Delete and shows the
>   Goal status badge Completed (`badge-info` with the check icon, design README → Badges, Goal
>   statuses) as its reason, with no action in the row: Reopen Goal keeps its confirmation and its
>   flow on Goal Details, reached through the Goal name link. A row with several reasons shows one
>   badge, the reason that must be lifted first, in the api's refusal order (D-05-26): Finalized >
>   Project archived (or both archived) > Goal archived > Completed; an archived row keeps its
>   Restore button (Project first, CON-AC-27), a finalized row has none (CON-AC-28). Completed shows
>   only when no other reason applies.

#### D-05-26

> - **Decision:** Edit and Delete Contribution answer `409 goal_completed` in the D-04-20 slot, as
>   Create does. Edit: `400 validation_failed` → `404 contribution_not_found` / `403 forbidden` →
>   `422 date_in_future` → `409 week_finalized` → `409 project_archived` → `409 goal_archived` →
>   `409 goal_completed` → `422 goal_not_active_on_date` → `409 stale_write`.

#### D-05-27

> - **Decision:** `ContributionGoalDto` gets a required `completed: boolean` next to `archived`
>   (not a `status` enum); the regenerated client carries it. Web stories read
>   `goal.completed`.

#### D-05-29

> - **Decision:** The one badge of the list, in the D-05-25 order (Finalized > Project archived (or
>   both) > Goal archived > Completed), with no Restore button and no other action in the row. The
>   page's own header and the EPIC-03 banner own Restore (EPIC-05 §3.1, §6 correction). Goal Details
>   mounts no `RestoreContribution` owner.

### docs/stories/epic-04/decisions.md

#### D-04-28

> - **Decision:** The warning that a day's total exceeds 24 hours (CON-AC-09) in a Contribution form
>   dialog is a polite `role="status"` with one sentence and the warning icon, as mockup 06 draws it,
>   not an alert. It counts the entered Duration only when it is valid (1–1440 minutes); an empty or
>   invalid Duration shows no warning. Its day-total read never redirects: a session-ended answer is
>   treated as an unreadable total (no warning), and the Save handles the ended session as built.
>   When a save has failed (D-04-27), the warning and the failure banner are both shown above the
>   actions, the warning first.

#### D-04-32 item 4

> 4. Edit Contribution shows the Project read-only, like the Goal.

### docs/adr/ADR-008-api-error-format.md

#### Decision — Status → typical code

> - **Status → typical code:** `400 validation_failed` (with `fieldErrors`), `401` for
>   authentication failures (`invalid_credentials`, `session_invalid`), `403 forbidden`,
>   `404 <resource>_not_found`, `409` for conflicts (`email_already_registered`), `422` for a
>   business rule refusing a valid request, `429 rate_limited`, `500 internal_error`.

### docs/adr/ADR-012-optimistic-concurrency.md

#### Decision — Refusal

> - **Refusal.** A stale write is `409 stale_write` in the ADR-008 format, with no `fieldErrors`
>   and no copy of the current state. The client reads the resource again and shows the conflict.

#### Decision — Web

> - **Web.** A `409 stale_write` never auto-retries. The hook invalidates the resource's query, the
>   form or dialog shows the conflict state the epic defines, and a new save uses the new `version`.

### docs/adr/ADR-016-idempotent-mutations.md

#### Decision §6 — Web: no automatic retry

> - Neither the BFF nor a mutation hook repeats a mutation on its own. Queries (`GET`) are not
>   affected.
> - After an ambiguous failure — a timeout, a network error, a `5xx` — the form or dialog stays
>   open with the entered values and shows the error; the queries of the affected resource are
>   invalidated so the user sees the authoritative state; the user repeats the action. The repeat
>   is safe by rules 1–5.

### docs/adr/ADR-019-list-reads.md

#### Decision — TanStack Query

> - **TanStack Query** — a list that is paged (Load More), or that must change in place after a
>   mutation made on the same page without a navigation (a dialog that adds, edits or deletes a
>   row): Contributions (EPIC-04), Progress History (EPIC-05). The parsed filters go into the
>   query key, a filter change runs in `useTransition`, and a mutation invalidates the list's keys.

### docs/design/README.md

#### Foundations — Actions

> - **Actions.** One primary (`default`) action per page or dialog; other actions are `outline`;
>   icon actions in a table row are `ghost` `icon` links with an accessible name.

#### Foundations — Dialogs

> - **Dialogs** (BRD NFR-005, D39). The focus stays inside an open dialog and the page behind it
>   is inert (the Radix modal behaviour; no `inert` attribute, D-03-08). A confirmation opens with the focus on Cancel. On close the focus returns to the
>   control that opened the dialog, or to the page title when the action removed that control;
>   Unsaved Changes opened over a dialog form returns it to that form. A dialog that holds a form
>   (owner, 2026-12-07; first used by Add / Edit Contribution) is wider (`max-w-lg`), has a close
>   control in the title row and opens with the focus on its first field that needs input; its
>   padding is 16 px below 360 px.

#### Foundations — Forms

> - **Forms.** Leaving a changed create or edit form by anything but Cancel opens the Unsaved
>   Changes dialog, Stay on Page / Discard Changes (BRD FR-050, D-02-23…25). Enter in a single-line
>   field or a group of options moves the focus to the next field and does not submit (from a
>   group of options it leaves the group; arrows choose inside it); with no field after it, the
>   focus moves to the submit button (D37); in a multi-line field it is a new line; the form is
>   submitted by its button or Ctrl/Cmd+Enter (BRD FR-051).

#### Foundations — Tables

> - **Tables** (BRD NFR-005, D39). A native `table` with a name (`aria-labelledby` the heading of the
>   page or section that shows it, D-03-08), `th scope="col"` headers and the item's name cell as
>   `th scope="row"`. Links and actions are reached with Tab; cells have no arrow-key navigation
>   and a row is never clickable as a whole.

#### Foundations — Mobile

> - **Mobile.** The design is supported from 320 px (BRD NFR-006, D33): one column below `sm`, no
>   horizontal page scroll at 320 px on any screen.

#### Foundations — Messages

> - **Messages.** A toast (top right, just below the header, on every page; D-02-14) reports a
>   failed action only and disappears after 10 seconds (pause on hover and focus, Close stays); a
>   success shows no toast and no mockup draws one (BRD FR-049).

#### EPIC-04 — Form dialog

> - **Form dialog.** Add and Edit are one form in a dialog wider than a confirmation (`max-w-lg`),
>   with a close control in the title row, one column, Cancel left of the one primary button; at
>   320 px it fills the width with a 16 px margin and scrolls inside. Goal is the shared Select of
>   the Goals that can receive a Contribution, each with its Project; Date is the shared
>   DatePicker, today by default; Hours and Minutes are two text inputs with the numeric
>   keyboard, an empty one counts as 0; Note has a "/ 500" counter. Errors appear on submit under
>   their fields and the button is not disabled; one message under Duration names the allowed
>   total. Enter and Unsaved Changes follow Foundations → Forms. A failed save is shown inside the
>   dialog. No success notification (BRD FR-049).

#### EPIC-04 — Refused dates

> - **Refused dates.** "Week finalized", "Goal was not active on this date" and "Future dates are
>   not allowed" are answers of the api, shown under Date with the values kept. The calendar does
>   not mark finalized weeks or the days before the Goal existed.

#### EPIC-04 — From Goal Details

> - **From Goal Details.** The Contributions section shows the total time and the number of
>   entries, the five newest entries (Date, Duration, Note, Actions: the list's Delete; a read-only row shows the list's one restriction badge, with no Restore, D-05-17, D-05-29), and a link to
>   the Contributions List with the Goal and To = today, no From (`?goalId=…&to=<today>`): only
>   To means everything up to that day, so the list shows every Contribution of the Goal and the
>   line under the filters says "Up to Nov 28, 2026".

#### EPIC-04 — Edit

> - **Edit.** The Goal is text that cannot be changed. A Date in another week shows a status line
>   that names both weeks. An entry that stopped being editable while the dialog was open shows
>   one warning, the fields disabled and Close as the only action. A Contribution has a
>   `version` (owner, 2026-12-07; ADR-012 as amended): after `409 stale_write` the dialog stays
>   open, reloads the saved values and shows the "changed somewhere else" banner of Edit Goal;
>   nothing is retried. An entry deleted in another tab closes the dialog with the error toast.

## Existing code

`apps/web/src/features/contributions/` unless a path says otherwise. Dependency US-05-14-api
(read its `spec.md`): `PATCH /api/v1/contributions/:id` refuses a Completed Goal with
`409 goal_completed` in the D-05-26 order; `ContributionGoalDto.completed` is in the client. The
BFF `PATCH /api/contributions/[id]` and `requests/patch-update-contribution.ts` already map every
Edit answer to `UpdateContributionOutcome` (`updated`, `field_errors`, `week_finalized`, `stale`,
`not_editable`, `goal_completed`, `deleted`, `session_ended`, `unexpected`). No BFF, api-client
or vector change is expected (none in the story).

- Edit icon button (Pencil, `ghost icon`, `aria-haspopup="dialog"`, label
  `contributions.edit.action`; hidden when `open` is `null` or the row is not editable) —
  `components/contribution-list/contribution-edit-action.tsx` — reuse; to be shared it moves to
  its own folder (pattern 08), as US-05-18 moved Delete to `components/contribution-delete-action/`.
- Edit owner `EditContribution`: `FormDialog` rendered after `children` (C4), context `{ open }`
  — `components/contribution-edit-gate/edit-contribution.tsx` (the server gate `index.tsx` reads
  `requireToday`) — reuse `EditContribution`; the section gate already holds `today`.
- Owner state and `handleDeleted` (close, focus page title, toast `errors.contribution_not_found`)
  — `hooks/use-edit-contribution-state.ts` — reuse.
- Edit form: prefill (`toEditValues`), Goal + Project as fixed text, cross-week line, day-total
  warning (D-04-28), lock (the `goal_completed` text names Reopen), stale banner, save failed;
  `onSettled` invalidates `['contributions']` — `hooks/use-edit-contribution-form.ts`,
  `components/contribution-form-view/` — reuse as is.
- Conflict and week-finalized row lookup: `classify()` reads
  `contributionListQueryKey(useUrlContributionFilters())` and is called by **both** `reread`
  (stale, through `useStaleEdit` custom) and `handleWeekFinalized` —
  `hooks/use-edit-contribution-reload.ts` — the row source becomes a parameter that feeds both
  paths (story Notes); otherwise a finalized source week shows its error under Date instead of
  locking on Goal Details.
- `toReloadedRow` (row missing from the list → `gone`) — `utils/to-reloaded-row.ts` — list path.
- `toReloadedLatestRow` (missing read or row → `unchanged`, "five entries are no proof of a
  deletion", C2) — `utils/to-reloaded-latest-row.ts` — the section path; see Q1.
- Delete owner with the optional row source `latest?: DeleteRowSource` (`{ goalId, to }`) —
  `hooks/use-delete-contribution-state.ts`, `components/delete-contribution/index.tsx` — the
  precedent Edit follows.
- Section gate: reads the Goal and `today`, mounts `DeleteContribution` with
  `latest={{ goalId: id, to: today ?? '' }}` around the view —
  `components/goal-contributions/goal-contributions-gate.tsx` — mount the Edit owner here.
- Section table (Date, Duration, Note, Actions with Delete; badge from `contributionRestriction`)
  — `components/goal-contributions/goal-contribution-table.tsx` — add Edit before Delete.
- Section Add owner (`FormDialog` around the whole section) —
  `components/goal-contributions/goal-add-contribution.tsx` — Edit's `FormDialog` stays a
  separate owner, as on the list.
- `isEditableContribution` (week open, Goal neither archived nor Completed, Project not archived),
  `lockReasonOf`, `contributionRestriction` — `utils/` — already D-05-16; no new rule.
- Latest query key and options; items are full `ContributionListItem` (`version`,
  `weekFinalized`, `goal.completed`) — `utils/latest-contributions-query.ts`,
  `requests/get-latest-contributions.ts` — the section's row source.
- `useStaleEdit(version, { reread, onUnchanged })` — `apps/web/src/hooks/use-stale-edit.ts`.
- `restoreFocus` (the opener while connected, else `main h1`) —
  `apps/web/src/lib/utils/restore-focus.ts`.
- An open modal holds the re-read's `router.refresh()` —
  `apps/web/src/components/ui/dialog-overlay/index.tsx`, `apps/web/src/hooks/use-reread-hold.ts`
  (D-05-19).
- Strings `contributions.edit.*` (`en`, `uk`) — `features/i18n/messages/{en,uk}.json`, checked by
  `contribution-edit-strings.spec.ts` — reuse.
- List composition (Edit gate → Delete → Restore → list) —
  `app/[locale]/(protected)/contributions/(list)/layout.tsx` — reference for owner nesting.

## Answered by the repository

| #   | Question                                                             | Answer                                                                                                                                                                                                                                   | Source                                                                                              |
| --- | -------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------- |
| R1  | Order of the row actions?                                            | Edit, then Delete, as on the list                                                                                                                                                                                                        | `contribution-list/contribution-table.tsx` (Edit then Delete); D-05-17 "the dialogs are the list's" |
| R2  | Which rows get Edit?                                                 | Exactly those that get Delete: `isEditableContribution`; a read-only row keeps its one badge, no Restore                                                                                                                                 | D-05-16, D-05-17, D-05-25, D-05-29                                                                  |
| R3  | Which dialog?                                                        | The list's Edit dialog (`EditContribution`), with Goal and Project as text                                                                                                                                                               | D-05-17; README → EPIC-04 → Edit; D-04-32 item 4                                                    |
| R4  | Does `today` need a second read?                                     | No: `GoalContributionsGate` already reads `requireToday`; `today === null` already shows the section Error                                                                                                                               | `goal-contributions-gate.tsx`, `use-goal-contributions.ts`                                          |
| R5  | How are total, count and newest entries re-read after a save (AC-3)? | `onSettled` invalidates `['contributions']`, which covers the `latest` and `total` keys; no toast                                                                                                                                        | `use-edit-contribution-form.ts`, `constants.ts`; ADR-019; FR-049                                    |
| R6  | Focus after close when the Edit button is gone (row left the five)?  | `restoreFocus` falls back to the page title                                                                                                                                                                                              | `lib/utils/restore-focus.ts`; NFR-005 Dialogs                                                       |
| R7  | Entry deleted elsewhere (`404`)?                                     | Closes the dialog, focus to page title, toast `errors.contribution_not_found` — same on both pages                                                                                                                                       | `use-edit-contribution-state.ts`; README → Edit                                                     |
| R8  | `goal_completed` / archived / finalized refusal?                     | Locks the dialog (Close only); Completed text names Reopen                                                                                                                                                                               | `use-edit-contribution-form.ts`; D-05-26                                                            |
| R9  | Does a background re-read refresh the page under the open dialog?    | TanStack queries refetch; `router.refresh()` is held while the modal is open                                                                                                                                                             | D-05-19                                                                                             |
| R10 | Two icon actions at 320 px?                                          | `.data-table-actions` is `flex justify-end gap-1`; the column is `sm:w-24` from `sm`, auto below; no horizontal scroll at 320 px (NFR-006) needs a real browser: a deferred manual check for the epic's verification pass (US-05-20-ops) | `styles/components.css`, `goal-contribution-table.tsx`                                              |
| R11 | New strings?                                                         | None for the action, dialog or states                                                                                                                                                                                                    | `contribution-edit-strings.spec.ts`                                                                 |

## Questions for the human

### Q1 [states] — blocking

- **Question:** On Goal Details, after `409 stale_write`, the section re-reads only the five
  newest entries. If the entry was edited elsewhere to an older date (or newer entries were
  added), it is no longer among them, so the dialog cannot learn its new `version`.
  `toReloadedLatestRow` then answers `unchanged`, `useStaleEdit` calls `onUnchanged` (save
  failed, guard re-armed), and every retry gets `409` again — a dead end the List does not have
  (there a row missing from the read list is `gone`). What does the dialog do?
  - (A) Close the dialog, focus the page title and show an error toast with the existing
    `contributions.edit.stale.title` ("This contribution was changed somewhere else"); the
    refreshed section shows where things stand, and the entry can be edited from the List link.
  - (B) Lock the dialog (fields disabled, Close only) with a warning; needs a new `en`/`uk` text.
  - (C) Keep the Delete precedent (C2): `unchanged` → save-failed banner; the user cancels.
- **Why it matters:** AC-4 promises "the same state as on the Contributions List" and "the
  reload after a conflict reads the row from the section's own data"; the section's data cannot
  always supply the row, and option C loops on retry because Edit sends `version` (Delete does
  not). It changes the row-source contract, its tests and possibly the strings.
- **Recommended:** (A): no new string, no loop, FR-049 (failure as toast), focus per NFR-005
  Dialogs; "deleted somewhere else" would be untrue, so `contribution_not_found` is not reused.

### Q2 [design] — non-blocking

- **Question:** Mockup 07 still says "no row actions — Edit and Delete live on /contributions",
  and README → From Goal Details lists only "the list's Delete". Add Edit to that README line
  and to the module map `contributions` row ("per row, the list's Delete") at this story's
  HUMAN_ACCEPTANCE, with the mockup left to the owner (D-05-21 item 4)?
- **Why it matters:** the design source must match the code; no stage writes `docs/design/`.
- **Recommended:** yes — REVIEW lists both lines under Promote; the mockup redraw stays an owner
  action (mockup-first waived as for US-05-18-web).

## Needs an ADR

None.

## Drift

- BRD BR-014 (cont., D24), EPIC-04 Q-04-2 (and §13 item 6) and mockup 10 state "Completed goal"
  ("edited and deleted like any other") vs D-05-16: superseded by the owner's decision; the C1
  amendment is US-05-14-api's Promote. This story follows D-05-16 (Completed rows have no Edit).
- Mockup 07 note "with no row actions" and README → From Goal Details (Delete only) vs D-05-17:
  D-05-17 wins; see Q2.
- Mockup 10 predates the Project field: README → "Not drawn yet" — D-04-32 item 4 wins.

## Mockups (web)

- `docs/design/mockups/epic-04-contributions/10-edit-contribution.html` — Default (10 Dialog
  prefilled), Cross-week change, Finalized target week, Goal not active on the date, Changed
  elsewhere, No longer editable, Saving, Server error, Unsaved changes. Not "Completed goal"
  (superseded, D-05-16).
- `docs/design/mockups/epic-04-contributions/07-goal-details.html` — Active with contributions
  (the section; its "no row actions" note is superseded by D-05-17).
- `docs/design/mockups/epic-05-progress/01-goal-details.html` — Active (card order Details,
  Progress, Progress History, Contributions).
