---
artifact_type: context
story: US-04-12-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-10T16:01:21Z
produced_by: context-builder
inputs:
  - { path: docs/stories/epic-04/US-04-12-web/story.md, version: 4 }
rules:
  - { path: AGENTS.md, commit: d9920eda5a3f }
  - { path: apps/web/AGENTS.md, commit: 6713c3d23d6b }
  - { path: apps/web/docs/web-patterns.md, commit: 8bf84095236b }
  - { path: docs/architecture/module-map.md, commit: ff9a7380b0f6 }
  - { path: apps/web/docs/patterns/01-react-compiler.md, commit: 876a4643c716 }
  - { path: apps/web/docs/patterns/03-url-dialogs.md, commit: 608e095458ef }
  - { path: apps/web/docs/patterns/05-context.md, commit: e493a51aa9c2 }
  - { path: apps/web/docs/patterns/06-suspense.md, commit: 03e7e57b7fca }
  - { path: apps/web/docs/patterns/07-bff-errors.md, commit: e24705e4c579 }
  - { path: apps/web/docs/patterns/08-file-roles.md, commit: ff9a7380b0f6 }
  - { path: apps/web/docs/patterns/09-styles.md, commit: ff9a7380b0f6 }
  - { path: apps/web/docs/patterns/09a-interactive-elements.md, commit: 03e7e57b7fca }
  - { path: apps/web/docs/patterns/10-localization.md, commit: 67143bdcdfef }
  - { path: apps/web/docs/patterns/10a-form-primitives.md, commit: 0c5ecc808d0a }
  - { path: apps/web/docs/patterns/12-tests.md, commit: 1b09685ddeec }
  - { path: apps/web/docs/patterns/13-browser-navigation.md, commit: 8857df1c5fcb }
---

# US-04-12-web — Context

## Story in one line

Goal Details gets an `outline` **Add Contribution** in the heading of its Contributions section
(delivered by US-04-11-web as a slot, D-04-29) that opens the delivered Add dialog (US-04-04-web,
with the warning of US-04-10-web) with this Goal fixed as text; a save closes it, the section
re-reads, nothing else changes; a Completed Goal shows a muted "Reopen" line instead, an archived
Goal or Project shows neither (CF-02, CON-AC-01, 11, 15, 16).

## Sources

### docs/product/archipelago-business-requirements.md

#### BR-010

> Completed locks progress and blocks new Contributions until **Reopen**, which keeps progress and creates no Progress Event.

#### BR-011

> - **Rule:** A Goal under an archived Project cannot be edited, completed, reopened, restored, progressed or receive Contributions. If both are archived: Restore Project, then Restore Goal.

#### BR-012

> - **Rule:** Integer minutes 1–1440 per entry (UI: Hours 0–24 + Minutes 0–59); Note optional ≤500; multiple entries per Goal per day allowed; daily total >24 h shows a non-blocking warning.

#### BR-013

> - **Rule:** Not in the future; defaults to Today in the timezone of the current week (the profile timezone, except after a timezone change, which applies from the next week — BR-018); "not in the future" is judged by the same Today; week membership uses that week's fixed timezone.

#### BR-014

> - **Rule:** Current Goal Active (not Completed, not Archived) and current Project Active; target week unfinalized; for dates on/after Goal creation the Goal must have been Active and not archived during part of that date; for dates before Goal creation the historical check is waived (approved exception).

#### BR-014 (cont., D24)

> - **Rule (cont., D24):** "Current Goal Active" applies to creating a Contribution. An existing Contribution of a Completed, non-archived Goal in an unfinalized week can still be edited and deleted; an Archived Goal or Project blocks both (BR-011).

#### FR-022

> - Given an eligible Goal, when Goal/Date/Duration are entered in the dialog (from `/contributions` or Goal Details), then it is saved, the dialog closes, and aggregates refresh; no success notification (FR-049).
> - Given the day total would exceed 24 h, then a warning is shown and saving is still allowed.
> - Given a finalized week, a future date, or a historically inactive Goal, then specific errors appear ("Week finalized", "Future dates are not allowed", "Goal was not active on this date").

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
> - Sign in, registration and the password forms are not changed: Enter submits them.

