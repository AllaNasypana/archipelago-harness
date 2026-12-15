---
artifact_type: context
story: US-05-18-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-14T20:24:10Z
produced_by: context-builder
inputs:
  - { path: docs/stories/epic-05/US-05-18-web/story.md, version: 2 }
rules:
  - { path: AGENTS.md, commit: d9920eda5a3f }
  - { path: apps/web/AGENTS.md, commit: f8554d983c04 }
  - { path: apps/web/docs/web-patterns.md, commit: ebd7a4510479 }
  - { path: docs/architecture/module-map.md, commit: bd15f73fb7fe }
  - { path: apps/web/docs/patterns/01-react-compiler.md, commit: 876a4643c716 }
  - { path: apps/web/docs/patterns/03-url-dialogs.md, commit: 7a400c55fabc }
  - { path: apps/web/docs/patterns/05-context.md, commit: ebd7a4510479 }
  - { path: apps/web/docs/patterns/07-bff-errors.md, commit: d118e075f8d6 }
  - { path: apps/web/docs/patterns/08-file-roles.md, commit: 0f88fa5c3b23 }
  - { path: apps/web/docs/patterns/09-styles.md, commit: bd15f73fb7fe }
  - { path: apps/web/docs/patterns/09a-interactive-elements.md, commit: 0dcdc5a02b73 }
  - { path: apps/web/docs/patterns/10-localization.md, commit: 67143bdcdfef }
  - { path: apps/web/docs/patterns/11-bff-session.md, commit: 949331ff96fb }
  - { path: apps/web/docs/patterns/12-tests.md, commit: 1b09685ddeec }
  - { path: apps/web/docs/patterns/13-browser-navigation.md, commit: d118e075f8d6 }
---

# US-05-18-web — Context

## Story in one line

The five newest entries in Goal Details' Contributions section get the list's Delete action
(D-05-17). Rows that are read-only (a finalized week, an archived Goal or Project, a Completed
Goal) have no Delete action and show the list's restriction (D-05-16, D-05-25). The list's Delete
confirmation is reused as it is. After a delete the section's total, count and rows are read
again, and the focus moves to the page title.

## Sources

### docs/product/archipelago-business-requirements.md

#### BR-009

> - **Rule:** Active ⇄ Archived; no Delete. Archived Project is read-only; blocks new Goals, new/edited/deleted Contributions and Progress updates for its Goals; does not change Goal status/flags or Weekly Focus; restore is immediate and does not restore archived Goals.

#### BR-011

> - **Rule:** A Goal under an archived Project cannot be edited, completed, reopened, restored, progressed or receive Contributions. If both are archived: Restore Project, then Restore Goal.

#### BR-015

> - **Rule:** No create/edit/delete in a finalized week; cross-week date change requires both weeks unfinalized, else the whole update is rejected atomically. Restoring an entity never unlocks a finalized Contribution.

#### FR-025

> - **Acceptance criteria:** Confirmation states that Progress Events are not affected; blocked in finalized weeks or for archived Goal/Project.

#### FR-049 — failure

> - Given an action fails (a form-level, server or unexpected error), then a toast notification states the error; field errors stay under their fields.

#### FR-049 — success

> - Given an action succeeds, then no notification is shown: the result itself is the confirmation (the page opened after a save, the closed dialog with refreshed data, the changed status).

#### NFR-005

> - **Requirement:** WCAG 2.2 AA target; keyboard operation, visible focus, status not conveyed by color alone, accessible charts/tables.

#### NFR-005 — Dialogs, Tables

