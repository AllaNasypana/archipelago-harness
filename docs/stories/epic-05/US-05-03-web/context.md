---
artifact_type: context
story: US-05-03-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-12T18:38:52Z
produced_by: context-builder
inputs:
  - { path: docs/stories/epic-05/US-05-03-web/story.md, version: 2 }
rules:
  - { path: AGENTS.md, commit: d9920eda5a3f }
  - { path: apps/web/AGENTS.md, commit: f8554d983c04 }
  - { path: apps/web/docs/web-patterns.md, commit: 3bd01bc80b2e }
  - { path: docs/architecture/module-map.md, commit: d4df4cb477be }
  - { path: apps/web/docs/patterns/01-react-compiler.md, commit: 876a4643c716 }
  - { path: apps/web/docs/patterns/03-url-dialogs.md, commit: 7a400c55fabc }
  - { path: apps/web/docs/patterns/07-bff-errors.md, commit: 7a400c55fabc }
  - { path: apps/web/docs/patterns/08-file-roles.md, commit: f8554d983c04 }
  - { path: apps/web/docs/patterns/09-styles.md, commit: d4df4cb477be }
  - { path: apps/web/docs/patterns/09a-interactive-elements.md, commit: 8ad4a19722af }
  - { path: apps/web/docs/patterns/10-localization.md, commit: 67143bdcdfef }
  - { path: apps/web/docs/patterns/10a-form-primitives.md, commit: f8554d983c04 }
  - { path: apps/web/docs/patterns/11-bff-session.md, commit: 949331ff96fb }
  - { path: apps/web/docs/patterns/12-tests.md, commit: 1b09685ddeec }
  - { path: apps/web/docs/patterns/13-browser-navigation.md, commit: 3bd01bc80b2e }
---

# US-05-03-web — Context

## Story in one line

The Update Progress dialog (US-05-02-web) learns the two refusals NestJS now sends (US-05-02-api,
US-05-03-api): `409 stale_write` → the web re-reads the Goal, shows the current percentage with
**Reload Current Progress**, and Save stays blocked until the reload (PRG-AC-36, 37; §3.3; PF-06);
`409 goal_completed` / `goal_archived` / `project_archived` → one warning, fields disabled, Close
only, and Goal Details behind shows the new state (PRG-AC-24, 26, 27, 39). Nothing is retried.

## Sources

### docs/product/archipelago-business-requirements.md

#### FR-026

> - **Acceptance criteria:** Dialog with synced slider + integer input (0–100) and optional note; unchanged value cannot be saved; save atomically updates progress and appends one event; stale save rejected with "Reload Current Progress".

#### BR-009

> Archived Project is read-only; blocks new Goals, new/edited/deleted Contributions and Progress updates for its Goals

#### BR-010

> Completed locks progress and blocks new Contributions until **Reopen**, which keeps progress and creates no Progress Event.

#### BR-011

> - **Rule:** A Goal under an archived Project cannot be edited, completed, reopened, restored, progressed or receive Contributions. If both are archived: Restore Project, then Restore Goal.

#### BR-016

> - **Rule:** Absolute integer 0–100; may increase or decrease without confirmation; unchanged value cannot be saved; independent of Contributions in both directions.

#### BR-032

> - **Rule:** UI available in English (default) and Ukrainian at first MVP launch; Ukrainian may be implemented after core epics but before launch; all strings externalized from the start; user-authored content never auto-translated; localization never changes calculations or stored values.

#### C14

> - **Resolution:** S8 wins; rule 4 is unreachable and should be reworded as a defensive server check.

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

#### NFR-005

> - **Requirement:** WCAG 2.2 AA target; keyboard operation, visible focus, status not conveyed by color alone, accessible charts/tables.
> - **Keyboard operation (D38, D39):**
> - Forms: the Tab order follows the visual order; Enter follows FR-051.

#### NFR-005 Dialogs

> - Dialogs: while a dialog is open the focus stays inside it and the page behind it cannot be reached; when it closes, the focus returns to the control that opened it, or to the page title when that control no longer exists.

#### NFR-005 Browsers

> - Browsers: keyboard operation is verified in the current versions of Chrome, Safari and Firefox.

#### NFR-006

> - **Requirement:** Responsive web. Login, Add Contribution, Dashboard and Reflection fully usable at 320 px width; no screen has horizontal page scroll at 320 px.

