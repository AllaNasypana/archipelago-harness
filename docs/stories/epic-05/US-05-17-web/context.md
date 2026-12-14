---
artifact_type: context
story: US-05-17-web
layer: web
version: 2
status: APPROVED
updated_at: 2026-12-14T19:53:09Z
produced_by: context-builder
inputs:
  - { path: docs/stories/epic-05/US-05-17-web/story.md, version: 2 }
  - { path: docs/stories/epic-05/epic-context.md, version: 3 }
  - { path: docs/stories/epic-05/decisions.md, version: 18 }
  - { path: docs/stories/epic-05/US-05-14-api/spec.md, version: 2 }
rules:
  - { path: AGENTS.md, commit: d9920eda5a3f }
  - { path: apps/web/AGENTS.md, commit: f8554d983c04 }
  - { path: apps/web/docs/web-patterns.md, commit: ebd7a4510479 }
  - { path: docs/architecture/module-map.md, commit: d118e075f8d6 }
  - { path: apps/web/docs/patterns/01-react-compiler.md, commit: 876a4643c716 }
  - { path: apps/web/docs/patterns/07-bff-errors.md, commit: d118e075f8d6 }
  - { path: apps/web/docs/patterns/08-file-roles.md, commit: 0f88fa5c3b23 }
  - { path: apps/web/docs/patterns/09-styles.md, commit: d4df4cb477be }
  - { path: apps/web/docs/patterns/09a-interactive-elements.md, commit: 0dcdc5a02b73 }
  - { path: apps/web/docs/patterns/10-localization.md, commit: 67143bdcdfef }
  - { path: apps/web/docs/patterns/12-tests.md, commit: 1b09685ddeec }
feedback:
  - {
      at: 2026-12-14T20:05:00Z,
      from: CONTEXT,
      comment: 'STALE_INPUT: decisions.md v18 (D-05-25 decided at CLARIFICATION); story.md v2',
    }
---

# US-05-17-web — Context

## Story in one line

The Contributions List (`/contributions`) shows a row whose Goal is Completed read-only (no Edit,
no Delete, the Completed status badge, no row action; D-05-16, D-05-25), one badge per row in the
D-05-26 order, Edit and Delete dialogs map the new `409 goal_completed` of US-05-14-api to their
existing locked states with a Completed text that names Reopen (story C1), and the row restriction
is written once so US-05-18-web / US-05-19-web reuse it on Goal Details. Reopen lifts it.

## Sources

### docs/stories/epic-05/decisions.md

#### D-05-16

> - **Decision:** A Contribution whose Goal is Completed can be neither edited nor deleted, on Goal
>   Details and on the Contributions List alike. NestJS enforces it (authoritative); the web shows
>   such rows read-only with a restriction reason, as a finalized week or an archived Goal or
>   Project (EPIC-04 CON-AC-18, CON-AC-26…28). Reopen Goal lifts it; creating a Contribution keeps
>   its own Completed refusal (CON-AC-15). It supersedes BRD BR-014 (cont., D24) "An existing
>   Contribution of a Completed, non-archived Goal in an unfinalized week can still be edited and
>   deleted" and EPIC-04 Q-04-2 "Allowed" and §13 item 6.

#### D-05-17 (the later reuse on Goal Details)

> - **Decision:** The Contributions section of Goal Details (`/goals/[id]`) gets the row actions
>   Edit and Delete for its entries, with the restrictions of the Contributions List: a row of a
>   finalized week, of an archived Goal or Project, or of a Completed Goal (D-05-16) has none. The
>   dialogs are the list's.

#### D-05-21 item 4 (the design update)

> 4. **The design update (feedback story 7) is not a story.** No layer may write `docs/design/`
>    (`stage-map.yaml` → `write_paths`; design README: "Stories never write `docs/design/`"), so an
>    ops story would be blocked at IMPLEMENTATION. It is an owner action in an ordinary session,
>    as "Preparing an epic's mockups": the mockups (`epic-04-contributions/01-contributions-list.html`,
>    `07-goal-details.html` and/or `epic-05-progress/01-goal-details.html`) and the README →
>    EPIC-04 corrections (From Goal Details, Restricted rows) for the section's Actions column and
>    the read-only rows of a Completed Goal on both pages — before `/so:start US-05-17-web`. The
>    owner may instead waive "mockup first", as for D-05-13 and D-05-14.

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
>   `409 goal_completed` → `422 goal_not_active_on_date` → `409 stale_write`. Delete: `400` →
>   `404` / `403` → `409 week_finalized` → `409 project_archived` → `409 goal_archived` →
>   `409 goal_completed` → the conditional delete. It amends D-04-30 and D-04-31 for D-05-16.

