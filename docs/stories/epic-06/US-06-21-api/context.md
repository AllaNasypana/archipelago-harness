---
artifact_type: context
story: US-06-21-api
layer: api
version: 2
status: APPROVED
updated_at: 2026-12-19T08:40:38Z
produced_by: context-builder
inputs:
  - { path: docs/stories/epic-06/US-06-21-api/story.md, version: 2 }
rules:
  - { path: AGENTS.md, commit: d9920eda5a3f }
  - { path: apps/api/AGENTS.md, commit: 6713c3d23d6b }
  - { path: apps/api/docs/api-patterns.md, commit: d8ff700121af }
  - { path: apps/api/docs/patterns/03-tests.md, commit: 587742a7567f }
  - { path: apps/api/docs/patterns/07-http-errors.md, commit: fd7f0cc00e8e }
  - { path: apps/api/docs/patterns/08-authentication.md, commit: 5cbca0676551 }
  - { path: apps/api/docs/patterns/10-lists.md, commit: 441aca804ab4 }
  - { path: docs/architecture/module-map.md, commit: 1b8ff0ecb172 }
---

# US-06-21-api — Context

## Story in one line

Information-only reads in `focus` tell the confirmation dialogs of Archive Project, Archive
Goal and Mark as Completed what the action would do: how many Goals an Archive Project takes with
it, and which current and future weeks' Current Plans would need a review afterwards — the
US-06-20-api rule (`inactiveGoalIdsOf`) applied to the Goals' state after the action, never a
copy of it. No lock, no `version`, nothing written (BRD D45, BR-009/BR-010 cont., FR-015,
FR-019, FR-020, D-06-29). Consumers: US-06-21-web (Goal dialogs), US-06-22-web (Project dialog).

## Sources

### docs/product/archipelago-business-requirements.md

#### Glossary — Needs Review

> | Needs Review | Status of a confirmed plan that is valid but asks for the user's attention: its total Planned Attention is < 100%, or, in the current or a future week, it contains an inactive Goal (BR-019) | Ineligible carried Goal warning, which blocks the first confirmation | S6 D28; C6; Q45/D44 |

#### BR-009 (cont., D43, D45)

> - **Rule (cont., D43):** Archiving a Project also archives, in the same operation, every Goal of it that is not archived yet, Active or Completed. Restoring the Project restores exactly the Goals archived together with it; a Goal archived on its own before that stays archived.
> - **Rule (cont., D45):** The confirmation states how many Goals will be archived with the Project and names the weeks whose plans will need a review (BR-019). Nothing is archived before the user confirms.

#### BR-010

> - **Rule:** Status (Active/Completed) and Archived are independent. **Mark as Completed** only for an Active, non-archived Goal at 100% with confirmation; reaching 100% never completes automatically. Completed locks progress and blocks new Contributions until **Reopen**, which keeps progress and creates no Progress Event. Completed Goals may still have metadata edited.

#### BR-010 (cont., D45)

> - **Rule (cont., D45):** The confirmations of Mark as Completed and of Archive name the weeks whose plans will need a review because of the action (BR-019). Mark as Completed also says, without a warning, when the Goal stays in the plan of the current week as completed. Nothing changes before the user confirms.

#### BR-011

> - **Rule:** A Goal under an archived Project cannot be edited, completed, reopened, restored, progressed or receive Contributions. A Goal archived together with its Project comes back with Restore Project (BR-009, D43). A Goal archived on its own before its Project: Restore Project, then Restore Goal.

#### BR-018

> - **Rule:** Week = [Monday 00:00, next Monday 00:00) in the week's snapshotted IANA timezone; profile timezone change applies from the next calendar week and never re-buckets history. Week ID = local Monday date.

#### BR-019 (cont., D44)

> - **Rule (cont., D44):** The Current Plan of the current or a future week is also marked **Needs Review** while it contains an inactive Goal: one that is archived, belongs to an archived Project, or is Completed. Exception: a Goal completed during the plan's own week does not mark the plan of that week, even if it is archived afterwards; the latest completion counts, in the timezone of that week. The plan names its reason or reasons and highlights the inactive Goals. The mark is derived when the plan is read: no plan version is written or changed, and the mark disappears when the Goal is removed from the plan, restored or reopened. Plans of past weeks and earlier versions in Version History are marked by their total only.

#### BR-019 example

> - **Example:** A Goal of the plans of this week and the next is completed on Wednesday → this week's plan shows it as Completed without Needs Review; the next week's plan is marked Needs Review, also after that week becomes the current one.