#### D35

> - **Decision:** D35 — A dialog form with changed values asks Stay on Page / Discard Changes when it is closed by Esc, an outside click or the close control, or when the user leaves the page; Cancel closes it without a question. Extends FR-050. Affects EPIC-04, EPIC-05.

#### D37

> - **Decision:** D37 — Enter in the last single-line field or group of options moves the focus to the submit button and does not submit. Extends FR-051.

#### NFR-003 (cont., D30)

> - **Requirement (cont., D30):** Repeating an action after an unclear failure never applies it twice: a repeated save creates no duplicate Contribution, and repeating Archive, Restore, Complete, Reopen or Finalize on an item already in that state succeeds without any further effect. The application never repeats a change on its own; the user sees the current state and decides.

#### NFR-005 Forms

> - Forms: the Tab order follows the visual order; Enter follows FR-051.

#### NFR-005 Dialogs

> - Dialogs: while a dialog is open the focus stays inside it and the page behind it cannot be reached; when it closes, the focus returns to the control that opened it, or to the page title when that control no longer exists.

#### NFR-006

> - **Requirement:** Responsive web. Login, Add Contribution, Dashboard and Reflection fully usable at 320 px width; no screen has horizontal page scroll at 320 px.

#### NFR-007

> - **Requirement:** Light theme only; white/gray surfaces with orange accent; compact Grafana-inspired hierarchy; orange is not an error color.

### docs/epics/EPIC-04_Contributions_Management.md

#### §3 Eligibility

> All mutations are authorized and validated server-side; disabled UI actions are not sufficient enforcement.

#### §3 Create — Completed Goal

> - A currently Completed Goal must first be **Reopened**, even when it was Active on the selected historical date.

#### §4 Approved inline reasons

> **Approved inline error messages / reasons** (copy may be polished without changing meaning):
>
> - `Week finalized`
> - `Goal was not active on this date`
> - `Future dates are not allowed`

#### §5 Route

> - `/goals/[id]` — Goal Details; **Add Contribution** opens a dialog with Goal preselected.

#### §6 Create Contribution dialog

> - Required: Goal, Date, Duration (Hours and Minutes).
> - Optional: Note, up to 500 characters.
> - Date defaults to Today in the timezone of the current week (§4).
> - From Goal Details, Goal is preselected.
> - Save validates fields, date, week status, current Goal/Project status and applicable historical eligibility (with the pre-creation exception).
> - If daily aggregate exceeds 24 hours, display a warning but permit Save.
> - On success: close dialog, remain on originating page, refresh relevant data; no success notification (BRD FR-049).
> - On server error: keep dialog open, preserve entered data, show an error message.
> - Closing the dialog with changed values (Esc, an outside click, the close control) asks Stay on Page / Discard Changes; Cancel closes it without a question (BRD FR-050). Enter moves between the fields and does not save (BRD FR-051).

#### CF-02

> 1. Open `/goals/[id]`.
> 2. Select **Add Contribution**.
> 3. Dialog opens with Goal preselected.
> 4. Enter remaining fields and Save.
> 5. Remain on Goal Details; refresh relevant aggregates.

#### CON-AC-01

> - **CON-AC-01:** Authorized user can create a Contribution for an eligible Goal.

#### CON-AC-06

> - **CON-AC-06:** Default Date is Today in the timezone of the current week (§4, BRD BR-013).

#### CON-AC-07

> - **CON-AC-07:** Future dates are rejected with inline validation.

#### CON-AC-09

> - **CON-AC-09:** Daily aggregate over 24 hours triggers warning without blocking Save. It applies to Add and to Edit; in Edit the day's total counts the entry with its new values, not its stored ones (owner, 2026-12-08).