#### D-05-27

> - **Decision:** `ContributionGoalDto` gets a required `completed: boolean` next to `archived`
>   (not a `status` enum); the regenerated client carries it. Web stories read
>   `goal.completed`.

### docs/product/archipelago-business-requirements.md

#### BR-010

> - **Rule:** Status (Active/Completed) and Archived are independent. **Mark as Completed** only for an Active, non-archived Goal at 100% with confirmation; reaching 100% never completes automatically. Completed locks progress and blocks new Contributions until **Reopen**, which keeps progress and creates no Progress Event. Completed Goals may still have metadata edited.

#### FR-023

> - **Acceptance criteria:** Columns Date/Goal/Project/Duration/Note/Actions; URL filters `from`,`to`,`projectId`,`goalId`; newest first; finalized rows marked read-only; default range = current week; 25 rows per page.

#### FR-024 (superseded in part by D-05-16, see Drift)

> - **Acceptance criteria:** Goal locked; Date/Duration/Note editable; cross-week move only if both weeks open, else whole update rejected.

#### FR-025 (superseded in part by D-05-16, see Drift)

> - **Acceptance criteria:** Confirmation states that Progress Events are not affected; blocked in finalized weeks or for archived Goal/Project.

#### FR-049

> - **Acceptance criteria:**
>   - Given an action fails (a form-level, server or unexpected error), then a toast notification states the error; field errors stay under their fields.
>   - Given an error notification is shown, then it disappears by itself after 10 seconds; the countdown pauses while the pointer or the keyboard focus is on it, and Close dismisses it earlier.
>   - Given an action succeeds, then no notification is shown: the result itself is the confirmation (the page opened after a save, the closed dialog with refreshed data, the changed status).
>   - The inline status of a page is not a notification and is not changed by this rule: banners, Saving… / Saved / Save Failed (FR-042), the "Updated" notice (FR-039).

#### FR-050 (dialog form)

> - Given a create or edit form in a dialog (Add / Edit Contribution, Update Progress) whose values differ from the ones it opened with, when the user closes the dialog by Esc, a click outside it or its close control, or starts to leave the page, then the same Unsaved Changes dialog is shown; the **Cancel** button of the form closes the dialog without a question (D35).

#### NFR-005

> - **Requirement:** WCAG 2.2 AA target; keyboard operation, visible focus, status not conveyed by color alone, accessible charts/tables.

#### NFR-005 Dialogs and Tables

