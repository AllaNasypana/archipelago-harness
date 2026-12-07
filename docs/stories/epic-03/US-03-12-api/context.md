---
artifact_type: context
story: US-03-12-api
layer: api
version: 1
status: APPROVED
updated_at: 2026-12-04T11:07:19Z
produced_by: context-builder
inputs:
  - { path: docs/stories/epic-03/US-03-12-api/story.md, version: 2 }
rules:
  - { path: AGENTS.md, commit: d9920eda5a3f }
  - { path: apps/api/AGENTS.md, commit: 6713c3d23d6b }
  - { path: apps/api/docs/api-patterns.md, commit: b6de1b9b17ff }
  - { path: docs/architecture/module-map.md, commit: b6de1b9b17ff }
  - { path: apps/api/docs/patterns/01-unit-of-work.md, commit: a9dd6f552ed6 }
  - { path: apps/api/docs/patterns/03-tests.md, commit: 876a4643c716 }
  - { path: apps/api/docs/patterns/07-http-errors.md, commit: 69b342d1171d }
  - { path: apps/api/docs/patterns/08-authentication.md, commit: 8ec7c99ebc6d }
---

# US-03-12-api — Context

## Story in one line

The `goals` module reports, on the Goal read, whether a Goal is Overdue: Active, not archived,
with a Deadline before "today" of its Workspace, where "today" comes only from the `weeks`
contract `WeekCalendar.today` delivered by US-03-11-api. It is a computed, read-only flag: it
never writes the Goal, its status, archive flag or `version`.

## Sources

### docs/product/archipelago-business-requirements.md

#### FR-021

> - **Acceptance criteria:** Given an Active, non-archived Goal with Deadline before today, then "Overdue" is shown without changing status; Completed or Archived Goals never show it.

#### D13 (Q14)

> - **Decision:** D13 — "Overdue" is shown only for Active, non-archived Goals whose Deadline is before today (profile timezone). Affects FR-021.

#### BR-018 (week timezone, which zone "today" is in)

> - **Rule:** Week = [Monday 00:00, next Monday 00:00) in the week's snapshotted IANA timezone; profile timezone change applies from the next calendar week and never re-buckets history. Week ID = local Monday date.

#### FR-008 (timezone drives "today")

> - **Description:** View/edit Full Name and Timezone; timezone drives week boundaries and "today".

#### BR-009 (archived Project does not change Goal flags)

> - **Rule:** Active ⇄ Archived; no Delete. Archived Project is read-only; blocks new Goals, new/edited/deleted Contributions and Progress updates for its Goals; does not change Goal status/flags or Weekly Focus; restore is immediate and does not restore archived Goals.

#### NFR-002

> - **Requirement:** Every read and write is authorized server-side against the user's Workspace; guessing IDs grants nothing; UI visibility is not authorization.

### docs/epics/EPIC-03_Goals_Management.md

#### §2.5 Deadline and Overdue

> - Deadline is optional and can be in the past.
> - A past deadline may produce an **Overdue** indicator, but never automatically changes Goal status.
> - The Overdue indicator is shown only for Active, non-archived Goals whose Deadline is before today in the profile timezone; Completed and Archived Goals never show it (D13).

#### §2.4 archived parent

> - An archived parent Project prevents editing Goal metadata, adding Contributions, updating progress, completing, reopening or restoring the Goal while the parent remains archived. The child's own status and archive flag are unchanged.

#### GOAL-AC-38

> - **GOAL-AC-38:** An Overdue indicator does not automatically modify Goal status.

#### GOAL-AC-39

> - **GOAL-AC-39:** Every read and mutation is authorized for the correct Workspace; cross-Workspace access is rejected.

#### §7 Overdue and "today"

> - **Overdue and "today":** the Overdue indicator (§2.5) compares the Deadline with today in the profile timezone. "Today" comes from the `weeks` module contract (ADR-014), which owns timezone arithmetic; the story that shows Overdue depends on the first slice of that module, so the backlog orders it accordingly. Workspace scoping, `version` and the list envelope follow ADR-011, ADR-012 and ADR-013.

### docs/stories/epic-03/decisions.md

#### D-03-03

> This epic slices the first part of `weeks` (US-03-11-api): the timezone history per Workspace, its first entry at registration, the backfill for existing Workspaces from the account timezone, and the "today" contract; then Overdue (US-03-12-api, US-03-12-web).

#### D-03-15 (Goal response shape)

> - **Decision:** A Goal in an API response is `{ id, projectId, name (stored form), description: string | null, priority: "P1"|"P2"|"P3", status: "active"|"completed", archived: boolean, progress: integer 0–100, deadline: "YYYY-MM-DD" | null, version, createdAt }`.

#### D-03-17 (details shape and the endpoints that return it)

> - **Decision:** The Goal details shape is the D-03-15 shape unchanged (`projectId` kept) plus `project: { id, name (stored form), archived: boolean }`, read through the `projects` contract. `GET /goals/:id` and every later single-Goal endpoint (Edit, Archive, Restore, Complete, Reopen) return it; Create keeps the base D-03-15 shape as delivered by US-03-01-api.

