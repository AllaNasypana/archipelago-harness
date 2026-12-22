---
artifact_type: context
story: US-06-23-api
layer: api
version: 1
status: APPROVED
updated_at: 2026-12-19T21:16:05Z
produced_by: context-builder
inputs:
  - { path: docs/stories/epic-06/US-06-23-api/story.md, version: 2 }
rules:
  - { path: AGENTS.md, commit: 05553d9f0884 }
  - { path: apps/api/AGENTS.md, commit: 6713c3d23d6b }
  - { path: apps/api/docs/api-patterns.md, commit: d8ff700121af }
  - { path: apps/api/docs/patterns/03-tests.md, commit: 587742a7567f }
  - { path: apps/api/docs/patterns/07-http-errors.md, commit: fd7f0cc00e8e }
  - { path: apps/api/docs/patterns/08-authentication.md, commit: 5cbca0676551 }
  - { path: docs/architecture/module-map.md, commit: 9c02676bb09e }
---

# US-06-23-api — Context

## Story in one line

A read-only change in `goals`: the Goal reads expose the fact US-06-22-api stores
(`goals.archived_with_project`), so Goal Details can say "Restore Project brings this Goal back"
(archived with its Project) or "Restore Project, then Restore Goal" (archived on its own)
(BR-011 D43, GOAL-AC-34, GOAL-AC-35, README → EPIC-03 → Archived parent). No write, no new
refusal, no migration; OpenAPI and `packages/api-client` are regenerated for US-06-23-web.

## Sources

### docs/product/archipelago-business-requirements.md

#### BR-009 (cont., D43)

> - **Rule (cont., D43):** Archiving a Project also archives, in the same operation, every Goal of it that is not archived yet, Active or Completed. Restoring the Project restores exactly the Goals archived together with it; a Goal archived on its own before that stays archived.

#### BR-011

> - **Rule:** A Goal under an archived Project cannot be edited, completed, reopened, restored, progressed or receive Contributions. A Goal archived together with its Project comes back with Restore Project (BR-009, D43). A Goal archived on its own before its Project: Restore Project, then Restore Goal.

#### FR-015 — restore AC

> - Given a Project is restored, then the Goals archived together with it are restored and the Goals archived before it stay archived.

#### FR-020

> - **Acceptance criteria:** Archive Active or Completed Goal with confirmation; Goal stays in its Weekly Focus plans with an Archived warning; Restore blocked while Project archived.
> - Given the Goal is in plans that will need a review after the archiving, then the confirmation names those weeks (D45).
> - Given the affected plans cannot be read, then Archive cannot be confirmed and the user can try again.

#### D43

> - **Decision:** D43 — Archiving a Project archives every Goal of it that is not archived yet, Active or Completed, in one operation; restoring it restores exactly those Goals. Goals of Projects archived before this rule are archived as if together with their Project. Supersedes "archiving does not cascade". Accepted consequence: the Goal is archived for that period in the historical check of BR-014. Affects BR-009, BR-011, BR-014, FR-015, EPIC-02, EPIC-03, EPIC-04.

#### NFR-002

> - **Requirement:** Every read and write is authorized server-side against the user's Workspace; guessing IDs grants nothing; UI visibility is not authorization.

### docs/epics/EPIC-03_Goals_Management.md

#### §2.3 item 9

> 9. Archiving a Project archives its Goals that are not archived yet; restoring the Project restores exactly those Goals, and not Goals that were independently archived before (BRD BR-009, D43).

#### §2.3 item 10

> 10. A Goal archived together with its Project comes back with **Restore Project**. A Goal archived on its own before its Project: **Restore Project → Restore Goal**.

#### §2.4 Project inheritance — archived parent

> - An archived parent Project prevents editing Goal metadata, adding Contributions, updating progress, completing, reopening, archiving or restoring the Goal while the parent remains archived (archiving: owner decision D-03-07, `409 project_archived`). The child's own status is unchanged; its archive flag is set with the Project (§2.3 item 9).

#### GF-08 step 4

> 4. If parent Project is Archived, disable/block Restore Goal and direct user to Restore Project: it also restores a Goal archived together with it; a Goal archived before it is then restored on its own.