> - Dialogs: while a dialog is open the focus stays inside it and the page behind it cannot be reached; when it closes, the focus returns to the control that opened it, or to the page title when that control no longer exists.
> - Tables: a data table is a semantic table with a name, column headers and a row header (the name of the row's item); its links and actions are reached with Tab. Cells are not navigated with arrow keys.

#### NFR-006

> - **Requirement:** Responsive web. Login, Add Contribution, Dashboard and Reflection fully usable at 320 px width; no screen has horizontal page scroll at 320 px.

#### NFR-007

> - **Requirement:** Light theme only; white/gray surfaces with orange accent; compact Grafana-inspired hierarchy; orange is not an error color.

### docs/epics/EPIC-04_Contributions_Management.md

#### §3 Edit

> - Current Archived Goal or Archived Project blocks editing until the appropriate Restore action.

#### §3 Delete

> - Block if the Contribution week is finalized.
> - Block if its current Goal or Project is Archived; Restore first.

#### §6 Contributions List

> Columns: **Date | Goal | Project | Duration | Note | Actions**. Show relevant Edit/Delete actions only when eligible. Provide Empty, Loading, and Server Error states, with retry on load error.

#### CON-AC-15

> - **CON-AC-15:** Currently Completed Goal must be Reopened before new historical or current Contributions.

#### CON-AC-18

> - **CON-AC-18:** Finalized Contributions are read-only and cannot be edited or deleted.

#### CON-AC-26

> - **CON-AC-26:** Current Archived Goal or Project blocks Edit and Delete until restored.

#### CON-AC-27

> - **CON-AC-27:** If both Project and Goal are Archived, Project must be restored first.

#### CON-AC-28

> - **CON-AC-28:** Restoring an entity never unlocks a finalized Contribution.

#### CON-AC-32

> - **CON-AC-32:** Edit/Delete server failures preserve dialog context/input and show an error.

#### CON-AC-33

> - **CON-AC-33:** List shows Date, Goal, Project, Duration, Note, Actions.

### docs/adr/ADR-008-api-error-format.md

#### Decision — Status → typical code

> - **Status → typical code:** `400 validation_failed` (with `fieldErrors`), `401` for
>   authentication failures (`invalid_credentials`, `session_invalid`), `403 forbidden`,
>   `404 <resource>_not_found`, `409` for conflicts (`email_already_registered`), `422` for a
>   business rule refusing a valid request, `429 rate_limited`, `500 internal_error`.

### docs/adr/ADR-019-list-reads.md

#### Decision — TanStack Query

> - **TanStack Query** — a list that is paged (Load More), or that must change in place after a
>   mutation made on the same page without a navigation (a dialog that adds, edits or deletes a
>   row): Contributions (EPIC-04), Progress History (EPIC-05). The parsed filters go into the
>   query key, a filter change runs in `useTransition`, and a mutation invalidates the list's keys.

### docs/design/README.md

#### Precedence of the HTML mockups

> - **Precedence is unchanged:** BRD → epic → PRD decide behavior. The HTML mockup decides layout,
>   component choice, spacing and copy where those documents are silent. A note marked
>   **PROPOSAL** is not approved until the story's clarification confirms it.

> - A design change after approval is made in the mockup first, then in the story.

#### Foundations — Badges

> - **Badges.** Priority: P1 `badge-accent`, P2 `badge-warning`, P3 `badge-neutral`. Status:
>   Active `badge-success`, Archived `badge-neutral`. The label carries the meaning, never the
>   color alone.

> - **Badges, Goal statuses** (EPIC-03): Completed `badge-info` with a check icon, Overdue
>   `badge-warning` with a clock icon.

#### Foundations — Messages

> - **Messages.** A toast (top right, just below the header, on every page; D-02-14) reports a
>   failed action only and disappears after 10 seconds (pause on hover and focus, Close stays); a
>   success shows no toast and no mockup draws one (BRD FR-049). A failure of a confirmation is
>   shown inside its dialog. A banner reports a lasting state of the page and may carry one link
>   under its text; a state block (icon, title, text, optional action) replaces the content for
>   Empty and load Error, and skeleton rows for Loading.

#### Foundations — Tables

> - **Tables** (BRD NFR-005, D39). A native `table` with a name (`aria-labelledby` the heading of the
>   page or section that shows it, D-03-08), `th scope="col"` headers and the item's name cell as
>   `th scope="row"`. Links and actions are reached with Tab; cells have no arrow-key navigation
>   and a row is never clickable as a whole. `table`, `tr`, `th` and `td` keep their table
>   `display` (a column is hidden with `hidden sm:table-cell`), or Safari drops the table
>   semantics.

#### EPIC-04 — List

> - **List.** Columns Date, Goal, Project, Duration, Note, Actions (CON-AC-33), newest first, no
>   sort control. Below `sm` the table has Goal and Actions: the Goal cell is the row header, with
>   "date · duration" above the name and the Project and the Note as muted lines under it; Date
>   and Duration are columns from `sm`, Project from `lg`, Note from `xl`. The Goal name links to
>   Goal Details. Row actions Edit and Delete open dialogs on the page. 25 rows, then **Load
>   more** as in EPIC-03 (ADR-013, D-03-39).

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

#### Foundations — Mobile

> - **Mobile.** The design is supported from 320 px (BRD NFR-006, D33): one column below `sm`, no
>   horizontal page scroll at 320 px on any screen. Every mockup is checked at 320, 360, 640, 1024
>   and 1440 px. A table that does not fit hides columns and shows their values as a muted line
>   under the name; the widths count the sidebar (the content column is 480 px wide at a 768 px
>   viewport).

### docs/adr/ADR-001-web-testing.md

#### Decision 2 — what a web story tests

> 2. **What must be tested in a `web` story:**
>    - pure functions and Zod schemas (valid and invalid cases, boundaries);
>    - custom hooks via `renderHook`, including TanStack Query hooks with a test `QueryClient`;
>    - components with behavior (validation messages, disabled states, empty/error states),
>      queried by role and accessible name, not by CSS class;
>    - BFF route handlers: request mapping and error mapping, with the NestJS client mocked.

## Existing code

Dependency `US-05-14-api` (DONE, `spec.md` read whole by later stages): `PATCH` and `DELETE
/api/v1/contributions/:id` answer `409 goal_completed` (no `fieldErrors`) in the D-05-26 order;
`GET /api/v1/contributions` items carry `goal: { id, name, archived, completed }`; the generated
`ContributionGoalDto.completed` is required. No shared vectors (not a validation rule).

| What                                                                 | Where (`apps/web/src/`)                                                                                                                                                      | Use / gap                                                                                                                                                                           |
| -------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `ContributionRow`, `toRow`                                           | `lib/api/list-contributions.ts`                                                                                                                                              | maps `goal` field by field: drops `completed` today; add it (type + guard)                                                                                                          |
| `updateContribution` `expected`                                      | `lib/api/update-contribution.ts`                                                                                                                                             | lacks `[409, 'goal_completed']`; `apiFailure` (`lib/api/errors.ts`) turns an unlisted code into `unexpectedFailure` (toast, not the lock)                                           |
| `deleteContribution` `expected`                                      | `lib/api/delete-contribution.ts`                                                                                                                                             | same gap                                                                                                                                                                            |
| BFF `PATCH` / `DELETE /api/contributions/[id]`                       | `app/api/contributions/[id]/route.ts`                                                                                                                                        | pass the adapter's failure through; no change expected beyond tests                                                                                                                 |
| `toUpdateContributionOutcome` `CODE_OUTCOMES`                        | `features/contributions/utils/to-update-contribution-outcome.ts`                                                                                                             | `goal_archived` / `project_archived` → `not_editable`; add `goal_completed`                                                                                                         |
| `toDeleteContributionOutcome` `CODE_OUTCOMES`                        | `features/contributions/utils/to-delete-contribution-outcome.ts`                                                                                                             | `week_finalized` / archived → `not_deletable` (notice `locked`); add `goal_completed`                                                                                               |
| `GOAL_REFUSAL_CODES`                                                 | `features/contributions/constants.ts`                                                                                                                                        | already has `goal_completed`; used by Create only (`to-create-contribution-outcome.ts`, `is-goal-refusal.ts`)                                                                       |
| `isEditableContribution`                                             | `features/contributions/utils/is-editable-contribution.ts`                                                                                                                   | reads `weekFinalized`, `archived` only; used by the row Edit/Delete actions and `toReloadedRow` (Edit lock after a re-read)                                                         |
| `contributionRestriction`, `ContributionRestriction` type            | `utils/contribution-restriction.ts`, `types.ts`                                                                                                                              | one kind per row, finalized > both-archived > project > goal; no Completed kind                                                                                                     |
| `ContributionRowRestriction`                                         | `components/contribution-list/contribution-row-restriction.tsx`                                                                                                              | one badge (`FinalizedBadge` or `LockBadge`) + Restore unless finalized; rendered by `contribution-table.tsx`                                                                        |
| `LockBadge`, `FinalizedBadge`                                        | `components/ui/lock-badge`, `components/ui/finalized-badge`                                                                                                                  | neutral badge with lock icon                                                                                                                                                        |
| `GoalStatusBadge` (Completed `badge-info`, check icon)               | `features/goals/components/goal-status-badge`                                                                                                                                | the D-05-25 badge; other feature: import only through `features/goals/index.ts`, or move it to `components/ui` (AGENTS web rules)                                                   |
| Edit locked state (`isLocked`, Close only, focus on Close)           | `hooks/use-edit-contribution-form.ts`, `use-edit-contribution-reload.ts`, `edit-contribution-form.tsx`                                                                       | reached by `not_editable`; reuse, no new state                                                                                                                                      |
| Delete locked notice (`DeleteNotice 'locked'`, Banner, focus Cancel) | `hooks/use-delete-contribution-state.ts`, `delete-contribution-dialog.tsx`                                                                                                   | reached by `not_deletable`; list re-read after every call (row stays)                                                                                                               |
| Strings                                                              | `features/i18n/messages/en.json`, `uk.json`; string specs `contribution-edit-strings.spec.ts`, `contribution-delete-strings.spec.ts`, `contribution-restore-strings.spec.ts` | `contributions.edit.locked.text` / `delete.locked.text`: "Its week was finalized, or its goal or project was archived." — no Completed; `list.restriction.*` has no Completed badge |

## Answered by the repository

| #   | Question                                                       | Answer                                                                                                                                                                                                                                                      | Source                                                 |
| --- | -------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------ |
| R1  | Does the list know a row's Goal is Completed?                  | Yes: `goal.completed` from `GET /api/v1/contributions`; the web adapter must stop dropping it                                                                                                                                                               | D-05-27; US-05-14-api AC-5; `list-contributions.ts`    |
| R2  | Which code does a refused Edit/Delete carry?                   | `409 goal_completed`, no `fieldErrors`, after `week_finalized`, `project_archived`, `goal_archived`                                                                                                                                                         | D-05-26; US-05-14-api Design → Errors                  |
| R3  | Which dialog state shows it?                                   | The existing ones: Edit `not_editable` (one warning, fields disabled, Close only); Delete notice `locked` (Banner in the dialog)                                                                                                                            | README → EPIC-04 → Edit, Messages; existing hooks      |
| R4  | Is a toast shown?                                              | No: a confirmation's failure is inside its dialog; a lock is a warning in the dialog, not a toast                                                                                                                                                           | FR-049; README → Messages                              |
| R5  | Does the Edit lock after a stale re-read also catch Completed? | Yes, once `isEditableContribution` reads `goal.completed`: `toReloadedRow` uses it for the stale Edit re-read and for the Delete outcome judged after the list re-read, and the row actions use it; one change covers all, and Goal Details reuses it later | `to-reloaded-row.ts`                                   |
| R6  | Does Reopen give Edit/Delete back?                             | Yes: the list re-reads (ADR-019, D-05-18 re-read on return/revision) and the row is computed from `completed: false`                                                                                                                                        | D-05-16; ADR-019; `contribution-table.tsx`             |
| R7  | Does Create change?                                            | No: `goal_completed` on Create stays a `goalId` field error (CON-AC-15)                                                                                                                                                                                     | `to-create-contribution-outcome.ts`; US-05-14-api AC-4 |
| R8  | Where is the restriction written once for US-05-18/19-web?     | `features/contributions/utils` (`isEditableContribution`, `contributionRestriction`) and the row component, inside the same feature that owns the Goal Details section                                                                                      | module map → `contributions`; story Notes              |
| R9  | New BFF route or new api call?                                 | None: only the two adapters' `expected` lists and the list mapping                                                                                                                                                                                          | US-05-14-api spec                                      |

## Questions for the human

None open: answered at CLARIFICATION (APPROVED).

| #   | Topic                       | Answer                                                                                      | Where                 |
| --- | --------------------------- | ------------------------------------------------------------------------------------------- | --------------------- |
| Q1  | Completed row reason/action | Goal status badge Completed, no row action                                                  | D-05-25; story AC-1   |
| Q2  | Several reasons             | One badge: Finalized > Project archived (or both) > Goal archived > Completed; Restore kept | D-05-25; story AC-4   |
| Q3  | Locked dialog copy          | `goal_completed` → a Completed text that names Reopen; other refusals keep today's text     | story AC-2, AC-3 (C1) |
| Q4  | Mockup first                | Waived; the owner updates `docs/design/` later (D-05-21 item 4)                             | story UI line (C2)    |

## Needs an ADR

None.

## Drift

- **BRD BR-014 (cont., D24)** and **§8.6 Q25/D24** ("Edit and delete stay allowed"), **FR-024**,
  **FR-025** ("blocked … for archived Goal/Project" only) vs **D-05-16** (owner, 2026-12-14):
  D-05-16 wins by the owner's explicit decision, as at US-05-14-api (its `review.md` → Promote
  P3, not yet applied). The D24 line is not quoted. EPIC-04 §3 Edit/Delete, CON-AC-26, Q-04-2
  and §13 item 6 likewise.
