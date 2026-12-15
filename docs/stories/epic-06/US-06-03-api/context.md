---
artifact_type: context
story: US-06-03-api
layer: api
version: 1
status: APPROVED
updated_at: 2026-12-15T17:12:10Z
produced_by: context-builder
inputs:
  - { path: docs/stories/epic-06/US-06-03-api/story.md, version: 2 }
rules:
  - { path: AGENTS.md, commit: d9920eda5a3f }
  - { path: apps/api/AGENTS.md, commit: 6713c3d23d6b }
  - { path: apps/api/docs/api-patterns.md, commit: 2d4e26ab8685 }
  - { path: docs/architecture/module-map.md, commit: e174ed16e969 }
  - { path: apps/api/docs/patterns/01-unit-of-work.md, commit: e174ed16e969 }
  - { path: apps/api/docs/patterns/03-tests.md, commit: 587742a7567f }
  - { path: apps/api/docs/patterns/06-persistence-logging.md, commit: 587742a7567f }
  - { path: apps/api/docs/patterns/07-http-errors.md, commit: 029257e94af5 }
  - { path: apps/api/docs/patterns/08-authentication.md, commit: 5cbca0676551 }
  - { path: apps/api/docs/patterns/10-lists.md, commit: 441aca804ab4 }
---

# US-06-03-api — Context

## Story in one line

Two protected reads in `focus`, no writes: (1) the plan of a week of the caller's Workspace — No
Confirmed Plan, or the Current version (number, server timestamp with the week's timezone, whether
it is the Original, Goals in plan order with their stored Planned Attention, total, Needs Review,
unallocated) where each Goal's name and Completed / archived / archived-Project state are read live
through the `goals` contract; (2) the Goals that can newly be added to a plan — Active,
non-archived, of an Active Project — each with its Project and the Goal and Project priorities.

## Sources

### docs/product/archipelago-business-requirements.md

#### Glossary — plan terms

> | Weekly Plan | The set of confirmed versions for one week | Draft | S6 |

> | Plan Version | Immutable full snapshot of Focus Goals + Planned Attention + version number + server timestamp | Draft | S6 §3 |
> | Original Plan | First confirmed version (v1) of a week | Current Plan | S6 D3 |
> | Current Plan | Latest confirmed version of a week | Original Plan | S6 §3 |
> | Focus Goal | Goal included in a confirmed plan version (1–5 per version) | Goal in general | S6 |

#### Glossary — Unallocated, No Confirmed Plan

> | Unallocated (planned) | 100 − total Planned Attention of a version | Unplanned Attention | S7 §4 |

> | No Confirmed Plan / No Weekly Plan | State: week has no confirmed version | No Actual Data | S6 D23; S7 D11 |

#### BR-009

> - **Rule:** Active ⇄ Archived; no Delete. Archived Project is read-only; blocks new Goals, new/edited/deleted Contributions and Progress updates for its Goals; does not change Goal status/flags or Weekly Focus; restore is immediate and does not restore archived Goals.

#### BR-010

> - **Rule:** Status (Active/Completed) and Archived are independent. **Mark as Completed** only for an Active, non-archived Goal at 100% with confirmation; reaching 100% never completes automatically. Completed locks progress and blocks new Contributions until **Reopen**, which keeps progress and creates no Progress Event. Completed Goals may still have metadata edited.

#### BR-018 (D22)

> - **Rule (cont., D22):** A week's timezone is fixed when the week starts (its Monday 00:00). Until then a future week follows the profile timezone, also when a plan for it is already confirmed; the plan stays attached to the same Monday date. A week without any record has the timezone that was in effect when it started.

#### BR-019

> - **Rule:** 1–5 unique Focus Goals; each Planned Attention integer 1–100; total ≤100 (above blocks confirm/save); total <100 is valid and marked **Needs Review** with the unallocated % shown.
> - **Example:** 40+30+20 = 90 → Needs Review, 10% unallocated.

#### BR-020

