---
artifact_type: context
story: US-05-02-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-12T16:41:47Z
produced_by: context-builder
inputs:
  - { path: docs/stories/epic-05/US-05-02-web/story.md, version: 2 }
rules:
  - { path: AGENTS.md, commit: d9920eda5a3f }
  - { path: apps/web/AGENTS.md, commit: f8554d983c04 }
  - { path: apps/web/docs/web-patterns.md, commit: 3bd01bc80b2e }
  - { path: docs/architecture/module-map.md, commit: 8ad4a19722af }
  - { path: apps/web/docs/patterns/01-react-compiler.md, commit: 876a4643c716 }
  - { path: apps/web/docs/patterns/03-url-dialogs.md, commit: 7a400c55fabc }
  - { path: apps/web/docs/patterns/06-suspense.md, commit: 03e7e57b7fca }
  - { path: apps/web/docs/patterns/07-bff-errors.md, commit: 7a400c55fabc }
  - { path: apps/web/docs/patterns/08-file-roles.md, commit: f8554d983c04 }
  - { path: apps/web/docs/patterns/09-styles.md, commit: 8ad4a19722af }
  - { path: apps/web/docs/patterns/09a-interactive-elements.md, commit: 8ad4a19722af }
  - { path: apps/web/docs/patterns/10-localization.md, commit: 67143bdcdfef }
  - { path: apps/web/docs/patterns/10a-form-primitives.md, commit: f8554d983c04 }
  - { path: apps/web/docs/patterns/11-bff-session.md, commit: 949331ff96fb }
  - { path: apps/web/docs/patterns/12-tests.md, commit: 1b09685ddeec }
  - { path: apps/web/docs/patterns/13-browser-navigation.md, commit: 3bd01bc80b2e }
---

# US-05-02-web — Context

## Story in one line

On Goal Details an eligible Goal gets an **Update Progress** button (and a primary one in the
empty Progress History) that opens a local form dialog; Save Progress calls the new BFF
`PATCH /api/goals/[id]/progress` → NestJS `updateGoalProgress`, closes the dialog, refreshes the
Goal and the history without a reload and with no toast; a failed save stays in the dialog with
the values kept. Validation messages / Save disabled (US-05-06-web) and stale or refused saves
(US-05-03-web) are later stories.

## Sources

### docs/product/archipelago-business-requirements.md

#### FR-026

> - **Acceptance criteria:** Dialog with synced slider + integer input (0–100) and optional note; unchanged value cannot be saved; save atomically updates progress and appends one event; stale save rejected with "Reload Current Progress".

#### BR-016

> - **Rule:** Absolute integer 0–100; may increase or decrease without confirmation; unchanged value cannot be saved; independent of Contributions in both directions.

#### BR-009

> - **Rule:** Active ⇄ Archived; no Delete. Archived Project is read-only; blocks new Goals, new/edited/deleted Contributions and Progress updates for its Goals; does not change Goal status/flags or Weekly Focus; restore is immediate and does not restore archived Goals.

#### BR-010

> - **Rule:** Status (Active/Completed) and Archived are independent. **Mark as Completed** only for an Active, non-archived Goal at 100% with confirmation; reaching 100% never completes automatically. Completed locks progress and blocks new Contributions until **Reopen**, which keeps progress and creates no Progress Event. Completed Goals may still have metadata edited.

#### BR-011

> - **Rule:** A Goal under an archived Project cannot be edited, completed, reopened, restored, progressed or receive Contributions. If both are archived: Restore Project, then Restore Goal.

#### BR-032

> - **Rule:** UI available in English (default) and Ukrainian at first MVP launch; Ukrainian may be implemented after core epics but before launch; all strings externalized from the start; user-authored content never auto-translated; localization never changes calculations or stored values.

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

#### D35 (extends FR-050)

> - **Decision:** D35 — A dialog form with changed values asks Stay on Page / Discard Changes when it is closed by Esc, an outside click or the close control, or when the user leaves the page; Cancel closes it without a question. Extends FR-050. Affects EPIC-04, EPIC-05.

#### FR-051

