---
artifact_type: context
story: US-06-08-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-19T22:34:37Z
produced_by: context-builder
inputs:
  - { path: docs/stories/epic-06/US-06-08-web/story.md, version: 2 }
rules:
  - { path: AGENTS.md, commit: 05553d9f0884 }
  - { path: apps/web/AGENTS.md, commit: f8554d983c04 }
  - { path: apps/web/docs/web-patterns.md, commit: ebd7a4510479 }
  - { path: docs/architecture/module-map.md, commit: 9c02676bb09e }
  - { path: apps/web/docs/patterns/01-react-compiler.md, commit: 876a4643c716 }
  - { path: apps/web/docs/patterns/08-file-roles.md, commit: 0f88fa5c3b23 }
  - { path: apps/web/docs/patterns/09-styles.md, commit: a57a1cc18dac }
  - { path: apps/web/docs/patterns/10a-form-primitives.md, commit: f8554d983c04 }
  - { path: apps/web/docs/patterns/12-tests.md, commit: 9e2719f2fb3e }
  - { path: apps/web/docs/patterns/13-browser-navigation.md, commit: 9e2719f2fb3e }
---

# US-06-08-web — Context

## Story in one line

The plan form (Create and Edit, US-06-02-web, US-06-07-web) arms the shared leave guard (D-02-23)
while its draft differs from what it opened with. Every in-app exit then asks Stay on Page / Discard
Changes, and closing or reloading the tab shows the browser confirmation. Cancel, an untouched draft
and a just-saved plan ask nothing. The page's exits (tabs, week control, calendar, shell) already
go through the guard. The work is the form's arming, its disarming, and Discard dropping the draft
(WF-AC-16, 17; FR-030; FR-050).

## Sources

### docs/product/archipelago-business-requirements.md

#### Glossary — Draft

> | Draft | Unsaved, client-only selection/allocation; never used for analytics | Plan Version | S6 §3; S7 AD-AC-50 |

#### FR-030

> - **Acceptance criteria:** Save Changes enabled only on substantive valid change → vN+1; Version History shows number, server timestamp, read-only snapshot; unsaved navigation prompts Stay/Discard.
>   - Given only the order of the Focus Goals was changed, when Save Changes is pressed, then the new order is kept and no version is created (D41).

#### FR-050

> - **Acceptance criteria:**
>   - Given a create or edit form whose values differ from the ones it opened with, when the user starts to leave the page inside the application (a link, the navigation, the browser Back button, the language toggle, Log out), then an Unsaved Changes dialog offers **Stay on Page** and **Discard Changes**; Stay keeps the edits, Discard leaves and drops them. The dialog has no Save action.
>   - Given the same form, when the user closes or reloads the tab or leaves the application, then the browser's own confirmation is shown.
>   - Given the user presses **Cancel** on the form, then the form is left without a question.
>   - Given the values equal the ones the form opened with, or the form has just been saved, then no question is asked.
>   - Given a create or edit form in a dialog (Add / Edit Contribution, Update Progress) whose values differ from the ones it opened with, when the user closes the dialog by Esc, a click outside it or its close control, or starts to leave the page, then the same Unsaved Changes dialog is shown; the **Cancel** button of the form closes the dialog without a question (D35).
> - **Not covered:** Weekly Focus has the same dialog by FR-030; Reflection answers are autosaved (FR-042).

#### FR-051

> - **Acceptance criteria:**
>   - Given a create or edit form, on a page or in a dialog, when the user presses Enter in a single-line field or in a group of options, then the focus moves to the next field of the form and the form is not submitted.
>   - Given the last single-line field or group of options of the form with no field after it, when the user presses Enter, then the focus moves to the submit button and the form is not submitted; Enter on the button submits it (D37).
>   - Given a multi-line text field, then Enter adds a new line.
>   - Given any field of the form, when the user presses Ctrl+Enter (Cmd+Enter on macOS) or activates the submit button, then the form is submitted.
>   - Sign in, registration and the password forms are not changed: Enter submits them.

#### NFR-005 — Forms

> - **Requirement:** WCAG 2.2 AA target; keyboard operation, visible focus, status not conveyed by color alone, accessible charts/tables.
> - **Keyboard operation (D38, D39):**
>   - Forms: the Tab order follows the visual order; Enter follows FR-051.

#### NFR-005 — Dialogs

>   - Dialogs: while a dialog is open the focus stays inside it and the page behind it cannot be reached; when it closes, the focus returns to the control that opened it, or to the page title when that control no longer exists.

#### NFR-006

> - **Requirement:** Responsive web. Login, Add Contribution, Dashboard and Reflection fully usable at 320 px width; no screen has horizontal page scroll at 320 px.