> - **Rule:** Plans only for current and future weeks; past weeks read-only even if not finalized; no retrospective Original Plan. First Confirm = Original v1 = Current v1; each substantive Save Changes = new immutable version (unchanged save disabled). Stale concurrent saves rejected.
> - **Rule (cont., D40):** A plan can be created or changed for the current week and for at most the 4 weeks after it; a later week cannot be planned until it comes within that range. The range moves with the current week (BR-018). Past weeks can be opened without a limit.
> - **Rule (cont., D41):** The user sets the order of the Focus Goals. The order belongs to the plan of the week, not to a version: a substantive change is a change of the Focus Goals or of a Planned Attention, and a new order alone is saved without a new version.

#### BR-022

> - **Rule:** Newly added Goals must be Active in an Active Project; Goals already in a confirmed plan that later become Completed/Archived may be retained in later versions with a warning.

#### FR-020

> - **Acceptance criteria:** Archive Active or Completed Goal with confirmation; Goal stays in current Weekly Focus with an Archived warning; Restore blocked while Project archived.

#### FR-028

> - **Acceptance criteria:** Given 1–5 eligible Goals with valid allocations, when Confirm is pressed for a current/future week, then Original v1 = Current v1 is stored; total >100 disables confirmation; total <100 confirms as Needs Review.

#### FR-030

> - **Acceptance criteria:** Save Changes enabled only on substantive valid change → vN+1; Version History shows number, server timestamp, read-only snapshot; unsaved navigation prompts Stay/Discard.

#### NFR-002

> - **Requirement:** Every read and write is authorized server-side against the user's Workspace; guessing IDs grants nothing; UI visibility is not authorization.

### docs/epics/EPIC-06_Weekly_Focus_Planning.md

#### §2.2 decision 23

> 23. A week ending without a confirmed plan has **No Confirmed Plan**; do not create Original Plan retrospectively.

#### §3 Concepts — plan rows

> | Original Plan | First confirmed snapshot, version 1; never overwritten. |
> | Current Plan | Most recently confirmed snapshot for the week. |
> | Plan Version | Immutable, full snapshot of Focus Goal IDs, their allocation percentages, version number and server confirmation timestamp. |
> | Focus Goal | A Goal in a confirmed plan; maximum five and minimum one. |
> | Order of Focus Goals | Set by the user; the tie-break of Expected Attention and the order of every view. It belongs to the plan of the week, not to a Plan Version (BRD D41). |
> | Planned Attention | Explicit user-assigned percentage per Focus Goal. |

> | Needs Review | Plan whose total Planned Attention is below 100%; valid but underallocated. |

#### §3 Week identification

> **Week identification:** `YYYY-MM-DD` identifies the local Monday in the relevant week's fixed timezone. The API must validate that the date is a Monday and resolve the same week consistently; it must not treat a date-only value as an arbitrary UTC timestamp.

#### §4.1 Needs Review

> - Total = 100%: valid fully allocated plan. Total < 100%: valid plan, show `100 - total` unallocated and `Needs Review` upon confirmation.

#### §4.3 Editing and Versioning — order, retained Goals, timestamps

> - Preserve the Original v1 snapshot and all subsequent versions. The newest confirmed version becomes Current.

> - A new order of the Focus Goals is not a substantive change (BRD D41): saved alone, it updates the order of the plan and writes no version; every version is shown in the current order of the plan.

> - Previously confirmed Goals that later become Completed/Archived may be retained in new versions with a warning; do not allow users to newly add an ineligible Goal.

> - Display read-only Version History with accurate version numbers and server timestamps. A selected historical version shows its own exact allocations, not live recalculated values.

#### §4.4 Week Lifecycle — reads

> - Only the current week and the 4 weeks after it can be planned (BRD D40); the server refuses a plan for a later week. The range moves with the current week. Past weeks can be opened without a limit.

> - If the week has no confirmed plan, show `No Confirmed Plan` for past-week history/Reflection rather than inventing a plan.

#### WF-12

> ### WF-12 — No Confirmed Plan
>
> 1. Open a week without a confirmed plan.
> 2. Current/future week: allow creation; use carry-forward if an immediately previous confirmed plan exists.
> 3. Past week: show read-only No Confirmed Plan; never backfill Original v1.

#### WF-AC-05, 10, 14