> - Given a create or edit form, on a page or in a dialog, when the user presses Enter in a single-line field or in a group of options, then the focus moves to the next field of the form and the form is not submitted.
> - Given the last single-line field or group of options of the form with no field after it, when the user presses Enter, then the focus moves to the submit button and the form is not submitted; Enter on the button submits it (D37).
> - Given a multi-line text field, then Enter adds a new line.
> - Given any field of the form, when the user presses Ctrl+Enter (Cmd+Enter on macOS) or activates the submit button, then the form is submitted.
> - Sign in, registration and the password forms are not changed: Enter submits them.

#### D37 (extends FR-051)

> - **Decision:** D37 — Enter in the last single-line field or group of options moves the focus to the submit button and does not submit. Extends FR-051.

#### NFR-005

> - **Requirement:** WCAG 2.2 AA target; keyboard operation, visible focus, status not conveyed by color alone, accessible charts/tables.

#### NFR-005 (2)

> - Forms: the Tab order follows the visual order; Enter follows FR-051.

#### NFR-005 (3)

> - Dialogs: while a dialog is open the focus stays inside it and the page behind it cannot be reached; when it closes, the focus returns to the control that opened it, or to the page title when that control no longer exists.

#### NFR-005 (4)

> - Browsers: keyboard operation is verified in the current versions of Chrome, Safari and Firefox.

#### NFR-006

> - **Requirement:** Responsive web. Login, Add Contribution, Dashboard and Reflection fully usable at 320 px width; no screen has horizontal page scroll at 320 px.

#### NFR-007

> - **Requirement:** Light theme only; white/gray surfaces with orange accent; compact Grafana-inspired hierarchy; orange is not an error color.

#### NFR-003 (cont., D30)

> - **Requirement (cont., D30):** Repeating an action after an unclear failure never applies it twice: a repeated save creates no duplicate Contribution, and repeating Archive, Restore, Complete, Reopen or Finalize on an item already in that state succeeds without any further effect. The application never repeats a change on its own; the user sees the current state and decides.

### docs/epics/EPIC-05_Progress_Tracking.md

#### §1 Out of scope — no progress route

> - Separate `/progress` page or progress-edit route.

#### §2.1 rules 3, 4, 7, 8

> 3. A user may increase or decrease progress; decreases do not require confirmation.
> 4. Active Goals may remain at 100%, and may subsequently decrease from 100%.

#### §2.1 rules 3, 4, 7, 8 (2)

> 7. A Completed Goal's progress is locked until **Reopen Goal**. Reopening preserves the current percentage and does not create a Progress Event.
> 8. Archived Goals and Goals whose parent Project is archived are read-only for progress changes. Restore the relevant entity first; if both are archived, restore the Project before the Goal.

#### §3.1 Goal Details

> - Show current percentage and progress bar.
> - Eligible Active Goal: show **Update Progress** action.
> - Active Goal at 100%: keep **Update Progress** available and separately offer **Mark as Completed**.
> - Completed Goal: show read-only progress and **Reopen Goal**.
> - Archived Goal: show read-only progress and **Restore Goal** (subject to parent Project state).
> - Archived parent Project: show read-only progress; the banner of EPIC-03 names the Project and links to it, where **Restore Project** is. Goal Details has no Restore Project button of its own (design README → EPIC-05 → Goal Details).

#### §3.1 Goal Details (2)

> - Empty history: explanatory empty state and Update Progress action when Goal is eligible.

#### §3.2 Update Progress Dialog

> - Opens on Goal Details without changing the URL.
> - Shows Goal identity and current percentage.
> - A slider (0–100) and numeric input are synchronized for valid values.

#### §3.2 Update Progress Dialog (2)

> - Optional Note with a 500-character maximum and visible length feedback.

#### §3.2 Update Progress Dialog (3)

> - On successful Save: close dialog, update current progress and history without full-page reload; no success toast (BRD FR-049).
> - On server error: keep dialog open, preserve entered percentage and Note, show error with retry available.
> - Closing the dialog with changed values (Esc, an outside click, the close control) asks Stay on Page / Discard Changes; Cancel closes it without a question (BRD FR-050). Enter moves between the fields and does not save (BRD FR-051).

#### PF-01

> 1. Open eligible Goal Details at `/goals/[id]`.
> 2. Select **Update Progress**.
> 3. Set new absolute percentage using slider or numeric input; optionally enter Note.
> 4. Validate and Save.
> 5. Backend atomically updates Goal progress and appends one Event.
> 6. Dialog closes; progress/history refresh without page reload; no success toast.