#### D-03-21 (the Goal's own flag only)

> - **Decision:** The archive view of the Goals list read (`active` default, `archived`, `all`) filters only the Goal's own archive flag.

#### D-03-22 (list item = the same DTO)

> - **Decision:** An item of the Goals list read is the D-03-17 Goal details shape (D-03-15 plus `project: { id, name, archived }`), the same DTO as `GET /goals/:id`.

#### D-03-33 (which entry owns now)

> - **Decision:** For an instant, the Workspace's timezone is that of the entry whose `effective_from_week` Monday 00:00, taken in the entry's **own** timezone, is the latest instant ≤ the given instant.

### docs/adr/ADR-014-weeks-module.md

#### Decision — "today"

> - "Today" for a Workspace is the current instant (`Clock`) in the timezone of the week that contains it.

#### Decision — contract row

> | the week containing an instant | Progress Event timestamp → week; "current week"; "today" |

#### Decision — web never computes "today"

> The browser and the BFF never compute week boundaries or "today". They send local dates (`YYYY-MM-DD`) and receive the week and its status from the API read models.

### docs/adr/ADR-017-date-library.md

#### Decision — other modules

> - **Other modules** do no timezone arithmetic. They ask the `weeks` contract (ADR-014).

### docs/adr/ADR-006-date-time-handling.md

#### Decision — calendar dates

