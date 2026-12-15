---
artifact_type: epic_context
epic: EPIC-05
version: 3
updated_at: 2026-12-14T14:20:48Z
produced_by: backlog-sync
---

# EPIC-05 — Epic context

First written by the amend of backlog v4, when every earlier story of this epic was `DONE`. It
quotes what binds the stories still to deliver and the cross-cutting BRD rules. Backlog v5 adds
US-05-11-web (the disabled slider: focus under the pointer, the thumb over the fill) and
US-05-12-ops (their re-run); they are bound by FR-026, NFR-005, NFR-006, NFR-007, ADR-001 and the
design README passages below (Update Progress dialog, Conflict, Dialogs, Mobile), already quoted.

Backlog v7 (amend of 2026-12-14) adds US-05-13-api…US-05-20-ops: the Workspace revision and the
re-reads (D-05-18…D-05-20), the read-only Contributions of a Completed Goal (D-05-16) and the row
actions of Goal Details (D-05-17). It adds BR-009…BR-015, FR-022…FR-025, the ADR-008, ADR-011,
ADR-012 and ADR-019 bullets, the design README Tables, Messages, EPIC-04 and EPIC-05 Goal Details
passages, and the EPIC-04 sections those stories touch. **Stale by design:** BR-014 (cont., D24),
EPIC-04 Q-04-2 and the README → EPIC-04 → From Goal Details ("with no row actions") are
superseded by D-05-16 and D-05-17; ADR-011 is amended by D-05-20. The owner edits those files
(owner actions in `decisions.md`); the next sync re-copies the changed passages.

## Sources

### docs/product/archipelago-business-requirements.md

#### BR-016

> - **Rule:** Absolute integer 0–100; may increase or decrease without confirmation; unchanged value cannot be saved; independent of Contributions in both directions.
> - **Source:** S5 §2.1

#### BR-017

> - **Rule:** Exactly one immutable event per successful change with previous %, new %, server timestamp, optional note ≤500. Events cannot be edited, deleted or backdated (no Effective Date); Contributions never create events; corrections append a new event. Event week = week containing its server timestamp.
> - **Source:** S5 §2.2–2.3; Q1/D1

#### BR-018

> - **Rule:** Week = [Monday 00:00, next Monday 00:00) in the week's snapshotted IANA timezone; profile timezone change applies from the next calendar week and never re-buckets history. Week ID = local Monday date.
> - **Rule (cont.):** The profile timezone is auto-detected from the browser at registration (fallback UTC) and editable in Settings.
> - **Rule (cont., D22):** A week's timezone is fixed when the week starts (its Monday 00:00). Until then a future week follows the profile timezone, also when a plan for it is already confirmed; the plan stays attached to the same Monday date. A week without any record has the timezone that was in effect when it started.
> - **Source:** S6 D1, D32; S10 §12; S8 D25; Q2/D2; Q23a/D22

#### BR-009

> - **Rule:** Active ⇄ Archived; no Delete. Archived Project is read-only; blocks new Goals, new/edited/deleted Contributions and Progress updates for its Goals; does not change Goal status/flags or Weekly Focus; restore is immediate and does not restore archived Goals.

#### BR-010

> - **Rule:** Status (Active/Completed) and Archived are independent. **Mark as Completed** only for an Active, non-archived Goal at 100% with confirmation; reaching 100% never completes automatically. Completed locks progress and blocks new Contributions until **Reopen**, which keeps progress and creates no Progress Event. Completed Goals may still have metadata edited.

#### BR-011

> - **Rule:** A Goal under an archived Project cannot be edited, completed, reopened, restored, progressed or receive Contributions. If both are archived: Restore Project, then Restore Goal.

#### BR-012

> - **Rule:** Integer minutes 1–1440 per entry (UI: Hours 0–24 + Minutes 0–59); Note optional ≤500; multiple entries per Goal per day allowed; daily total >24 h shows a non-blocking warning.

#### BR-013

> - **Rule:** Not in the future; defaults to Today in the timezone of the current week (the profile timezone, except after a timezone change, which applies from the next week — BR-018); "not in the future" is judged by the same Today; week membership uses that week's fixed timezone.

#### BR-014