> - **WF-AC-05:** Newly selected Goals must be Active and belong to Active Projects.

> - **WF-AC-10:** Unallocated Attention is displayed when total is below 100%.

> - **WF-AC-14:** Current Plan is the latest confirmed version.

#### WF-AC-29, 30

> - **WF-AC-29:** A week without a confirmed plan has no Original Plan.
> - **WF-AC-30:** Week end never automatically confirms a Draft.

#### §8 EPIC-02 — Projects

> - Archived Project prevents newly selecting its Goals; existing confirmed plan references remain historically visible.

#### §8 EPIC-03 — Goals

> - Goal lifecycle and Project association determine eligibility for newly selected Goals.
> - A confirmed Goal becoming Completed/Archived may remain in later saved versions with a warning.
> - Keep Goal IDs in snapshots and resolve display names carefully; the snapshot's allocation and membership are immutable even if metadata changes. Whether to snapshot display names is an implementation choice.

#### §8 Technical recommendations — business rules, week contract

> - Keep all business rules authoritative in NestJS; Next.js BFF remains thin and holds no business authority.

> - **Week contract.** Week identity, the per-week timezone and the finalized state come from the `weeks` module introduced for EPIC-04 (ADR-014); this epic does not define a second notion of a week. `expectedCurrentVersion` (§4.3) is the `version` of ADR-012: a stale save is `409 stale_write`.

#### §9 Edge cases — reads

> | Confirmed Goal later inactive | Keep in later versions with warning; block newly adding inactive Goals. |

> | Past week without plan | No Confirmed Plan; no retrospective Original v1. |

### docs/epics/EPIC-02_Projects_Management.md

#### PRJ-BR-017

> | PRJ-BR-017 | Goals belonging to an archived Project remain in the current Weekly Focus, marked Archived with a warning; plans are not automatically changed. |

#### PRJ-AC-027

> - **PRJ-AC-027:** Goals already in Weekly Focus remain in place and display Archived status/warning.

### docs/epics/EPIC-03_Goals_Management.md

#### §2.4 Weekly Focus

> - A Completed Goal already in the current Weekly Focus stays there until the user manually saves a changed plan in Weekly Focus; completion does not automatically remove it. Weekly Reflection never changes plans (C13).
> - An archived Goal already in Weekly Focus stays there with an Archived warning.

#### GOAL-AC-31, GOAL-AC-32

> - **GOAL-AC-31:** Archive retains Goal in current Weekly Focus with Archived warning.
> - **GOAL-AC-32:** Completed Goals remain in current Weekly Focus until a manual plan change in Weekly Focus (Reflection does not modify plans).

### docs/stories/epic-02/decisions.md

#### D-02-03

> - **Decision:** In EPIC-02, Archive, Restore and Edit change only the Project's own record. The
>   Weekly Focus behavior — Goals of an Archived Project stay in the current Weekly Focus marked
>   Archived with a warning, Restore rebuilds nothing, a Priority change updates current
>   recommendations but never a saved plan version (PRJ-BR-017, PRJ-BR-019, PRJ-AC-021,
>   PRJ-AC-027, epic §7 EPIC-06, §13.5) — is delivered and tested by EPIC-06.

### docs/stories/epic-03/decisions.md

#### D-03-05 — Weekly Focus bullet

> - Weekly Focus keeps Archived and Completed Goals with a warning (GOAL-AC-31, 32) → EPIC-06.

### docs/stories/epic-06/decisions.md

#### D-06-03

> - **Decision:** Proposed placement of the carry-overs D-02-03, D-02-04, D-03-05 and D-05-04. The
>   warnings for a Focus Goal that is Completed, archived or of an archived Project are read live
>   by the plan read (US-06-03-api) and shown on the read view (US-06-03-web) and in Edit
>   (US-06-07-api, US-06-07-web); a priority change moves Expected only (US-06-05-api). That
>   Project, Goal, progress and Contribution operations never rewrite a stored version is proven by
>   one cross-module test story (US-06-12-api). A version stores Goal IDs and allocations, no
>   priority, which answers EPIC-02 §13.5.