#### FR-015 archive

> - Given a Project with Goals that are not archived, when Archive is chosen, then the confirmation states how many Goals will be archived with it and, if any of them is in a plan that will need a review, names those weeks; on confirmation the Project and these Goals are archived together.

#### FR-015 unreadable

> - Given the affected Goals and plans cannot be read, then Archive cannot be confirmed and the user can try again.

#### FR-019

> - Given the Goal is in a plan that will need a review after the completion, then the confirmation names those weeks; given it is in the plan of the current week, then the confirmation says that it stays there as completed (D45).
> - Given the affected plans cannot be read, then the completion cannot be confirmed and the user can try again.

#### FR-020

> - Given the Goal is in plans that will need a review after the archiving, then the confirmation names those weeks (D45).
> - Given the affected plans cannot be read, then Archive cannot be confirmed and the user can try again.

#### NFR-002

> - **Requirement:** Every read and write is authorized server-side against the user's Workspace; guessing IDs grants nothing; UI visibility is not authorization.

#### D43

> - **Decision:** D43 — Archiving a Project archives every Goal of it that is not archived yet, Active or Completed, in one operation; restoring it restores exactly those Goals. Goals of Projects archived before this rule are archived as if together with their Project. Supersedes "archiving does not cascade". Accepted consequence: the Goal is archived for that period in the historical check of BR-014. Affects BR-009, BR-011, BR-014, FR-015, EPIC-02, EPIC-03, EPIC-04.

#### D45

> - **Decision:** D45 — The existing confirmations of Archive Project, Archive Goal and Mark as Completed show the consequences that apply: the number of Goals archived with the Project and the weeks whose plans will need a review. A consequence that does not apply is not shown. When these data cannot be read, the action cannot be confirmed. The list is information: a plan changed elsewhere while the dialog is open does not block the action. Affects BR-009, BR-010, FR-015, FR-019, FR-020, EPIC-02, EPIC-03.

### docs/epics/EPIC-06_Weekly_Focus_Planning.md

#### §2.1 decision 2

> 2. Plans may be created for the current and future weeks only; retrospective creation is forbidden. A future week is at most 4 weeks after the current week (BRD D40).

#### §2.4 decisions 33, 34

> 33. The Current Plan of the current or a future week is marked **Needs Review** while it contains an inactive Goal: archived, of an archived Project, or Completed. A Goal completed during the plan's own week does not mark the plan of that week, even if archived afterwards (BRD BR-019, D44).
> 34. Before a Project or a Goal is archived, or a Goal is completed, the confirmation names the weeks whose plans will need a review (BRD D45).

#### §3 Needs Review

> | Needs Review | Valid plan that asks for attention: its total Planned Attention is below 100%, or it is the Current Plan of the current or a future week and contains an inactive Goal (decision 33). Derived on reading, never stored. |

#### WF-AC-41, WF-AC-42

> - **WF-AC-41:** The Current Plan of the current or a future week that contains an archived Goal, a Goal of an archived Project or a Completed Goal is marked Needs Review with that reason, and the Goal is highlighted; plans of past weeks and earlier versions are not marked for this reason.
> - **WF-AC-42:** A Goal completed during the plan's own week, in the timezone of that week, does not mark the plan of that week, even if it is archived afterwards; a Goal completed before the week began does.

#### §8 EPIC-02

> - Archived Project prevents newly selecting its Goals; existing confirmed plan references remain historically visible. Archiving a Project archives its Goals (BRD D43); the affected plans follow decision 33.

#### §9 Goal completed during the plan's own week

> | Goal completed during the plan's own week | Completed badge only; the plan does not need a review for it. |

### docs/epics/EPIC-02_Projects_Management.md

#### PRJ-AC-023

> - **PRJ-AC-023:** Archive requires a confirmation dialog explaining impact on Goals, Contributions, Progress and Weekly Focus, with the number of Goals archived with the Project and the weeks whose plans will need a review; it cannot be confirmed while these data are unavailable.

### docs/epics/EPIC-03_Goals_Management.md

#### GOAL-AC-23

> - **GOAL-AC-23:** Mark as Completed is available only to an eligible Active Goal at 100% and requires confirmation, which names the weeks whose plans will need a review (BRD BR-019, D45).

#### GOAL-AC-28