#### PF-02

> 1. Open Update Progress dialog on an Active Goal.
> 2. Choose a lower valid value.
> 3. Save without additional confirmation.
> 4. Append Event with negative signed delta.

#### PF-03

> 1. Update an Active Goal to 100%.
> 2. Goal remains Active and the update is recorded.
> 3. Display independent **Mark as Completed** action.
> 4. Completion requires its own confirmation; it is not triggered by saving 100%.

#### PF-10

> 1. Open Update Progress dialog and enter percentage/Note.
> 2. Save fails.
> 3. Dialog stays open with input preserved and error shown.
> 4. User may retry; no partial progress update or orphan Event remains.

#### PRG-AC-03…07, 10, 11

> - **PRG-AC-03:** Update Progress is available on Goal Details for eligible Active Goals.
> - **PRG-AC-04:** Slider and numeric input remain synchronized for valid values.
> - **PRG-AC-05:** Optional Note accepts up to 500 characters.
> - **PRG-AC-06:** Progress can increase or decrease.
> - **PRG-AC-07:** Decreasing Progress does not require confirmation.

#### PRG-AC-03…07, 10, 11 (2)

> - **PRG-AC-10:** Successful Save updates Progress and History without full-page reload.
> - **PRG-AC-11:** Successful Save closes dialog; no success notification is shown (BRD FR-049).

#### PRG-AC-22…24, 26…28

> - **PRG-AC-22:** Active Goal at 100% can decrease Progress.
> - **PRG-AC-23:** Mark as Completed is a separate action requiring confirmation.
> - **PRG-AC-24:** Completed Goal cannot update Progress until Reopen.

#### PRG-AC-22…24, 26…28 (2)

> - **PRG-AC-26:** Archived Goal blocks Progress Updates.
> - **PRG-AC-27:** Archived Project blocks Progress Updates for its Goals.
> - **PRG-AC-28:** Restore re-enables updates only when Goal and Project are eligible.

#### PRG-AC-38

> - **PRG-AC-38:** Server errors keep dialog open and preserve Progress and Note inputs.

#### §6 rows 01, 02, 05, 07, 09–11, 13–15

> | 01 | Goal Details | Active Goal — Default | Current progress, Update action, History section |
> | 02 | Update Progress | Dialog — Default | Current value, slider, numeric field, optional Note |

#### §6 rows 01, 02, 05, 07, 09–11, 13–15 (2)

> | 05 | Update Progress | Decrease Progress | Lower percentage; no confirmation |

#### §6 rows 01, 02, 05, 07, 09–11, 13–15 (3)

> | 07 | Goal Details | 100% Progress — Active | Both Update Progress and Mark as Completed available |

#### §6 rows 01, 02, 05, 07, 09–11, 13–15 (4)

> | 09 | Goal Details | Completed — Read-only | Reopen Goal action |
> | 10 | Goal Details | Archived Goal — Read-only | Restore Goal action |
> | 11 | Goal Details | Archived Project — Restricted | Banner with the link to the Project, where Restore Project is |

#### §6 rows 01, 02, 05, 07, 09–11, 13–15 (5)

> | 13 | Goal Details | Empty Progress History | Empty-state explanation and eligible Update action |
> | 14 | Update Progress | Server Error | Preserve dialog and input; show error |
> | 15 | Goal Details | Update Success | Updated percentage/history (no toast, BRD FR-049) |

#### §6 — dialogs and routes

> All screens use `/goals/[id]` (mockup example `/goals/456`), a **light white/gray theme with orange accent**, and visibly identify **URL, Screen Name and UI State**. Dialogs do not introduce new routes.

#### §10 — local-state dialog

> The week of an Event and its Finalized marker come from the `weeks` contract (ADR-014). Update Progress is a local-state dialog, not an intercepted route (§3.2; `apps/web/docs/patterns/03-url-dialogs.md`).

#### Mobile gate

> Responsive web, no native app. No screen of this epic has horizontal page scroll at 320 px width. Desktop mockups stay the visual reference; no separate mobile mockups are required.

### docs/stories/epic-05/decisions.md

#### D-05-01 item 5

> 5. Web: the history section (US-05-04-web), the dialog and its save (US-05-02-web), its
>    validation (US-05-06-web), its conflict and refused states (US-05-03-web).