#### CON-AC-10

> - **CON-AC-10:** Create server error preserves dialog and input and displays an error.

#### CON-AC-11

> - **CON-AC-11:** Successful Create stays on the originating page; no success notification is shown (BRD FR-049). When the saved Contribution is not in the list as shown (its date or Goal is outside the current filters), an inline status on the page says it was saved and links to its week (owner, 2026-12-08).

#### CON-AC-15

> - **CON-AC-15:** Currently Completed Goal must be Reopened before new historical or current Contributions.

#### CON-AC-16

> - **CON-AC-16:** Currently Archived Goal or Project blocks creation.

#### §11 Repeated save

> - **Repeated save.** Create Contribution carries a client-generated `requestId`; a repeat after an unclear failure returns the Contribution already created and never adds a second one (BRD NFR-003, D30; ADR-016 §3). Two deliberate identical entries stay possible: each opened dialog has its own `requestId`.

#### Mobile gate

> Responsive web, no native app. Add Contribution (dialog and save) must be fully usable at 320 px width; no screen has horizontal page scroll at 320 px.

#### Localization gate

> UI text must be externalized/localization-ready from initial implementation. User-authored Project/Goal names and Contribution descriptions are not translated automatically.

### docs/stories/epic-04/decisions.md

#### D-04-05 — form dialog

> A dialog that holds a form is
> `max-w-lg`, has a close control in the title row, opens with the focus on its first field that
> needs input, and has 16 px padding below 360 px; first used by Add Contribution
> (US-04-04-web).

#### D-04-08 — today from the api

> The web never computes "today" or a week (ADR-014 →
> Web, ADR-017), so an api read returns today, the current week and the week of a given date
> (US-04-02-api); the Add dialog, the DatePicker limit, the default range line, the Goal Details
> link and the cross-week status line use it.

#### D-04-09 — no success notification

> A successful Create shows no success notification (BRD FR-049, D31): the dialog
> closes, the page stays and its data refresh. On the Contributions List, when the Contribution
> just added is not in the list as shown (its date outside the dates, or its Goal or Project
> outside the filters), one inline status line under the filters says it was saved and links to
> its week ("Show that week"), with Close; it disappears on the next change of a filter.

#### D-04-12 item 2 — depends on the repeat

> The web stories that send `requestId`
> (US-04-04-web, US-04-12-web) depend on it.

#### D-04-20 — refusal codes

> It throws domain errors with codes that every caller (Create,
> Edit, Delete) maps the same way: `409 project_archived`, `409 goal_archived`,
> `409 goal_completed`, `422 goal_not_active_on_date`. Web stories show the matching messages.

#### D-04-23 — future date

> Web stories
> show "Future dates are not allowed" for `date_in_future`.

#### D-04-24 — repeat answers 200

> A repeat therefore
> never shows a refusal for an entry that was saved, whatever its own values and whatever changed
> since (week finalized, Goal archived or completed). The unique-index violation of ADR-016 §3
> stays as the path for two simultaneous first requests. Web stories treat `200` and `201` alike.

#### D-04-27 — failed save inside the dialog

> A failed save of a form dialog (Add / Edit Contribution) that is not a field
> error — `5xx`, timeout, network, an unknown code — is shown inside the dialog as a banner above
> the actions ("Couldn't save the contribution. Try again."), with the values kept and the same
> `requestId` on the next save; no toast, which a modal dialog would hide. Field errors stay under
> their fields.

#### D-04-28 — daily-total warning

> The warning that a day's total exceeds 24 hours (CON-AC-09) in a Contribution form
> dialog is a polite `role="status"` with one sentence and the warning icon, as mockup 06 draws it,
> not an alert. It counts the entered Duration only when it is valid (1–1440 minutes); an empty or
> invalid Duration shows no warning. Its day-total read never redirects: a session-ended answer is
> treated as an unreadable total (no warning), and the Save handles the ended session as built.
> When a save has failed (D-04-27), the warning and the failure banner are both shown above the
> actions, the warning first.