#### NFR-007

> - **Requirement:** Light theme only; white/gray surfaces with orange accent; compact Grafana-inspired hierarchy; orange is not an error color.

### docs/epics/EPIC-05_Progress_Tracking.md

#### §2.1 rules 7–8

> 7. A Completed Goal's progress is locked until **Reopen Goal**. Reopening preserves the current percentage and does not create a Progress Event.
> 8. Archived Goals and Goals whose parent Project is archived are read-only for progress changes. Restore the relevant entity first; if both are archived, restore the Project before the Goal.

#### §2.3 rule 4

> 4. The current week can never be finalized (EPIC-08 D01); as a defensive measure the backend still rejects any Event whose server-timestamp week is finalized (C14).

#### §3.1 Goal Details

> - Eligible Active Goal: show **Update Progress** action.

#### §3.1 Completed and Archived Goal

> - Completed Goal: show read-only progress and **Reopen Goal**.
> - Archived Goal: show read-only progress and **Restore Goal** (subject to parent Project state).

#### §3.2 server error and closing

> - On server error: keep dialog open, preserve entered percentage and Note, show error with retry available.
> - Closing the dialog with changed values (Esc, an outside click, the close control) asks Stay on Page / Discard Changes; Cancel closes it without a question (BRD FR-050). Enter moves between the fields and does not save (BRD FR-051).

#### §3.3 Concurrent Update Conflict

> - If another tab/session changed the Goal after the dialog opened, reject the stale Save; do not silently overwrite.
> - Show the current server percentage and a **Reload Current Progress** action.
> - While stale, **Save Progress** is disabled.
> - After reload, synchronize the dialog with the latest version; the user can choose a new value and save again.
> - The backend is authoritative for concurrency and Goal lifecycle eligibility.

#### PF-06

> 1. Open dialog with a known current progress/version.
> 2. Another client updates the Goal.
> 3. Attempted Save is rejected as stale.
> 4. Show current server percentage; disable Save.
> 5. Select **Reload Current Progress**, review latest value, re-enter desired value and retry.

#### PRG-AC-24

> - **PRG-AC-24:** Completed Goal cannot update Progress until Reopen.

#### PRG-AC-26, 27

> - **PRG-AC-26:** Archived Goal blocks Progress Updates.
> - **PRG-AC-27:** Archived Project blocks Progress Updates for its Goals.

#### PRG-AC-36, 37

> - **PRG-AC-36:** A stale concurrent Save is rejected without overwriting newer Progress.
> - **PRG-AC-37:** After a conflict the dialog shows the current Progress, read again from the server (ADR-012: `409 stale_write` carries no copy of the state); Save remains blocked until latest state is reloaded.

#### PRG-AC-39

> - **PRG-AC-39:** Backend enforces Workspace authorization and Goal lifecycle restrictions.

#### §6 row 08

> | 08 | Update Progress | Concurrent Update Conflict | Stale Save blocked; Reload Current Progress |

#### §6 row 16

> | 16 | Update Progress | Concurrent Conflict — Reload | Show latest value and Reload action; Save blocked |

#### §6 design correction

> - After concurrency conflict, the user must reload current progress before attempting a new Save.

#### Mobile gate

> Responsive web, no native app. No screen of this epic has horizontal page scroll at 320 px width.

### docs/adr/ADR-012-optimistic-concurrency.md

#### Decision — Refusal

> - **Refusal.** A stale write is `409 stale_write` in the ADR-008 format, with no `fieldErrors`
>   and no copy of the current state. The client reads the resource again and shows the conflict.
>   Where an epic requires the conflict to show the current value (EPIC-05 PRG-AC-37) the web
>   layer satisfies it by that re-read; the save stays blocked until it completes.

#### Decision — Web

> - **Web.** A `409 stale_write` never auto-retries. The hook invalidates the resource's query, the
>   form or dialog shows the conflict state the epic defines, and a new save uses the new `version`.

#### Consequences — one version per Goal

> - One `version` per Goal means editing a Goal's name in one tab makes an open Update Progress
>   dialog in another tab stale. This is accepted: the dialog reloads and the user saves again.

### docs/adr/ADR-016-idempotent-mutations.md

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

### docs/adr/ADR-020-locale-aware-formatting.md

#### Decision — one place