> - Dialogs: while a dialog is open the focus stays inside it and the page behind it cannot be reached; when it closes, the focus returns to the control that opened it, or to the page title when that control no longer exists.
> - Tables: a data table is a semantic table with a name, column headers and a row header (the name of the row's item); its links and actions are reached with Tab. Cells are not navigated with arrow keys.

#### NFR-006

> - **Requirement:** Responsive web. Login, Add Contribution, Dashboard and Reflection fully usable at 320 px width; no screen has horizontal page scroll at 320 px.

#### NFR-007

> - **Requirement:** Light theme only; white/gray surfaces with orange accent; compact Grafana-inspired hierarchy; orange is not an error color.

### docs/epics/EPIC-04_Contributions_Management.md

#### §3 Delete

> - Requires confirmation.
> - Block if the Contribution week is finalized.
> - Block if its current Goal or Project is Archived; Restore first.
> - On success, remove the Contribution and recalculate affected duration aggregates; **Progress Events remain unchanged**.

#### CF-05

> 4. Close the dialog and refresh the list (no success notification, BRD FR-049), or keep the dialog with the error.

#### CON-AC-18

> - **CON-AC-18:** Finalized Contributions are read-only and cannot be edited or deleted.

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

### docs/epics/EPIC-05_Progress_Tracking.md

#### §3.1 Archived parent Project

> - Archived parent Project: show read-only progress; the banner of EPIC-03 names the Project and links to it, where **Restore Project** is. Goal Details has no Restore Project button of its own (design README → EPIC-05 → Goal Details).

#### §6 correction — Restore Project

> - Restore Project is reached through the banner's link to the Project (as built by EPIC-03), not by a button on Goal Details (owner, 2026-12-12).

### docs/adr/ADR-012-optimistic-concurrency.md

#### Decision — Column

> Contribution (added by the owner
> on 2026-12-07: Edit Contribution carries `version`; Delete does not)

### docs/adr/ADR-019-list-reads.md

#### Decision — TanStack Query

> - **TanStack Query** — a list that is paged (Load More), or that must change in place after a
>   mutation made on the same page without a navigation (a dialog that adds, edits or deletes a
>   row): Contributions (EPIC-04), Progress History (EPIC-05). The parsed filters go into the
>   query key, a filter change runs in `useTransition`, and a mutation invalidates the list's keys.

### docs/design/README.md

#### Foundations — Actions

> - **Actions.** One primary (`default`) action per page or dialog; other actions are `outline`;
>   icon actions in a table row are `ghost` `icon` links with an accessible name. The confirm
>   button of an action that removes data is the filled `destructive` variant (white on
>   `--destructive`) with the trash icon (owner, 2026-12-07; first used by Delete Contribution);
>   Archive is not such an action and keeps the primary button.

#### Foundations — Badges, Goal statuses

> - **Badges, Goal statuses** (EPIC-03): Completed `badge-info` with a check icon, Overdue
>   `badge-warning` with a clock icon.

#### Foundations — Dialogs

> A confirmation opens with the focus on Cancel. On close the focus returns to the
> control that opened the dialog, or to the page title when the action removed that control;

#### Foundations — Tables

> - **Tables** (BRD NFR-005, D39). A native `table` with a name (`aria-labelledby` the heading of the
>   page or section that shows it, D-03-08), `th scope="col"` headers and the item's name cell as
>   `th scope="row"`. Links and actions are reached with Tab; cells have no arrow-key navigation
>   and a row is never clickable as a whole. `table`, `tr`, `th` and `td` keep their table
>   `display` (a column is hidden with `hidden sm:table-cell`), or Safari drops the table
>   semantics.

#### Foundations — Messages

> A failure of a confirmation is
> shown inside its dialog.

#### Foundations — Mobile

> - **Mobile.** The design is supported from 320 px (BRD NFR-006, D33): one column below `sm`, no
>   horizontal page scroll at 320 px on any screen. Every mockup is checked at 320, 360, 640, 1024
>   and 1440 px. A table that does not fit hides columns and shows their values as a muted line
>   under the name; the widths count the sidebar (the content column is 480 px wide at a 768 px
>   viewport).

#### EPIC-04 — screen table, row 07

> | 07 | [07-goal-details.html](mockups/epic-04-contributions/07-goal-details.html) | `/goals/[id]` | Active with contributions, No contributions, Add Contribution (goal preselected), Completed goal, Archived goal, Project archived |

#### EPIC-04 — screen table, row 13

> | 13 | [13-delete-contribution.html](mockups/epic-04-contributions/13-delete-contribution.html) | `/contributions` (dialog) | Confirmation, Deleting, Delete error, Deleted |

#### EPIC-04 — From Goal Details

> - **From Goal Details.** The Contributions section shows the total time and the number of
>   entries, the five newest entries (Date, Duration, Note) with no row actions, and a link to
>   the Contributions List with the Goal and To = today, no From (`?goalId=…&to=<today>`)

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

#### EPIC-05 — Goal Details

> - **Goal Details.** The cards are Details, Progress, Progress History, Contributions. Update
>   Progress is an `outline` button in the heading row of the Progress section (full width below
>   360 px), as Add Contribution is in its section; Mark as Completed stays the one primary action.
>   A Completed or archived Goal and a Goal of an archived Project have no Update Progress; the
>   banners and the lock line of EPIC-03 explain why, and Restore Project is reached through the
>   banner's link to the Project.

### docs/stories/epic-05/decisions.md

#### D-05-16

> - **Decision:** A Contribution whose Goal is Completed can be neither edited nor deleted, on Goal
>   Details and on the Contributions List alike. NestJS enforces it (authoritative); the web shows
>   such rows read-only with a restriction reason, as a finalized week or an archived Goal or
>   Project (EPIC-04 CON-AC-18, CON-AC-26…28). Reopen Goal lifts it; creating a Contribution keeps
>   its own Completed refusal (CON-AC-15).

#### D-05-17

> - **Decision:** The Contributions section of Goal Details (`/goals/[id]`) gets the row actions
>   Edit and Delete for its entries, with the restrictions of the Contributions List: a row of a
>   finalized week, of an archived Goal or Project, or of a Completed Goal (D-05-16) has none. The
>   dialogs are the list's. It amends EPIC-04, which gives Actions to the list only (CON-AC-33),
>   and the design README → EPIC-04 → From Goal Details ("with no row actions").
> - **Owned by US-05-18-web** (Promote at its HUMAN_ACCEPTANCE, unless the owner makes it first):
>   the README → EPIC-04 → From Goal Details line and a line in EPIC-04 for the section's row
>   actions; the mockups are the owner's design update of D-05-21.

#### D-05-19

> - **Decision:** The `router.refresh()` of a re-read is held while the tab has unsaved changes
>   (the leave guard armed), any modal dialog is open (a form or a confirmation), or a mutation or
>   a hook's own re-read is pending; it runs once when all of them have ended. TanStack queries are
>   not held.

#### D-05-21 item 4

> 4. **The design update (feedback story 7) is not a story.** No layer may write `docs/design/`

#### D-05-22

> - **Decision:** No. Only a failed **background** re-read (the return/revision re-read) keeps the
>   data shown; a failed re-read after the tab's own mutation (save, delete, restore) shows the
>   error block as today, since the rows are known to be out of date. A failed background re-read
>   shows no toast (FR-049).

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

> Delete: `400` →
> `404` / `403` → `409 week_finalized` → `409 project_archived` → `409 goal_archived` →
> `409 goal_completed` → the conditional delete.

#### D-05-27

> - **Decision:** `ContributionGoalDto` gets a required `completed: boolean` next to `archived`
>   (not a `status` enum); the regenerated client carries it. Web stories read
>   `goal.completed`.

## Existing code

Dependency `US-05-14-api` (DONE, `spec.md` read whole by later stages): no new endpoint. This
story uses `GET /api/v1/contributions` (`goal.completed`, AC-5), `DELETE /api/v1/contributions/:id`
and its refusals `409 week_finalized | project_archived | goal_archived | goal_completed`, the
`404 contribution_not_found` of a gone row, and `409 stale_write` of the conditional delete. No
shared vectors.

| What                                               | Where                                                                                                                                                                             | Use                                                                                                                                                                                                                                                                                                                                                                                                |
| -------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Section slot (D-04-29)                             | `features/contributions/components/goal-contributions/index.tsx` → `GoalAddContribution` › `Suspense` › `GoalContributionsGate`                                                   | Mount the Delete owner here, around the section, so the dialog outlives its row                                                                                                                                                                                                                                                                                                                    |
| Section view, its states                           | `goal-contributions/goal-contributions-view.tsx` (`'use client'`), `hooks/use-goal-contributions.ts`                                                                              | Renders `GoalContributionTable` when populated. A failed re-read shows the inline Error (D-05-22)                                                                                                                                                                                                                                                                                                  |
| Section table                                      | `goal-contributions/goal-contribution-table.tsx`                                                                                                                                  | Date (row header), Duration, Note (`hidden sm:table-cell`), `aria-labelledby="contributions-title"`. JSDoc says "no row actions". It gets the Actions column                                                                                                                                                                                                                                       |
| BFF latest read                                    | `app/api/contributions/latest/route.ts` → `toLatestContributions` (`utils/to-latest-contributions.ts`, exported in `server.ts`)                                                   | Trims each row to `id, date, durationMinutes, note`. Widen it with `version`, `weekFinalized`, `goal`, `project` from `ContributionRow`                                                                                                                                                                                                                                                            |
| Row type                                           | `ContributionRow` in `lib/api/list-contributions.ts`                                                                                                                              | Already parses `version`, `weekFinalized`, `goal {id,name,archived,completed}`, `project {id,name,archived}`                                                                                                                                                                                                                                                                                       |
| `LatestContribution`, `LatestContributionsOutcome` | `features/contributions/types.ts`                                                                                                                                                 | `Pick<ContributionRow, 'id'\|'date'\|'durationMinutes'\|'note'>`: widen                                                                                                                                                                                                                                                                                                                            |
| Latest query                                       | `utils/latest-contributions-query.ts`: key `[...CONTRIBUTION_LATEST_QUERY_KEY, { goalId, to }]`, data `{ kind: 'items', items }`                                                  | The stale path's row source on Goal Details                                                                                                                                                                                                                                                                                                                                                        |
| Delete owner                                       | `components/delete-contribution/index.tsx` (`DeleteContribution`), `delete-contribution-dialog.tsx`, context `delete-contribution-context.ts`, `hooks/use-delete-contribution.ts` | Reuse. It is mounted only in `app/[locale]/(protected)/contributions/(list)/layout.tsx` today                                                                                                                                                                                                                                                                                                      |
| Delete state                                       | `hooks/use-delete-contribution-state.ts`                                                                                                                                          | `handleStale` reads `contributionListQueryKey(useUrlContributionFilters())` as `InfiniteData<ContributionListPage>` through `toReloadedRow`. On `/goals/[id]` that is the wrong key and the wrong shape, so the row source becomes a parameter (story Notes). `onSettled` invalidates `CONTRIBUTIONS_QUERY_KEY`, and the outcome is judged after that re-read. `closeDeleted` → `focusPageTitle()` |
| Reloaded-row rule                                  | `utils/to-reloaded-row.ts`                                                                                                                                                        | No data → `unchanged`, missing row → `gone`, not editable → `locked`, other version → `fresh`                                                                                                                                                                                                                                                                                                      |
| Outcome map                                        | `utils/to-delete-contribution-outcome.ts`                                                                                                                                         | `contribution_not_found` → deleted (ADR-016 repeat), the archived/finalized codes → `not_deletable`, `goal_completed` → `goal_completed`, `stale_write` → `stale`, session codes → `session_ended`                                                                                                                                                                                                 |
| Row action                                         | `components/contribution-list/contribution-delete-action.tsx`                                                                                                                     | A `ghost` `icon` `Button` with `aria-haspopup="dialog"` and the `contributions.delete.action` name. Returns nothing when `!isEditableContribution(row)`. Takes `ContributionListItem`                                                                                                                                                                                                              |
| Row restriction                                    | `contribution-list/contribution-row-restriction.tsx`, `utils/contribution-restriction.ts`, `utils/is-editable-contribution.ts`                                                    | One badge in the D-05-25 order: `FinalizedBadge`, `GoalStatusBadge status="completed"`, `LockBadge` plus `ContributionRestoreAction`. Restore needs the `RestoreContribution` owner's context and throws without it                                                                                                                                                                                |
| Entry text                                         | `utils/entry-message-values.ts`                                                                                                                                                   | Duration, date and Goal name for the dialog and the action name. It needs `goal.name` on the row                                                                                                                                                                                                                                                                                                   |
| Page title                                         | `components/ui/page-header` (`PAGE_TITLE_ID`), `lib/utils/focus-page-title.ts`                                                                                                    | Goal Details renders `PageHeader` (`features/goals/components/goal-details-gate/goal-details.tsx`)                                                                                                                                                                                                                                                                                                 |
| Refresh hold                                       | `components/ui/dialog-overlay` → `hooks/use-reread-hold.ts`                                                                                                                       | An open `ConfirmDialog` holds the page refresh (D-05-19). Nothing to add                                                                                                                                                                                                                                                                                                                           |
| Strings                                            | `features/i18n/messages/{en,uk}.json` → `contributions.delete.*`, `contributions.list.columns.actions`, `contributions.list.restriction.*`                                        | Present in both locales. A new key only if the human chooses new copy                                                                                                                                                                                                                                                                                                                              |
| Section Completed line                             | `goal-contributions/goal-contribution-locked.tsx`, `utils/goal-add-state.ts`                                                                                                      | The heading's "Reopen unlocks it" line stays as it is                                                                                                                                                                                                                                                                                                                                              |

## Answered by the repository

| #   | Question                                        | Answer                                                                                                                                       | Source                                                          |
| --- | ----------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------- |
| R1  | New api endpoint or BFF route?                  | No. `contributions/latest` widens its rows. Delete goes through the existing `DELETE /api/contributions/[id]`                                | story Notes; US-05-14-api spec                                  |
| R2  | Which dialog, which copy?                       | The list's `DeleteContributionDialog` and its `contributions.delete.*` strings, `en` and `uk`. It names the entry and lists the consequences | D-05-17 "The dialogs are the list's"; README → EPIC-04 → Delete |
| R3  | The Delete button and its accessible name?      | `ContributionDeleteAction`'s `ghost` `icon` with "Delete: {duration}, {date}, {goal}". The column header is `list.columns.actions`           | README → Foundations → Actions; NFR-005 Tables                  |
| R4  | Focus after a delete?                           | The page title (`focusPageTitle`, via `PAGE_TITLE_ID` on Goal Details). On Cancel, the Delete button                                         | README → Foundations → Dialogs, EPIC-04 → Delete                |
| R5  | What refreshes total, count and rows?           | Invalidating `CONTRIBUTIONS_QUERY_KEY` after every call except a session end. It covers `total` and `latest`                                 | `use-delete-contribution-state.ts`; ADR-019                     |
| R6  | Success toast?                                  | None. A failure is the `failed` banner inside the dialog                                                                                     | FR-049; README → Messages; CON-AC-32                            |
| R7  | Is the delete refused for a Completed Goal?     | Yes, `409 goal_completed`. The dialog locks, and `locked.completedText` names Reopen                                                         | D-05-16, D-05-26; `to-delete-contribution-outcome.ts`           |
| R8  | Does a second confirm click send a second call? | No. `isLocked` ref, and a gone row counts as deleted (ADR-016)                                                                               | `use-delete-contribution-state.ts`                              |
| R9  | Edit in the same column?                        | No. US-05-19-web adds Edit. This story's Actions column holds Delete only                                                                    | backlog; D-05-17                                                |
| R10 | A failed re-read after this tab's delete?       | The section's inline Error with Try again, not the old rows                                                                                  | D-05-22; `use-goal-contributions.ts`                            |
| R11 | Does the delete touch Progress?                 | No. Nothing to refresh outside the Contributions queries                                                                                     | CON-AC-31; EPIC-04 §3 Delete                                    |

## Questions for the human

### Q1 [design] — blocking

- **Question:** The owner's design update (D-05-21) has not been made yet. `docs/design/`
  has no commit since the EPIC-05 approval. README → EPIC-04 → From Goal Details still says
  "with no row actions", and neither `epic-04-contributions/07-goal-details.html` nor
  `epic-05-progress/01-goal-details.html` draws an Actions column. Will the owner update the
  mockups first, or waive "mockup first" for this story, as for D-05-13 and D-05-14?
- **Why it matters:** The spec needs a drawn or agreed layout for the new column. At 320 px the
  section table gains a fourth cell and must not scroll sideways (NFR-006, README → Mobile).
- **Recommended:** Waive, and follow the list's conventions: an Actions column last, the cell
  `px-2 py-1.5 sm:px-4` with `data-table-actions`, always visible. Below `sm` the row then shows
  Date (with the Note under it), Duration and Actions. This story's REVIEW Promote list carries the
  README → From Goal Details line and the EPIC-04 line (D-05-17). The owner updates the mockups
  later, outside the workflow.

### Q2 [design] — blocking

- **Question:** AC-2 and D-05-17 ask for "the same restriction as the Contributions List". On the
  list, a row of an archived Goal or Project also has a **Restore Goal** / **Restore Project**
  button (README → Restricted rows, D-05-25). On Goal Details, EPIC-05 §3.1 and the §6 correction
  say there is no Restore Project button, and Restore Goal is already in the page header (EPIC-03).
  What does a read-only row in the section show?
  (a) The badge only, no Restore button.
  (b) The badge and the list's Restore button (Restore Project would then break §3.1).
  (c) Nothing on the row when the reason belongs to the Goal (Completed, Goal or Project
  archived), because the page's banners and lock line already say it, and the Finalized badge
  only for a row of a finalized week.
- **Why it matters:** Restore needs the `RestoreContribution` owner on the page, and EPIC-05 §3.1
  forbids a Restore Project button there. Under (a) and (b), every row repeats the same
  Goal-level badge.
- **Recommended:** (a). It shows the same single badge as the list, in the D-05-25 order, with no
  Restore. The page's own actions and banner own Restore (EPIC-05 §3.1, README → EPIC-05 → Goal
  Details). No new string, no `RestoreContribution` owner.