- **Mockups not updated** (D-05-21 item 4, promised before `/so:start US-05-17-web`): no commit
  to `docs/design/` since `4ef9768`. `01-contributions-list.html` note "A Contribution of a
  Completed Goal keeps Edit and Delete (BRD BR-014, D24)", `contributions.js` row c04 and the
  `10-edit-contribution.html` state "Completed goal" (edited like any other) are superseded by
  D-05-16; mockup first is waived (story C2).
- README → EPIC-04 → From Goal Details "with no row actions" is superseded by D-05-17 (US-05-18-web,
  not this story).

## Feedback addressed

- STALE_INPUT (decisions.md v17 → v18): the D-05-25 quote is now its Decision (was the OPEN
  Question); Story in one line, the `GoalStatusBadge` row, Questions (Q1–Q4 answered: D-05-25,
  story C1, C2), Drift and Mockups follow it. story.md v2 was already the version read. Rule pins
  unchanged.

## Mockups (web)

`docs/design/mockups/epic-04-contributions/`:

- `01-contributions-list.html` — states **14 Finalized rows** and **15 Archived Goal / Project**
  (+ Restoring): the model for the Completed row's badge line (the badge itself: D-05-25); its
  "keeps Edit and Delete" note is superseded (Drift).
- `10-edit-contribution.html` — state **No longer editable** (one warning, Save gone, Close only):
  the Completed refusal's state. State **Completed goal** is superseded.
- `13-delete-contribution.html` — state **Delete error** (failure inside the dialog); the locked
  notice is the existing Banner of `delete-contribution-dialog.tsx`.