> - **One place.** `features/i18n` exports the formatting functions; components, hooks and route
>   handlers never call `Intl.*`, `toLocaleString` or `toLocaleDateString` themselves.

#### Decision — numbers

> - **Numbers.** Integers and percentages go through `Intl.NumberFormat` with the locale tag.

### docs/adr/ADR-001-web-testing.md

#### Decision 2 — what a web story tests

> - pure functions and Zod schemas (valid and invalid cases, boundaries);
> - custom hooks via `renderHook`, including TanStack Query hooks with a test `QueryClient`;
> - components with behavior (validation messages, disabled states, empty/error states),
>   queried by role and accessible name, not by CSS class;
> - BFF route handlers: request mapping and error mapping, with the NestJS client mocked.

### docs/stories/epic-05/decisions.md

#### D-05-01 item 5

> 5. Web: the history section (US-05-04-web), the dialog and its save (US-05-02-web), its
>    validation (US-05-06-web), its conflict and refused states (US-05-03-web).

#### D-05-06

> - **Decision:** Proposed placement, as D-04-11. After the last web story, one recorded manual pass
>   (US-05-07-ops) adds the Progress rows to `docs/runbooks/keyboard-verification.md` and runs them
>   in Chrome, Firefox and Safari (NFR-005), with the 320 px rows (NFR-006).

### docs/design/README.md

#### HTML mockups — precedence

> The HTML mockup decides layout,
> component choice, spacing and copy where those documents are silent. A note marked
> **PROPOSAL** is not approved until the story's clarification confirms it.

#### Foundations — Dialogs, focus trap

> The focus stays inside an open dialog and the page behind it
> is inert (the Radix modal behaviour; no `inert` attribute, D-03-08).

#### Foundations — Dialogs, focus on close

> On close the focus returns to the
> control that opened the dialog, or to the page title when the action removed that control;
> Unsaved Changes opened over a dialog form returns it to that form.

#### Foundations — Messages

> A toast (top right, just below the header, on every page; D-02-14) reports a
> failed action only and disappears after 10 seconds (pause on hover and focus, Close stays); a
> success shows no toast and no mockup draws one (BRD FR-049). A failure of a confirmation is
> shown inside its dialog. A banner reports a lasting state of the page and may carry one link
> under its text

#### Foundations — Mobile

> The design is supported from 320 px (BRD NFR-006, D33): one column below `sm`, no
> horizontal page scroll at 320 px on any screen.

#### EPIC-04 — Edit (precedent named by the mockup)

> An entry that stopped being editable while the dialog was open shows
> one warning, the fields disabled and Close as the only action. A Contribution has a
> `version` (owner, 2026-12-07; ADR-012 as amended): after `409 stale_write` the dialog stays
> open, reloads the saved values and shows the "changed somewhere else" banner of Edit Goal;
> nothing is retried.

#### EPIC-05 — Goal Details

> A Completed or archived Goal and a Goal of an archived Project have no Update Progress; the
> banners and the lock line of EPIC-03 explain why, and Restore Project is reached through the
> banner's link to the Project.

#### EPIC-05 — Update Progress dialog

> A failed save is shown inside the dialog. No success notification (BRD
> FR-049); Enter and Unsaved Changes follow Foundations → Forms.

#### EPIC-05 — Conflict

> - **Conflict.** After `409 stale_write` the web reads the Goal again (ADR-012) and the dialog
>   shows a warning with the current percentage and **Reload Current Progress**; the value it
>   opened with is marked Outdated, the slider and the field are disabled and the Note stays
>   editable. After the reload the current and the new value are the server's, the Note is kept
>   and Save Progress waits for another value. A Goal that was completed or archived meanwhile
>   shows one warning, the fields disabled and Close as the only action.

## Existing code

Dependency `US-05-03-api` (DONE, `4da8621`): `PATCH /api/v1/goals/:id/progress` answers `409`
`week_finalized` → `project_archived` → `goal_archived` → `goal_completed` → `stale_write`
(`packages/api-client/openapi.json`, `updateGoalProgress` 409 description), no state copy; its
spec Open points: a Complete/Archive committed between load and write can answer `stale_write`.
No new vector set (no new input rule).

