---
artifact_type: context
story: US-07-02-api
layer: api
version: 1
status: APPROVED
updated_at: 2026-12-23T09:39:01Z
produced_by: context-builder
inputs:
  - { path: docs/stories/epic-07/US-07-02-api/story.md, version: 1 }
rules:
  - { path: AGENTS.md, commit: d1c041a47c54 }
  - { path: apps/api/AGENTS.md, commit: cb8c0554cdef }
  - { path: apps/api/docs/api-patterns.md, commit: fa221db7ad01 }
  - { path: apps/api/docs/patterns/01-unit-of-work.md, commit: 327695232163 }
  - { path: apps/api/docs/patterns/03-tests.md, commit: f50d890b4edd }
  - { path: apps/api/docs/patterns/07-http-errors.md, commit: fa221db7ad01 }
  - { path: apps/api/docs/patterns/08-authentication.md, commit: 5cbca0676551 }
  - { path: docs/architecture/module-map.md, commit: fa221db7ad01 }
---

# US-07-02-api — Context

## Story in one line

The Dashboard read of US-07-01-api also gives, for each Focus Goal of both plan versions, the
Goal's current priority and manual progress and the minutes recorded on it in all weeks. It is a
read: no write, no new route, no new parameter.

Not here: insights (US-07-03-api); the panel, duration format and texts (US-07-03-web).

## Sources

### docs/product/archipelago-business-requirements.md

#### BR-010

> - **Rule:** Status (Active/Completed) and Archived are independent. **Mark as Completed** only for an Active, non-archived Goal at 100% with confirmation; reaching 100% never completes automatically. Completed locks progress and blocks new Contributions until **Reopen**, which keeps progress and creates no Progress Event. Completed Goals may still have metadata edited.

#### BR-016

> - **Rule:** Absolute integer 0–100; may increase or decrease without confirmation; unchanged value cannot be saved; independent of Contributions in both directions.

#### BR-019 — at most 100 Goals

> - **Rule:** At least 1 unique Focus Goal; each Planned Attention integer 1–100; total ≤100 (above blocks confirm/save), so the upper limit follows from the total: at most 100 Goals, and no other limit on their number (D46); total <100 is valid and marked **Needs Review** with the unallocated % shown.

#### BR-024

> - **Rule:** trackedMinutes = Σ minutes of all Contributions in week W. With a confirmed version V and trackedMinutes > 0: Actual(G) = 100·minutes(G)/tracked; Focus = 100·minutes(Goals ∈ V)/tracked; Unplanned = 100 − Focus. Classification is relative to the selected version (Original or Current). Progress never affects these values.

#### BR-028 — dates before the first week of use

> - **Rule (cont., D61):** Contributions dated before the first week of use (BR-014 accepts such dates) stay outside Reflection: they exist and are listed, and their weeks are never reviewed or finalized.

#### FR-036

> - **Acceptance criteria:** All Goals of the selected snapshot incl. Completed/Archived, with Project, status, optional Progress, link to Goal Details. Planned and Actual of a Goal are shown in the attention comparison (FR-035) and are not repeated in this panel (D74). Each Goal also shows the time recorded on it in the selected week and in all weeks (D73).

#### NFR-002

> - **Requirement:** Every read and write is authorized server-side against the user's Workspace; guessing IDs grants nothing; UI visibility is not authorization.

#### NFR-010 — latency and its data profile

> - **Requirement:** p95 API latency < 300 ms at 100 users; Dashboard first meaningful render < 2 s; Add Contribution completable in < 10 s by a returning user; availability best-effort; daily DB backup kept 30 days.
> - **Requirement (cont., D67):** The latency and render targets are measured on a fixed data profile: 100 accounts, each with 10 Projects, 50 Goals and 52 weeks of history with 20 Contributions a week. "First meaningful render" of the Dashboard is measured as Largest Contentful Paint.

#### D73

> - **Decision:** D73 — Each Goal of the Focus Goals section shows two durations in the format of D70: the time recorded on it in the selected week (the minutes its Actual share is calculated from) and the time recorded on it in all weeks. The all-time value is the sum of all Contributions of the Goal as it is now, also when the selected week is the Previous Week or is finalized; it is a display value and changes no share, deviation or insight, and the Original/Current choice does not change it. Affects FR-036, EPIC-07 (§5, AD-AC-54).

#### D74