> - **Calendar dates** (a day, e.g. a week's local Monday): PostgreSQL `date`, a `YYYY-MM-DD` string in code and on the wire, never a `Date`.

#### Decision — "Now"

> - **"Now"** comes from an injectable `Clock` port (`now(): Date`) in `src/common/`; domain and application code never call `new Date()` / `Date.now()` directly, so tests control time.

#### Consequences — tests

> - Tests of time-dependent rules use a fake `Clock`, not timers or real waits, wherever possible.

### docs/adr/ADR-011-workspace-scoping.md

#### Decision — single resource by ID

> - **A single resource by ID** is loaded by ID, then checked:

### docs/adr/ADR-012-optimistic-concurrency.md

#### Decision — Read

> - **Read.** Every response DTO of such a resource includes `version`.

### docs/adr/ADR-008-api-error-format.md

#### Decision — unknown errors

> Unknown errors become `500 internal_error` and are logged per ADR-007 with the error, never the request body.

## Existing code

| What                                                                                                                                                                                                         | Where                                                                            | Use                                                                                                               |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------- |
| `WeekCalendar.today(workspaceId, tx): Promise<string>` (`YYYY-MM-DD`); throws a plain `Error` when no entry owns now (US-03-11-api AC-7 → `500`)                                                             | `apps/api/src/modules/weeks/contracts/index.ts` → `application/week-calendar.ts` | the only source of "today"; call inside the read's Unit of Work                                                   |
| `WeeksModule` exports `WeekCalendar`; provides its own `Clock` (`SystemClock`)                                                                                                                               | `apps/api/src/modules/weeks/weeks.module.ts`                                     | `GoalsModule` imports it (not imported yet)                                                                       |
| `WeekCalendar` constructor `(clock: Clock, history: TimeZoneHistoryRepository)`; domain `todayOf(entries, now)`                                                                                              | `modules/weeks/application/`, `modules/weeks/domain/week.ts`                     | AC-4: a unit test builds it with a fake `Clock` and an in-memory history, or fakes `WeekCalendar` in the use case |
| `GetGoal.execute({ userId, goalId }): Promise<GoalDetailsView>` — `CallerWorkspace.of` → `findById` → `assertWorkspaceResource` → `ProjectReferences.summaryOf`, one Unit of Work                            | `modules/goals/application/get-goal.ts`                                          | the read that gains the flag; `workspaceId` is already resolved there                                             |
| `GoalView`, `GoalDetailsView` (`deadline: string \| null`, `status`, `archived`)                                                                                                                             | `modules/goals/application/goal-repository.ts`                                   | inputs of the Overdue rule                                                                                        |
| `GoalResponseDto`, `GoalDetailsResponseDto.from(view)` — used by `GET /goals/:id`, `PATCH /goals/:id`, `POST /goals/:id/{archive,restore,complete,reopen}` and every list item (`goal-page.response.dto.ts`) | `modules/goals/presentation/goal.response.dto.ts`, `goals.controller.ts`         | changing this class changes all seven responses (Q1)                                                              |
| `GoalStatus` (`'active' \| 'completed'`)                                                                                                                                                                     | `modules/goals/domain/goal-filters.ts`                                           | the Active check                                                                                                  |
| Fake-clock unit specs of "today" (Kyiv DST, west/east of UTC, Kathmandu)                                                                                                                                     | `modules/weeks/domain/week.spec.ts`, `application/week-calendar.spec.ts`         | reuse their instants for AC-4                                                                                     |

## Answered by the repository

| #   | Question                                                           | Answer                                                                                                                                                                                                              | Source                                    |
| --- | ------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------- |
| R1  | In which timezone is "today"?                                      | The zone of the week that contains now (the timezone-history entry that owns now); a profile change applies only from the next week, so this is D13's "profile timezone"                                            | ADR-014 "Today", BR-018, FR-008, D-03-33  |
| R2  | How does `goals` get "today"?                                      | `WeekCalendar.today(workspaceId, tx)` from `weeks/contracts`, in `GetGoal`'s Unit of Work; `goals` imports no `Temporal`. Comparing two `YYYY-MM-DD` strings is a calendar-date comparison, not timezone arithmetic | ADR-014, ADR-017 "Other modules", ADR-006 |
| R3  | Is `goals` → `weeks` an allowed dependency?                        | Yes, one way; module map names `goals` (progress) → `weeks`, and epic §7 + D-03-03 sanction it for Overdue. The module-map dependency line may be widened at HUMAN_ACCEPTANCE (see Drift)                           | module map, epic §7, D-03-03              |
| R4  | Deadline today, in the future or `null`; Completed; archived Goal? | Not Overdue ("before today", Active, non-archived)                                                                                                                                                                  | FR-021, D13, epic §2.5                    |
| R5  | No timezone entry for the Workspace?                               | `today` throws → `500 internal_error`; no fallback zone. The backfill (D-03-32) gives every Workspace an entry                                                                                                      | US-03-11-api AC-7, ADR-008                |
| R6  | AC-3: status, archive flag, `version` untouched?                   | The flag is computed on read; no write path. A test reads an Overdue Goal and asserts the stored row (status, `archived_at`, `version`) is unchanged                                                                | GOAL-AC-38, ADR-012 Read                  |
| R7  | Cross-Workspace read?                                              | Unchanged `404 goal_not_found` / `403 forbidden` order of `GetGoal`; the flag adds no new path                                                                                                                      | ADR-011, NFR-002, GOAL-AC-39              |
| R8  | Does the web compute Overdue?                                      | Never; the api reports it (US-03-12-web AC-2)                                                                                                                                                                       | ADR-014 Web                               |
| R9  | Does the list show Overdue?                                        | No: Goal Details only (story Notes, design README → EPIC-03 "Overdue"); what the list _response_ carries is Q1                                                                                                      | story.md                                  |
| R10 | Is a mutation's response what Goal Details shows afterwards?       | No: Goal Details re-reads by `router.refresh()` after every transition and Edit returns to the page that re-reads                                                                                                   | module map, `goals` web row               |

## Questions for the human

### Q1 [response] — blocking

- **Question:** Where does the Overdue flag appear? D-03-17 makes `GET /goals/:id` and the five
  single-Goal mutations return one details shape, and D-03-22 makes each list item "the same DTO
  as `GET /goals/:id`"; the story says only the by-ID read gains the flag.
  - (a) **Recommended:** only `GET /goals/:id`: a response DTO that extends the details shape
    with `overdue`; the list items and the mutation responses stay as they are. Amends D-03-17
    and D-03-22 for this one field.
  - (b) `overdue` on the shared details shape everywhere: "today" is read once per list request
    and in each of the five mutation use cases.
- **Why it matters:** (b) adds `WeekCalendar` to six more use cases, their tests and the OpenAPI
  of the list and mutations; (a) keeps the story to one read.
- **Recommended:** (a). No screen reads the flag from a list or a mutation (R9, R10), and (a)
  matches the story's scope.

### Q2 [response] — blocking

- **Question:** The field: `overdue: boolean`, always present (`false` when not Overdue), in the
  OpenAPI of `getGoal`?
- **Why it matters:** fixes the DTO, the generated client and the web story's input.
- **Recommended:** yes — a required boolean, named like `archived`; no nullable or derived date.

### Q3 [rules] — non-blocking

- **Question:** Can an Active, non-archived Goal of an archived Project be Overdue?
  FR-021 and D13 name only the Goal's own state; BR-009 and epic §2.4 say an archived Project
  does not change the Goal's status or flags; D-03-21 already reads the Goal's own flag only.
- **Why it matters:** one rule branch and its test; what Goal Details of a parent-archived Goal
  shows.
- **Recommended:** yes — the Goal's own state alone decides (D13 literally, as the story notes
  propose).

## Needs an ADR

None. "Today" (ADR-014, ADR-017), date formats and `Clock` (ADR-006), scoping (ADR-011) and the
error format (ADR-008) are decided.

## Drift

- `docs/architecture/module-map.md` lists `goals (progress)` among the modules that depend on
  `weeks`; Overdue is a second, non-progress use. Epic §7 and D-03-03 (higher) sanction it; the
  line may be widened to `goals` at this story's HUMAN_ACCEPTANCE.
- Epic §2.5 and D13 say "profile timezone"; ADR-014 resolves it to the timezone of the current
  week, which equals the profile timezone except in the week after a change (BR-018). No
  conflict: BR-018 wins and ADR-014 implements it.