#### D-04-29 — the slot

> `features/goals` never imports `features/contributions` (which already imports
> `@/features/goals`). The `app/` Goal Details page (or `GoalDetailsGate`) passes the
> Contributions section into `GoalDetails` as a slot prop, rendered after Progress only when the
> Goal loaded — the one-way direction `projects` → `goals` already has. Later Goal Details work
> (Add Contribution, US-04-12-web) goes through that slot.

### docs/adr/ADR-014-weeks-module.md

#### Web

> The browser and the BFF never compute week boundaries or "today". They send local dates
> (`YYYY-MM-DD`) and receive the week and its status from the API read models.

### docs/adr/ADR-016-idempotent-mutations.md

#### §3 — first request and repeat

> - The first request answers `201`; a repeat answers `200` with the same resource. Both are
>   success for the client. _(detail)_

#### §3 — the browser's `requestId`

> - The browser generates it when the form or dialog opens and keeps it for every retry of that
>   submission; a new one is generated after a success or when the dialog is opened again. It
>   travels through the BFF as ordinary body data.

#### §6 — no automatic retry

> - Neither the BFF nor a mutation hook repeats a mutation on its own. Queries (`GET`) are not
>   affected.
> - After an ambiguous failure — a timeout, a network error, a `5xx` — the form or dialog stays
>   open with the entered values and shows the error; the queries of the affected resource are
>   invalidated so the user sees the authoritative state; the user repeats the action. The repeat
>   is safe by rules 1–5.

### docs/adr/ADR-019-list-reads.md

#### TanStack Query — invalidation

> The parsed filters go into the
> query key, a filter change runs in `useTransition`, and a mutation invalidates the list's keys.

### docs/adr/ADR-001-web-testing.md

#### Decision 2

> - components with behavior (validation messages, disabled states, empty/error states),
>   queried by role and accessible name, not by CSS class;

### docs/design/README.md

#### Foundations — Actions

> **Actions.** One primary (`default`) action per page or dialog; other actions are `outline`;

#### Foundations — Dialogs

> On close the focus returns to the
> control that opened the dialog, or to the page title when the action removed that control;
> Unsaved Changes opened over a dialog form returns it to that form. A dialog that holds a form
> (owner, 2026-12-07; first used by Add / Edit Contribution) is wider (`max-w-lg`), has a close
> control in the title row and opens with the focus on its first field that needs input; its
> padding is 16 px below 360 px.

#### Foundations — Messages

> A toast (top right, just below the header, on every page; D-02-14) reports a
> failed action only and disappears after 10 seconds (pause on hover and focus, Close stays); a
> success shows no toast and no mockup draws one (BRD FR-049). A failure of a confirmation is
> shown inside its dialog.

#### Foundations — Mobile

> **Mobile.** The design is supported from 320 px (BRD NFR-006, D33): one column below `sm`, no
> horizontal page scroll at 320 px on any screen.

#### EPIC-04 — Form dialog

> **Form dialog.** Add and Edit are one form in a dialog wider than a confirmation (`max-w-lg`),
> with a close control in the title row, one column, Cancel left of the one primary button; at
> 320 px it fills the width with a 16 px margin and scrolls inside.

#### EPIC-04 — Form dialog, errors

> Errors appear on submit under their fields and the button is not disabled; one message under Duration names the allowed
> total. Enter and Unsaved Changes follow Foundations → Forms. A failed save is shown inside the
> dialog. No success notification (BRD FR-049).

#### EPIC-04 — Daily total over 24 h

> **Daily total over 24 h** (CON-AC-09) is a warning above the actions that appears as soon as
> the Date and the Duration give more than 24 hours; it never blocks the save.

#### EPIC-04 — Refused dates

> **Refused dates.** "Week finalized", "Goal was not active on this date" and "Future dates are
> not allowed" are answers of the api, shown under Date with the values kept.