### Q3 [states]

- **Question:** After `409 stale_write`, the list's dialog looks the row up in the re-read list.
  If the row is missing it closes as deleted (`toReloadedRow` → `gone`). Goal Details reads only
  the five newest entries, so a row that was changed elsewhere (moved to an older date) can be
  missing from them and still exist. What does the dialog show then?
- **Why it matters:** Treating it as `gone` closes the dialog and reports an entry as deleted when
  it still exists (AC-4: "the state the list's Delete dialog shows for it").
- **Recommended:** If the row is missing from the five, treat it as `unchanged`, the list's own
  answer for "no proof of a deletion". The dialog then shows the `failed` banner, and Delete stays
  so the user can try again (Delete carries no `version`, ADR-012). Found among the five, the row
  follows the list: `locked` or `fresh` (stale banner).

### Q4 [acceptance]

- **Question:** AC-4 says "the section keeps its rows" when the delete is refused or stale. D-05-22
  says a failed re-read after the tab's own mutation shows the error block. Is AC-4 about no
  optimistic removal of the row, with D-05-22 still deciding the case of a failed re-read?
- **Why it matters:** It decides whether a test expects the rows or the inline Error after a
  refused delete whose re-read fails.
- **Recommended:** Yes. Nothing is removed before the api answers, and a failed re-read shows the
  inline Error with Try again (D-05-22, R10).