#### D-06-11

> - **Decision:** BR-020 D41: the plan holds one row per Goal ever in it, with its `position`,
>   separate from the version rows `(version, goal, planned attention)`. A new order alone rewrites
>   positions only, with no new version. A Goal a later version drops keeps a position after the
>   current members; how History shows it is settled by US-06-10-api.

#### D-06-12

> - **Decision:** A successful first confirm is `201` with the plan in the shape US-06-03-api reads
>   it: `weekStart`, `version`, `originalVersion`, `confirmedAt` (ISO UTC), the Goals in plan order
>   (`goalId`, `plannedAttention`), `totalPlannedAttention`, `unallocated`, `needsReview`.
>   US-06-03-api reuses that response DTO and may extend it.

### docs/adr/ADR-006-date-time-handling.md

#### Decision — instants

> - **Instants** (a moment: created, expires, next attempt): PostgreSQL `timestamptz`
>   (`@db.Timestamptz(3)` in Prisma), JavaScript `Date` in code, ISO 8601 UTC with milliseconds and
>   `Z` on the wire (`2026-11-12T16:19:01.000Z`). All arithmetic and comparisons are in UTC.

### docs/adr/ADR-011-workspace-scoping.md

#### Decision — resolution, lists, tests

> - **Resolution.** The `workspaces` module publishes one application contract that returns the
>   caller's Workspace for a `userId` inside the caller's transaction. A use case takes
>   `principal.userId` (`@CurrentPrincipal()`, api-patterns §8), resolves the Workspace through that
>   contract, and passes `workspaceId` on. No endpoint accepts a Workspace ID from the URL, query or
>   body.

> - **Lists and searches** always filter by `workspace_id`. They never return a row of another
>   Workspace and never answer `403`.

> - **Tests.** Every module has an integration or e2e test that reads and mutates each of its
>   resources as a user of another Workspace and expects `403`, and lists them and expects an empty
>   result.

### docs/adr/ADR-012-optimistic-concurrency.md

#### Decision — read, one name

> - **Read.** Every response DTO of such a resource includes `version`.

> - **One name.** The field is `version` on the wire for every resource. Epic terms map to it:
>   EPIC-06 `expectedCurrentVersion` is the plan's version number (the latest confirmed version, `0`
>   when none exists), EPIC-08 `revision` is the draft's `version`.

### docs/adr/ADR-013-pagination.md

#### Decision — response, unpaged lists

> - **Response.** One envelope for every list endpoint:

> - **Unpaged lists.** A list whose epic sets no page size uses the same envelope with the default
>   limit of 100, and the web follows `nextCursor` until it is `null`, so the reader gets every
>   row. If a Workspace outgrows this, the list gets a page size in its epic; the API does not
>   change.
>   _Amended 2026-12-05 (owner, D-03-39):_ the Projects List (EPIC-02 PRJ-BR-026) and the Goals
>   List (EPIC-03 §3.1) now have a page size of **50** with Load More and are paged lists. Still
>   unpaged: the Project select of Create Goal, the Project filter options of the Goals List and
>   the Goals section of Project Details.

### docs/adr/ADR-014-weeks-module.md

#### Decision — timezone of a week, web

> - The timezone of week `W` is the entry with the greatest `effective_from_week` ≤ `W`. This is
>   D22 without a scheduled job: a week that has started can no longer be affected by a change, a
>   future week follows the latest change made before it starts, and a week with no record of any
>   kind still has a defined timezone.

> The browser and the BFF never compute week boundaries or "today". They send local dates
> (`YYYY-MM-DD`) and receive the week and its status from the API read models.

### docs/adr/ADR-018-name-ordering.md

#### Decision — where, query

> **Option A.** Every list ordered by a name uses the ICU collation `uk-x-icu`, the same for every
> UI locale.

> - **Where.** In `ORDER BY` and in the keyset condition, both as `name COLLATE "uk-x-icu"`; `id`
>   stays the last key (ADR-013). Projects: `priority` ascending, then name, then `id`. The cursor
>   carries the stored name, not `name_key`.

> - **Web.** The web shows the API order and never sorts again.