- **Dialog state hook** `features/goals/hooks/use-update-progress-form.ts`: `opening` fixed by
  `useState(goal)` (R9); `onSettled` runs `router.refresh()` and invalidates the history and
  `GOAL_LIST_QUERY_KEY` after every non-session outcome, 409 included; outcomes `updated`,
  `field_errors`, `session_ended`, `unexpected`. Extend with the stale and locked states.
- **Dialog markup** `features/goals/components/goal-details-gate/update-progress-form.tsx`:
  slider, field, Note, `saveFailed` Banner, Cancel / Save. Extend.
- **Composition** `goal-details.tsx`, `update-progress-dialog.tsx`, `utils/goal-view-state.ts`:
  `UpdateProgressDialog` stays mounted for every Goal state and gets a fresh `goal` prop after a
  refresh; the triggers render only when `canUpdateGoalProgress`. Reuse.
- **Outcome mapper** `features/goals/utils/to-update-goal-progress-outcome.ts`: knows only
  `validation_failed`. Extend by `code`.
- **BFF adapter** `lib/api/update-goal-progress.ts`: `expected` lists only the two `401`s, so
  every `409` becomes `unexpectedFailure` (`500`) today. Add the four `409` codes there (pattern
  07: the adapter is the one mapping place); `week_finalized` stays unexpected.
- **BFF routes** `app/api/goals/[id]/progress/route.ts` (`PATCH`); `app/api/goals/[id]/route.ts`
  exports only `PATCH`: no BFF `GET` of one Goal. `lib/api/get-goal.ts` is the server-only gate
  read. Re-read mechanism: Q1.
- **`useStaleEdit(version, { reread, onUnchanged })`** `hooks/use-stale-edit.ts`: reuse
  (pattern 07).
- **Precedent** `features/contributions/hooks/use-edit-contribution-reload.ts` (`dropSentinel`
  before `onStale`, `lock()`), `use-edit-contribution-form.ts`
  (`useUnsavedChangesGuard(hasChanges && !isLocked, …)`, focus to Close when locked),
  `components/contribution-form-view/` (`fieldset disabled`, locked / stale Banners, Close-only
  actions). Follow.
- **`Banner`** `components/ui/banner`: `tone="warning"` is `role="alert"`, has an `action` slot.
- **`restoreFocus`** `lib/utils/restore-focus.ts` → opener, else `main h1`; `focusPageTitle`.
- **`formatPercent`** `features/i18n` (ADR-020).
- **Messages** `features/i18n/messages/{en,uk}.json` → `goals.details.progressDialog.*`; similar
  copies elsewhere: `goals.edit.stale`, `contributions.edit.locked`.

`router.refresh()` re-renders Server Components and keeps client state such as `useState`
(`apps/web/node_modules/next/dist/docs/01-app/03-api-reference/04-functions/use-router.md`).

## Answered by the repository

| #   | Question                          | Answer                                                                                                                                                            | Source                                         |
| --- | --------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------- |
| R1  | Focus after `409 stale_write`?    | Reload Current Progress                                                                                                                                           | mockup 02 state 08, "Approved 2026-12-12"      |
| R2  | Copy (`en` / `uk`)?               | As drawn, listed below                                                                                                                                            | mockup 02, `progress.js`; README precedence    |
| R3  | What the conflict state shows     | Old current struck through + `badge-warning` Outdated; banner with the re-read percent and Reload as its action; typed value kept, disabled; Save `aria-disabled` | mockup 02 states 08/16, `progress.js` `form()` |
| R4  | After Reload                      | Current and New = server value, Note kept, banner gone, Save waits for another value; next save sends the new `version`                                           | README Conflict; ADR-012 Web                   |
| R5  | `409 week_finalized`              | The `saveFailed` banner, input kept                                                                                                                               | story Notes; C14                               |
| R6  | Goal renamed elsewhere            | Same stale state, unchanged percentage                                                                                                                            | ADR-012 Consequences; mockup 08                |
| R7  | Locked state actions              | One warning, all fields disabled, Close only, no Save                                                                                                             | README Conflict; `form({ locked })`            |
| R8  | Goal Details after Close          | Refreshed by `onSettled`; trigger gone → page title                                                                                                               | `restoreFocus`; NFR-005 Dialogs                |
| R9  | Re-read brings the same `version` | `errors.unexpected`, input kept, shown inside the dialog                                                                                                          | pattern 07; README Messages; mockup 14         |
| R10 | Timeout / `5xx` / network         | `saveFailed`, no re-read, no retry                                                                                                                                | ADR-016 §6; pattern 07                         |
| R11 | Keyboard and 320 px checks        | Deferred rows for US-05-07-ops; ADR-021 is Proposed                                                                                                               | D-05-06; stage contract                        |