> - **Decision:** D74 — The Focus Goals panel does not repeat Planned and Actual; they are shown in the attention comparison of FR-035. Affects FR-036, EPIC-07 §5 (no change there).

### docs/epics/EPIC-07_Alignment_Dashboard.md

#### §2 decision 9

> 9. Focus Goals includes all Goals in the selected confirmed snapshot, including Completed and Archived.

#### §3 — data, history, progress

> - Use only persisted Weekly Plan snapshots, Contributions, and Goal/Project data for the authenticated user's authorized workspace. Do not fabricate values in the product UI.

> - Goal completion/archive changes do not remove a Goal from previously confirmed snapshots. Historical Goal labels/statuses remain viewable subject to authorization.

> - Goal Progress Events and manual progress percentage do not enter attention calculations. Progress changes can trigger a refresh of Goal presentation only.

#### §5 — Focus Goals section

> - Focus Goals: all Goals in selected snapshot with Project, status, optional manual Progress (distinct from Actual), and navigation to Goal Details. Each Goal also shows the time recorded on it in the selected week and in all weeks (BRD D73, AD-AC-54).

#### AD-05

> **AD-05 — View Focus Goals.** Inspect selected snapshot's Goals → see Project, lifecycle status, Planned/Actual and optional independent Progress → Completed/Archived remain visible.

#### AD-AC-05

> - **AD-AC-05:** All metrics use real persisted data; no invented Dashboard values.

#### AD-AC-13

> - **AD-AC-13:** Actual Attention uses exact integer contribution minutes and all-week denominator.

#### AD-AC-18

> - **AD-AC-18:** Progress Events do not alter Actual Attention or Tracked Time.

#### AD-AC-22

> - **AD-AC-22:** All Goals in selected confirmed snapshot remain visible, including Completed/Archived.

#### AD-AC-54

> - **AD-AC-54:** Each Goal of the Focus Goals section shows, in the ADR-020 duration format, the time recorded on it in the selected week — the minutes its Actual share is calculated from, `0 min` when there are none — and the time recorded on it in all weeks. The all-time value is the sum of all Contributions of the Goal as it is now, also for the Previous Week and for a finalized week; it changes no share, deviation or insight, and the Original/Current choice does not change it (BRD D73).

#### §9 — Projects, Goals, Progress

> - **EPIC-02 Projects:** Project labels and priority may appear in Goal context. Project archive status must not erase a Goal from a historical confirmed snapshot.

> - **EPIC-03 Goals:** Active, Completed, and Archived Goals remain visible where included in selected plan snapshot; navigation respects access control. Goal Progress is a separate manual metric.

> - **EPIC-05 Progress Tracking:** Progress Events may change displayed Goal progress/status but do not change attention denominators, plan snapshots, or Actual percentages.

#### §10 cases 3, 14

> 3. A Goal is Completed or Archived after plan confirmation; keep it in relevant historical snapshot.

> 14. Changes to Progress without Contributions do not change Actual Attention.

#### §11 — aggregation and reuse

> - Aggregate minutes in the backend or a well-tested shared service; avoid client-only floating-point accumulation and avoid rounding intermediate ratios.

> - Reuse the attention calculation contract introduced with EPIC-06: `WeekAttention.of` of the `analytics` module (D-06-23, module map; EPIC-06 §8); the Dashboard read model adds summaries and insights on top of it and does not recompute the shares its own way.

### docs/adr/ADR-011-workspace-scoping.md

#### Decision — resolution

> - **Resolution.** The `workspaces` module publishes one application contract that returns the
>   caller's Workspace for a `userId` inside the caller's transaction. A use case takes
>   `principal.userId` (`@CurrentPrincipal()`, api-patterns §8), resolves the Workspace through that
>   contract, and passes `workspaceId` on. No endpoint accepts a Workspace ID from the URL, query or
>   body.

#### Decision — indexes

>   `workspace_id` equals its parent's; where both tables belong to one module this is enforced by a
>   composite foreign key `(parent_id, workspace_id)`. Indexes and unique constraints that scope by
>   Workspace start with `workspace_id`.

#### Decision — lists and searches

> - **Lists and searches** always filter by `workspace_id`. They never return a row of another
>   Workspace and never answer `403`.

#### Decision — tests

> - **Tests.** Every module has an integration or e2e test that reads and mutates each of its
>   resources as a user of another Workspace and expects `403`, and lists them and expects an empty
>   result.

