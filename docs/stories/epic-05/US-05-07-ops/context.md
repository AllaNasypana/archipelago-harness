---
artifact_type: context
story: US-05-07-ops
layer: ops
version: 1
status: APPROVED
updated_at: 2026-12-12T20:28:28Z
produced_by: context-builder
inputs:
  - { path: docs/stories/epic-05/US-05-07-ops/story.md, version: 2 }
rules:
  - { path: AGENTS.md, commit: d9920eda5a3f }
  - { path: infra/AGENTS.md, commit: 3a2a8e20eb52 }
  - { path: apps/web/docs/patterns/09a-interactive-elements.md, commit: 8ad4a19722af }
  - { path: apps/web/docs/patterns/10a-form-primitives.md, commit: f8554d983c04 }
  - { path: apps/web/docs/patterns/12-tests.md, commit: 1b09685ddeec }
  - { path: apps/web/docs/patterns/13-browser-navigation.md, commit: 3bd01bc80b2e }
---

# US-05-07-ops — Context

## Story in one line

The EPIC-05 part of the shared keyboard pass (D-05-06, precedent D-04-11). The runbook
`docs/runbooks/keyboard-verification.md` gets a Progress group: on Goal Details, Update Progress,
Mark as Completed at 100%, the Progress History table and Load more with its focus. In the Update
Progress dialog: first focus, slider keys, the numeric field, Enter, Ctrl/Cmd+Enter, Esc and Unsaved
Changes, Cancel, focus back on the opener, Reload Current Progress and Close. It also gets 320 px rows
for Goal Details with history and for the dialog, in `en` and `uk`. It re-states the existing rows
whose Tab order the new cards changed. The rows of the four web stories' deferred checks are part of
this checklist. The owner runs the pass before `REVIEW` in Chrome, Firefox and Safari, and
`implementation.md` records the results by exception. A `not met` becomes a web story. The story
changes no app code.

Rule files: `infra/AGENTS.md` (Runbooks, Manual verification, Recorded pass) governs the artifact.
Pattern 12 says only this pass proves the visible ring, real Tab order, browser Back and Safari for
every new focusable control. 09a (ring, `keepFocus`, loading), 10a (Enter rule, form actions) and
13 (Back) are the built behaviour behind the expected results.

## Sources

### docs/product/archipelago-business-requirements.md

#### NFR-005 — requirement and keyboard operation

> - **Requirement:** WCAG 2.2 AA target; keyboard operation, visible focus, status not conveyed by color alone, accessible charts/tables.

> - Forms: the Tab order follows the visual order; Enter follows FR-051.