> - **Rule:** Current Goal Active (not Completed, not Archived) and current Project Active; target week unfinalized; for dates on/after Goal creation the Goal must have been Active and not archived during part of that date; for dates before Goal creation the historical check is waived (approved exception).
> - **Rule (cont., D23):** The historical check reads only the Goal's own state. The Project must be Active now; periods in which the Project was archived in the past are not checked and no Project archive history is kept for this rule.
> - **Rule (cont., D24):** "Current Goal Active" applies to creating a Contribution. An existing Contribution of a Completed, non-archived Goal in an unfinalized week can still be edited and deleted; an Archived Goal or Project blocks both (BR-011).

#### BR-015

> - **Rule:** No create/edit/delete in a finalized week; cross-week date change requires both weeks unfinalized, else the whole update is rejected atomically. Restoring an entity never unlocks a finalized Contribution.

#### FR-022

> - **Priority:** Must · **Phase:** EPIC-04
> - **Acceptance criteria:**
>   - Given an eligible Goal, when Goal/Date/Duration are entered in the dialog (from `/contributions` or Goal Details), then it is saved, the dialog closes, and aggregates refresh; no success notification (FR-049).
>   - Given the day total would exceed 24 h, then a warning is shown and saving is still allowed.
>   - Given a finalized week, a future date, or a historically inactive Goal, then specific errors appear ("Week finalized", "Future dates are not allowed", "Goal was not active on this date").
> - **Related rules:** BR-012–BR-015 · **Source:** S4 CF-01–02, CF-06, CON-AC-01–17

#### FR-023

> - **Priority:** Must · **Phase:** EPIC-04
> - **Acceptance criteria:** Columns Date/Goal/Project/Duration/Note/Actions; URL filters `from`,`to`,`projectId`,`goalId`; newest first; finalized rows marked read-only; default range = current week; 25 rows per page.
> - **Source (defaults):** Q16/D15
> - **Source:** S4 §5, CON-AC-33–39

#### FR-024

> - **Priority:** Must · **Phase:** EPIC-04
> - **Acceptance criteria:** Goal locked; Date/Duration/Note editable; cross-week move only if both weeks open, else whole update rejected.
> - **Source:** S4 CF-04, CF-07, CON-AC-19–26

#### FR-025

> - **Priority:** Must · **Phase:** EPIC-04
> - **Acceptance criteria:** Confirmation states that Progress Events are not affected; blocked in finalized weeks or for archived Goal/Project.
> - **Source:** S4 CF-05, CON-AC-29–31

#### BR-032

> - **Rule:** UI available in English (default) and Ukrainian at first MVP launch; Ukrainian may be implemented after core epics but before launch; all strings externalized from the start; user-authored content never auto-translated; localization never changes calculations or stored values.
> - **Source:** S9; S10 §12

#### FR-026

> - **Priority:** Must · **Phase:** EPIC-05
> - **Acceptance criteria:** Dialog with synced slider + integer input (0–100) and optional note; unchanged value cannot be saved; save atomically updates progress and appends one event; stale save rejected with "Reload Current Progress".
> - **Related rules:** BR-016, BR-017 · **Source:** S5 PF-01–06, PRG-AC-01–17, 35–40

#### FR-027

> - **Priority:** Must · **Phase:** EPIC-05
> - **Acceptance criteria:** Section on Goal Details (not a tab/page); newest first; 10 per page with Load More; signed change; per-event Finalized marker.
> - **Source:** S5 §2.2, PF-04, PRG-AC-18–20, 29–33

#### FR-049

> - **Priority:** Must · **Phase:** cross-cutting (from EPIC-02)
> - **Acceptance criteria:**
>   - Given an action fails (a form-level, server or unexpected error), then a toast notification states the error; field errors stay under their fields.
>   - Given an error notification is shown, then it disappears by itself after 10 seconds; the countdown pauses while the pointer or the keyboard focus is on it, and Close dismisses it earlier.
>   - Given an action succeeds, then no notification is shown: the result itself is the confirmation (the page opened after a save, the closed dialog with refreshed data, the changed status).
>   - The inline status of a page is not a notification and is not changed by this rule: banners, Saving… / Saved / Save Failed (FR-042), the "Updated" notice (FR-039).
> - **Related rules:** NFR-005 · **Source:** Q32/D31

#### FR-050

