---
artifact_type: context
story: US-06-20-api
layer: api
version: 2
status: APPROVED
updated_at: 2026-12-17T12:27:55Z
produced_by: context-builder
inputs:
  - { path: docs/stories/epic-06/US-06-20-api/story.md, version: 2 }
rules:
  - { path: AGENTS.md, commit: d9920eda5a3f }
  - { path: apps/api/AGENTS.md, commit: 6713c3d23d6b }
  - { path: apps/api/docs/api-patterns.md, commit: d8ff700121af }
  - { path: apps/api/docs/patterns/03-tests.md, commit: 587742a7567f }
  - { path: apps/api/docs/patterns/07-http-errors.md, commit: fd7f0cc00e8e }
  - { path: apps/api/docs/patterns/08-authentication.md, commit: 5cbca0676551 }
  - { path: docs/architecture/module-map.md, commit: 2e2d0081cc75 }
---

# US-06-20-api — Context

## Story in one line

One pure domain rule in `focus` decides whether the Current Plan of the current or a future week
needs a review because it holds an inactive Goal (archived, of an archived Project, or Completed —
unless its latest completion falls in that week, in the week's timezone); every answer that
carries a Current version applies it on read, beside the existing total-below-100 reason, and
names the reasons and the causing Goals. Nothing is stored or written (BR-019 D44, BR-022, FR-028,
WF-AC-41…43, D-06-29). US-06-21-api reuses the same rule.

## Sources

### docs/product/archipelago-business-requirements.md

#### Glossary — Needs Review

> | Needs Review | Status of a confirmed plan that is valid but asks for the user's attention: its total Planned Attention is < 100%, or, in the current or a future week, it contains an inactive Goal (BR-019) | Ineligible carried Goal warning, which blocks the first confirmation | S6 D28; C6; Q45/D44 |

#### BR-018

> - **Rule:** Week = [Monday 00:00, next Monday 00:00) in the week's snapshotted IANA timezone; profile timezone change applies from the next calendar week and never re-buckets history. Week ID = local Monday date.

> - **Rule (cont., D22):** A week's timezone is fixed when the week starts (its Monday 00:00). Until then a future week follows the profile timezone, also when a plan for it is already confirmed; the plan stays attached to the same Monday date. A week without any record has the timezone that was in effect when it started.

#### BR-019

> - **Rule:** 1–5 unique Focus Goals; each Planned Attention integer 1–100; total ≤100 (above blocks confirm/save); total <100 is valid and marked **Needs Review** with the unallocated % shown.
> - **Rule (cont., D44):** The Current Plan of the current or a future week is also marked **Needs Review** while it contains an inactive Goal: one that is archived, belongs to an archived Project, or is Completed. Exception: a Goal completed during the plan's own week does not mark the plan of that week, even if it is archived afterwards; the latest completion counts, in the timezone of that week. The plan names its reason or reasons and highlights the inactive Goals. The mark is derived when the plan is read: no plan version is written or changed, and the mark disappears when the Goal is removed from the plan, restored or reopened. Plans of past weeks and earlier versions in Version History are marked by their total only.
> - **Example:** 40+30+20 = 90 → Needs Review, 10% unallocated.
> - **Example:** A Goal of the plans of this week and the next is completed on Wednesday → this week's plan shows it as Completed without Needs Review; the next week's plan is marked Needs Review, also after that week becomes the current one.

#### BR-022

> - **Rule:** Newly added Goals must be Active in an Active Project; Goals already in a confirmed plan that later become Completed/Archived may be retained in later versions with a warning; the plan stays marked Needs Review under BR-019 (D44).

#### FR-028 — inactive Goal

> - Given a confirmed plan of the current or a future week contains an inactive Goal, then the plan is marked Needs Review with that reason and the Goal is highlighted, except for a Goal completed during that same week (BR-019, D44).

#### NFR-002

> - **Requirement:** Every read and write is authorized server-side against the user's Workspace; guessing IDs grants nothing; UI visibility is not authorization.

#### D43

> - **Decision:** D43 — Archiving a Project archives every Goal of it that is not archived yet, Active or Completed, in one operation; restoring it restores exactly those Goals. Goals of Projects archived before this rule are archived as if together with their Project. Supersedes "archiving does not cascade". Accepted consequence: the Goal is archived for that period in the historical check of BR-014. Affects BR-009, BR-011, BR-014, FR-015, EPIC-02, EPIC-03, EPIC-04.

#### D44

> - **Decision:** D44 — The Current Plan of the current or a future week is marked Needs Review while it contains an archived Goal, a Goal of an archived Project or a Completed Goal, except a Goal completed during that same week, even if archived afterwards. The mark is derived; versions are not changed. Extends C6. Affects BR-019, BR-022, FR-028, EPIC-06.

### docs/epics/EPIC-06_Weekly_Focus_Planning.md

#### Decision 33

> 33. The Current Plan of the current or a future week is marked **Needs Review** while it contains an inactive Goal: archived, of an archived Project, or Completed. A Goal completed during the plan's own week does not mark the plan of that week, even if archived afterwards (BRD BR-019, D44).

#### §3 Current Plan, Needs Review

> | Current Plan | Most recently confirmed snapshot for the week. |

> | Needs Review | Valid plan that asks for attention: its total Planned Attention is below 100%, or it is the Current Plan of the current or a future week and contains an inactive Goal (decision 33). Derived on reading, never stored. |

#### §4.3 Needs Review while editing

> - Previously confirmed Goals that later become Completed/Archived may be retained in new versions with a warning; do not allow users to newly add an ineligible Goal.
> - While such a Goal makes the plan need a review (decision 33), show Needs Review with its reason and highlight the Goal. A plan can have both reasons. The mark disappears when the Goal is removed, restored or reopened; no version is written. Past weeks and earlier versions in Version History are marked by their total only.

#### WF-AC-09, WF-AC-41…43

> - **WF-AC-09:** A plan below 100% can be confirmed with Needs Review.

> - **WF-AC-41:** The Current Plan of the current or a future week that contains an archived Goal, a Goal of an archived Project or a Completed Goal is marked Needs Review with that reason, and the Goal is highlighted; plans of past weeks and earlier versions are not marked for this reason.
> - **WF-AC-42:** A Goal completed during the plan's own week, in the timezone of that week, does not mark the plan of that week, even if it is archived afterwards; a Goal completed before the week began does.
> - **WF-AC-43:** The mark disappears when the Goal is removed from the plan by a new version, restored or reopened, and no stored version is changed by it.

#### §8 EPIC-02 — archived Project

> - Archived Project prevents newly selecting its Goals; existing confirmed plan references remain historically visible. Archiving a Project archives its Goals (BRD D43); the affected plans follow decision 33.

#### §8 Week contract

> - **Week contract.** Week identity, the per-week timezone and the finalized state come from the `weeks` module introduced for EPIC-04 (ADR-014); this epic does not define a second notion of a week. `expectedCurrentVersion` (§4.3) is the `version` of ADR-012: a stale save is `409 stale_write`.

#### §9 inactive Goal rows

> | Confirmed Goal later inactive | Keep in later versions with warning; the plan needs a review (decision 33); block newly adding inactive Goals. |
> | Goal completed during the plan's own week | Completed badge only; the plan does not need a review for it. |

### docs/epics/EPIC-02_Projects_Management.md

#### PRJ-AC-027

> - **PRJ-AC-027:** Goals already in Weekly Focus remain in place and display Archived status/warning; plans of the current and future weeks follow the Needs Review rule of BRD BR-019.

### docs/epics/EPIC-03_Goals_Management.md

#### GOAL-AC-31, GOAL-AC-32

> - **GOAL-AC-31:** Archive retains Goal in its current and future weekly plans with Archived warning; the plans need a review under BRD BR-019.
> - **GOAL-AC-32:** Completed Goals remain in current Weekly Focus until a manual plan change in Weekly Focus (Reflection does not modify plans).

#### §2.4 inactive Goal in a plan

> - A plan of the current or a future week with an inactive Goal needs a review, except for a Goal completed during that same week (BRD BR-019, D44).

### docs/stories/epic-06/decisions.md

#### D-06-03

> - **Decision:** Proposed placement of the carry-overs D-02-03, D-02-04, D-03-05 and D-05-04. The
>   warnings for a Focus Goal that is Completed, archived or of an archived Project are read live
>   by the plan read (US-06-03-api) and shown on the read view (US-06-03-web) and in Edit
>   (US-06-07-api, US-06-07-web); a priority change moves Expected only (US-06-05-api). That
>   Project, Goal, progress and Contribution operations never rewrite a stored version is proven by
>   one cross-module test story (US-06-12-api). A version stores Goal IDs and allocations, no
>   priority, which answers EPIC-02 §13.5.

#### D-06-13

> - **Decision:** `GET /focus/plans/{week}` answers `200` for any valid Monday; a week with No
>   Confirmed Plan is `plan: null`, never `404` (BRD Glossary, WF-12). The confirm
>   (`POST /focus/plans/{week}`) and later plan writes answer with the same DTO the read returns,
>   the plan present, so the web shows the confirmed view without a second read. Refines D-06-12:
>   US-06-03-api changes the confirm's response and its e2e accordingly.

#### D-06-19

> - **Decision:** Carry Forward is `GET /focus/plans/{week}/carry-forward` (`getCarryForward`),
>   answering `200` with the plan DTO (D-06-13) of the immediately preceding week: `weekStart` =
>   that Monday, its `timeZone`, `plan` = its Current version or `null`. The api applies the BR-021
>   scope: `plan` is `null` unless the asked week has no confirmed plan and is plannable (the
>   current week … current + 4, D40); never a refusal for a valid Monday.

#### D-06-20

> - **Decision:** Version History is `GET /focus/plans/{week}/versions` (`listWeeklyPlanVersions`),
>   answering `200` for any valid Monday with `{ weekStart, timeZone, version, items }`, not paged:
>   `version` is the Current number (`0` without a plan, `items` empty). Each item, newest first, is
>   a whole snapshot: `number`, `confirmedAt`, `original`, `current`, `goals` (the plan read's Goal
>   row), `totalPlannedAttention`, `unallocated`, `needsReview`. No per-version read. A Goal a later
>   version dropped is listed after the plan's current Goals (settles the D-06-11 hand-off).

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

### docs/adr/ADR-006-date-time-handling.md

#### Decision — instants, now

> - **Instants** (a moment: created, expires, next attempt): PostgreSQL `timestamptz`
>   (`@db.Timestamptz(3)` in Prisma), JavaScript `Date` in code, ISO 8601 UTC with milliseconds and
>   `Z` on the wire (`2026-11-12T16:19:01.000Z`). All arithmetic and comparisons are in UTC.

> - **"Now"** comes from an injectable `Clock` port (`now(): Date`) in `src/common/`; domain and
>   application code never call `new Date()` / `Date.now()` directly, so tests control time. The
>   first story that needs it adds it.

### docs/adr/ADR-011-workspace-scoping.md

#### Decision — lists, references

> - **Lists and searches** always filter by `workspace_id`. They never return a row of another
>   Workspace and never answer `403`.

> - **References in a request** (a `projectId` when creating a Goal, a `goalId` when adding a
>   Contribution) are resolved through the owning module's contract with the caller's `workspaceId`
>   and follow the same `404` / `403` rule.

### docs/adr/ADR-014-weeks-module.md

#### Decision — contract, today

> | the week containing an instant | Progress Event timestamp → week; "current week"; "today" |
> | the boundaries of a week as instants | Queries over `timestamptz` columns (history, Start/End progress) |

#### Decision — today

> - "Today" for a Workspace is the current instant (`Clock`) in the timezone of the week that
>   contains it.

### docs/adr/ADR-017-date-library.md

#### Decision — other modules

> - **Other modules** do no timezone arithmetic. They ask the `weeks` contract (ADR-014). Adding
>   or subtracting a fixed duration from an instant in UTC (a token expiry, a cooldown) is not
>   timezone arithmetic and stays plain `Date` code.

### docs/design/README.md

#### EPIC-06 — Needs Review

> - **Needs Review** (BRD BR-019, D44; owner, 2026-12-17). The badge has up to two reasons, each one
>   line under the table: the share that is not allocated, and the inactive Goals ("Some goals are
>   no longer active. Edit the plan to remove them, or restore or reopen them."). The row of each
>   Goal that causes it is highlighted and keeps its state badge. A Goal completed during the plan's
>   own week has only its Completed badge. While editing, a retained inactive Goal does not block
>   Save Changes. A past week and an earlier version in History have the badge by their total only.

## Existing code

| What                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      | Where                                                                                       | Use                                                                                                                                                                      |
| ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `planTotalsOf(allocations)` → `{ totalPlannedAttention, unallocated, needsReview }`, total-only today                                                                                                                                                                                                                                                                                                                                                                                                                                     | `focus/domain/weekly-plan.ts`                                                               | the total reason; stays the only rule for past weeks and earlier versions (AC-3)                                                                                         |
| `WeeklyPlanAssembler.assemble` (Current version) and `assembleVersions` (History); both call only `WeekCalendar.weekOf` (zone, no kind) and one `GoalReferences.summariesOf`                                                                                                                                                                                                                                                                                                                                                              | `focus/application/weekly-plan-assembler.ts`                                                | the one place every Current-version answer passes: `GetWeeklyPlan`, `ConfirmFirstPlan`, `SavePlanChanges`, `GetCarryForward` (AC-5), and `ListWeeklyPlanVersions` (AC-3) |
| `GetCarryForward` assembles the **preceding** week (`weekAfter(week, -1)`)                                                                                                                                                                                                                                                                                                                                                                                                                                                                | `focus/application/get-carry-forward.ts`                                                    | the mark is that source week's: past when the asked week is the current one                                                                                              |
| `WeeklyPlanResponseDto`, `WeeklyPlanVersionResponseDto` (`needsReview` described "The total is below 100"), `WeeklyPlanGoalResponseDto`, `snapshotOf`, `SNAPSHOT_FIELDS`; `WeeklyPlanVersionsResponseDto` reuses them                                                                                                                                                                                                                                                                                                                     | `focus/presentation/weekly-plan.response.dto.ts`, `weekly-plan-versions.response.dto.ts`    | DTO change point (shape at SPECIFICATION); OpenAPI + client regenerated                                                                                                  |
| `GoalSummary` (`archived`, `completed`, `project.archived`), `summariesOf`; no read of a completion time                                                                                                                                                                                                                                                                                                                                                                                                                                  | `goals/application/goal-references.ts`, `goals/contracts/index.ts`                          | the new batch read (latest completion per Goal) goes here, Workspace-scoped, no lock (story Notes)                                                                       |
| `GoalRepository.transitionsOf(id)` (one Goal, oldest first); table `goal_transitions` (`kind` completed/reopened/archived/restored, `occurred_at`), index `(goal_id, occurred_at)`                                                                                                                                                                                                                                                                                                                                                        | `goals/application/goal-repository.ts`, `prisma-goal-repository.ts`, `prisma/schema.prisma` | source of the latest completion; no batch form yet                                                                                                                       |
| `WeekCalendar.positionOf` (kind current/past/future and current Monday from the Clock, one history read, no row), `weeksOfInstants` (week of an instant, D-05-07), `dayBounds(date)` (instants of a local day in the week's zone), `weekAfter`                                                                                                                                                                                                                                                                                            | `weeks/application/week-calendar.ts`, `weeks/contracts/index.ts`                            | the week kind and the week membership of a completion; no timezone arithmetic in `focus` (ADR-017)                                                                       |
| `PlanBaselines.of`, analytics `WeekAttention`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             | `focus/contracts/index.ts`, `modules/analytics/`                                            | carry no `needsReview`; untouched                                                                                                                                        |
| Dependency contract US-06-10-api: `GET /focus/plans/{week}/versions`, items with `current`, `needsReview` per item from `planTotalsOf`                                                                                                                                                                                                                                                                                                                                                                                                    | `docs/stories/epic-06/US-06-10-api/spec.md`                                                 | AC-3 marks only the `current` item of a current/future week                                                                                                              |
| Expectations this story changes (a current-week plan with an inactive Goal, `needsReview` asserted or compared): `get-weekly-plan.int-spec.ts` "answers the live flags…" (`needsReview: false`, Completed via raw `UPDATE`, no transition); `test/focus-plan-independence.e2e-spec.ts` `expectStoredPlanUnchanged` (`stored()` strips only Goal live fields, so a plan-level mark or a new per-Goal cause after Project/Goal archive or complete differs). Other focus specs assert totals only or use a past source week (carry-forward) | `apps/api/src/modules/focus/`, `apps/api/test/`                                             | the spec names how each changes (`test_gap` otherwise); never loosened                                                                                                   |
| Web readers of `needsReview`: `lib/api/get-weekly-plan.ts`, `week-tab-gate/plan-status-line.tsx`, `plan-table.tsx`, `plan-version-badges.tsx`, fixtures                                                                                                                                                                                                                                                                                                                                                                                   | `apps/web/src/`                                                                             | a changed meaning reaches them; US-06-20-web adapts                                                                                                                      |
| Fixtures: `insertGoal({ status, archived })` writes no transition row; `insertGoalTransition({ kind, occurredAt })`; `seedGoals`, `FakeClock`, `finalizeWeek`, `planRowsOf`, `weekRowsOf`                                                                                                                                                                                                                                                                                                                                                 | `apps/api/test/support/`                                                                    | AC-2 cases need a `completed` row with a chosen `occurredAt`                                                                                                             |

## Answered by the repository

| #   | Question                                                                                             | Answer                                                                                                                                                                                            | Source                                      |
| --- | ---------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------- |
| R1  | Which plans can get the inactive-Goal reason?                                                        | Only the Current version of the current or a future week; past weeks and earlier versions by total only                                                                                           | BR-019 D44, WF-AC-41, epic §4.3             |
| R2  | Is a Goal of an archived Project inactive even if its own flag is not set yet (before US-06-22-api)? | Yes: "belongs to an archived Project" is its own cause; `project.archived` is read live                                                                                                           | BR-019 D44, PRJ-AC-027                      |
| R3  | Which completion counts?                                                                             | The latest `completed` transition, compared with the plan's week in that week's timezone                                                                                                          | BR-019 D44, WF-AC-42                        |
| R4  | A Goal completed this week, in this and next week's plans?                                           | This week's plan: not marked for it; next week's plan: marked, also once it becomes current                                                                                                       | BR-019 Example                              |
| R5  | Is anything stored or a version written?                                                             | No; derived on every read, no lock, no week row                                                                                                                                                   | BR-019 D44, WF-AC-43, epic §3               |
| R6  | Where does "current week" come from?                                                                 | The `weeks` contract with the injected `Clock` (`positionOf`)                                                                                                                                     | ADR-006, ADR-014                            |
| R7  | Which answers carry the mark?                                                                        | Plan read, first confirm, save, Carry Forward (its source week), and the `current` item of Version History                                                                                        | story AC-3, AC-5; D-06-13, D-06-19, D-06-20 |
| R8  | Where does the rule live?                                                                            | One pure function in `focus/domain/` over plain values (week kind, Goal flags, latest completion, the week's bounds); US-06-21-api applies it to a hypothetical state                             | story Notes; D-06-29; AGENTS.md §3.8        |
| R9  | How does `focus` get the completion time?                                                            | A new batch read on the `goals` contract over the plan's Goal IDs, scoped to the caller's Workspace; not a copy in `focus`                                                                        | story Notes; module map; ADR-011            |
| R10 | Authorization?                                                                                       | Unchanged: the Workspace comes from `CallerWorkspace`; another Workspace's plan stays "no plan"                                                                                                   | NFR-002, ADR-011                            |
| R11 | Does a retained inactive Goal block a save?                                                          | No, a Goal of the Current version is retained (D-06-17); the save's answer carries the mark                                                                                                       | BR-022, epic §4.3, design README            |
| R12 | Goal completed in W, its Project archived afterwards?                                                | Not a cause for W's plan: completing under an archived Project is refused (EPIC-03 §2.4), so the archive is "afterwards"; until US-06-22-api `project.archived` stands in for the Goal's own flag | BR-019 D44, D43                             |
| R13 | Timezone of "completed during W"?                                                                    | W's own: the completion instant vs W's bounds from `weeks` (e.g. `dayBounds`); call fixed at SPECIFICATION. A future week holds no completion, so the exception only affects the current week     | BR-019 D44, WF-AC-42, ADR-014               |

## Questions for the human

### Q1 [rules] — blocking

- **Question:** A Goal completed during W, then reopened and archived (or its Project archived):
  its latest completion is in W but it is no longer Completed. Does the exception apply?
- **Why it matters:** whether the exception checks "latest completion in W" alone or also
  "status is Completed"; an AC-2 test case.
- **Recommended:** The exception applies only while the Goal is Completed; once reopened, an
  archive (own or Project) is its own cause and marks the plan. BR-019 names "a Goal completed
  during the plan's own week"; a reopened Goal is not completed.

### Q2 [data] — non-blocking

- **Question:** A Completed Goal with no `completed` row in `goal_transitions` (the table came on
  2026-12-03 without a backfill; `insertGoal({ status: 'completed' })` and the raw `UPDATE` in
  `get-weekly-plan.int-spec.ts` write none): marked or not?
- **Why it matters:** a missing latest completion needs one defined outcome.
- **Recommended:** Treat it as completed before the week: the plan is marked. No migration; such
  rows exist only in pre-release data and fixtures.

### Q3 [response] — non-blocking

- **Question:** Does `needsReview` become the overall mark (either reason), with the reasons and
  the per-Goal cause as new fields, or stay total-only beside a separate inactive-Goal flag?
- **Why it matters:** the delivered web reads `needsReview` (badge, status line); the field
  description and several tests name the total. Exact names are settled at SPECIFICATION.
- **Recommended:** `needsReview` = either reason (BRD Glossary "Needs Review" is one status),
  plus a reasons list (unallocated, inactive Goals) and a per-Goal cause flag; `unallocated` keeps
  showing the share. Same fields on the Version History item, set only on the `current` one of a
  current or future week.

## Needs an ADR

None. The `goals` contract read and the `weeks` calls stay within ADR-011, ADR-014 and the
module map's `focus` → `goals`, `focus` → `weeks` dependencies.

## Drift

None. The `needsReview` description in `weekly-plan.response.dto.ts` ("The total is below 100")
and the module map's `focus` row describe the code before D44; the spec updates the description,
the map row is updated at HUMAN_ACCEPTANCE.