#### D-05-06

> - **Decision:** Proposed placement, as D-04-11. After the last web story, one recorded manual pass
>   (US-05-07-ops) adds the Progress rows to `docs/runbooks/keyboard-verification.md` and runs them
>   in Chrome, Firefox and Safari (NFR-005), with the 320 px rows (NFR-006). The web stories keep
>   their manual checks at acceptance. ADR-021 (Proposed) is not sliced until the owner accepts it.

### docs/stories/epic-02/decisions.md

#### D-02-22

> - **Decision:** A toast is shown only when an action fails (form-level, server or unexpected
>   error); field errors stay under their fields. Every toast disappears by itself 10 seconds after
>   it appears; the countdown pauses while the pointer or the keyboard focus is on it, and Close
>   dismisses it earlier. A success shows no notification: the result is the confirmation (the page
>   opened after Save, the Active state after Restore, a closed dialog with refreshed data). Banners,
>   inline alerts and inline save status are not notifications and are unchanged.

### docs/stories/epic-04/decisions.md

#### D-04-27

> - **Decision:** A failed save of a form dialog (Add / Edit Contribution) that is not a field
>   error — `5xx`, timeout, network, an unknown code — is shown inside the dialog as a banner above
>   the actions ("Couldn't save the contribution. Try again."), with the values kept and the same
>   `requestId` on the next save; no toast, which a modal dialog would hide. Field errors stay under
>   their fields.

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

#### Foundations — Messages (toast)

> - **Messages.** A toast (top right, just below the header, on every page; D-02-14) reports a
>   failed action only and disappears after 10 seconds (pause on hover and focus, Close stays); a
>   success shows no toast and no mockup draws one (BRD FR-049).

#### Foundations — Forms

> - **Forms.** Leaving a changed create or edit form by anything but Cancel opens the Unsaved
>   Changes dialog, Stay on Page / Discard Changes (BRD FR-050, D-02-23…25). Enter in a single-line
>   field or a group of options moves the focus to the next field and does not submit (from a
>   group of options it leaves the group; arrows choose inside it); with no field after it, the
>   focus moves to the submit button (D37); in a multi-line field it is a new line; the form is
>   submitted by its button or Ctrl/Cmd+Enter (BRD FR-051).

#### Foundations — Mobile

> - **Mobile.** The design is supported from 320 px (BRD NFR-006, D33): one column below `sm`, no
>   horizontal page scroll at 320 px on any screen. Every mockup is checked at 320, 360, 640, 1024
>   and 1440 px.

#### EPIC-05 — formatting

> Numbers 01–16 follow EPIC-05 §6. Dates with time, percentages and the signed change follow
> [ADR-020](../adr/ADR-020-locale-aware-formatting.md): "Nov 27, 2026, 6:42 PM" / "27 лист. 2026 р.,
> 18:42".

#### EPIC-05 — Goal Details

> - **Goal Details.** The cards are Details, Progress, Progress History, Contributions. Update
>   Progress is an `outline` button in the heading row of the Progress section (full width below
>   360 px), as Add Contribution is in its section; Mark as Completed stays the one primary action.
>   A Completed or archived Goal and a Goal of an archived Project have no Update Progress; the
>   banners and the lock line of EPIC-03 explain why, and Restore Project is reached through the
>   banner's link to the Project.

#### EPIC-05 — Empty history

> - **Empty history.** "No progress updates yet" with a primary Update Progress when the Goal can
>   be updated, and without it otherwise.

#### EPIC-05 — Update Progress dialog

> - **Update Progress dialog.** The form dialog of EPIC-04: the Goal with its Project and the
>   current percentage, New progress as a native range slider (accent color, no new dependency)
>   beside a text field with the numeric keyboard, the Note with a "/ 500" counter, Cancel and
>   Save Progress. The error appears while typing — one message, "Enter a whole number from 0 to
>   100." — and the slider keeps the last valid value. Save Progress is disabled (`aria-disabled`)
>   for an invalid value, the current value and a Note over 500 characters; a muted line says so
>   for the current value. A failed save is shown inside the dialog. No success notification (BRD
>   FR-049); Enter and Unsaved Changes follow Foundations → Forms.

### docs/adr/ADR-001-web-testing.md

#### Decision 2 — what a web story tests