> - **Priority:** Must · **Phase:** cross-cutting (from EPIC-02)
> - **Acceptance criteria:**
>   - Given a create or edit form whose values differ from the ones it opened with, when the user starts to leave the page inside the application (a link, the navigation, the browser Back button, the language toggle, Log out), then an Unsaved Changes dialog offers **Stay on Page** and **Discard Changes**; Stay keeps the edits, Discard leaves and drops them. The dialog has no Save action.
>   - Given the same form, when the user closes or reloads the tab or leaves the application, then the browser's own confirmation is shown.
>   - Given the user presses **Cancel** on the form, then the form is left without a question.
>   - Given the values equal the ones the form opened with, or the form has just been saved, then no question is asked.
>   - Given a create or edit form in a dialog (Add / Edit Contribution, Update Progress) whose values differ from the ones it opened with, when the user closes the dialog by Esc, a click outside it or its close control, or starts to leave the page, then the same Unsaved Changes dialog is shown; the **Cancel** button of the form closes the dialog without a question (D35).
> - **Not covered:** Weekly Focus has the same dialog by FR-030; Reflection answers are autosaved (FR-042).
> - **Source:** Q33/D32; Q36/D35

#### FR-051

> - **Priority:** Must · **Phase:** cross-cutting (from EPIC-03; the Project forms of EPIC-02 are brought in line)
> - **Acceptance criteria:**
>   - Given a create or edit form, on a page or in a dialog, when the user presses Enter in a single-line field or in a group of options, then the focus moves to the next field of the form and the form is not submitted.
>   - Given the last single-line field or group of options of the form with no field after it, when the user presses Enter, then the focus moves to the submit button and the form is not submitted; Enter on the button submits it (D37).
>   - Given a multi-line text field, then Enter adds a new line.
>   - Given any field of the form, when the user presses Ctrl+Enter (Cmd+Enter on macOS) or activates the submit button, then the form is submitted.
>   - Sign in, registration and the password forms are not changed: Enter submits them.
> - **Related rules:** NFR-005 · **Source:** Q37/D36; Q38/D37

#### NFR-002

> - **Requirement:** Every read and write is authorized server-side against the user's Workspace; guessing IDs grants nothing; UI visibility is not authorization.
> - **Source:** S2 PRJ-AC-036; S3 GOAL-AC-39; S11 §7

#### NFR-003

> - **Requirement:** Name uniqueness, progress updates, plan versions, reflection drafts and finalization are safe under concurrent requests; stale writes are rejected, never silently overwritten; finalized history cannot be modified by a race.
> - **Requirement (cont., D30):** Repeating an action after an unclear failure never applies it twice: a repeated save creates no duplicate Contribution, and repeating Archive, Restore, Complete, Reopen or Finalize on an item already in that state succeeds without any further effect. The application never repeats a change on its own; the user sees the current state and decides.
> - **Source:** S2 PRJ-AC-038; S4 CON-AC-41; S5 PRG-AC-36; S6 §4.3; S8 §7.2; Q31/D30

#### NFR-004

> - **Requirement:** Passwords, tokens (including Google codes and ID tokens), session IDs and reflection text never appear in logs or analytics.
> - **Source:** S10 §16; S11 §7

#### NFR-005