### docs/stories/epic-06/decisions.md

#### D-06-23

> - **Status:** DECIDED
> - **Decision:** A new module `analytics` (`apps/api/src/modules/analytics/`) owns the calculation
>   of Actual, Focus and Unplanned Attention and publishes it as one application contract, which
>   EPIC-07 and EPIC-08 reuse (epic §8 "One owner"). It depends on the contracts of `contributions`,
>   `focus`, `goals`, `weeks` and `workspaces`; none of them imports `analytics`. The owner's
>   approval replaces an ADR; the module map row is added at HUMAN_ACCEPTANCE of US-06-11-api.
> - **Source:** owner, 2026-12-16 ("New analytics module (Recommended)"), clarification of
>   US-06-11-api Q1
> - **Affects:** US-06-11-api, US-06-11-web, EPIC-07, EPIC-08

### docs/stories/epic-07/decisions.md

#### D-07-01 — items 1, 2

>   1. The api comes first as one Dashboard read model of the `analytics` module, built in three
>      steps: the week, its status and both versions with deviations (US-07-01-api), the Goals'
>      details and recorded time (US-07-02-api), the insights (US-07-03-api). Shares come from
>      `WeekAttention.of` (D-06-23); deviations and insight rules are the api's, texts and rounding
>      the web's.
>   2. US-07-01-api and US-07-02-api are `risk: high` by the rule "spans more than one backend
>      module": the first adds a read to `weeks`, the second widens what the `goals` and
>      `contributions` contracts answer, and every other story and EPIC-08 rest on the first, as on
>      US-06-11-api. US-07-03-api stays inside `analytics` and is `normal`. The owner may lower the
>      second: it is a read and changes no rule of those modules.

## Existing code

Paths are under `apps/api/`.

| What | Where | Use |
| --- | --- | --- |
| `GET /analytics/dashboard` (`getDashboard`) | `src/modules/analytics/presentation/analytics.controller.ts` | The answer this story extends; errors and authorization stay as in the dependency's spec |
| `GetDashboard`, `DashboardFocusGoalRead` | `src/modules/analytics/application/get-dashboard.ts` | One `UnitOfWork.run`; adds `deviation` to the Focus Goal rows of `WeekAttention.of` |
| `DashboardFocusGoalResponseDto`, `dashboardVersionOf` | `src/modules/analytics/presentation/dashboard.response.dto.ts` | Dashboard-only Focus Goal row: the place for the new fields |
| `WeekAttention.of` | `src/modules/analytics/application/week-attention.ts` | Shared with `GET /analytics/weeks/{week}/attention` and later EPIC-08; gives `name`, `completed`, `archived`, `project`, `minutes` of each row |
| `ContributionMinutes.byGoal({ workspaceId, from, before }, tx)` | `src/modules/contributions/application/contribution-minutes.ts`, exported by `contracts/` | Minutes per Goal over a date range. The all-time read is new beside it |
| `ContributionRepository.minutesByGoal` | port in `application/contribution-repository.ts`, SQL in `infrastructure/prisma-contribution-repository.ts` | Model of the grouped query: `SUM(duration_minutes)::bigint`, `Number(...)`, `workspace_id` filter, no Goal-state filter |
| `GoalReferences.summariesOf` → `GoalSummary` | `src/modules/goals/application/goal-references.ts` | Name, flags and Project; no priority, no progress |
| `GoalReferences.prioritiesOf` → `{ goalPriority, projectPriority }` | same file | Priority in any Goal state, no lock; also reads the Projects' priorities (two queries) |
| `goals.progress`, `goals.priority` | `prisma/schema.prisma`, model `Goal` | `SMALLINT NOT NULL`, progress default 0; the live values |
| `Priority`, `PRIORITIES`, `priorityFromColumn` | `src/common/priority.ts` | `P1`…`P3`; the column holds 1…3, mapped only in the adapter |
| `GoalResponseDto.priority`, `.progress` | `src/modules/goals/presentation/goal.response.dto.ts` | Model of the two OpenAPI properties |
| `PATCH /goals/{id}/progress` | `src/modules/goals/presentation/goals.controller.ts` | The progress update of AC-4 |
| `analytics-dashboard.e2e-spec.ts`, `openapi.e2e-spec.ts` | `test/` | Extend; the drift check needs `openapi:generate` (pattern 07) |
| `prisma-contribution-repository.minutes.int-spec.ts` | `src/modules/contributions/infrastructure/` | Model for the all-time sum: Goal states, another Workspace |
| `insertContribution`, `insertPlanVersion`, `seedGoals`, `insertWeek`, `weekCaller` | `test/support/` | Fixtures: any date, a second version, a finalized week, a chosen first week |