> 2. **What must be tested in a `web` story:**
>    - pure functions and Zod schemas (valid and invalid cases, boundaries);
>    - custom hooks via `renderHook`, including TanStack Query hooks with a test `QueryClient`;
>    - components with behavior (validation messages, disabled states, empty/error states),
>      queried by role and accessible name, not by CSS class;
>    - BFF route handlers: request mapping and error mapping, with the NestJS client mocked.

### docs/adr/ADR-012-optimistic-concurrency.md

#### Decision — Write

> - **Write.** A request that changes field values (edit a Project or Goal, update progress, save a
>   plan, autosave a draft) carries the `version` the client read (required integer ≥ 1).

#### Decision — Web

> - **Web.** A `409 stale_write` never auto-retries. The hook invalidates the resource's query, the
>   form or dialog shows the conflict state the epic defines, and a new save uses the new `version`.

### docs/adr/ADR-016-idempotent-mutations.md

#### §6 Web: no automatic retry

> - Neither the BFF nor a mutation hook repeats a mutation on its own. Queries (`GET`) are not
>   affected.
> - After an ambiguous failure — a timeout, a network error, a `5xx` — the form or dialog stays
>   open with the entered values and shows the error; the queries of the affected resource are
>   invalidated so the user sees the authoritative state; the user repeats the action. The repeat
>   is safe by rules 1–5.
> - The submit guard (web-patterns, forms; PRJ-AC-008) still prevents a double click; it is a
>   convenience, not the protection.

#### Consequences — Progress

> - A Progress update needs no key: it carries the Goal's `version`, and an unchanged value cannot
>   be saved (BR-016).

### docs/adr/ADR-019-list-reads.md

#### Decision — TanStack Query

> - **TanStack Query** — a list that is paged (Load More), or that must change in place after a
>   mutation made on the same page without a navigation (a dialog that adds, edits or deletes a
>   row): Contributions (EPIC-04), Progress History (EPIC-05). The parsed filters go into the
>   query key, a filter change runs in `useTransition`, and a mutation invalidates the list's keys.

### docs/adr/ADR-020-locale-aware-formatting.md

#### Decision — One place

> - **One place.** `features/i18n` exports the formatting functions; components, hooks and route
>   handlers never call `Intl.*`, `toLocaleString` or `toLocaleDateString` themselves.

#### Decision — Numbers

> - **Numbers.** Integers and percentages go through `Intl.NumberFormat` with the locale tag. A
>   duration ("2 h 30 min") is a message with two numbers, not a number format.

## Existing code

- `GoalDetails` (Server Component) composes header, banner, Details, `GoalProgress`, `GoalProgressHistory`, Contributions slot — `features/goals/components/goal-details-gate/goal-details.tsx` — one `FormDialog` owner must sit above both the Progress trigger and the empty-history trigger (pattern 03)
- `GoalProgress` (Server Component, no trigger yet): value, `ProgressBar`, lock / at-100% hint — `…/goal-details-gate/goal-progress.tsx` — gets the heading row with the `outline` Update Progress
- `GoalProgressHistory` (client), `view === 'none'` empty `StateBlock` without action — `…/goal-details-gate/goal-progress-history.tsx` — add the primary Update Progress when eligible
- `progressHint`, `isGoalEditable`, `canCompleteGoal`, `canReopenGoal` — `features/goals/utils/goal-view-state.ts` — add the eligibility read beside them (Active and editable)
- `useGoalState`: `router.refresh()` in `startTransition`, invalidates `GOAL_LIST_QUERY_KEY`, `useSessionEndedRedirect` — `features/goals/hooks/use-goal-state.ts` — the model for refresh after a save
- `goalProgressEventsQueryKey(goalId)`, `GOAL_PROGRESS_EVENTS_QUERY_KEY` — `features/goals/utils/goal-progress-events-query.ts`, `features/goals/constants.ts` — invalidate after a save (ADR-019)
- `FormDialog`, `FormDialogTrigger`, `FormDialogContent` (`isBusy`, `onDismiss`, `initialFocus`, focus back via `restoreFocus`) — `components/ui/form-dialog/` — the dialog; no new primitive
- `useFormDialog`, `useFormDialogState` — `hooks/` — close handle; owner state
- `useUnsavedChangesGuard(hasChanges, close, 'dialog')`, `useLeaveGuard` (`leave`, `request`) — `hooks/` — Unsaved Changes (FR-050 D35), as `useContributionForm`
- `handleFormEnterKeyDown` (range input counts as a field; textarea keeps Enter) — `lib/utils/form-enter-keydown.ts` — Enter / Ctrl+Enter (FR-051)
- `focusFirstField` (`input`, `textarea`, combobox) — `lib/utils/focus-first-field.ts` — first focus = the slider
- `DescriptionField` (counter), `descriptionLength`, `Field`, `Input`, `Banner`, `Button` (`isLoading`, `keepFocus`) — `components/ui/`, `lib/utils/description-length.ts` — the Note and its "/ 500", the in-dialog error
- `ContributionFormView` / `useContributionForm` (fixed Goal `readonly-field`, `hasSaveFailed` banner, submit lock, `handleCancel`, `handleDismiss`) — `features/contributions/…` — reference only: features never import each other's internals
- `formatPercent` — `features/i18n` — percentages (ADR-020)
- `Goal` / `GoalRead` with `version`, `isGoalBody` — `lib/api/get-goal.ts` — the opening `version` and 200 shape check
- `updateGoal` adapter; `PATCH /api/goals/[id]` handler with `parseUpdateGoalBody` — `lib/api/update-goal.ts`, `app/api/goals/[id]/route.ts`, `features/goals/utils/parse-update-goal-body.ts` — templates for `lib/api/update-goal-progress.ts` and `app/api/goals/[id]/progress/route.ts` (new)
- Messages `goals.details.*` (`progressTitle`, `history.empty`), `contributions.form.close` — `features/i18n/messages/{en,uk}.json` — new keys for the dialog

