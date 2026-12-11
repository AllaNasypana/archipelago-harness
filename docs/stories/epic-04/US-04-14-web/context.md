---
artifact_type: context
story: US-04-14-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-11T07:46:55Z
produced_by: context-builder
inputs:
  - { path: docs/stories/epic-04/US-04-14-web/story.md, version: 2 }
rules:
  - { path: AGENTS.md, commit: d9920eda5a3f }
  - { path: apps/web/AGENTS.md, commit: 6713c3d23d6b }
  - { path: apps/web/docs/web-patterns.md, commit: 8bf84095236b }
  - { path: docs/architecture/module-map.md, commit: aac2a7419425 }
  - { path: apps/web/docs/patterns/01-react-compiler.md, commit: 876a4643c716 }
  - { path: apps/web/docs/patterns/05-context.md, commit: e493a51aa9c2 }
  - { path: apps/web/docs/patterns/06-suspense.md, commit: 03e7e57b7fca }
  - { path: apps/web/docs/patterns/07-bff-errors.md, commit: aac2a7419425 }
  - { path: apps/web/docs/patterns/08-file-roles.md, commit: ff9a7380b0f6 }
  - { path: apps/web/docs/patterns/09-styles.md, commit: a35ed0ab8180 }
  - { path: apps/web/docs/patterns/09a-interactive-elements.md, commit: cd3b3c5b84dd }
  - { path: apps/web/docs/patterns/10-localization.md, commit: 67143bdcdfef }
  - { path: apps/web/docs/patterns/12-tests.md, commit: 1b09685ddeec }
  - { path: apps/web/docs/patterns/13-browser-navigation.md, commit: 8857df1c5fcb }
---

# US-04-14-web — Context

## Story in one line

On the Contributions List, a row of an open week whose Goal or Project is archived says so with a
badge and offers **Restore Project** (first) or **Restore Goal** in the row; the button calls the
delivered BFF restore route at once, with no confirmation and no success notification, the rows
re-read and get Edit / Delete back; a failure is the error toast; a finalized row stays read-only
whatever is restored.

## Sources

### docs/product/archipelago-business-requirements.md

#### BR-009

> - **Rule:** Active ⇄ Archived; no Delete. Archived Project is read-only; blocks new Goals, new/edited/deleted Contributions and Progress updates for its Goals; does not change Goal status/flags or Weekly Focus; restore is immediate and does not restore archived Goals.

#### BR-011

> - **Rule:** A Goal under an archived Project cannot be edited, completed, reopened, restored, progressed or receive Contributions. If both are archived: Restore Project, then Restore Goal.

#### BR-014 (D24)

> - **Rule (cont., D24):** "Current Goal Active" applies to creating a Contribution. An existing Contribution of a Completed, non-archived Goal in an unfinalized week can still be edited and deleted; an Archived Goal or Project blocks both (BR-011).

#### BR-015

> - **Rule:** No create/edit/delete in a finalized week; cross-week date change requires both weeks unfinalized, else the whole update is rejected atomically. Restoring an entity never unlocks a finalized Contribution.

#### FR-015

> - **Acceptance criteria:** Archive requires confirmation explaining effects; Cancel changes nothing; restore is immediate, without a confirmation or a success notification (FR-049); Goals keep their own states.

#### FR-020

> - **Acceptance criteria:** Archive Active or Completed Goal with confirmation; Goal stays in current Weekly Focus with an Archived warning; Restore blocked while Project archived.

#### FR-049

> - Given an action fails (a form-level, server or unexpected error), then a toast notification states the error; field errors stay under their fields.
> - Given an error notification is shown, then it disappears by itself after 10 seconds; the countdown pauses while the pointer or the keyboard focus is on it, and Close dismisses it earlier.
> - Given an action succeeds, then no notification is shown: the result itself is the confirmation (the page opened after a save, the closed dialog with refreshed data, the changed status).

#### NFR-003 (D30)