#### NFR-007

> - **Requirement:** Light theme only; white/gray surfaces with orange accent; compact Grafana-inspired hierarchy; orange is not an error color.

#### BR-021

> - **Rule:** Entering an unplanned current/future week prefills a client-only draft from the **immediately preceding** week's Current Plan (Goals + allocations); if that week has no confirmed plan, the draft is empty (older weeks not searched). Ineligible carried Goals stay visible with a warning and must be removed/replaced before first confirmation. Nothing is persisted or auto-confirmed.

#### BR-032

> - **Rule:** UI available in English (default) and Ukrainian at first MVP launch; Ukrainian may be implemented after core epics but before launch; all strings externalized from the start; user-authored content never auto-translated; localization never changes calculations or stored values.

### docs/epics/EPIC-06_Weekly_Focus_Planning.md

#### §2.2 decision 14

> 14. Unconfirmed edits exist only in UI state; navigation with changes warns about discarding them.

#### §3 Draft

> | Draft | Client-side unsaved selection and allocation; not a confirmed plan or server-side draft. |

#### §4.3 Unsaved edits

> - Unsaved edits are UI-only. Attempting to navigate away, switch weeks, or otherwise discard an edited draft prompts **Stay on Page** / **Discard Changes**.

#### WF-10

> ### WF-10 — Guard Unsaved Changes
> 1. Modify an unconfirmed Draft or edit a confirmed plan without saving.
> 2. Attempt navigation, including a week switch.
> 3. Display Unsaved Changes dialog with Stay on Page and Discard Changes.
> 4. Stay preserves edits; Discard navigates and drops the UI-only changes.

#### WF-AC-16, WF-AC-17

> - **WF-AC-16:** Unsaved Draft changes are held in UI state only.
> - **WF-AC-17:** Attempted navigation with unsaved changes triggers a warning.

#### §7 state 16

> | 16 | Weekly Focus | `/weekly-focus?week=2026-11-23` | Unsaved Changes Warning | Modal with Stay on Page / Discard Changes; URL and selector both indicate **Nov 23–29, 2026**. |

#### §7 Navigation

> **Navigation:** `/weekly-focus` defaults to the current week; `?week=YYYY-MM-DD` is the URL source of truth for an explicitly selected week. Week navigation must support refresh and browser Back/Forward. Plan, Comparison and History are three tabs of the same page (owner, 2026-12-15); version snapshots must remain read-only. A calendar in the week control opens any week (BRD D40).

#### §9 Unsaved navigation

> | Unsaved navigation | Stay / Discard warning. |

#### §10 QA — unsaved navigation

> - [ ] Unchanged Save disabled; unsaved navigation guarded.

#### §10 QA — Back/Forward

> - [ ] URL, week selector, refresh and Back/Forward remain consistent.

### docs/design/README.md

#### Precedence of the HTML mockups

> - **Precedence is unchanged:** BRD → epic → PRD decide behavior. The HTML mockup decides layout,
>   component choice, spacing and copy where those documents are silent. A note marked
>   **PROPOSAL** is not approved until the story's clarification confirms it.

#### Foundations — Forms

> - **Forms.** Leaving a changed create or edit form by anything but Cancel opens the Unsaved
>   Changes dialog, Stay on Page / Discard Changes (BRD FR-050, D-02-23…25). Enter in a single-line

#### Foundations — Dialogs

> - **Dialogs** (BRD NFR-005, D39). The focus stays inside an open dialog and the page behind it
>   is inert (the Radix modal behaviour; no `inert` attribute, D-03-08). A confirmation opens with the focus on Cancel. On close the focus returns to the
>   control that opened the dialog, or to the page title when the action removed that control;
>   Unsaved Changes opened over a dialog form returns it to that form. A dialog that holds a form

#### Foundations — Actions

> - **Actions.** One primary (`default`) action per page or dialog; other actions are `outline`;

#### EPIC-06 — Tabs

> - **Tabs.** Plan, Comparison, History — links under the page header. Plan is the default;
>   `&tab=comparison` and `&tab=history` stand beside `?week=`, so refresh and browser Back keep
>   the tab. The tabs are always shown; without a confirmed plan Comparison and History show an
>   empty block. Leaving the Plan tab with a changed form opens Unsaved Changes. There is no
>   Version History button and no "⋯" menu in the header.

#### EPIC-06 — Week control

> - **Week control.** Previous week, the range of the week in the URL, Next week — navigation to
>   `?week=<Monday>` — and "Go to the current week" on any other week; a badge beside the title

#### EPIC-06 — Carry Forward