R2 copy (mockup 02 / `progress.js`):

- "Progress was changed somewhere else" / "Прогрес змінили в іншому місці"; "The current progress
  is now {percent}. Reload it to choose a new value." / "Поточний прогрес тепер {percent}.
  Завантажте його, щоб обрати нове значення."
- "Outdated" / "Застаріле"; "Reload Current Progress" / "Завантажити поточний прогрес".
- "This goal's progress can no longer be updated" / "Прогрес цієї цілі більше не можна оновити";
  "The goal was completed or archived, or its project was archived. Your change was not saved." /
  "Ціль виконано чи архівовано або її проєкт архівовано. Вашу зміну не збережено."
- sr-only status: "Current progress reloaded: {percent}." / "Поточний прогрес завантажено:
  {percent}."

## Questions for the human

### Q1 [bff] — How does the dialog read the Goal again?

- **Question:** (A) the server-gate re-read: `router.refresh()` (already run by `onSettled`)
  re-renders Goal Details and hands the dialog a fresh `goal` prop (`progress`, `version`,
  `status`, `archived`, Project archived); or (B) a new BFF `GET /api/goals/[id]` + a TanStack
  query read by the dialog.
- **Why it matters:** B adds a route handler, an adapter use, a query key and its tests; A adds
  none and keeps the page behind in step (mockup 08: "The page behind already shows the current
  value"). The backlog leaves it to this story.
- **Recommended:** A — pattern 13 ("Re-read server data of the current page → `router.refresh()`"),
  `useStaleEdit` with a `reread` that awaits the refresh and compares `version`. Known edge: a
  failed gate read replaces Goal Details by `GoalLoadError` and unmounts the dialog.
  Unanswered, SPECIFICATION decides (story Notes; backlog).

### Q2 [states] — Does Reload Current Progress read again?

- **Question:** Reload re-reads (the mockup draws a "Reloading" pending state) or only applies the
  value the post-409 re-read brought?
- **Why it matters:** a change landing between the two would be missed; tests and pending state.
- **Recommended:** a second read, pending with label kept (mockup "Reloading"), then adopt it.

### Q3 [states] — A re-read that finds the Goal no longer updatable

- **Question:** If the re-read after `stale_write` (or on Reload) shows the Goal Completed,
  archived or in an archived Project (US-05-03-api Open points, option A, allows a `stale_write`
  then), does the dialog switch to the locked state?
- **Why it matters:** otherwise Reload leads to a save that is refused anyway (BR-010, BR-011).
- **Recommended:** yes, the locked state (R7), decided by `canUpdateGoalProgress` on the re-read.

### Q4 [a11y] — Focus in the locked state and after Reload

- **Question:** Focus to Close when locked (story AC-4 proposal; Edit Contribution precedent) and
  to the slider after Reload (mockup "Conflict · reloaded" note, not marked Approved)?
- **Why it matters:** AC-4 and its tests; Close is the only action, the slider the next input.
- **Recommended:** both, as drawn and as the precedent does.

### Q5 [states] — Unsaved Changes while stale and locked

- **Question:** Does Esc / outside click / close control ask Stay on Page / Discard Changes?
- **Why it matters:** FR-050 (dialog bullet) vs a dialog where nothing can be saved.
- **Recommended:** locked — no question (Edit Contribution `hasChanges && !isLocked`); stale — ask
  when the values differ from the opening; after Reload, the reloaded value is the new baseline
  (the kept Note still counts as a change).

## Needs an ADR

None.

## Drift

None. PRD §6.1, §8 and §16 agree with BR-009…BR-011, NFR-003 and the epic.

## Mockups (web)

- `docs/design/mockups/epic-05-progress/02-update-progress.html` (+ `progress.js` `form()`):
  states Concurrent update conflict, Reloading, Conflict · reloaded, Goal no longer updatable;
  Server error and Unsaved changes for comparison.
- `docs/design/mockups/epic-05-progress/01-goal-details.html`: Completed, Archived goal, Project
  archived (the page after Close).