#### GOAL-AC-34

> - **GOAL-AC-34:** Restore Goal is prohibited while the parent Project is archived.

#### GOAL-AC-35

> - **GOAL-AC-35:** Restoring Project restores the Goals archived together with it and never the Goals archived independently before.

#### §7 screen 16

> | 16 | Goal Details | `/goals/[id]` | Parent Project archived, restricted operations, Restore Project first; it restores a Goal archived together with it (§2.3). |

### docs/design/README.md

#### EPIC-03 — Archived parent

> - **Archived parent.** Every Goal of an archived Project is archived (BRD D43). Archived together
> with it: the banner "Project archived" names the Project, has the link "Go to the project" and
> says that restoring the project restores the goal too; no actions. Archived before its Project:
> the banner gives the order (Project first, then the Goal), and Restore Goal stays visible but
> disabled. The banner texts of the mockups of EPIC-03, EPIC-04 and EPIC-05 predate this rule.

#### EPIC-04 — Restricted rows

> - **Restricted rows.** A row of a finalized week has a "Finalized" badge under the Goal and no
> actions. A row of an archived Goal or Project has the badge and a **Restore Goal** / **Restore
> Project** button in the row (Project first when both are archived; it also restores a Goal archived
> together with it, BRD D43) that restores at once, with no confirmation; a failure is the error toast.

### docs/adr/ADR-011-workspace-scoping.md

#### Decision — Resolution

> - **Resolution.** The `workspaces` module publishes one application contract that returns the
> caller's Workspace for a `userId` inside the caller's transaction. A use case takes
> `principal.userId` (`@CurrentPrincipal()`, api-patterns §8), resolves the Workspace through that
> contract, and passes `workspaceId` on. No endpoint accepts a Workspace ID from the URL, query or
> body.

#### Decision — single resource by ID

> - **A single resource by ID** is loaded by ID, then checked:
> 1. no row → `404 <resource>_not_found`;
> 2. a row of another Workspace → `403 forbidden`, with no detail about the resource;
> 3. otherwise the use case continues.
> The check is one shared application helper used by every module's use cases, so the order and
> the codes cannot differ between modules. A write uses the same load-then-check inside its
> transaction before it changes anything.

#### Decision — lists

> - **Lists and searches** always filter by `workspace_id`. They never return a row of another
> Workspace and never answer `403`.

### docs/stories/epic-06/decisions.md

#### D-06-28

> - **Decision:** The refusal stays `409 project_archived` for a Goal of an archived Project, whether it
> was archived together with the Project or before it. `409 goal_archived` stays the refusal for an
> archived Goal of an Active Project.

#### D-06-29

> - **Decision:** The owner's rule of 2026-12-17, written as BRD v1.10 D43–D45 (Q44–Q46): archiving a
> Project archives its Goals that are not archived yet and Restore Project brings back exactly
> those; the Current Plan of the current or a future week with an inactive Goal is marked Needs
> Review, except a Goal completed during that week; the existing confirmations of Archive Project,
> Archive Goal and Mark as Completed name the Goals and the weeks. Placement in this backlog:
> US-06-20-api (the Needs Review rule, one function), US-06-21-api (the read of what an action
> affects, on the `focus` side), US-06-22-api (the cascade in the workflow `project-archiving`,
> `risk: high`, with the migration), US-06-23-api (a Goal archived with its Project is told
> apart); US-06-20-web (`focus`), US-06-21-web and US-06-23-web (`goals`), US-06-22-web
> (`projects`); US-06-24-ops corrects the runbook rows P-7, P-9 and those using G-Gamma.
> Partly supersedes, for this epic, D-02-03 ("Restore rebuilds nothing" now restores the Goals
> archived with the Project; plans are still not rebuilt) and the EPIC-03 statement that a Goal's
> own archive flag is unchanged by its Project.

### docs/stories/epic-03/decisions.md

#### D-03-15

> - **Decision:** A Goal in an API response is `{ id, projectId, name (stored form), description:
> string | null, priority: "P1"|"P2"|"P3", status: "active"|"completed", archived: boolean,
> progress: integer 0–100, deadline: "YYYY-MM-DD" | null, version, createdAt }`. `status` and
> `archived` are separate fields (epic §2.1); `name_key` is never returned; the shape carries no
> Project name or Project state, and a read story adds what its screen needs. Create answers
> `201` with it and no `Location` header (D-02-10 precedent).