> - **Carry Forward.** The page opens on the filled form with a banner naming the source week and
>   version. Start from Empty Plan (`outline`, in the heading row) removes every carried row.
>   Cancel shows the Empty state with Create Weekly Plan and Carry Forward Last Plan; opening the
>   week anew starts with the carried draft again (WF-AC-21). An untouched carried draft asks
>   nothing on leaving.

#### EPIC-06 — Conflict

> - **Conflict.** `409 stale_write` shows one warning with Reload Current Plan and disables the
>   form; the unsaved numbers are lost.

### docs/stories/epic-01/decisions.md

#### D-01-09

> - **Decision:** The Project (EPIC-02), Goal (EPIC-03) and Weekly Focus (EPIC-06) create forms are built so the onboarding steps of D-01-01 reuse the same form inside the wizard: the step adds the shared progress indicator and Skip Setup around it, and a successful save continues to the next step instead of the form's own navigation (UI-AC-08, ONB-AC-10, 14, 18, 19). How this is achieved is decided in those stories' SPECIFICATION and PLANNING.

### docs/stories/epic-02/decisions.md

#### D-02-23

> - **Decision:** A create or edit page form whose values differ from the ones it opened with asks
>   before an in-app exit (a link, the navigation, browser Back, the language toggle, Log out): the
>   Unsaved Changes dialog with **Stay on Page** (keeps the edits) and **Discard Changes** (leaves
>   and drops them), no Save action. Closing or reloading the tab shows the browser's own
>   confirmation. Cancel, an unchanged form and a just-saved form leave without a question. The
>   guard is one reusable piece outside any feature folder, built by US-02-07-web for Create
>   Project and reused by US-02-08-web (Edit Project) and the later create and edit page forms.
>   Forms in dialogs are not covered (BRD §14, open before EPIC-04).

#### D-02-24

> - **Decision:** The dialog of D-02-23 reads, en: "Unsaved changes" / "You have changes that are
>   not saved. If you leave this page, they will be lost." / **Stay on Page** / **Discard Changes**;
>   uk: "Незбережені зміни" / "Ви маєте незбережені зміни. Якщо ви залишите цю сторінку, їх буде
>   втрачено." / **Залишитися на сторінці** / **Відхилити зміни**. Stay on Page is `outline`, comes
>   first and gets the initial focus; Discard Changes is the one `default` (primary) action. Escape
>   and a click outside count as Stay on Page. After Stay, focus returns to the control that started
>   the exit when it is still focusable, otherwise to the page title. The guard is silent (no
>   dialog, no browser confirmation) on an exit the application starts itself: the session-ended
>   redirect to Session Expired (D-02-05), the signed-out redirect from another tab, and the
>   navigation after a successful save.

#### D-02-25

>
> - **Status:** DECIDED
> - **Decision:** When the Unsaved Changes dialog is open (an exit is held) and the application
>   itself then leaves the page or resets the form — a save in flight succeeds, is refused with
>   `409 project_archived`, or the `409 stale_write` reload makes the form clean again — the dialog
>   closes and the held exit is dropped: the application's result wins and Discard never runs the

#### D-02-26

>
> - **Status:** DECIDED
> - **Decision:** Accepted gap, no fix in EPIC-02. While an edit form re-reads after

### docs/stories/epic-06/decisions.md

#### D-06-25

> - **Decision:** After a successful `POST /focus/plans/{week}` the Weekly Focus page runs
>   `router.refresh()` in a transition and the server gate renders the confirmed view; the form stays
>   in Saving until the refresh lands. Amends D-06-13 ("without a second read") for this page only:
>   the response DTO is unchanged.

#### D-06-25 — Extended

> - **Extended:** the same holds after a successful `PUT /focus/plans/{week}` (Save Changes). Owner,
>   2026-12-16 ("Re-read, as Confirm (Recommended)"), clarification of US-06-07-web Q2

### docs/adr/ADR-001-web-testing.md

#### Decision 2

> 2. **What must be tested in a `web` story:**
>    - pure functions and Zod schemas (valid and invalid cases, boundaries);
>    - custom hooks via `renderHook`, including TanStack Query hooks with a test `QueryClient`;
>    - components with behavior (validation messages, disabled states, empty/error states),
>      queried by role and accessible name, not by CSS class;
>    - BFF route handlers: request mapping and error mapping, with the NestJS client mocked.

## Existing code