> - **Requirement (cont., D30):** Repeating an action after an unclear failure never applies it twice: a repeated save creates no duplicate Contribution, and repeating Archive, Restore, Complete, Reopen or Finalize on an item already in that state succeeds without any further effect. The application never repeats a change on its own; the user sees the current state and decides.

#### NFR-005

> - **Requirement:** WCAG 2.2 AA target; keyboard operation, visible focus, status not conveyed by color alone, accessible charts/tables.

#### NFR-005 — Tables and browsers

> - Tables: a data table is a semantic table with a name, column headers and a row header (the name of the row's item); its links and actions are reached with Tab. Cells are not navigated with arrow keys.
> - Browsers: keyboard operation is verified in the current versions of Chrome, Safari and Firefox.

#### NFR-006

> - **Requirement:** Responsive web. Login, Add Contribution, Dashboard and Reflection fully usable at 320 px width; no screen has horizontal page scroll at 320 px.

#### NFR-007

> - **Requirement:** Light theme only; white/gray surfaces with orange accent; compact Grafana-inspired hierarchy; orange is not an error color.

### docs/epics/EPIC-04_Contributions_Management.md

#### §3 Edit — archived blocks

> - Current Archived Goal or Archived Project blocks editing until the appropriate Restore action.

#### §3 Delete — archived blocks

> - Block if its current Goal or Project is Archived; Restore first.

#### §3 Restoring archived entities

> - If only Goal is Archived: show **Restore Goal**.
> - If Project is Archived: show **Restore Project** first.
> - If both are Archived: Restore Project, then Restore Goal.
> - Restoration never makes a finalized Contribution mutable.

#### §4 item 5

> 5. Once a week is finalized, all its Contributions are read-only: no Edit or Delete.

#### §6 Contributions List — actions

> Show relevant Edit/Delete actions only when eligible.

#### CON-AC-18

> - **CON-AC-18:** Finalized Contributions are read-only and cannot be edited or deleted.

#### CON-AC-26

> - **CON-AC-26:** Current Archived Goal or Project blocks Edit and Delete until restored.

#### CON-AC-27

> - **CON-AC-27:** If both Project and Goal are Archived, Project must be restored first.

#### CON-AC-28

> - **CON-AC-28:** Restoring an entity never unlocks a finalized Contribution.

#### §9 UI states 15, 16

> | 15 | Contribution Row | `/contributions` | Archived Goal / Project Restriction |
> | 16 | Contributions Feedback | `/contributions` | Server Error Notification (no success notification, BRD FR-049) |

#### §9 Approved design refinements

> **Approved design refinements:** numeric Hours/Minutes inputs and strict 24-hour boundary; specific historical-date errors; contextual Restore Goal/Restore Project action (Project first if both archived); Delete confirmation explicitly preserves Progress Events.

#### §10 EPIC-02

> - Restore Project does not change existing Contributions or independently archived Goals.

#### §10 EPIC-03

> - Completed Goal must be Reopened for new Contributions; Archived Goal must be Restored.

#### Mobile release gate

> Responsive web, no native app. Add Contribution (dialog and save) must be fully usable at 320 px width; no screen has horizontal page scroll at 320 px.

#### Localization release gate

> UI text must be externalized/localization-ready from initial implementation.

### docs/stories/epic-02/decisions.md

#### D-02-22

> A success shows no notification: the result is the confirmation (the page opened after Save, the Active state after Restore, a closed dialog with refreshed data).

### docs/stories/epic-04/decisions.md

#### D-04-11

> **Decision:** As in EPIC-03 (D-03-02), one ops story after the last web story runs the keyboard checklist of `docs/runbooks/keyboard-verification.md` on the Contributions screens (list, filters, Add, Edit, Delete dialogs, Goal Details section) in Chrome, Firefox and Safari

### docs/adr/ADR-016-idempotent-mutations.md

#### §4 State transitions — target state

> - A transition whose target state is already reached is a **success**: `200` with the current resource, no change, no `version` increment, no outbox event or other side effect. This holds for Archive, Restore, Complete, Reopen and **Finalize** (EPIC-08 D23, WR-AC-30).

#### §6 Web: no automatic retry

> - Neither the BFF nor a mutation hook repeats a mutation on its own. Queries (`GET`) are not affected.
> - After an ambiguous failure — a timeout, a network error, a `5xx` — the form or dialog stays open with the entered values and shows the error; the queries of the affected resource are invalidated so the user sees the authoritative state; the user repeats the action. The repeat is safe by rules 1–5.

### docs/adr/ADR-019-list-reads.md

#### Decision — TanStack Query list

> The parsed filters go into the query key, a filter change runs in `useTransition`, and a mutation invalidates the list's keys.

### docs/adr/ADR-001-web-testing.md

#### Decision 2 — components

> - components with behavior (validation messages, disabled states, empty/error states), queried by role and accessible name, not by CSS class;

### docs/design/README.md

#### Foundations — Actions

> One primary (`default`) action per page or dialog; other actions are `outline`;

#### Foundations — Badges

> Status: Active `badge-success`, Archived `badge-neutral`. The label carries the meaning, never the color alone.

#### Foundations — Tables

> Links and actions are reached with Tab; cells have no arrow-key navigation and a row is never clickable as a whole.

#### Foundations — Messages

> A toast (top right, just below the header, on every page; D-02-14) reports a failed action only and disappears after 10 seconds (pause on hover and focus, Close stays); a success shows no toast and no mockup draws one (BRD FR-049).

#### Foundations — Mobile

> The design is supported from 320 px (BRD NFR-006, D33): one column below `sm`, no horizontal page scroll at 320 px on any screen.

#### EPIC-03 — Dialogs (Restore at once)

> Reopen and Restore run at once, with no confirmation and no success notification: the changed status is the confirmation (BRD FR-049).

#### EPIC-04 — Restricted rows

> - **Restricted rows.** A row of a finalized week has a "Finalized" badge under the Goal and no actions. A row of an archived Goal or Project has the badge and a **Restore Goal** / **Restore Project** button in the row (Project first when both are archived) that restores at once, with no confirmation; a failure is the error toast.

## Existing code

| What                                                                                                                               | Where (`apps/web/src/`)                                                                             | Use                                                                                                                                                                         |
| ---------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| BFF `POST /api/goals/[id]/restore` (no body, `withSameOrigin`; `200 { id }`, `401`, `409 project_archived`, else `500 unexpected`) | `app/api/goals/[id]/restore/route.ts`, `lib/api/restore-goal.ts`, `lib/api/call-goal-transition.ts` | call as is; no new route handler                                                                                                                                            |
| BFF `POST /api/projects/[id]/restore` (`200 { id }`, `401`, else `500 unexpected`)                                                 | `app/api/projects/[id]/restore/route.ts`, `lib/api/call-project-transition.ts`                      | call as is                                                                                                                                                                  |
| `postGoalTransition`, `postProjectTransition`, `useGoalState`, `useProjectState`                                                   | `features/goals/…`, `features/projects/…` (not exported by their `index.ts`)                        | model only: a request returning outcomes as values, a synchronous lock held until the re-read ends, `visit` counter under Activity, direct `showErrorToast`; not importable |
| List item: `goal { id, name, archived }`, `project { id, name, archived }`, `weekFinalized`, `version`                             | `lib/api/list-contributions.ts` (`ContributionRow`), from US-04-05-api `GET /contributions`         | the archived states the row reads; no api change                                                                                                                            |
| `ContributionTable` (Goal cell = row header, `data-table-tags` line holds the Finalized badge)                                     | `features/contributions/components/contribution-table.tsx`                                          | add the archived badge and Restore button in that line; Actions cell keeps Edit / Delete                                                                                    |
| `isEditableContribution` (`!weekFinalized && !goal.archived && !project.archived`)                                                 | `features/contributions/utils/is-editable-contribution.ts`                                          | already hides Edit / Delete on archived rows (US-04-07/08-web); restriction logic sits next to it                                                                           |
| Query keys `CONTRIBUTIONS_QUERY_KEY` = `['contributions']` (list, total, latest, day-total)                                        | `features/contributions/constants.ts`                                                               | the Delete hook invalidates this prefix; Restore does the same                                                                                                              |
| `GOAL_LIST_QUERY_KEY`, `PROJECTS_QUERY_KEY`                                                                                        | `lib/utils/goal-list-query-key.ts`, `lib/utils/projects-query-key.ts`                               | what Goal and Project restore already invalidate                                                                                                                            |
| `ContributionFilterGate`, `ContributionFormGate` (server reads of Goals / Projects with archived state)                            | `features/contributions/components/`                                                                | re-read only by `router.refresh()` (see Q1)                                                                                                                                 |
| `showErrorToast`, `focusPageTitle`, `useSessionEndedRedirect`, `Button isLoading keepFocus`                                        | `components/ui/error-toast.tsx`, `lib/utils/focus-page-title.ts`, `hooks/`, `components/ui/button`  | reuse                                                                                                                                                                       |
| `errors.unexpected` ("Something went wrong. Please try again." / "Щось пішло не так. Спробуйте ще раз.")                           | `features/i18n/messages/en.json`, `uk.json`                                                         | the failure toast text (mockup state 16)                                                                                                                                    |

Dependency `US-04-05-api` (read whole by later stages): `GET /api/v1/contributions` item fields
`goal.archived`, `project.archived`, `weekFinalized`; no error this story consumes.

## Answered by the repository

| #   | Question                                                              | Answer                                                                                                                                                                                                                                                                                                                                     | Source                                                                             |
| --- | --------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------- |
| R1  | Where do the badge and the button sit?                                | In the Goal cell's tags line (where Finalized is), not in the Actions column; Actions is empty for such a row                                                                                                                                                                                                                              | mockup `contributions.js` `table()`, Restricted rows                               |
| R2  | Badge and button copy                                                 | `badge-neutral` with the lock icon: "Goal archived" / "Ціль в архіві", "Project archived" / "Проєкт в архіві", "Goal and project archived" / "Ціль і проєкт в архіві"; buttons "Restore Goal" / "Відновити ціль", "Restore Project" / "Відновити проєкт" (`outline` `sm`, `archive-restore` icon). AC-1 "the Archived badge" is this badge | mockup 01 (copy where documents are silent, README precedence), Foundations Badges |
| R3  | Both archived?                                                        | "Goal and project archived" badge, Restore Project only; after it the row shows "Goal archived" + Restore Goal                                                                                                                                                                                                                             | §3, BR-011, BR-009, CON-AC-27, mockup                                              |
| R4  | Finalized and archived?                                               | Finalized wins: Finalized badge only, no Restore, no Edit / Delete; a restore elsewhere never changes it                                                                                                                                                                                                                                   | CON-AC-28, BR-015, mockup `restriction()`                                          |
| R5  | Pending state                                                         | The clicked button is `isLoading` + `keepFocus` (spinner, `aria-busy`, label kept); other rows stay usable                                                                                                                                                                                                                                 | pattern 9a Loading, mockup "15 Restoring"                                          |
| R6  | Focus after a successful Restore                                      | The trigger is removed → `focusPageTitle()`                                                                                                                                                                                                                                                                                                | pattern 9a (Archive or Restore removes its trigger)                                |
| R7  | Already restored elsewhere                                            | `200` → treated as success, rows re-read                                                                                                                                                                                                                                                                                                   | ADR-016 §4, NFR-003 D30                                                            |
| R8  | Failure (`5xx`, timeout, network, `403`/`404`)                        | `destructive` error toast `errors.unexpected`, shown with `showErrorToast` directly; nothing retried; rows re-read                                                                                                                                                                                                                         | FR-049, D-02-22, mockup 16, pattern 07 toasts, ADR-016 §6                          |
| R9  | Ended session                                                         | `useSessionEndedRedirect` on `401 session_invalid` / `session_expired`; no toast, no invalidation                                                                                                                                                                                                                                          | pattern 07, `useGoalState`                                                         |
| R10 | How does `contributions` call restore?                                | Its own request file(s) to the two delivered BFF routes; `features/goals` / `features/projects` internals are not importable                                                                                                                                                                                                               | apps/web/AGENTS.md (imports via `index.ts`), pattern 08                            |
| R11 | A Completed Goal that was archived                                    | After Restore Goal the row gets Edit / Delete (Completed does not block edit/delete)                                                                                                                                                                                                                                                       | BR-014 D24                                                                         |
| R12 | Several rows of the same Goal or Project                              | All re-read together from `['contributions']`; each shows its own new state                                                                                                                                                                                                                                                                | ADR-019, R3                                                                        |
| R13 | Restore button while the Edit owner offers no Edit (today unreadable) | Restore does not depend on the api's today; offered whenever the row is restricted by archive in an open week                                                                                                                                                                                                                              | `ContributionDeleteAction` precedent (module map)                                  |
| R14 | Keyboard pass in three browsers                                       | US-04-15-ops (depends on this story); this story keeps a manual check row per stage contract. ADR-021 is Proposed, not binding                                                                                                                                                                                                             | D-04-11, NFR-005                                                                   |

## Questions for the human

### Q1 [bff] — blocking

- **Question:** AC-3 says "the rows refresh". The same page also shows Goal / Project state from
  server reads: the filter options ("(archived)" suffix), the Add dialog's Goal choices and the
  header Add Contribution / no-active-goal block; other pages hold TanStack caches of Goals and
  Projects. What does a Restore re-read, and when does the button stop pending?
- **Why it matters:** without a server re-read a restored Goal stays "(archived)" in the filter and
  missing from Add until reload; without holding the pending state to the end of the re-read the
  stale row briefly offers Restore again. Changes the hook, its tests and the spec's UI states.
- **Recommended:** as `useGoalState`: invalidate `['contributions']`, `GOAL_LIST_QUERY_KEY` and
  `PROJECTS_QUERY_KEY`, then `router.refresh()` in a transition (pattern 13); the button stays
  pending (and one Restore runs at a time, synchronous lock) until both re-reads end; focus and
  any toast act on that edge; an outcome of an earlier visit (Activity) is dropped.

### Q2 [copy] — non-blocking

- **Question:** Restore Goal from a stale row can get `409 project_archived` (the Project was
  archived in another tab). Which toast?
- **Why it matters:** a new key vs `errors.unexpected`; a test case.
- **Recommended:** a `warning`-tone error toast with the Goal Details text ("This goal's project
  was archived, so the goal wasn't restored." / its `uk` twin) under a `contributions` key, then the
  re-read, after which the row offers Restore Project. It is still the error toast of AC-3.

### Q3 [a11y] — non-blocking

- **Question:** Every restricted row has a button named "Restore Goal" / "Restore Project". Should
  the accessible name say which?
- **Why it matters:** NFR-005 tables; a screen-reader list of buttons is ambiguous; Edit / Delete
  already name the entry.
- **Recommended:** the name starts with the visible label (WCAG 2.5.3) and adds the item:
  "Restore Goal “{goal}”" / "Restore Project “{project}”", with `uk` twins.

## Needs an ADR

None.

## Drift

None. The PRD (Goals, Contributions) agrees with BR-009, BR-011 and C10. The module map's
`contributions` row ends with "Restore: later EPIC-04 stories" — this story updates it.

## Mockups (web)

- `docs/design/mockups/epic-04-contributions/01-contributions-list.html` — states
  **15 Archived Goal / Project** (three restricted rows: Goal, Project, both; first row editable),
  **15 Restoring** (pending button), **16 Error notification** (toast `errors.unexpected`),
  **14 Finalized** (finalized row, no actions). Markup and copy in `contributions.js`
  (`restriction()`, `table()`).
- Check at 320 px: badge + button in the Goal cell wrap, no horizontal page scroll (NFR-006).