#### D-03-17

> - **Decision:** The Goal details shape is the D-03-15 shape unchanged (`projectId` kept) plus
> `project: { id, name (stored form), archived: boolean }`, read through the `projects` contract.
> `GET /goals/:id` and every later single-Goal endpoint (Edit, Archive, Restore, Complete,
> Reopen) return it; Create keeps the base D-03-15 shape as delivered by US-03-01-api. Amends
> D-03-15's "a read story adds what its screen needs".

## Existing code

Dependency `US-06-22-api` (spec v3, APPROVED, committed `9c02676`) is read whole by later stages;
what this story consumes from it:

| What | Where | Use |
| --- | --- | --- |
| Column `archived_with_project boolean NOT NULL DEFAULT false` + CHECK `goals_archived_with_project_check` (mark ⇒ `archived_at IS NOT NULL`) | `apps/api/prisma/schema.prisma` `Goal.archivedWithProject`; migration `*_archive_goals_with_project` | the fact to read; no schema change |
| Who sets / clears the mark | `GoalRepository.archiveWithProject` (sets), `restoreWithProject` and own `restore` (clear); own `archive` leaves `false`; backfill sets it for Goals of Projects archived before D43 (D-06-27) | read only; no write in this story |
| Goal row projection | `prisma-goal-repository.ts`: `GoalRow`, `toGoalView`, `goalColumns` (`archived_at IS NOT NULL AS archived`); `findById` and `list` select their own column lists (`archived` at lines ~224, ~245, ~267, ~461) | add the mark beside `archived` where the chosen reads need it |
| Views | `goal-repository.ts`: `GoalView` (D-03-15 base), `GoalDetailsView` (+ `project`), `GoalReadView` (+ `overdue`) | the field lives on the view the chosen reads use |
| Response DTOs | `goal.response.dto.ts`: `GoalResponseDto` (Create), `GoalDetailsResponseDto` (Edit, Archive, Restore, Complete, Reopen, Progress), `GoalReadResponseDto` (`GET /goals/:id`, adds `overdue` — comment "FR-021, D-03-34: only the Goal by ID read carries `overdue`"); `goal-page.response.dto.ts`: `GoalPageResponseDto` items are `GoalDetailsResponseDto` (`GET /goals`) | adding to the details shape also adds to the list and every single-Goal mutation; adding to `GoalReadResponseDto` only reaches `GET /goals/:id` |
| `GetGoal` | `goals/application/get-goal.ts`: `CallerWorkspace.of` → `findById` → `assertWorkspaceResource` (404 `goal_not_found` / 403 `forbidden`, ADR-011) → `ProjectReferences.summaryOf` → `WeekCalendar.today` | AC-3 scoping is already in place; reuse |
| `RestoreGoal` | `restore-goal.ts`: archived Goal → `lockOfChild`; archived Project → `GoalProjectArchivedError` (`409 project_archived`, D-06-28); else `restore` | AC-3 "can then be restored with Restore Goal" is delivered; unchanged |
| Restore Project cascade | `workflows/project-archiving/` (`POST /projects/:id/restore`) | AC-3 setup in e2e; unchanged |
| OpenAPI and client | `pnpm --filter @archipelago/api openapi:generate` (builds, writes `packages/api-client/openapi.json`, regenerates the client); `test/openapi.e2e-spec.ts` | regenerate; check the new property in the schema |
| Existing tests with whole-body `toEqual` on Goal responses | `test/goals-get.e2e-spec.ts` (~l. 96), and `toEqual({` in `goals-archive`, `-complete`, `-create`, `-list`, `-progress`, `-reopen`, `-restore`, `-update` e2e specs | a new property breaks the bodies of the reads that carry it: PLANNING lists them as Changes |
| Test of a state D43 removed | `goals-get.e2e-spec.ts` "answers a Goal under an Archived Project with archived false…" (SQL seed: archived Project, Goal not archived) | US-06-22-api spec Open points: that state no longer arises; PLANNING decides whether the test is re-seeded |
| e2e helpers | `test/support/` (`goal-fixtures.ts` `insertGoal`, Archive/Restore Project via HTTP as in `project-archiving.e2e-spec.ts`) | seed both kinds of archived Goal through the real cascade |
| Web consumer (not changed here) | `apps/web/src/lib/api/get-goal.ts`: `Goal` = `Pick<GoalDetailsResponseDto, …>`, `GoalRead` = `Goal & Pick<GoalReadResponseDto,'overdue'>`; `isGoalBody` checks only the picked keys | a new required property does not break web typecheck or its fixtures; US-06-23-web adds it to the pick |