#### EPIC-04 — From Goal Details

> Add Contribution is an `outline` button in the section heading; in its dialog the
> Goal is text that cannot be changed. A Completed Goal has no Add Contribution and one muted
> line that says Reopen unlocks it; an archived Goal or Project has none.

## Existing code

Paths under `apps/web/src/`. What → where → use.

- **Goal Details page and the slot** — `app/[locale]/(protected)/goals/[id]/page.tsx` passes
  `<GoalContributions params>` to `GoalDetailsGate` as `contributions` → the Add button and its
  dialog live in this slot (D-04-29).
- **`GoalDetailsGate` / `GoalDetails`** — `features/goals/components/` → reads the Goal
  (`requireGoal`), calls `preloadToday()`, renders the slot after Progress only when the Goal
  loaded.
- **`requireGoal(locale, id)`** — `features/goals/utils/require-goal.ts` → `cache(getGoal)` per
  request, so a second call reuses the read; **not exported** from `features/goals/index.ts` today.
- **`GoalRead`** (`name`, `status`, `archived`, `project.{id,name,archived}`) — `lib/api/get-goal.ts`
  → the Goal state AC-1 and AC-3 need.
- **`requireToday`, `preloadToday`** — `features/goals/utils/require-today.ts`, exported → the
  api's today, `null` when unreadable.
- **Section** — `features/contributions/components/goal-contributions*.tsx`:
  `GoalContributions` → `GoalContributionsGate` (server, today) → `GoalContributionsView`
  (client; loading / error / empty / populated). The heading row of `goal-contributions-frame.tsx`
  is already `flex … justify-between`; the skeleton reuses the frame.
- **`useGoalContributions`** — `features/contributions/hooks/` → keys
  `['contributions','total',{goalId,to}]` and `['contributions','latest',{goalId,to}]`.
- **`FormDialog`, `FormDialogTrigger`, `FormDialogContent`, `useFormDialog`** —
  `components/ui/form-dialog.tsx`, `hooks/use-form-dialog*.ts` → one owner above trigger and
  content (pattern 03); focus on open = `focusFirstField` (`input`, `textarea`,
  `button[role="combobox"]`); on close back to the opener.
- **`AddContribution`** (owner + `SavedContributionContext`), **`AddContributionDialog`**,
  **`AddContributionTrigger`** (filled `default` button) — `features/contributions/components/` →
  the List versions; the trigger is not `outline`.
- **`ContributionForm` + `useContributionForm`** — `features/contributions/` → the whole dialog:
  Goal `Select`, DatePicker `today`/`max`, Hours/Minutes, Note, `DayTotalWarning`, `saveFailed`
  banner, Cancel/submit, Enter (`handleFormEnterKeyDown`), the
  `useUnsavedChangesGuard` of `hasChanges` in `'dialog'` mode, one `requestId` per opening, invalidates `['contributions']` on settle, a Goal
  refusal → `goalUnavailable` + `router.refresh()`.
- **`requireContributionForm(locale)`** — `features/contributions/utils/` → today + the **Goal
  list** (`requireGoals` active/active) → `ContributionFormData { today, goals }`.
- **`postCreateContribution`, BFF `POST /api/contributions`** —
  `features/contributions/requests/`, `app/api/contributions/route.ts` → `201` and `200` →
  `created` (D-04-24); refusal codes → `fieldErrors`.
- **Constants** — `features/contributions/constants.ts` → `CONTRIBUTIONS_QUERY_KEY`,
  `GOAL_REFUSAL_CODES`, `DATE_REFUSAL_CODES`.
- **Locked hint** — `features/goals/components/goal-progress.tsx` → muted `<p>` with the `Lock`
  icon (`progressLocked`).
- **Messages** — `features/i18n/messages/{en,uk}.json` → `contributions.add.action`,
  `contributions.form.*` (incl. `goalUnavailable`, `saveFailed`, `dayTotalOver`),
  `goals.details.contributions*`; no key yet for the Completed line or a fixed-Goal field.