### docs/adr/ADR-020-locale-aware-formatting.md

#### Decision — instants

> - **Instants** (ISO 8601 UTC: created, updated, a Progress Event) are formatted in an IANA
>   timezone that comes from the server with the data — the timezone of the week or of the account
>   (BR-018, FR-008) — never in the timezone of the browser or of the Node process. An instant
>   without a timezone from the server is a contract gap, not a reason to guess. _(detail)_

### docs/design/README.md

#### EPIC-06 — confirmation time

> [ADR-020](../adr/ADR-020-locale-aware-formatting.md); a confirmation time is the server's, in
> the timezone of the week (ADR-014).

#### EPIC-06 — Plan form (the Goal Select)

> - **Plan form** (Create, Carry Forward Draft, Edit, onboarding step 3 — one form): a table of
>   the chosen Goals with a drag handle, Expected and a Planned Attention text field ("%" suffix,
>   numeric keyboard); a Goal is added with the shared Select, which lists only eligible Goals not
>   yet in the plan; Remove is an icon button. At five Goals, or when no eligible Goal is left,
>   the Select gives way to a hint.

#### EPIC-06 — Confirmed view

> - **Confirmed view.** The plan as read-only rows with the total, the version badge (Original ·
>   Current v1, or Current vN), Needs Review beside it below 100%, and Edit Plan as an `outline`
>   button in the heading row; no Expected column.

#### EPIC-06 — History

> - **History.** A list, newest first, not paged; View opens the read-only snapshot under it (a
>   disclosure). Goal names are read live; allocations are the stored ones.

## Existing code

Dependency contract: `docs/stories/epic-06/US-06-02-api/spec.md` (read whole) — `POST
/focus/plans/{week}`, `WeeklyPlanResponseDto` (D-06-12), the four plan tables, `409 stale_write`.

| What                                                                                                                                                                                                         | Where                                                                 | Use                                                                                                    |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------ |
| `FocusController` (`GET /focus/planning-state`, `POST /focus/plans/:week`), `toApiError`, `NO_STORE` header                                                                                                  | `focus/presentation/focus.controller.ts`                              | add the reads here; reads set `Cache-Control: no-store` as `getWeekPlanningState`                      |
| `WeeklyPlanParamsDto` (`week`: `calendar_date`, `monday`)                                                                                                                                                    | `focus/presentation/weekly-plan.params.dto.ts`                        | reuse for `GET /focus/plans/{week}`                                                                    |
| `WeeklyPlanResponseDto` + `WeeklyPlanGoalResponseDto` (`weekStart`, `version`, `originalVersion`, `confirmedAt`, `goals[{goalId, plannedAttention}]`, totals); `from(ConfirmedPlan)`                         | `focus/presentation/weekly-plan.response.dto.ts`                      | reuse or extend (D-06-12); has no timezone, names or state flags                                       |
| `WeeklyPlanRepository` (port; only `createFirst`), `StoredPlan`                                                                                                                                              | `focus/application/weekly-plan-repository.ts`                         | add a read of the Current version's Goals ordered by `weekly_plan_goal_positions.position` (D-06-11)   |
| `PrismaWeeklyPlanRepository` (raw SQL, `week_start` as text)                                                                                                                                                 | `focus/infrastructure/prisma-weekly-plan-repository.ts`               | add the read; pattern 06 for `date`                                                                    |
| `planTotalsOf(allocations)` → total, unallocated, needsReview                                                                                                                                                | `focus/domain/weekly-plan.ts`                                         | reuse; Needs Review is derived, not stored                                                             |
| `GetWeekPlanningState` (one `UnitOfWork.run`, `CallerWorkspace.of`, `WeekCalendar.positionOf`, `WeekStatus.finalizedOf`; creates no week row)                                                                | `focus/application/get-week-planning-state.ts`                        | model for a read use case                                                                              |
| `WeekCalendar.weekOf(workspaceId, date, tx)` → `{ weekStart, timeZone }`; `positionOf` → also `kind`, `currentWeekStart`                                                                                     | `weeks/contracts`                                                     | the week's timezone (ADR-014), no row created                                                          |
| `WeekLock.assertOpen`                                                                                                                                                                                        | `weeks/contracts`                                                     | not for a read: it creates the week row                                                                |
| `GoalReferences.summariesOf({ goalIds, caller }, tx)` → `GoalSummary { id, name, archived, completed, project { id, name, archived } }`; missing/foreign → plain `Error`                                     | `goals/application/goal-references.ts`                                | AC-3 live state of the plan's Goals; no priorities                                                     |
| `ProjectReferences.summariesOf` → `{ id, name, archived }`                                                                                                                                                   | `projects/application/project-references.ts`                          | no priority                                                                                            |
| `GET /goals` (`listGoals`: `view`, `status`, `projectId`, `priority`; `GoalPageResponseDto` of `GoalDetailsResponseDto` with `project { id, name, archived }`; order Goal `priority`, name `uk-x-icu`, `id`) | `goals/presentation/goals.controller.ts`, `prisma-goal-repository.ts` | cannot answer AC-4 as is: no filter on an archived Project, no Project priority, paged at 50 (D-03-39) |
| `pageOf`, `encodeCursor`/`decodeCursor`, `Page<T>`                                                                                                                                                           | `src/common/page.ts`, `cursor.ts`                                     | if the eligible read is a list (pattern 10)                                                            |
| `Priority`, `PRIORITIES` (`P1`–`P3`)                                                                                                                                                                         | `src/common/priority.ts`                                              | priority on the wire                                                                                   |
| Fixtures: `createUserWithWorkspace`, `insertProject`, `insertGoal`, `insertWeek`, `weekCaller`, `FakeClock`, `cleanIdentity()` (cleans the four plan tables)                                                 | `test/` helpers named in US-06-02-api spec → Tests                    | seed plans through `ConfirmFirstPlan` or the repository                                                |