> - Dialogs: while a dialog is open the focus stays inside it and the page behind it cannot be reached; when it closes, the focus returns to the control that opened it, or to the page title when that control no longer exists.
> - Tables: a data table is a semantic table with a name, column headers and a row header (the name of the row's item); its links and actions are reached with Tab. Cells are not navigated with arrow keys.
> - Browsers: keyboard operation is verified in the current versions of Chrome, Safari and Firefox.

#### D39

> - **Decision:** D39 — NFR-005 lists the keyboard rules for forms, menus, dialogs and tables and names Chrome, Safari and Firefox. Affects EPIC-10 (HARD-11, HARD-09), EPIC-03 (foundation stories), EPIC-11 (accessibility gate), every later epic.

#### NFR-006

> - **Requirement:** Responsive web. Login, Add Contribution, Dashboard and Reflection fully usable at 320 px width; no screen has horizontal page scroll at 320 px.

#### D33

> - **Decision:** D33 — NFR-006 reads 320 px: Login, Add Contribution, Dashboard and Reflection fully usable, no screen with horizontal page scroll. Supersedes the width of D9.

#### FR-050 — acceptance criteria

> - Given a create or edit form whose values differ from the ones it opened with, when the user starts to leave the page inside the application (a link, the navigation, the browser Back button, the language toggle, Log out), then an Unsaved Changes dialog offers **Stay on Page** and **Discard Changes**; Stay keeps the edits, Discard leaves and drops them. The dialog has no Save action.
> - Given the same form, when the user closes or reloads the tab or leaves the application, then the browser's own confirmation is shown.
> - Given the user presses **Cancel** on the form, then the form is left without a question.
> - Given the values equal the ones the form opened with, or the form has just been saved, then no question is asked.
> - Given a create or edit form in a dialog (Add / Edit Contribution, Update Progress) whose values differ from the ones it opened with, when the user closes the dialog by Esc, a click outside it or its close control, or starts to leave the page, then the same Unsaved Changes dialog is shown; the **Cancel** button of the form closes the dialog without a question (D35).

#### D35

> - **Decision:** D35 — A dialog form with changed values asks Stay on Page / Discard Changes when it is closed by Esc, an outside click or the close control, or when the user leaves the page; Cancel closes it without a question. Extends FR-050. Affects EPIC-04, EPIC-05.

#### FR-051 — acceptance criteria

> - Given a create or edit form, on a page or in a dialog, when the user presses Enter in a single-line field or in a group of options, then the focus moves to the next field of the form and the form is not submitted.
> - Given the last single-line field or group of options of the form with no field after it, when the user presses Enter, then the focus moves to the submit button and the form is not submitted; Enter on the button submits it (D37).
> - Given a multi-line text field, then Enter adds a new line.
> - Given any field of the form, when the user presses Ctrl+Enter (Cmd+Enter on macOS) or activates the submit button, then the form is submitted.

#### D37

> - **Decision:** D37 — Enter in the last single-line field or group of options moves the focus to the submit button and does not submit. Extends FR-051.

#### FR-049 — success

> - Given an action succeeds, then no notification is shown: the result itself is the confirmation (the page opened after a save, the closed dialog with refreshed data, the changed status).

#### FR-045 — languages below 360 px

> - Given the viewport is narrower than 360 px (320–359 px), then the header offers the languages as a dropdown menu; from 360 px it shows the EN / УКР toggle (D34).

#### BR-010 — completion

> **Mark as Completed** only for an Active, non-archived Goal at 100% with confirmation; reaching 100% never completes automatically.

#### BR-003 — one session

> One active session per user (new login revokes others)

### docs/epics/EPIC-05_Progress_Tracking.md

#### PRG-AC-03, PRG-AC-04

> - **PRG-AC-03:** Update Progress is available on Goal Details for eligible Active Goals.
> - **PRG-AC-04:** Slider and numeric input remain synchronized for valid values.

#### PRG-AC-20

> - **PRG-AC-20:** Progress History is a section on Goal Details; initially show 10 Events with Load More.

#### §2.2 — history paging

> - Initially display the **latest 10 Events**. **Load More** progressively retrieves older Events; any “Showing X of Y” count must match the actual displayed entries.

#### §3.1 — Active Goal at 100%

> - Active Goal at 100%: keep **Update Progress** available and separately offer **Mark as Completed**.

#### §3.2 — slider and numeric input

> - A slider (0–100) and numeric input are synchronized for valid values.

#### §3.2 — closing and Enter

> - Closing the dialog with changed values (Esc, an outside click, the close control) asks Stay on Page / Discard Changes; Cancel closes it without a question (BRD FR-050). Enter moves between the fields and does not save (BRD FR-051).

#### §3.3 — Reload

> - Show the current server percentage and a **Reload Current Progress** action.
> - While stale, **Save Progress** is disabled.
> - After reload, synchronize the dialog with the latest version; the user can choose a new value and save again.

#### Shared MVP mobile release gate

> Responsive web, no native app. No screen of this epic has horizontal page scroll at 320 px width. Desktop mockups stay the visual reference; no separate mobile mockups are required.

### docs/stories/epic-05/decisions.md

#### D-05-06 — Decision

> - **Decision:** Proposed placement, as D-04-11. After the last web story, one recorded manual pass
>   (US-05-07-ops) adds the Progress rows to `docs/runbooks/keyboard-verification.md` and runs them
>   in Chrome, Firefox and Safari (NFR-005), with the 320 px rows (NFR-006). The web stories keep
>   their manual checks at acceptance. ADR-021 (Proposed) is not sliced until the owner accepts it.

#### D-05-09 — Decision (Events cannot be removed)

> - **Decision:** Besides the port without an update or delete method (US-05-02-api), the database
>   refuses every `UPDATE` and `DELETE` of a row of `app.goal_progress_events` with an error

#### D-05-11 — Decision

> - **Decision:** The database also refuses `TRUNCATE app.goal_progress_events` with an error

### docs/design/README.md

#### Foundations — Dialogs

> The focus stays inside an open dialog and the page behind it
> is inert (the Radix modal behaviour; no `inert` attribute, D-03-08).

> On close the focus returns to the
> control that opened the dialog, or to the page title when the action removed that control;
> Unsaved Changes opened over a dialog form returns it to that form.

#### Foundations — Forms (Enter)

> Enter is left alone on a button and a
> link, and while an input method is composing text

#### Foundations — Mobile

> - **Mobile.** The design is supported from 320 px (BRD NFR-006, D33): one column below `sm`, no
>   horizontal page scroll at 320 px on any screen.

#### EPIC-05 — Goal Details

> - **Goal Details.** The cards are Details, Progress, Progress History, Contributions. Update
>   Progress is an `outline` button in the heading row of the Progress section (full width below
>   360 px), as Add Contribution is in its section; Mark as Completed stays the one primary action.
>   A Completed or archived Goal and a Goal of an archived Project have no Update Progress

#### EPIC-05 — Progress History

> Below `sm` the table has Date and time (the Note
> under it) and Progress (the Change under it); Change is a column from `sm`, Note from `lg`.
> "Showing 10 of 14" stands in the heading row and counts the rows shown; **Load more** is the
> control of EPIC-03 (D-03-39) and is absent after the last page.

#### EPIC-05 — Empty history

> - **Empty history.** "No progress updates yet" with a primary Update Progress when the Goal can
>   be updated, and without it otherwise.

#### EPIC-05 — Update Progress dialog

> New progress as a native range slider (accent color, no new dependency)
> beside a text field with the numeric keyboard, the Note with a "/ 500" counter, Cancel and
> Save Progress.

> Save Progress is disabled (`aria-disabled`)
> for an invalid value, the current value and a Note over 500 characters; a muted line says so
> for the current value.

#### EPIC-05 — Conflict

> After `409 stale_write` the web reads the Goal again (ADR-012) and the dialog
> shows a warning with the current percentage and **Reload Current Progress**; the value it
> opened with is marked Outdated, the slider and the field are disabled and the Note stays
> editable. After the reload the current and the new value are the server's, the Note is kept
> and Save Progress waits for another value. A Goal that was completed or archived meanwhile
> shows one warning, the fields disabled and Close as the only action.

### docs/stories/epic-05/US-05-04-web/tests.md

#### US-05-04-web AC-6 — Manual check

> | 6 | Goal Details of a Goal with 14 Events at 320 px (Chrome, Firefox, Safari): no horizontal page scroll; Change under Progress, Note under the date. Tab to Load more, press Enter: focus ring on the row header of row 11. Repeat in `uk`. | One line per browser: scroll yes/no, ring yes/no; a 320 px screenshot (D-05-06) | not met |

### docs/stories/epic-05/US-05-02-web/tests.md

#### US-05-02-web AC-1–5 — Manual check

> Status: `not met`. Chrome, at acceptance. Steps: open an Active Goal; Tab to Update Progress and Enter;
> check a visible focus ring on the slider and on the field; Tab slider → field → Note → Cancel → Save
> Progress → Close, Shift+Tab back; arrows move the slider; Enter walks field to Note and never saves;
> Ctrl/Cmd+Enter saves; at 320 px the button and the dialog show no horizontal scroll. Evidence: the
> owner's observation per group (ring, Tab/Enter path, 320 px), not a bare "met".

### docs/stories/epic-05/US-05-06-web/tests.md

#### US-05-06-web AC-1, 2 (M10) — Save Progress by Tab

> | 1, 2 (M10) | In Chrome, Firefox and Safari, open a Goal Details page, press Update Progress, leave the value unchanged and press Tab until Save Progress has the focus; then type `abc`; then set a different value | Save Progress is reached by Tab in all three and looks disabled for the unchanged and invalid cases, enabled for the different value | one screenshot per browser of the focused disabled Save |

#### US-05-06-web AC-1, 2 (M10) — 320 px

> | 1, 2 (M10) | Resize the window to 320 px with the dialog open, once with `abc` typed and once at the opening value | the percent error and the hint line wrap, no horizontal scroll | screenshot at 320 px for each state |

### docs/stories/epic-05/US-05-03-web/tests.md

#### US-05-03-web AC-4, 5 — stale and Reload focus

> | 4, 5 | In Chrome, Firefox and Safari open Goal Details, open Update Progress in two tabs, save 70 in one, then 80 in the other | Warning with the current percentage; focus on Reload Current Progress; after Reload focus on the slider | Per browser: observation of the focus target in each state |

#### US-05-03-web AC-3, 4 — locked and Close

> | 3, 4 | Complete the Goal in another tab, press Save Progress, then Close | Locked warning, focus on Close; after Close focus on the page title, no Update Progress | Per browser: observation; whether the locked Note can be copied |

#### US-05-03-web AC-5 — Back during a re-read

> | 5 | In the stale state press browser Back, then Stay; repeat while Reloading and during the re-read after Save; later press Back once | Question each time; after Stay the dialog reaches stale, locked or the failure Banner with input kept; one Back leaves Goal Details (also after Cancel following a `saveFailed`) | Per browser: observation of the question and the leave |

#### US-05-03-web AC-3 — 320 px

> | 3 | Open the locked or stale dialog at a 320 px viewport | No horizontal scroll | Screenshot or observation |

## Existing code

Paths are under `apps/web/src/` unless rooted. `dependency_spec` (US-05-03-web `spec.md`) is read
whole by later stages. It gives the stale, Reload and locked states, their focus targets, Back
during a re-read, and its own deferred list (Accessibility).

| What | Where | Use |
| --- | --- | --- |
| The runbook this story extends (last pass US-04-26-ops). It has groups M, F, T, V, D, N, GF, GL, GD, GP, CL, CA, CE, CX and CG, five Re-run tables, the §6 results template and 16 smoke rows. | `docs/runbooks/keyboard-verification.md` @ 9daef8d6d157 | add a group, a Re-run table, P rows, §1 scope, §4 names and the §6 lines; keep the §1 vocabulary, marks and "If it differs" |
| Goal Details composition: Details card (Project link), then Progress (`GoalProgress`, `action` = `UpdateProgressTrigger` when `canUpdateGoalProgress`), then Progress History, then Contributions | `features/goals/components/goal-details-gate/goal-details.tsx` | Tab order of the new rows and of the re-run GD and CG rows |
| Update Progress trigger: `outline`, `w-full xs:w-auto`; on an empty history there is also a primary trigger in the empty block (`data-empty-history`) | `gate/update-progress-trigger.tsx`, `gate/goal-progress-history.tsx` | two Update Progress stops when the history is empty |
| Dialog: `FormDialog` (local, URL unchanged), with the slider, `New progress, percent` field, Note, Cancel, Save Progress and the close control. States: stale, reloading, reloaded, locked. | `gate/update-progress-dialog.tsx`, `update-progress-form.tsx`, `features/goals/hooks/use-update-progress-form.ts` | expected results of the dialog rows |
| History: table, count status, skeleton, error block with Try again, and `Load more` (the shared control). The focus goes to the row header of the first new row. | `gate/goal-progress-history{,-table,-skeleton}.tsx`, `hooks/use-paged-list.ts`, `lib/utils/focus-row-link.ts` | Load more row |
| Strings (en): Update Progress, Mark as Completed, New progress, Note (optional), Cancel, Save Progress, Close, Reload Current Progress, Outdated, Progress History, Showing {shown} of {total}, Load more, Try again, No progress updates yet. The uk keys are the same. | `features/i18n/messages/en.json` → `goals.details.*`, `common.loadMore.label` | control names in §4. The build says "Load more"; the Contributions rows say "Load More" |
| Specs a `C` row may cite | `gate/update-progress-dialog.spec.tsx`, `gate/update-progress-states.spec.tsx`, `gate/goal-progress-history.spec.tsx`, `features/goals/hooks/use-update-progress-form.spec.tsx` | the spec writer checks each case name before citing it |
| Progress Event table with immutability triggers (D-05-09, D-05-11) | `app.goal_progress_events` | Events made by the pass stay; no reset |

## Answered by the repository

| # | Question | Answer | Source |
| --- | --- | --- | --- |
| R1 | Track and artifacts | `manual`: no `plan.md` and no `tests.md`. `spec.md` → Verification is the checklist. IMPLEMENTATION writes the runbook rows and the empty results template, then asks for the pass (`NEEDS_HUMAN`) | stage-contract → Manual checks |
| R2 | Who records results, and how | The owner reports in chat with one observation per group, not a bare "met". The agent writes it into `implementation.md` under "Owner attestation" | stage-contract; infra/AGENTS.md → Recorded pass |
| R3 | Columns | Chrome, Firefox and Safari-on run the full checklist. Safari-default runs the smoke rows with Option+Tab; its other rows are `n/a` | infra/AGENTS.md; runbook §1 |
| R4 | Marks | `B` is browser-only: visible focus, real Tab order, Back, the accessibility panel. `C` rows are covered by a cited spec and run in Chrome at least | runbook §1 (D-03-09 (6)) |
| R5 | Reaching the page | By keyboard only (Enter on a link, or the URL and then Tab); never click before a Tab row | infra/AGENTS.md; runbook §4 |
| R6 | A defect | It is `not met` with its owning layer and becomes a story by a backlog amend. It is never fixed here | infra/AGENTS.md → Manual verification |
| R7 | Rows a fix did not change | They keep their recorded results (US-04-26-ops 2026-12-11 and earlier), named in the results | infra/AGENTS.md (later pass); runbook §1 |
| R8 | Dialog Tab order and first focus | First focus is on the slider. Tab goes slider → field → Note → Cancel → Save Progress → Close and loops | US-05-02-web tests.md (quoted) |
| R9 | Enter in the dialog | Slider → field → Note, and it never saves. Enter in the Note adds a line. The Note is last, so the D37 half is `n/a`, as F-7 and CA-5 | FR-051; US-05-02-web; runbook CA-5 |
| R10 | Focus after a save | Focus goes back to the section's Update Progress. From the empty-history primary button it goes to the page title (`h1`), because that button is gone | US-05-02-web tests.md AC-3 row |
| R11 | Load more | The focus moves to the row header of the first new row (row 11). Load more is absent after the last page | US-05-04-web; README EPIC-05 |
| R12 | Stale, Reload and locked focus | Stale: on Reload Current Progress. Reloaded: on the slider. Locked: on Close. After Close: on the page title | US-05-03-web spec AC-4, AC-3 |
| R13 | ADR-021 | It is Proposed and not binding, so the manual pass stands | ADR-021 Status; D-05-06 |
| R14 | Recording | No credential, hostname, UUID or session value is recorded | runbook §1, §6 |
| R15 | The language control at 320 px | It is the "Language: EN" menu button below 360 px | FR-045; runbook §4 |

## Questions for the human

### Q1 [scope] — blocking

- **Question:** What is the new group, and which existing rows are re-run?
- **Why it matters:** The cards are now Details, Progress, Progress History, Contributions. That
  makes the Tab-through expected texts of GD-1 to GD-4 and GD-10 to GD-12 incomplete. CG-1 ("after
  the page actions: Add Contribution") is also wrong, because Update Progress and Load more now come
  first. GD-2 (G-Full) now has Mark as Completed and Update Progress. An Active Goal with no Events
  shows two Update Progress stops (R10).
- **Recommended:** Add one group, `PR - Progress` (`P-` and `GP` are taken), with rows for Goal
  Details and the dialog (story AC-1). Make the four deferred-check sets rows of it. Re-run GD-1 to
  GD-4, GD-10 to GD-12 and CG-1 with "then the Progress section and Progress History controls"
  (precedent: GD rows gained the CG part in US-04-15-ops). Add an empty-history row: two stops, and
  after a save from the primary button the focus is on `h1`.

### Q2 [environments] — blocking

- **Question:** How is the Progress data prepared, now that Events cannot be removed?
- **Why it matters:** The history rows need more than 10 Events on one Goal, and the empty-history
  row needs an eligible Goal with no Events. D-05-09 and D-05-11 make Events permanent, so the GD
  rule "end in the starting state" cannot hold for history: every save adds an Event in every
  browser. Setting `finalized_at` on the current week would turn every later save into
  `week_finalized` (`saveFailed`). A Finalized marker on an Event needs a past-week Event, which
  only SQL can insert.
- **Recommended:** Reuse the local account. Add a P row to create Goal "G-Progress" in Alpha and
  give it 14 saves through Update Progress (no SQL). Expected texts say "more than 10 Events, Load
  more shown" and do not hard-code the count. Split the empty-history row in two:
  - The Tab-only check (two Update Progress stops) is reusable on a Goal with no Events.
  - The save from the primary button, followed by focus on `h1`, needs one fresh Goal per column
    (a P row: "G-Empty-<column>").
  A row that changes a Goal's progress saves the starting value back before the next browser.
  Lowering G-Full from 100 would remove Mark as Completed for GD-2. The history cannot be reset,
  but the value can. On a fresh account, replace P-4's SQL with Update Progress to 100. Never
  finalize the current week. Write no Finalized-marker row, because it is not a Tab stop (runbook
  §1 D-03-13).

### Q3 [manual] — blocking

- **Question:** How are the two-tab states made, and how is Back during a re-read timed?
- **Why it matters:** The stale, Reload and locked rows need a second tab (save 70, then 80; or
  Complete or Archive in tab B). "Back during the re-read" and "while Reloading" last only as long
  as a request, so they depend on timing.
- **Recommended:** Mark these rows `B`: the focus on Reload, slider, Close and `h1`; the Back
  question; one Back leaving Goal Details. Run them in all three browsers. In Chrome and Firefox,
  use DevTools network throttling (Slow 3G) to hold the re-read. Where Safari cannot throttle, mark
  the "during the re-read" parts `n/a` with that reason; the stale-state Back is kept. The banner
  texts, disabled controls and Ctrl+Enter blocks are `C` rows citing
  `update-progress-states.spec.tsx`. Use Archive in tab B for locked and restore afterwards, as GD
  does. Tab B is a second tab of the same browser: a sign-in from another browser revokes the
  first session (BR-003). For "Cancel following a `saveFailed`", turn on the browser's offline mode
  (DevTools Network "Offline"; in Safari, stop the api process), press Save Progress, then go back
  online.

### Q4 [verification] — non-blocking

- **Question:** Which 320 px rows, in which locales?
- **Why it matters:** Runbook §4 says "locale `en`" and "of the Goal and Contributions rows only
  CA-11 runs at 320 px". Story AC-2 adds rows for Goal Details with history and for the dialog in
  `en` and `uk`. The deferred checks add the dialog with `abc`, at the opening value, stale and
  locked.
- **Recommended:** Add two rows at 320 px, each run in `en`, then in `uk` (switch with the language
  menu, R15). Row 1: Goal Details with more than 10 Events, Update Progress at full width, Change
  under Progress, Note under the date, Load more. Row 2: the dialog default, with `abc`, at the
  opening value, stale and locked. Expected: no horizontal page scroll and every control reachable
  by Tab. Amend §4 to name these rows.

### Q5 [manual] — non-blocking

- **Question:** Which Progress rows join the Safari-default smoke list?
- **Why it matters:** Smoke rows are the only Safari-default coverage.
- **Recommended:** Add three rows, following the CA precedent: Enter on Update Progress (button),
  the dialog focus loop, and Esc returning the focus to Update Progress. The smoke list grows from
  16 to 19.

### Q6 [verification] — non-blocking

- **Question:** What evidence do the deferred rows need? Four of them ask for screenshots.
- **Why it matters:** The US-05-04-web and US-05-06-web rows ask for screenshots, and US-05-03-web
  asks for a "Screenshot or observation". Runbook §1 and §6 say "No screenshot, no per-cell
  table", and infra/AGENTS.md asks for an observation per group line.
- **Recommended:** Record observations in words (scroll yes/no, where the focus was, disabled look
  yes/no). Take no screenshots, because the runbook's rule wins.

## Needs an ADR

None.

## Drift

- **Screenshots:** the deferred rows of US-05-04-web, US-05-06-web and US-05-03-web ask for
  screenshots. Runbook §1 and §6 say no screenshot. The runbook is the shared convention, so
  pending Q6, evidence is in words.
- **Browsers:** the US-05-02-web manual check says "Chrome, at acceptance", and D-05-06 says "the
  web stories keep their manual checks at acceptance". These do not conflict with this story. A web
  story may check at its acceptance, and this pass still runs every deferred row in Chrome, Firefox
  and Safari (story AC-3; D-05-06 "runs them in Chrome, Firefox and Safari").
- **Locale and width:** runbook §4 says "Locale `en`" and only CA-11 runs at 320 px. Story AC-2
  wins for the new 320 px rows in `en` and `uk` (Q4).
- **Label:** the README and the build say "Load more"; the runbook's Contributions names say "Load
  More". New rows use the build's label.