- **Dependency US-04-16-api** — `POST /api/v1/contributions`: a repeated `requestId` answers `200`
  with the stored Contribution; no new code, no vector set; the web already treats `200` as `201`.

## Answered by the repository

| #   | Question                                                         | Answer                                                                                                                                                                                                                                                      | Source                                             |
| --- | ---------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------- |
| R1  | Where does the section get the Goal's state and name?            | From the Goal Details read: export `requireGoal` from `@/features/goals` and call it in the section's server gate; `cache(getGoal)` makes it the same NestJS read, and the slot renders only after it succeeded. Direction contributions → goals is allowed | story Notes, D-04-29, `require-goal.ts`            |
| R2  | Where does the `FormDialog` owner sit?                           | In the section, above the heading trigger and the dialog content, so `router.refresh()` swaps the trigger but never the open form                                                                                                                           | pattern 03 (US-04-04-web)                          |
| R3  | Is the dialog a route?                                           | No: local state, no URL change                                                                                                                                                                                                                              | epic §5, pattern 03, mockup 07 note                |
| R4  | How does the section refresh after a save (AC-2)?                | The form already invalidates `['contributions']`, which covers the section's `total` and `latest` keys; no `router.refresh()` needed                                                                                                                        | `use-contribution-form.ts`, ADR-019                |
| R5  | Which field takes the focus on open?                             | Hours: Goal is text and the DatePicker trigger is a plain button (`aria-haspopup="dialog"`, no `role="combobox"`), so `focusFirstField` lands on Hours, as mockup 07 says                                                                                   | D-04-05, `focus-first-field.ts`, `date-picker.tsx` |
| R6  | "Changed" baseline with a fixed Goal                             | The opening values: Goal = this Goal, Date = today. Today's `hasChanges` counts `goalId !== ''`, which would ask Stay/Discard at once; the fixed Goal must not count                                                                                        | FR-050 ("the ones it opened with")                 |
| R7  | Does the dialog need the Goal list?                              | No; the Goal is fixed. `requireContributionForm` reads it; the Goal Details dialog needs only today and the Goal                                                                                                                                            | `require-contribution-form.ts`                     |
| R8  | `useSavedContribution` on Goal Details                           | It throws without an `AddContribution` provider; the form reports a saved entry. The Goal Details owner must provide the context or the form must not need it (see Q2)                                                                                      | `use-saved-contribution.ts`                        |
| R9  | How is the fixed Goal drawn?                                     | Label "Goal", then a muted box with a target icon, the Goal name and its Project under it; no "can't be changed" line (that line is Edit's)                                                                                                                 | mockup `contributions.js` `form({ goalLocked })`   |
| R10 | Completed-line copy                                              | en "A completed goal takes no new contributions. Reopen the goal to add one." / uk "До виконаної цілі не можна додавати нові внески. Відкрийте ціль знову, щоб додати внесок.", muted with a lock icon, shown only when not archived; entries stay listed   | mockup 07 state Completed                          |
| R11 | Archived Goal / Project                                          | No button, no line; the EPIC-03 banner already explains                                                                                                                                                                                                     | mockup 07 states Archived goal, Project archived   |
| R12 | Button look at 320 px                                            | `outline`, plus icon, label `contributions.add.action`; mockup draws `w-full xs:w-auto`; the page's primary stays Mark as Completed                                                                                                                         | mockup 07, Foundations → Actions                   |
| R13 | Shown in the Empty state too?                                    | Yes, in the heading row as with entries; the empty block of EPIC-03 stays unchanged                                                                                                                                                                         | mockup 07 state No contributions                   |
| R14 | Repeat, `requestId`, server error, Enter, warning, refused dates | As built by US-04-04-web / US-04-10-web: one `requestId` per opening, kept on retry; `200`/`201` alike; banner inside the dialog; warning first                                                                                                             | D-04-24, D-04-27, D-04-28, ADR-016 §3, §6          |
| R15 | Focus after a successful save                                    | Back to Add Contribution (opener)                                                                                                                                                                                                                           | mockup 07 note, NFR-005 Dialogs                    |
| R16 | Real-browser checks                                              | ADR-021 is **Proposed**, not binding: 320 px (NFR-006) and the keyboard path (NFR-005) stay manual checks for `HUMAN_ACCEPTANCE`                                                                                                                            | stage-contract → Manual checks                     |

## Questions for the human

### Q1 [states] — The fixed Goal is refused while the dialog is open — blocking

- **Question:** When the save answers `goal_completed`, `goal_archived`, `project_archived`,
  `goal_not_found` or `forbidden` (the Goal changed in another tab), what does the fixed-Goal
  dialog show? On the List the text goes under the Goal `Select` and the Goal list re-reads so the
  Goal is gone (mockup 06 "Goal changed meanwhile"); mockup 07 lists the inherited 06 states but
  not this one, and here there is no Select to reset.
- **Why it matters:** the error's place, whether Save stays usable, what the page behind shows,
  and where the focus goes on close (Add may be gone, NFR-005 → page title).
- **Recommended:** the same `goalUnavailable` text under the Goal text, values kept, focus on it;
  the page re-reads behind the dialog (`router.refresh()`), so on close the section shows its new
  state (Completed line or nothing) and the focus goes to the page title. Save stays enabled; a
  repeat gets the same refusal.

### Q2 [states] — A saved entry outside the five shown

- **Question:** CON-AC-11's second sentence (inline status when the entry is not in the list as
  shown) is worded generally; D-04-09 places the line on the Contributions List only. On Goal
  Details an entry dated earlier than the five newest is saved but not shown. Any line there?