> - **GOAL-AC-28:** Archive requires confirmation with explicit Contributions/Progress/Weekly Focus consequences, naming the weeks whose plans will need a review (BRD BR-019, D45).

#### §2.4 Mark as Completed confirmation

> - The confirmation of Mark as Completed names the weeks whose plans will need a review, and says when the Goal stays in the plan of the current week as completed (BRD D45).

### docs/adr/ADR-006-date-time-handling.md

#### Decision — instants, calendar dates

> - **Instants** (a moment: created, expires, next attempt): PostgreSQL `timestamptz`
>   (`@db.Timestamptz(3)` in Prisma), JavaScript `Date` in code, ISO 8601 UTC with milliseconds and
>   `Z` on the wire (`2026-11-12T16:19:01.000Z`). All arithmetic and comparisons are in UTC.
> - **Calendar dates** (a day, e.g. a week's local Monday): PostgreSQL `date`, a `YYYY-MM-DD` string
>   in code and on the wire, never a `Date`. When the day depends on a timezone, the IANA timezone
>   name (e.g. `Europe/Kyiv`) is stored next to it.

#### Decision — now

> - **"Now"** comes from an injectable `Clock` port (`now(): Date`) in `src/common/`; domain and
>   application code never call `new Date()` / `Date.now()` directly, so tests control time. The
>   first story that needs it adds it.
> - **Database "now"**: a column default `now()` is allowed for audit timestamps (`created_at`,

### docs/adr/ADR-008-api-error-format.md

#### Decision — status

> - **Status → typical code:** `400 validation_failed` (with `fieldErrors`), `401` for
>   authentication failures (`invalid_credentials`, `session_invalid`), `403 forbidden`,
>   `404 <resource>_not_found`, `409` for conflicts (`email_already_registered`), `422` for a
>   business rule refusing a valid request, `429 rate_limited`, `500 internal_error`.

### docs/adr/ADR-011-workspace-scoping.md

#### Decision — single resource, references

> - **A single resource by ID** is loaded by ID, then checked:
>   1. no row → `404 <resource>_not_found`;
>   2. a row of another Workspace → `403 forbidden`, with no detail about the resource;
>   3. otherwise the use case continues.
>      The check is one shared application helper used by every module's use cases, so the order and
>      the codes cannot differ between modules. A write uses the same load-then-check inside its
>      transaction before it changes anything.
> - **References in a request** (a `projectId` when creating a Goal, a `goalId` when adding a
>   Contribution) are resolved through the owning module's contract with the caller's `workspaceId`
>   and follow the same `404` / `403` rule.

### docs/adr/ADR-013-pagination.md

#### Decision — unpaged lists

> - **Unpaged lists.** A list whose epic sets no page size uses the same envelope with the default
>   limit of 100, and the web follows `nextCursor` until it is `null`, so the reader gets every
>   row. If a Workspace outgrows this, the list gets a page size in its epic; the API does not
>   change.

### docs/adr/ADR-014-weeks-module.md

#### Decision — web

> The browser and the BFF never compute week boundaries or "today". They send local dates
> (`YYYY-MM-DD`) and receive the week and its status from the API read models.

### docs/adr/ADR-016-idempotent-mutations.md

#### Decision §4 State transitions

> - A transition whose target state is already reached is a **success**: `200` with the current
>   resource, no change, no `version` increment, no outbox event or other side effect. This holds
>   for Archive, Restore, Complete, Reopen and **Finalize** (EPIC-08 D23, WR-AC-30).
> - A transition that is not allowed from the current state (Complete an archived Goal, a mutation
>   in a finalized week) stays a `409` with the resource's own code.

### docs/adr/ADR-017-date-library.md

#### Decision — other modules

> - **Other modules** do no timezone arithmetic. They ask the `weeks` contract (ADR-014). Adding
>   or subtracting a fixed duration from an instant in UTC (a token expiry, a cooldown) is not
>   timezone arithmetic and stays plain `Date` code.

### docs/stories/epic-06/decisions.md

#### D-06-29

> - **Decision:** The owner's rule of 2026-12-17, written as BRD v1.10 D43–D45 (Q44–Q46): archiving a
>   Project archives its Goals that are not archived yet and Restore Project brings back exactly
>   those; the Current Plan of the current or a future week with an inactive Goal is marked Needs
>   Review, except a Goal completed during that week; the existing confirmations of Archive Project,
>   Archive Goal and Mark as Completed name the Goals and the weeks. Placement in this backlog:
>   US-06-20-api (the Needs Review rule, one function), US-06-21-api (the read of what an action
>   affects, on the `focus` side), US-06-22-api (the cascade in the workflow `project-archiving`,
>   `risk: high`, with the migration), US-06-23-api (a Goal archived with its Project is told
>   apart); US-06-20-web (`focus`), US-06-21-web and US-06-23-web (`goals`), US-06-22-web
>   (`projects`); US-06-24-ops corrects the runbook rows P-7, P-9 and those using G-Gamma.
>   Partly supersedes, for this epic, D-02-03 ("Restore rebuilds nothing" now restores the Goals
>   archived with the Project; plans are still not rebuilt) and the EPIC-03 statement that a Goal's
>   own archive flag is unchanged by its Project.

#### D-06-30

> - **Decision:** The exception of BR-019 (D44) for a Goal completed during the plan's own week holds
>   only while that completion stands. A Goal completed in the week, then reopened and afterwards
>   archived (itself or with its Project), is an archived Goal and marks the plan Needs Review. A Goal
>   archived without being reopened keeps the exception.

#### D-06-31

> - **Decision:** The confirmations of Archive Project, Archive Goal and Mark as Completed name every
>   current or future week whose Current Plan has an affected Goal as a cause of Needs Review after the
>   action, also when the Goal already was a cause before it (a Goal completed before the week, then
>   archived). The words "because of the action" (BR-010 cont., D45) do not narrow the list to the
>   newly marked weeks.

#### D-06-15

> - **Decision:** Expected (BR-023) is read by `GET /focus/expected-attention?goalId=<a>&goalId=<b>…`
>   with 1–5 Goal IDs in the plan's order, answering `200 { items: [{ goalId, expectedAttention }] }`
>   in request order, `Cache-Control: no-store`. It counts every selected Goal of the caller's
>   Workspace whatever its state (Completed, archived, of an archived Project), with its current
>   priorities; the read refuses no Goal for its lifecycle. 0 Goals, more than 5, a repeated Goal
>   (compared lower-cased) or a malformed ID answer `400 validation_failed` with the `fieldErrors`
>   codes of the confirm DTO (D-06-10); an unknown or foreign Goal `404 goal_not_found` /
>   `403 forbidden` (ADR-011). This settles the read D-06-07 left to US-06-05-api.

#### D-06-24

> - **Decision:** Contract gap: `GET /focus/planning-state` (US-06-01-api) gives `weekStart`,
>   `weekEnd`, `currentWeekStart` and `lastPlannableWeekStart`, but the week control needs the
>   previous and next Mondays and the calendar needs the Sunday of the last plannable week, and the
>   web computes no week boundary (ADR-014 → Web, ADR-017).

## Existing code

| What                                                                                                                   | Where                                                                                            | Use                                                                                                                                                                                                                                                        |
| ---------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `inactiveGoalIdsOf`, `InactiveGoalFacts`, `needsReviewOf` (US-06-20-api)                                               | `focus/domain/needs-review.ts`                                                                   | **the** rule; call `inactiveGoalIdsOf` with the after-action facts (Archive Goal: `archived: true`; Archive Project: `projectArchived: true` for each Goal it takes; Complete: `completed: true`, `latestCompletedAt` = `Clock.now()`); never re-implement |
| `WeeklyPlanAssembler` private `inactiveGoalIdsOf`                                                                      | `focus/application/weekly-plan-assembler.ts`                                                     | shows how facts are gathered (`summariesOf`, `latestCompletionsOf`, `dayBounds` of `weekStart`/`weekEnd`); private, not reusable as is                                                                                                                     |
| `WeeklyPlanRepository` (`findCurrent`, `findVersions`)                                                                 | `focus/application/weekly-plan-repository.ts`, `infrastructure/prisma-weekly-plan-repository.ts` | no read of "Current versions from Monday W on that contain these Goals": new                                                                                                                                                                               |
| `WeekCalendar.positionOf` (`kind`, `currentWeekStart`, `weekEnd`, `timeZone`), `currentWeek`, `dayBounds`, `weekEndOf` | `weeks/contracts`                                                                                | current Monday, week kind and the week's instants (ADR-014, ADR-017); no week row, no lock. Do **not** call `WeekLock.assertOpen` (creates week rows)                                                                                                      |
| `Clock`                                                                                                                | `common/clock.ts`, already provided in `focus.module.ts`                                         | "now" of a hypothetical completion (ADR-006)                                                                                                                                                                                                               |
| `GoalReferences.refOf`                                                                                                 | `goals/application/goal-references.ts`                                                           | Goal `404 goal_not_found` / `403` with no lock (`assertWorkspaceResource`)                                                                                                                                                                                 |
| `GoalReferences.summariesOf`, `latestCompletionsOf`                                                                    | same                                                                                             | live archived / Completed / Project-archived flags and latest completion of the Goals                                                                                                                                                                      |
| `GoalReferences.idsOfProject`                                                                                          | same                                                                                             | every Goal ID of a Project, any state, `[]` for an unknown or foreign Project — gives no `404`/`403` and no archived filter                                                                                                                                |
| `ProjectReferences.summaryOf` / `lockForNewChild`                                                                      | `projects/application/project-references.ts`                                                     | neither fits a request `projectId`: `summaryOf` treats a missing Project as `500`; `lockForNewChild` gives `404`/`403` but locks `FOR SHARE`. A no-lock `404`/`403` Project read is new (Q4)                                                               |
| `focus` imports only `goals`, `weeks`, `workspaces`, `identity`                                                        | `focus/focus.module.ts`                                                                          | the Project's Goals come `focus` → `goals` → `projects` (module map); `focus` never imports `projects`                                                                                                                                                     |
| `FocusController` reads: `SessionGuard`, `@CurrentPrincipal()`, `@Header('Cache-Control', 'no-store')`                 | `focus/presentation/focus.controller.ts`                                                         | follow for the new reads (pattern 08)                                                                                                                                                                                                                      |
| `GoalsController` `POST /goals/{id}/archive`, `/complete`; `ProjectsController` `POST /projects/{id}/archive`          | `goals/presentation`, `projects/presentation`                                                    | the actions this read describes; unchanged by this story                                                                                                                                                                                                   |
| US-06-20-api spec                                                                                                      | `docs/stories/epic-06/US-06-20-api/spec.md`                                                      | the rule's inputs and test fixtures (clock `2026-03-18`, Monday `2026-03-16`, `UTC`; `insertGoalTransition`)                                                                                                                                               |

## Answered by the repository

| #   | Question                                      | Answer                                                                                                                                                                                     | Source                                                |
| --- | --------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------- |
| R1  | Which weeks can be named?                     | Current and future weeks only (week kind ≠ past); at most the current week and the 4 after it, the only weeks a plan can exist for                                                         | §2.1 decision 2, BR-019 (cont., D44), WF-AC-41        |
| R2  | Which version of a plan counts?               | The Current version of each week's plan; older versions never                                                                                                                              | BR-019 (cont., D44), WF-AC-41                         |
| R3  | Is the current week named after a completion? | No: a completion now lies in the current week, so the rule exempts it; the answer says separately whether the current week's Current Plan contains the Goal                                | BR-019 example, FR-019, BR-010 (cont., D45), WF-AC-42 |
| R4  | Archive of a Goal completed this week?        | Current week not named (exempt also once archived); named if it was reopened since — the facts already say so (`completed: false`)                                                         | BR-019 (cont., D44), D-06-30                          |
| R5  | Which Goals does Archive Project count?       | Every Goal of the Project not archived yet, Active or Completed                                                                                                                            | BR-009 (cont., D43), D43                              |
| R6  | Week boundaries and "now"?                    | From `weeks` (each week's own timezone) and `Clock`; `focus` does no timezone arithmetic                                                                                                   | BR-018, ADR-006, ADR-014, ADR-017                     |
| R7  | Lock, `version`, writes?                      | None: information only; a plan changed while the dialog is open does not block the action; the read creates no week row                                                                    | D45, story AC-4                                       |
| R8  | Paging?                                       | Not paged: at most 5 weeks, bounded by D40. Shape left to SPECIFICATION: ADR-013's unpaged envelope (story Notes) or the `{ items }` aggregate of pattern 10 (precedents D-06-15, D-06-20) | ADR-013, `10-lists.md`, §2.1 decision 2               |
| R9  | Unknown or foreign Project / Goal?            | `404 project_not_found` / `404 goal_not_found`, foreign `403 forbidden`                                                                                                                    | ADR-011, ADR-008, D-06-15 precedent (see Q1)          |
| R10 | Week identity on the wire?                    | Calendar dates `YYYY-MM-DD`; the web computes no Sunday, so a range it shows needs `weekEnd` from the api                                                                                  | ADR-006, ADR-014 → Web, D-06-24                       |
| R11 | Caching?                                      | `Cache-Control: no-store`, as every `focus` read                                                                                                                                           | `focus.controller.ts`, D-06-15                        |
| R12 | Where does it live?                           | `focus` (the read of what an action affects, on the `focus` side)                                                                                                                          | D-06-29                                               |

## Questions for the human

### Q1 [errors] — non-blocking

- **Question:** Confirm that story AC-4 ("refused as not found") is reworded to ADR-011 (Accepted): `404 <resource>_not_found` for an unknown ID, `403 forbidden` for another Workspace's (R9, Drift).
- **Why it matters:** the e2e of AC-4 and the web error mapping (US-06-21-web, US-06-22-web).
- **Recommended:** ADR-011: `404 project_not_found` / `404 goal_not_found`, `403 forbidden` for a foreign ID, as D-06-15 did for the Expected read. Precedence already settles it (root AGENTS.md §9); asked only so the story text matches.

### Q2 [rules] — blocking

- **Question:** Which weeks are named: (a) every current or future week where, **after** the action, a Goal the action changes is a cause (story Notes: "the rule applied to the state after the action"; FR-020 "plans that will need a review after the archiving"); or (b) only weeks where that Goal becomes a cause **because of the action** (BR-010 cont., D45) — e.g. a Goal Completed before the week, already a cause, is not named when it is archived?
- **Why it matters:** the rule is called once (after) or twice (before and after); the ACs and tests of an already-inactive Goal differ.
- **Recommended:** (a): simpler, one call of the shared rule, what the story and FR-015/FR-020 say; the dialog then lists every week that will need a review for that Goal, which stays true. In both, a plan that already needs a review for another reason (unallocated, another Goal) is still named.

### Q3 [rules] — non-blocking

- **Question:** AC-1 and AC-3 start from "an Active Project" / "an Active Goal". What do the reads answer when the action would be refused or change nothing: an archived Project or Goal, a Goal of an archived Project (BR-011), a Completed Goal or one below 100% asked for completion?
- **Why it matters:** refusal codes in the spec and their tests; the dialog is opened only where the action is offered.
- **Recommended:** no lifecycle refusal (as D-06-15): the read answers from the after-action facts; an archived Project counts 0 Goals (Archive changes nothing, ADR-016 §4). The action keeps its own refusals.

### Q4 [dependencies] — non-blocking

- **Question:** The Project read needs a no-lock `404`/`403` for a request `projectId` and its Goals not archived yet. The story names a new read on `goal-references.ts` only; `ProjectReferences` has no such check (Existing code). Add a no-lock checked read to `ProjectReferences`, called by the new `GoalReferences` read?
- **Why it matters:** a second module's contract changes (`projects`), still in the allowed direction `goals` → `projects`; the plan lists it.
- **Recommended:** yes: `ProjectReferences` gains a read that resolves the Project with `assertWorkspaceResource` (no lock) and returns its archived state; `GoalReferences` gains a read of the Project's Goals that are not archived (with their archived / Completed flags). Using `lockForNewChild` would take a lock the read must not take (D45).

### Q5 [response] — non-blocking

- **Question:** Routes and body: one read per action in `focus`, e.g. `GET /focus/impact/project-archive/{projectId}`, `/goal-archive/{goalId}`, `/goal-completion/{goalId}`, answering `200 { goalCount?, weeks: [{ weekStart, weekEnd }], staysInCurrentWeek? }`, weeks ascending?
- **Why it matters:** the OpenAPI client the two web stories call; settled at SPECIFICATION (story Notes).
- **Recommended:** as above: `goalCount` only for the Project, `staysInCurrentWeek` only for completion (true when the current week's Current Plan contains the Goal, FR-019); `weekEnd` because the web computes no week boundary (ADR-014 → Web, D-06-24); `Cache-Control: no-store`.

## Needs an ADR

None.

## Drift

- Story AC-4 "refused as not found" vs ADR-011 (`403` for another Workspace): ADR-011 is Accepted and wins unless the owner decides otherwise (Q1).
- Until US-06-22-api ships, Archive Project does not archive its Goals; the read already describes the D43 behaviour (its consumer, US-06-22-web, depends on US-06-22-api). The rule's result is the same either way: a Goal of an archived Project is a cause (BR-019 cont., D44).
- Module map rows `focus`, `goals` (and `projects` if Q4 = yes) gain the new reads at HUMAN_ACCEPTANCE.