## Answered by the repository

| #   | Question                                                          | Answer                                                                                                                                                  | Source                                                  |
| --- | ----------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------- |
| R1  | Does the read create a week row, a plan or a version?             | No. It uses `weekOf`/`positionOf`, never `assertOpen`; a week without a plan stays without one (AC-1).                                                  | WF-AC-29, 30; §2.2 23; `GetWeekPlanningState` precedent |
| R2  | Is the read limited to the D40 range?                             | No: any Monday can be read; D40 limits plan writes only, past weeks open without a limit.                                                               | BR-020 D40; §4.4                                        |
| R3  | Another Workspace's plan for the same Monday?                     | Not visible: the read filters by the caller's `workspace_id` and answers as for a week without a plan; never `403` (a week is not a resource by ID).    | ADR-011 Lists; NFR-002                                  |
| R4  | Which Goals and in what order?                                    | The Current version's Goals (`weekly_plans.version`), ordered by their `position`; a Goal dropped by a later version is not in the Current read.        | D-06-11, §3 Order, §4.3                                 |
| R5  | Allocation stored or recomputed?                                  | Stored `planned_attention` of the version; totals derived by `planTotalsOf`.                                                                            | §4.3, README History, D-06-03                           |
| R6  | Names and states snapshotted?                                     | No: read live through `GoalReferences.summariesOf` (no copy stored, US-06-02-api R3).                                                                   | §8 EPIC-03, README History, story Notes                 |
| R7  | Is "Original" a field to store?                                   | No: Original is version 1; `originalVersion` is already in the DTO, so the Current is the Original when `version === 1`.                                | BR-020, §3, D-06-12                                     |
| R8  | Does the plan read carry `version`?                               | Yes, the Current version number (ADR-012 Read); `0` is "no plan" on a write.                                                                            | ADR-012, D-06-09                                        |
| R9  | Status of a confirmed week's states (finalized, kind)?            | Not this read: `GET /focus/planning-state` (US-06-01-api) answers them.                                                                                 | module map `focus`                                      |
| R10 | `week` path validation?                                           | `WeeklyPlanParamsDto` → `400 validation_failed` with `calendar_date` / `monday`.                                                                        | §3 Week identification; US-06-02-api AC-6               |
| R11 | Does an eligible-Goals answer exclude Goals already in the draft? | Not the api's concern: the draft is UI-only, the web hides chosen ones.                                                                                 | §3 Draft, README Plan form                              |
| R12 | Does a list of eligible Goals use the `Page` envelope?            | Yes, unless its epic sets a page size: same envelope, default limit 100, the web follows `nextCursor`.                                                  | ADR-013 Unpaged lists, pattern 10                       |
| R13 | Can `focus` read `app.goals`/`app.projects` directly?             | No: only through the `goals` contract (which uses `projects` in turn); a contract method gaining priority stays within ownership, as `lockForPlan` did. | apps/api AGENTS, module map                             |