- **Why it matters:** whether Goal Details needs `SavedContributionContext` and a status region.
- **Recommended:** no line. D-04-09 limits it to the List; the section's total and count change,
  which FR-049 counts as the confirmation. The Goal Details owner gives the form no reporting
  (or a no-op context).

### Q3 [states] — Add Contribution while the section is loading or failed

- **Question:** Is the button shown in the section's skeleton, when today is unreadable
  (`requireToday` → `null`, the section shows its Error) and when only the section's browser
  reads failed?
- **Why it matters:** the dialog needs today for its default Date and DatePicker `max` (BR-013,
  ADR-014); the skeleton frame has the heading row.
- **Recommended:** shown whenever the Goal can take a Contribution and today was read — also in
  the skeleton and in the section's read Error (the save does not depend on those reads); hidden
  when today is `null`, as `ContributionAddAction` hides Add on the List when its form data is
  unreadable.

## Needs an ADR

None.

## Drift

- `PRD §7 CT-02` ("today or earlier in the profile timezone") vs `BR-013` (v1.7): BR-013 wins —
  "Today" is the date in the timezone of the current week, from the api (D-04-14, ADR-014).
- `FR-049` AC 1 (a toast for a failed action) vs the design README → Form dialog: settled by
  D-04-27 — a failed save of the dialog is a banner inside it.

## Mockups

- `docs/design/mockups/epic-04-contributions/07-goal-details.html` — states **Add Contribution
  (goal preselected)** (fixed Goal box, focus on Hours), **Completed goal** (lock line, no
  button), **No contributions** (button with the empty block), **Active with contributions**,
  **Archived goal**, **Project archived** (no button, no line).
- `docs/design/mockups/epic-04-contributions/06-add-contribution.html` — the inherited dialog
  states: Validation, Duration 24 h 01 min, Future date refused, Daily total over 24 h, Week
  finalized, Goal not active on the date, Goal changed meanwhile (see Q1), Saving, Server error,
  Unsaved changes, Date calendar.
- `docs/design/mockups/epic-04-contributions/contributions.js` → `form({ goalLocked: true })` for
  the fixed-Goal markup.