## Answered by the repository

| # | Question | Answer | Source |
| --- | --- | --- | --- |
| R1 | Where does the fact come from? | `goals.archived_with_project`; no new column, no migration | US-06-22-api spec → Persistence; module map `goals` row |
| R2 | Does a Goal archived before D43 under a Project archived before D43 read as "with its Project"? | Yes: the backfill marks it (D43 "as if together") | D43, D-06-27 |
| R3 | After Restore Project, what does a Goal archived with it read? | Not archived, mark cleared by `restoreWithProject`; the read says neither (AC-2, AC-3) | US-06-22-api AC-2 |
| R4 | After Restore Project, a Goal archived on its own? | Still archived, mark `false` → "on its own"; Restore Goal then succeeds | BR-011, GOAL-AC-35, `restore-goal.ts` |
| R5 | Archived on its own, then its Project archived? | Mark stays `false`: the cascade skips archived Goals | BR-009 D43, US-06-22-api AC-1 |
| R6 | Refusal of Restore Goal under an archived Project? | `409 project_archived` for both kinds; unchanged | D-06-28, GOAL-AC-34 |
| R7 | Workspace scoping of the read | Load-then-check in `GetGoal`; list filters by `workspace_id`; no new error | ADR-011, NFR-002 |
| R8 | Do Contributions rows or the `focus` / `analytics` reads need the field? | No: Restore Project comes first in both cases | README → EPIC-04 → Restricted rows; story Notes |
| R9 | Data change, side effects, logs? | None: a read; NFR-003, ADR-016 and NFR-004 rows do not apply | story ACs |
| R10 | Does a required new property break `apps/web`? | No: web picks keys from the generated DTOs and imports only `*Data` request types of the Goal operations | `apps/web/src/lib/api/get-goal.ts`, `apps/web/src/lib/api/*-goal*.ts` |

## Questions for the human

### Q1 [response] — blocking

- **Question:** What form does the field take?
  (a) a boolean `archivedWithProject` beside `archived`: `true` only for a Goal archived with its
  Project; `false` for one archived on its own and for one not archived (then `archived: false`
  says "neither"); or (b) one nullable value, e.g. `archivedBy: "project" | "goal" | null`,
  `null` when not archived.
- **Why it matters:** AC-2 "a Goal that is not archived says neither"; D-03-15 keeps `status` and
  `archived` as separate fields. Changes the DTO, OpenAPI schema, tests and the web banner logic.
- **Recommended:** (a). It mirrors the stored column and its CHECK (mark ⇒ archived), adds no enum,
  and with `archived` gives exactly three readings: not archived / on its own / with its Project.

### Q2 [response] — blocking

- **Question:** Which reads carry it? (a) the Goal details shape (D-03-17): `GET /goals/:id`, the
  list `GET /goals` items, and the answers of Edit, Archive, Restore, Complete, Reopen and Progress;
  or (b) `GET /goals/:id` only, as `overdue` (D-03-34); Create's base shape (D-03-15) in neither.
- **Why it matters:** story Notes "Goal Details at least"; D-03-17 makes one details shape for the
  read and every single-Goal endpoint. (a) changes every `toEqual` body of those e2e specs and the
  list query; (b) touches `GetGoal` and `findById` only.
- **Recommended:** (a). One details shape stays one shape (D-03-17); the Goal Details page
  re-reads after a Restore, and the Goals List has the fact if a later story needs it; the extra
  cost is test bodies, not logic.

## Needs an ADR

None.

## Drift

None.