## Needs an ADR

None.

## Drift

- **BRD BR-014 (cont., D24), FR-025, §8 D24; EPIC-04 Q-04-2, §13 item 6.** These still allow edit and
  delete for a Completed Goal, and FR-025 blocks only finalized or archived. D-05-16 (the owner,
  2026-12-14) supersedes them, and US-05-14-api enforces it. The amendment is still pending:
  `docs/product/` and `docs/epics/` have no commit since. The BRD text is not quoted. D-05-16
  binds this story.
- **README → EPIC-04 → From Goal Details and mockup 07: "with no row actions".** D-05-17 supersedes
  them. This story owns the README line and the EPIC-04 line at HUMAN_ACCEPTANCE (Promote).

## Mockups (web)

- `docs/design/mockups/epic-04-contributions/13-delete-contribution.html`: Confirmation,
  Deleting, Delete error, Deleted. The dialog is reused as it is.
- `docs/design/mockups/epic-04-contributions/07-goal-details.html`: Active with contributions,
  Completed goal, Archived goal, Project archived. The section layout, which has no Actions column
  yet (Q1).
- `docs/design/mockups/epic-05-progress/01-goal-details.html`: card order. The Contributions
  section is last.
- `docs/design/mockups/epic-04-contributions/01-contributions-list.html`: Finalized rows,
  Archived Goal / Project. These are the row restriction and the Actions cell to mirror.