## Questions for the human

### Q1 [response] — blocking

- **Question:** What does `GET /focus/plans/{week}` answer for a week with No Confirmed Plan?
- **Why it matters:** the web's empty state, the OpenAPI schema and every test of AC-1.
- **Options:** (a) `200` with the week and an explicit absence (e.g. `plan: null`, or `version: 0`
  with no Goals); (b) `404 weekly_plan_not_found`.
- **Recommended:** (a), `{ weekStart, timeZone, plan: … | null }`: the BRD calls No Confirmed
  Plan a state, not an error (Glossary, WF-12), and `0` already means "no plan" in ADR-012.

### Q2 [response] — blocking

- **Question:** D-06-12 says the confirm answers "in the shape US-06-03-api reads it". If the read
  adds the timezone, Goal and Project names and the state flags, does `POST /focus/plans/{week}`
  answer with the same extended shape (its use case then also reads the summaries), or does the
  read get its own DTO that extends `WeeklyPlanResponseDto` while the confirm keeps its current
  answer?
- **Why it matters:** whether this story changes US-06-02-api code and tests, and what the web
  gets after Confirm.
- **Recommended:** one shape for both (D-06-12 as written): the confirm answers with the read's
  DTO, so the web shows the confirmed view without a second read; the confirm's e2e gains the new
  keys.

### Q3 [response]

- **Question:** Does the plan read carry the week's `timeZone`, or does the web take it from
  `GET /focus/planning-state`?
- **Why it matters:** AC-2 asks for "its server time with the week's timezone"; ADR-020 says an
  instant without a timezone from the server is a contract gap.
- **Recommended:** carry `timeZone` in the plan read (from `WeekCalendar.weekOf`), so the instant
  and its zone come together.

### Q4 [response] — Goal row fields

- **Question:** What does each plan row carry beyond `goalId` and `plannedAttention`?
- **Why it matters:** AC-3 ("its row says which") and the read view's badges.
- **Recommended:** `name`, `completed`, `archived`, and `project { id, name, archived }` from
  `GoalReferences.summariesOf`, read live; no priorities (Expected is US-06-05-api; README
  Confirmed view has no Expected column), no computed "warning" flag — the web derives the badge.

### Q5 [scope] — the eligible Goals read (AC-4)

- **Question:** A new `focus` read, or the Goals List with new filters? Its order? Its fields?
- **Why it matters:** `GET /goals` lacks an archived-Project filter and the Project priority and
  is paged at 50 (D-03-39); either way a `goals` (and `projects`) contract or query gains
  priority.
- **Options:** (a) a new read `GET /focus/eligible-goals` in `focus`, through a new
  `GoalReferences` method that asks `projects` for the Active Projects with their priority;
  (b) `GET /goals?view=active&status=active&activeProject=true` with `project.priority` added.
- **Recommended:** (a): eligibility is the BR-022 rule of `focus`, and the Goals List stays as
  EPIC-03 defined it. Unpaged per ADR-013 (`Page`, default 100). Items `{ goalId, name,
priority, project { id, name, priority } }`; order as the Goals List (Goal `priority`, name
  `uk-x-icu`, `id`, ADR-018) unless the human prefers by Project. The story's Notes leave the
  choice to SPECIFICATION; answering here saves a round.

## Needs an ADR

None. A new `goals`/`projects` contract method stays within ownership (module map; precedent
`lockForPlan`).

## Drift

None. The story's AC-2 "whether it is also the Original" is met by `originalVersion` (R7), not a
new stored fact.