Facts that are easy to miss:

- **Already delivered.** The Focus Goal row has the name, Project, state and week minutes (0 when
  there are none), so AC-2 and part of AC-1 hold before this story. New are the priority, the
  progress and the all-time minutes. A test of the delivered part cannot be red first.
- **`GoalSummary` leaks into `GET /contributions`.** `list-contributions.ts` builds
  `{ project, ...goal }` from the summary and `contribution-page.response.dto.ts` passes
  `goal: item.goal` on. A field added to `GoalSummary` appears in that response unless the mapping
  names its fields. That response must not change. The attention route and the `focus` plan rows
  name their fields.
- **The attention route must not change or pay for this.** A query added to `WeekAttention.of` also
  runs for the Weekly Focus Comparison.
- **Two versions, up to 200 Goals.** The cap of 100 is per version; Original and Current may hold
  different Goals. One read over the union of both gives AC-3 the same value in both versions.
- **A Goal without Contributions has no row** in a grouped sum: its all-time value must be 0.
- **No index starts with the Goal.** `contributions` has `(workspace_id, date DESC, id DESC)` and
  `(workspace_id, request_id)`. The all-time sum can use the first only by Workspace and then reads
  that Workspace's whole history (about 1,040 rows a year in the D67 profile). `apps/api/AGENTS.md`
  → Queries asks for an index or the reason why none is needed: PLANNING decides.
- **Two sums, two snapshots.** Under `READ COMMITTED` the week and the all-time minutes come from
  separate statements. A Contribution deleted between them can give an all-time value below the
  week's.
- **Tests that the change can touch.** Exact-body cases of `analytics-dashboard.e2e-spec.ts`. The
  `GoalReferences` and `ContributionMinutes` fakes in `get-dashboard.spec.ts`. With a new method on
  `ContributionRepository`, its fakes in five specs of `contributions/application`. With a change
  in `goals`, the `GoalRepository` fakes in its specs and in `test/support/goal-*.ts`.
- **Open note of US-07-01-api (`review.md`, F1, non-blocking).** `dashboardVersionOf` maps the Focus
  rows twice; the finding suggests tidying it, optionally, when this story changes these rows.

## Answered by the repository

| # | Question | Answer | Source |
| --- | --- | --- | --- |
| R1 | Whose priority? | The Goal's own; the Project keeps `id`, `name`, `archived` | AC-1 ("the Goal's … priority") |
| R2 | Can progress be absent ("optional Progress")? | No: every Goal has an integer 0–100, 0 at first | BR-016; `goals.progress` is `NOT NULL DEFAULT 0` |
| R3 | Which progress, priority and state does the previous or a finalized week give? | The values as they are now, not those of that week | AC-1; epic §3 |
| R4 | Does the all-time sum stop at the selected week, or change after finalization? | It covers every Contribution of the Goal as it is now, for each period | AC-3; D73; AD-AC-54 |
| R5 | Do Goals outside the version (`unplannedGoals`) get the new fields? | No, only Focus Goals | AC-1…AC-3; D73; AD-AC-54 |
| R6 | And a week without a confirmed plan? | Both versions stay `null`, no row per Goal | dependency spec, AC-3 |
| R7 | In which unit is recorded time given? | Whole minutes; the web formats them | D-07-01 item 1; the `minutes` field |
| R8 | New errors, `403` or `404`? | None: no ID is accepted, the Workspace comes from the principal | ADR-011; dependency spec → Authorization |
| R9 | May `analytics` read this from the other modules? | Yes, through the `goals` and `contributions` contracts it already uses; no new dependency | D-06-23; module map |

## Questions for the human

None: the story, D73, D74 and the dependency's spec settle the behaviour. R1–R9 can be vetoed at
`CLARIFICATION`.

## Needs an ADR

None.

## Drift

- PRD §10 does not list a Goal's recorded time in the week and in all weeks; BRD FR-036 (D73) and
  the epic (AD-AC-54) win.