| What | Where | Use |
| --- | --- | --- |
| `LeaveGuardProvider`: one guard and one `UnsavedChangesDialog` for every page (sentinel, `beforeunload`, Back, held exit, focus return via `restoreFocus`) | `apps/web/src/providers/leave-guard-provider/`, mounted in `app/[locale]/layout.tsx` | reuse unchanged (D-02-23…25) |
| `useUnsavedChangesGuard(isDirty, onDiscard, scope)`: arms while dirty, `leave()` when dirty turns false, only `disarm` on unmount | `src/hooks/use-unsaved-changes-guard.ts` | the one call the plan form adds (`'page'` scope) |
| `useLeaveGuard()` → `arm`, `disarm`, `leave`, `dropSentinel`, `remarkSentinel`, `request`, `isArmed` | `src/hooks/use-leave-guard.ts`, `src/providers/leave-guard-context.ts` | `leave()` before an exit the form starts itself (precedent below) |
| `UnsavedChangesDialog` and `unsavedChanges.*` strings (`title`, `description`, `stay`, `discard`, `dialogDescription`) in `en.json` / `uk.json` | `src/components/ui/unsaved-changes-dialog/`, `features/i18n/messages/` | reuse; no new string expected |
| Page exits already guarded: `WeekMarkedLink` → `GuardedLink` (tabs, Previous / Next week, "Go to the current week", the beyond-range link); calendar `useWeekCalendar` (`guard.request`); sidebar, brand link (`GuardedLink`); language toggle (`use-locale-toggle` `request`); Log out (`use-log-out` `request`); browser Back (sentinel); tab close / reload (`attachUnloadConfirm`) | `features/focus/components/week-marked-link`, `week-tabs`, `week-control`, `week-tab-gate/index.tsx`, `features/focus/hooks/use-week-calendar.ts`, `components/layout/`, `features/i18n`, `features/auth` | nothing to add for AC-1 and AC-2 once the form arms |
| Silent application exits: session-ended, session-clear, signed-out listener call `disarm()` | `src/hooks/use-session-ended-redirect.ts`, `use-session-clear-redirect.ts`, `features/auth/hooks/use-signed-out-listener.ts` | unchanged (D-02-24) |
| `usePlanForm`: `rows`, `planChange` (`planChangeOf(edit.current.goals, rows)`: `unchanged` / `order_only` / `substantive`), `isSaving`, outcomes `confirmed` / `plan_exists` / `saved` / `stale` / `goals_refused` / `week_refused` / `failed`, `handleCancel` | `features/focus/hooks/use-plan-form.ts`, `features/focus/utils/plan-change.ts` | where the dirty state is known; create opens with no rows |
| `useWeeklyPlanCreate` (open / cancel / `handleStored` → `router.refresh()`), `useWeeklyPlanEdit` (session, `useStaleEdit`, closes on Activity hide, re-reads after save, refused Goals, conflict) | `features/focus/hooks/` | own the form's open state; Discard must drop it |
| In-page form precedent: `useUnsavedChangesGuard(hasChanges && !isLocked, close, 'dialog')` and `await leave()` before each exit the form starts | `features/goals/hooks/use-update-progress-form.ts`, `features/contributions/hooks/use-contribution-form.ts` | closest model (the plan form stays on its page) |
| Discard resets a page form kept under Activity (`isDiscarded` in the layout-effect cleanup) | `features/goals/hooks/use-create-goal-form.ts` | model for dropping the create draft |
| After a stale save the Edit Goal form keeps the guard armed with the sentinel down (`dropSentinel`, re-`arm` when the re-read leaves it changed) | `features/goals/hooks/use-edit-goal-form.ts` | precedent for Q3 |
| `remarkSentinel()` after a page `router.refresh()` while armed | `components/layout/page-reread-listener/use-page-reread.ts`, `features/goals/hooks/use-progress-reread.ts` | model; the focus re-reads (refused Goals, conflict) do not call it yet (R11) |
| Test helpers: `fakeLeaveGuard`, `guardWrapper`; the focus specs already wrap in `LeaveGuardProvider` | `src/test/fake-leave-guard.tsx`; `plan-form.spec.tsx`, `weekly-plan-create.spec.tsx`, `weekly-plan-edit.spec.tsx` | extend, do not rebuild |

Dependency `US-06-07-web` (spec v5, APPROVED, DONE): no endpoint is consumed by this story; it
names the Edit states this story guards (AC-1 Cancel, AC-2 Saving, AC-5 Conflict) and leaves
FR-050 here ("Out of scope"). No validation vector set is involved.

## Answered by the repository