> - **Requirement:** WCAG 2.2 AA target; keyboard operation, visible focus, status not conveyed by color alone, accessible charts/tables.
> - **Keyboard operation (D38, D39):**
>   - Forms: the Tab order follows the visual order; Enter follows FR-051.
>   - Menus: arrow-key navigation as in FR-045.
>   - Dialogs: while a dialog is open the focus stays inside it and the page behind it cannot be reached; when it closes, the focus returns to the control that opened it, or to the page title when that control no longer exists.
>   - Tables: a data table is a semantic table with a name, column headers and a row header (the name of the row's item); its links and actions are reached with Tab. Cells are not navigated with arrow keys.
>   - Browsers: keyboard operation is verified in the current versions of Chrome, Safari and Firefox.
> - **Source:** S10 §13; Q39/D38; Q40/D39

#### NFR-006

> - **Requirement:** Responsive web. Login, Add Contribution, Dashboard and Reflection fully usable at 320 px width; no screen has horizontal page scroll at 320 px.
> - **Source:** S10 §13; Q9/D9; Q34/D33

#### NFR-007

> - **Requirement:** Light theme only; white/gray surfaces with orange accent; compact Grafana-inspired hierarchy; orange is not an error color.
> - **Source:** S10 §13; S3 §6.1

### docs/adr/ADR-001-web-testing.md

#### Decision

> 1. **Vitest + Testing Library** for unit, hook and component tests in `apps/web`.
>    - Same runner, versions and conventions as `apps/api`: `*.spec.ts(x)` next to the code,
>      Vitest globals, `pnpm test`.
>    - `jsdom` environment; `@testing-library/react` (`render`, `renderHook`),
>      `@testing-library/user-event`, `@testing-library/jest-dom` matchers.
>    - Config: `apps/web/vitest.config.ts`; setup: `apps/web/src/test/setup.ts`.
> 2. **What must be tested in a `web` story:**
>    - pure functions and Zod schemas (valid and invalid cases, boundaries);
>    - custom hooks via `renderHook`, including TanStack Query hooks with a test `QueryClient`;
>    - components with behavior (validation messages, disabled states, empty/error states),
>      queried by role and accessible name, not by CSS class;
>    - BFF route handlers: request mapping and error mapping, with the NestJS client mocked.
> 3. **Playwright** for a few end-to-end journeys (sign in, add a Contribution, finalize a week).
>    Added by the first story that delivers such a journey, not before.

### docs/adr/ADR-003-react-compiler.md

#### Decision

> 1. Enable `reactCompiler: true` in `apps/web/next.config.ts`.
> 2. Add the dev dependency `babel-plugin-react-compiler`, pinned to an exact version
>    (required by Next.js to run the compiler).
> 3. Code rules (in `apps/web/docs/web-patterns.md` §1):
>    - no manual memoization for render performance;
>    - components and hooks follow the Rules of React (pure render, no mutation, hooks at the top
>      level);
>    - `"use no memo"` only as a temporary opt-out for a proven compiler issue, with a comment.
> 4. The experimental `experimental.turbopackRustReactCompiler` is not enabled; revisit when it is
>    stable.

### docs/adr/ADR-008-api-error-format.md

#### Decision — Status → typical code

> - **Status → typical code:** `400 validation_failed` (with `fieldErrors`), `401` for
>   authentication failures (`invalid_credentials`, `session_invalid`), `403 forbidden`,
>   `404 <resource>_not_found`, `409` for conflicts (`email_already_registered`), `422` for a
>   business rule refusing a valid request, `429 rate_limited`, `500 internal_error`.

### docs/adr/ADR-011-workspace-scoping.md

#### Decision — Resolution

> - **Resolution.** The `workspaces` module publishes one application contract that returns the
>   caller's Workspace for a `userId` inside the caller's transaction. A use case takes
>   `principal.userId` (`@CurrentPrincipal()`, api-patterns §8), resolves the Workspace through that
>   contract, and passes `workspaceId` on. No endpoint accepts a Workspace ID from the URL, query or
>   body.

#### Decision — Ownership column

> - **Ownership column.** Every table that holds Workspace data carries `workspace_id uuid NOT NULL`
>   with a foreign key to `app.workspaces` — child tables too (a Goal, a Contribution, a Progress
>   Event, a plan version, a Reflection), not only the root of an aggregate. A child's
>   `workspace_id` equals its parent's; where both tables belong to one module this is enforced by a
>   composite foreign key `(parent_id, workspace_id)`. Indexes and unique constraints that scope by
>   Workspace start with `workspace_id`.

### docs/adr/ADR-012-optimistic-concurrency.md

#### Decision — Column

> - **Column.** A resource the user edits and that an epic protects against stale writes has
>   `version integer NOT NULL DEFAULT 1`. In MVP: Project, Goal, Contribution (added by the owner
>   on 2026-12-07: Edit Contribution carries `version`; Delete does not), the Weekly Plan of a
>   week, the Reflection draft of a week. A Goal has one `version` for its metadata, status, archive flag and
>   progress.

#### Decision — Refusal

> - **Refusal.** A stale write is `409 stale_write` in the ADR-008 format, with no `fieldErrors`
>   and no copy of the current state. The client reads the resource again and shows the conflict.
>   Where an epic requires the conflict to show the current value (EPIC-05 PRG-AC-37) the web
>   layer satisfies it by that re-read; the save stays blocked until it completes.

#### Decision — Web

> - **Web.** A `409 stale_write` never auto-retries. The hook invalidates the resource's query, the
>   form or dialog shows the conflict state the epic defines, and a new save uses the new `version`.

### docs/adr/ADR-019-list-reads.md

#### Decision — TanStack Query

> - **TanStack Query** — a list that is paged (Load More), or that must change in place after a
>   mutation made on the same page without a navigation (a dialog that adds, edits or deletes a
>   row): Contributions (EPIC-04), Progress History (EPIC-05). The parsed filters go into the
>   query key, a filter change runs in `useTransition`, and a mutation invalidates the list's keys.

#### Decision — One list, one place

> - **One list, one place.** A list is never read in both; a page may hold a gate-read part and a
>   TanStack part when they are different data.

### docs/design/README.md

#### Light theme

> Mockups for the MVP, grouped by epic: PNG boards (EPIC-01 and, until redrawn, EPIC-04…08) and HTML mockups (EPIC-02 onwards). Light theme, white/gray surfaces with an
> orange accent, Grafana-inspired compact layout.

#### Precedence of the HTML mockups

> - **Precedence is unchanged:** BRD → epic → PRD decide behavior. The HTML mockup decides layout,
>   component choice, spacing and copy where those documents are silent. A note marked
>   **PROPOSAL** is not approved until the story's clarification confirms it.
> - When an epic's HTML mockups are approved, its PNG boards are removed. EPIC-01 keeps its PNG
>   mockups and corrections as they are.
> - A design change after approval is made in the mockup first, then in the story.

#### Foundations — Actions

> - **Actions.** One primary (`default`) action per page or dialog; other actions are `outline`;
>   icon actions in a table row are `ghost` `icon` links with an accessible name. The confirm
>   button of an action that removes data is the filled `destructive` variant (white on
>   `--destructive`) with the trash icon (owner, 2026-12-07; first used by Delete Contribution);
>   Archive is not such an action and keeps the primary button.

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
>   submitted by its button or Ctrl/Cmd+Enter (BRD FR-051). Enter is left alone on a button and a
>   link, and while an input method is composing text; Enter on a closed select opens its list and
>   does not submit, in every browser (D-03-37). Sign in, registration and the password forms keep
>   Enter as submit. A choice from a list is the shared `Select`, a listbox on
>   `@radix-ui/react-select` (D-03-46), with the field surface.

#### Foundations — Mobile

> - **Mobile.** The design is supported from 320 px (BRD NFR-006, D33): one column below `sm`, no
>   horizontal page scroll at 320 px on any screen. Every mockup is checked at 320, 360, 640, 1024
>   and 1440 px. A table that does not fit hides columns and shows their values as a muted line
>   under the name; the widths count the sidebar (the content column is 480 px wide at a 768 px
>   viewport).

#### Foundations — Tables

> - **Tables** (BRD NFR-005, D39). A native `table` with a name (`aria-labelledby` the heading of the
>   page or section that shows it, D-03-08), `th scope="col"` headers and the item's name cell as
>   `th scope="row"`. Links and actions are reached with Tab; cells have no arrow-key navigation
>   and a row is never clickable as a whole. `table`, `tr`, `th` and `td` keep their table
>   `display` (a column is hidden with `hidden sm:table-cell`), or Safari drops the table
>   semantics.

#### Foundations — Messages

> - **Messages.** A toast (top right, just below the header, on every page; D-02-14) reports a
>   failed action only and disappears after 10 seconds (pause on hover and focus, Close stays); a
>   success shows no toast and no mockup draws one (BRD FR-049). A failure of a confirmation is
>   shown inside its dialog. A banner reports a lasting state of the page and may carry one link
>   under its text; a state block (icon, title, text, optional action) replaces the content for
>   Empty and load Error, and skeleton rows for Loading.

#### EPIC-04 — reference

> **Reference: the HTML mockups**, index [epic-04-contributions/index.html](mockups/epic-04-contributions/index.html).
> Approved by the owner on 2026-12-07; the earlier PNG boards were removed.

#### EPIC-04 — screen table

> | #            | File                                                                                     | Route                     | States                                                                                                                                                                                                                                                               |
> | ------------ | ---------------------------------------------------------------------------------------- | ------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
> | 01–05, 14–16 | [01-contributions-list.html](mockups/epic-04-contributions/01-contributions-list.html)   | `/contributions`          | Default, Saved outside the list, Filtered, Only To, Range error, Date calendar, Load More (+ loading, error), Empty · this week, Empty · filtered, Empty · no active goal, Loading, Error, Finalized rows, Archived Goal / Project (+ restoring), Error notification |
> | 06, 08, 09   | [06-add-contribution.html](mockups/epic-04-contributions/06-add-contribution.html)       | `/contributions` (dialog) | Default, Date calendar, Filled, Validation, Duration 24 h 01 min, Future date refused, Daily total over 24 h, Earlier week, Week finalized, Goal not active on the date, Goal not available, Saving, Server error, Unsaved changes                                   |
> | 07           | [07-goal-details.html](mockups/epic-04-contributions/07-goal-details.html)               | `/goals/[id]`             | Active with contributions, No contributions, Add Contribution (goal preselected), Completed goal, Archived goal, Project archived                                                                                                                                    |
> | 10–12        | [10-edit-contribution.html](mockups/epic-04-contributions/10-edit-contribution.html)     | `/contributions` (dialog) | Default, Completed goal, Cross-week change, Finalized target week, Goal not active on the date, Changed elsewhere, No longer editable, Saving, Server error, Unsaved changes                                                                                         |
> | 13           | [13-delete-contribution.html](mockups/epic-04-contributions/13-delete-contribution.html) | `/contributions` (dialog) | Confirmation, Deleting, Delete error, Deleted                                                                                                                                                                                                                        |

#### EPIC-04 — List

> - **List.** Columns Date, Goal, Project, Duration, Note, Actions (CON-AC-33), newest first, no
>   sort control. Below `sm` the table has Goal and Actions: the Goal cell is the row header, with
>   "date · duration" above the name and the Project and the Note as muted lines under it; Date
>   and Duration are columns from `sm`, Project from `lg`, Note from `xl`. The Goal name links to
>   Goal Details. Row actions Edit and Delete open dialogs on the page. 25 rows, then **Load
>   more** as in EPIC-03 (ADR-013, D-03-39).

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

#### EPIC-04 — From Goal Details

> - **From Goal Details.** The Contributions section shows the total time and the number of
>   entries, the five newest entries (Date, Duration, Note) with no row actions, and a link to
>   the Contributions List with the Goal and To = today, no From (`?goalId=…&to=<today>`): only
>   To means everything up to that day, so the list shows every Contribution of the Goal and the
>   line under the filters says "Up to Nov 28, 2026". Add Contribution is an `outline` button in the section heading; in its dialog the
>   Goal is text that cannot be changed. A Completed Goal has no Add Contribution and one muted
>   line that says Reopen unlocks it; an archived Goal or Project has none.

#### EPIC-04 — Edit

> - **Edit.** The Goal is text that cannot be changed. A Date in another week shows a status line
>   that names both weeks. An entry that stopped being editable while the dialog was open shows
>   one warning, the fields disabled and Close as the only action. A Contribution has a
>   `version` (owner, 2026-12-07; ADR-012 as amended): after `409 stale_write` the dialog stays
>   open, reloads the saved values and shows the "changed somewhere else" banner of Edit Goal;
>   nothing is retried. An entry deleted in another tab closes the dialog with the error toast.

#### EPIC-04 — Delete

> - **Delete.** The dialog names the entry (duration, date, Goal) and lists the consequences:
>   totals recalculated, Progress and its history unchanged, cannot be undone. The confirm button
>   is a new filled `destructive` button variant with the trash icon — the first action that
>   removes data; Archive dialogs keep the primary button. After the delete the focus moves to the
>   page title.

#### EPIC-04 — Restricted rows

> - **Restricted rows.** A row of a finalized week has a "Finalized" badge under the Goal and no
>   actions. A row of an archived Goal or Project has the badge and a **Restore Goal** / **Restore
>   Project** button in the row (Project first when both are archived) that restores at once, with
>   no confirmation; a failure is the error toast.

#### EPIC-05 — reference

> **Reference: the HTML mockups**, index [epic-05-progress/index.html](mockups/epic-05-progress/index.html).
> Approved by the owner on 2026-12-12; the earlier PNG boards were removed.

#### EPIC-05 — screen table

> | #                          | File                                                                        | Route                  | States                                                                                                                                                                                                                                                |
> | -------------------------- | --------------------------------------------------------------------------- | ---------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
> | 01, 04, 07, 09–13, 15      | [01-goal-details.html](mockups/epic-05-progress/01-goal-details.html)       | `/goals/[id]`          | Active, Progress History, Load More (loading, error, all loaded), Active at 100%, Completed, Archived goal, Project archived, Goal and Project archived, Finalized history, Empty history (+ read-only), After a save, History loading, History error |
> | 02, 03, 05, 06, 08, 14, 16 | [02-update-progress.html](mockups/epic-05-progress/02-update-progress.html) | `/goals/[id]` (dialog) | Default, Changed, Validation (out of range, not a whole number, empty, note over 500), Decrease, Same value, Saving, Server error, Concurrent update conflict, Reloading, Conflict · reloaded, Goal no longer updatable, Unsaved changes              |

#### EPIC-05 — Update Progress dialog

> - **Update Progress dialog.** The form dialog of EPIC-04: the Goal with its Project and the
>   current percentage, New progress as a native range slider (accent color, no new dependency)
>   beside a text field with the numeric keyboard, the Note with a "/ 500" counter, Cancel and
>   Save Progress. The error appears while typing — one message, "Enter a whole number from 0 to
>   100." — and the slider keeps the last valid value. Save Progress is disabled (`aria-disabled`)
>   for an invalid value, the current value and a Note over 500 characters; a muted line says so
>   for the current value. A failed save is shown inside the dialog. No success notification (BRD
>   FR-049); Enter and Unsaved Changes follow Foundations → Forms.

#### EPIC-05 — Conflict

> - **Conflict.** After `409 stale_write` the web reads the Goal again (ADR-012) and the dialog
>   shows a warning with the current percentage and **Reload Current Progress**; the value it
>   opened with is marked Outdated, the slider and the field are disabled and the Note stays
>   editable. After the reload the current and the new value are the server's, the Note is kept
>   and Save Progress waits for another value. A Goal that was completed or archived meanwhile
>   shows one warning, the fields disabled and Close as the only action.

#### EPIC-05 — Goal Details

> - **Goal Details.** The cards are Details, Progress, Progress History, Contributions. Update
>   Progress is an `outline` button in the heading row of the Progress section (full width below
>   360 px), as Add Contribution is in its section; Mark as Completed stays the one primary action.
>   A Completed or archived Goal and a Goal of an archived Project have no Update Progress; the
>   banners and the lock line of EPIC-03 explain why, and Restore Project is reached through the
>   banner's link to the Project.

### docs/epics/EPIC-04_Contributions_Management.md

#### §3 Edit

> - Goal ID is immutable; only Date, Duration, and Note may change.
> - Current Archived Goal or Archived Project blocks editing until the appropriate Restore action.
> - Both the source week and destination week must be unfinalized (including when the edit crosses weeks).
> - Date eligibility must be revalidated on Save using the same pre-creation exception and post-creation historical rules as Create, alongside current Goal/Project status.
> - If a target week is finalized, reject the entire update; the original record stays unchanged.

#### §3 Delete

> - Requires confirmation.
> - Block if the Contribution week is finalized.
> - Block if its current Goal or Project is Archived; Restore first.
> - On success, remove the Contribution and recalculate affected duration aggregates; **Progress Events remain unchanged**.

#### §6 Contributions List

> Columns: **Date | Goal | Project | Duration | Note | Actions**. Show relevant Edit/Delete actions only when eligible. Provide Empty, Loading, and Server Error states, with retry on load error.

#### CON-AC-15

> - **CON-AC-15:** Currently Completed Goal must be Reopened before new historical or current Contributions.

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

#### CON-AC-27

> - **CON-AC-27:** If both Project and Goal are Archived, Project must be restored first.

#### CON-AC-28

> - **CON-AC-28:** Restoring an entity never unlocks a finalized Contribution.

#### CON-AC-29

> - **CON-AC-29:** Delete requires confirmation explaining effects on aggregates and Progress Events.

#### CON-AC-30

> - **CON-AC-30:** Successful Delete updates affected time aggregates.

#### CON-AC-31

> - **CON-AC-31:** Delete does not delete or modify manual Progress Events.

#### CON-AC-32

> - **CON-AC-32:** Edit/Delete server failures preserve dialog context/input and show an error.

#### CON-AC-33

> - **CON-AC-33:** List shows Date, Goal, Project, Duration, Note, Actions.

#### CON-AC-40

> - **CON-AC-40:** Backend validates Workspace access, lifecycle restrictions, dates, duration, and week finalization independently of UI.

#### CON-AC-41

> - **CON-AC-41:** Concurrent finalization and Contribution mutations cannot alter finalized history.

#### Q-04-2

> - **Q-04-2 — Editing a Contribution of a currently Completed Goal.** §3 Edit and Delete block only Archived Goals/Projects and finalized weeks, while Create requires Reopen (CON-AC-15). **Allowed.** An existing Contribution of a Completed, non-archived Goal in an unfinalized week can be edited and deleted; only creating needs Reopen (BRD BR-014, D24).