Dependency US-05-02-api (with US-05-03-api, both DONE): `PATCH /api/v1/goals/{id}/progress`,
operationId `updateGoalProgress`, body `UpdateGoalProgressRequestDto { progress, note?, version }`,
`200 GoalDetailsResponseDto`; errors `400 validation_failed` (+`fieldErrors`), `401
session_invalid|session_expired`, `403 forbidden`, `404 goal_not_found`, `409 week_finalized |
project_archived | goal_archived | goal_completed | stale_write`, `422 goal_progress_unchanged`
(+`fieldErrors.progress`). Vectors `progressVectors` (`@archipelago/shared/validation-vectors`)
belong to US-05-06-web. No new dependency: the slider is a native `input type="range"`.

## Answered by the repository

- **R1** Local dialog or route? — Local `FormDialog`, URL unchanged; one owner above every trigger, form mounts per opening, `isBusy` blocks every close _(epic §3.2, §10; pattern 03)_
- **R2** Who may update? — Active, not archived, Project not archived: the button is absent otherwise and appears after Reopen / Restore by the page re-read _(§3.1; BR-009…011; README → Goal Details)_
- **R3** Button look and place — `outline` in the Progress heading row, full width below 360 px (`xs`); Mark as Completed stays the one primary; the empty history's is primary _(README → Goal Details, Empty history, Actions)_
- **R4** First focus — The slider (first field, `focusFirstField`); mockup 02 "Default" note says so _(Foundations → Dialogs; mockup 02)_
- **R5** Enter / Ctrl+Enter — Slider → numeric field → Note (Enter = new line there); Ctrl/Cmd+Enter submits; `handleFormEnterKeyDown` _(FR-051, D37)_
- **R6** Error of a failed save — `Banner tone="destructive"` above the actions, values kept, Save stays enabled, no toast, no automatic retry _(D-04-27; pattern 07; ADR-016 §6; mockup 02 "Server error")_
- **R7** Saving state — Save pending with label and focus kept; Cancel, close, Esc, outside click do nothing _(`FormDialogContent isBusy`; mockup 02 "Saving")_
- **R8** Refresh after success — `router.refresh()` in a transition for the gate-read Goal, invalidate `goalProgressEventsQueryKey(goalId)` and `GOAL_LIST_QUERY_KEY`; no toast _(ADR-019; `useGoalState`; FR-049)_
- **R9** `version` sent — The Goal `version` read by the page at the opening; a refresh never swaps the open form _(ADR-012 Write; pattern 03)_
- **R10** Slider vs typed value — Valid value moves both; invalid text leaves the slider at the last valid value; moving the slider replaces the text _(§3.2; README → Update Progress dialog; mockup 02)_
- **R11** Copy (en / uk) — Update Progress / Оновити прогрес; Save Progress / Зберегти прогрес; Goal / Ціль; Current progress / Поточний прогрес; New progress / Новий прогрес; aria "New progress, percent" / "Новий прогрес, відсотки"; Note (optional) / Нотатка (необов'язково); "What changed?" / "Що змінилося?"; "Couldn't save the progress. Try again." / "Не вдалося зберегти прогрес. Спробуйте ще раз."; Cancel, Close existing _(mockup `progress.js`, `02-update-progress.html`)_
- **R12** Focus after Cancel / close — The opener (`restoreFocus`), else the page title _(Foundations → Dialogs; NFR-005)_
- **R13** BFF route — Mutating handler wrapped with `withSameOrigin`; NestJS errors mapped once in `lib/api` _(patterns 07, 11)_
- **R14** Manual checks — Keyboard and 320 px checks are manual at acceptance; epic-wide pass is US-05-07-ops; ADR-021 is Proposed, not binding _(D-05-06; ADR-021 status)_

## Questions for the human

### Q1 [scope] — blocking

- **Question:** Messages and Save disabled belong to US-05-06-web, and stale/refused states to
  US-05-03-web. Until then, what does this story do when Save is pressed with the unchanged value
  (the dialog opens with it), with a typed value that is not a whole number 0–100, or when the api
  answers `400`, `422 goal_progress_unchanged` or a `409` (`stale_write`, `goal_completed`,
  `goal_archived`, `project_archived`, `week_finalized`)?
- **Why it matters:** sets the BFF error mapping, the hook outcomes and the tests of AC-3/AC-4.
- **Recommended:** send what the form holds (an invalid text is refused by the BFF with `400`);
  every non-2xx answer except a session end is the D-04-27 banner with values kept, as "an unknown
  code". US-05-06-web and US-05-03-web replace those cases with their own states.

### Q2 [a11y] — non-blocking

- **Question:** After a save started from the empty history's primary button, that button is gone
  (the history now has a row). Story AC-3 says the focus "returns to the button";
  Foundations → Dialogs says the page title when the action removed the opener.
- **Why it matters:** the focus assertion of AC-3. Timing: the dialog closes when the save
  succeeds, but the history refetch lands later, so `restoreFocus` finds the empty-state button
  still there, focuses it, and it then disappears (focus on `body`). The spec must order the close
  after the refetch or move the focus explicitly.
- **Recommended:** the page title, as Foundations → Dialogs says for a removed opener.
  Alternative: the Progress section's Update Progress button (no source states it).

### Q3 [states] — non-blocking

- **Question:** When are the values "changed" for Unsaved Changes (FR-050)?
- **Why it matters:** `useUnsavedChangesGuard` input; the mockup counts any typed value or Note.
- **Recommended:** the numeric text differs from the opening percentage, or the Note is not empty
  (as Add Contribution counts a typed Note); a slider moved back to the start is not a change.

### Q4 [bff] — non-blocking

- **Question:** Is the Note sent as typed or trimmed, and is an empty Note `null`?
- **Why it matters:** body mapping and its tests; the api trims and stores blank as `NULL` (D-05-05).
- **Recommended:** send `null` for an empty field and the text as typed otherwise; the api
  normalizes. The mirrored Zod rule with `progressVectors` is US-05-06-web's.

## Needs an ADR

None.

## Drift

- FR-049 AC 1 (an error toast) vs the in-dialog error: settled for form dialogs by D-04-27 and the
  README (Update Progress dialog: "A failed save is shown inside the dialog").
- The PRD adds nothing beyond the BRD and the epic for this story.

## Mockups (web)

- `docs/design/mockups/epic-05-progress/01-goal-details.html` — Active, Active at 100%, Completed,
  Archived goal, Project archived, Goal and Project archived, Empty history (+ read-only), After a
  save.
- `docs/design/mockups/epic-05-progress/02-update-progress.html` — Default, Changed, Decrease,
  Saving, Server error, Unsaved changes (other states belong to US-05-06-web / US-05-03-web).
- `docs/design/mockups/epic-05-progress/progress.js` — markup and en/uk copy of the Progress
  section and the form.