| # | Question | Answer | Source |
| --- | --- | --- | --- |
| R1 | Which exits ask (AC-1)? | Every one in AC-1 already goes through the guard (Existing code); only the form's arming is missing | FR-050, D-02-23, README Tabs, Week control, pattern 13 |
| R2 | Tab close or reload (AC-2)? | `beforeunload` is attached while armed | FR-050, D-02-23, `leave-listeners.ts` |
| R3 | What counts as changed in Edit? | `planChange !== 'unchanged'`: an order-only change asks too (values differ from the opened ones); a Goal removed and added back unchanged does not | FR-050, US-06-07-web AC-1, AC-3 |
| R4 | What counts as changed in Create? | Any row (an empty-valued row too); back to no rows is unchanged; opening Create alone asks nothing | FR-050, AC-3, README Carry Forward |
| R5 | When is a plan "just saved"? | At the `confirmed` / `saved` outcome (and `plan_exists`, whose draft is dropped), before the D-06-25 re-read lands: `await leave()` there (pops the sentinel; `disarm()` alone would leave it, so the next Back would seem to do nothing), as Edit Goal `leaveFor` and the in-page precedent do; an open dialog closes (D-02-25) | FR-050, D-02-24, D-02-25, D-06-25 |
| R6 | A save in flight? | Still armed until its outcome; a refused or failed save keeps the draft, so the guard stays | FR-050, US-06-07-web AC-6 |
| R7 | Cancel, Reload Current Plan? | Ask nothing; each calls `await leave()` before closing the form, as the in-page precedent does | FR-050, D-02-23 |
| R8 | Dialog copy, buttons, initial focus, Esc / outside click? | The shared dialog: Stay on Page `outline` first with the initial focus, Discard Changes primary, Esc and outside click = Stay | D-02-24, README Dialogs |
| R9 | Discard? | Runs the held exit and drops the draft; under Activity the form must not come back with it (Create keeps `isOpen` today) | WF-10, D-02-23, pattern 10a Forms under Activity |
| R10 | The wizard step (US-06-15-web)? | Arming in the form hook guards the wizard step too, which its AC-3 asks | D-01-09, US-06-15-web AC-3 |
| R11 | Back during a page re-read? | D-02-26 holds. To add: the focus hooks' own `router.refresh()` while armed (refused Goals, conflict re-read) strips the sentinel mark; they must call `remarkSentinel()` after it, as `use-progress-reread` does. No focus hook calls it today | D-02-26, pattern 13 |

## Questions for the human

### Q1 [a11y] — blocking

- **Question:** Story AC-4 says the focus "returns to the form on Stay". D-02-24, README Dialogs
  and the shared guard return it to the control that started the exit (a tab, a week link, the
  sidebar), or to the page title when there is none (browser Back). "Returns it to that form" is
  the README rule for Unsaved Changes over a **dialog** form only. Which applies here?
- **Why it matters:** the AC-4 test and whether the shared guard changes for one page.
- **Recommended:** the shared rule (D-02-24, NFR-005 Dialogs): focus back on the control that
  started the exit, else the page title. The guard stays unchanged; AC-4 is read that way in the spec.

### Q2 [dependencies]

- **Question:** AC-3 covers "an untouched carried draft", but Carry Forward is US-06-09-web
  (READY, not built), whose Notes point back to this story. Where is that case delivered?
- **Why it matters:** the create form has no pre-filled opening today. Testing it here needs a
  new input to the form that no delivered story uses yet.
- **Recommended:** here, the dirty state is measured against the rows the form opened with
  (Create: none; Edit: the opened version). US-06-09-web passes the carried rows as that opening
  and tests the untouched carried draft. No speculative prop now (AGENTS.md §5).

### Q3 [states]

- **Question:** During the conflict state (`409 stale_write`, US-06-07-web AC-5) the draft is
  locked and README Conflict says "the unsaved numbers are lost". Does leaving then ask?
- **Why it matters:** whether the guard disarms on `stale` and re-arms when the re-read finds
  the opened version again (the draft becomes editable).
- **Recommended:** keep asking while the changed draft is shown, as FR-050 says (values differ)
  and as Edit Goal does after a stale save. FR-050 is the higher source. D-02-26 still covers Back
  during the re-read.

## Needs an ADR

None.

## Drift

None. Story AC-4 wording against D-02-24 is Q1.

## Mockups (web)

- `docs/design/mockups/epic-06-weekly-focus/01-plan-draft.html` — state `unsaved` ("16 Unsaved
  Changes": a future-week draft with the dialog; Stay → `future-draft`, Discard → `future`
  Empty; its note: a week switch is a navigation and opens it). Also `future-draft` (the form
  being left).
- `docs/design/mockups/epic-06-weekly-focus/08-plan-confirmed.html` — states `edit-changed`,
  `edit-reordered` (changed Edit forms that would ask), `conflict`.
