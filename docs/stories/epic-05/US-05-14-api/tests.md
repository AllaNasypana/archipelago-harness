---
artifact_type: test_report
story: US-05-14-api
layer: api
version: 1
status: APPROVED
updated_at: 2026-12-14T16:15:42Z
produced_by: test-writer
inputs:
  - { path: docs/stories/epic-05/US-05-14-api/story.md, version: 2 }
  - { path: docs/stories/epic-05/US-05-14-api/spec.md, version: 2 }
  - { path: docs/stories/epic-05/US-05-14-api/plan.md, version: 1 }
---

# US-05-14-api — Tests

Paths: `GR` = `apps/api/src/modules/goals/application/goal-references`; `C` =
`apps/api/src/modules/contributions/application/`; `E` = `apps/api/test/`. `update` = an existing
file changed to the plan's expectation. No new file, no stub: the tests reach their assertions
against the current code.

## Tests

| AC (Matrix) | Test file | Test name (short) | Level |
| --- | --- | --- | --- |
| AC-1, AC-3 (M1) | `GR.spec.ts` | refuses a Completed, non-archived Goal before any date check or history | unit, update |
| AC-1 (M2) | `E/contributions-update.e2e-spec.ts` | 409 goal_completed, Note-only included; row and revision unchanged | e2e, update |
| AC-2 (M3) | `C/delete-contribution.int-spec.ts` | refuses a Completed Goal with GoalCompletedError, row stays | int, update |
| AC-3 (M3) | `C/delete-contribution.int-spec.ts` | archived reasons and finalized week before a Completed Goal | int, update |
| AC-2 (M4) | `E/contributions-delete.e2e-spec.ts` | 409 goal_completed; row and revision unchanged | e2e, update |
| AC-3 (M5) | `GR.spec.ts` | it.each: Project archived and Goal Completed, the Project reason wins | unit, update |
| AC-3 (M6) | `GR.race.int-spec.ts` | (b) Complete Goal first: refused with GoalCompletedError once Complete commits | int, update |
| AC-3 (M6) | `GR.int-spec.ts` | refuses a Completed Goal even on a date it was Active; Completed Goal for date null | int, update |
| AC-3 (M7) | `E/contributions-update.e2e-spec.ts` | on a Completed Goal: date_in_future, week_finalized (stored, destination), project_archived, goal_archived win; goal_completed over goal_not_active_on_date and stale_write | e2e, update |
| AC-3 (M8) | `E/contributions-delete.e2e-spec.ts` | on a Completed Goal: week_finalized, project_archived, goal_archived win; deleted ID is 404 | e2e, update |
| AC-3 (M9) | both e2e files above | 403 forbidden, never goal_completed, for a foreign Contribution | e2e, update |
| AC-4 (M10) | `GR.spec.ts` | Reopened Goal: refused for a Completed-all-day date; accepted for an Active date; history skipped before creation | unit, update |
| AC-4 (M11) | `GR.int-spec.ts` | same three on PostgreSQL; date null on an Active Goal with no Active day (F4) | int, update |
| AC-4 (M12) | `E/contributions-lifecycle.e2e-spec.ts` | scenario 4: refused while Completed, Reopen, edit 200, delete 204 | e2e, update |
| AC-4 (M13) | `E/goals-progress-independence.e2e-spec.ts` | edit then delete on an Active Goal at 100% | e2e, update |
| AC-4 (M14) | `E/contributions-create.e2e-spec.ts` | unchanged; stays green | e2e |
| AC-5 (M15) | `goals/infrastructure/prisma-goal-repository.references.int-spec.ts` | summariesOf rows carry completed (Active, Completed, archived, both) | int, update |
| AC-5 (M16) | `GR.spec.ts`, `C/list-contributions.spec.ts` | summaries and list items carry completed | unit, update |
| AC-5 (M17) | `E/contributions-list.e2e-spec.ts` | goal exactly { id, name, archived, completed }; Completed, archived, archived Project, both | e2e, update |
| AC-5 (M18) | `E/openapi.e2e-spec.ts` | ContributionGoalDto required incl. boolean completed; goal_completed on PATCH and DELETE 409 | e2e, update |

Also touched: `E/support/goal-references-fakes.ts` (`goalRows` type gains `completed`; setup only).
F4: the int date-null case uses an Active Goal whose history is `[['archived', CREATED]]`; the test
first shows a date check refuses it (`GoalNotActiveOnDateError`), then that date null resolves.

## Stubs

None.

## Red run

- `pnpm exec vitest run <unit files>`: exit 1; 2 fail, 63 pass.
  - `GR.spec.ts` "refuses a Completed, non-archived Goal…": promise resolved instead of rejecting.
  - `GR.spec.ts` "reads Goals once…": summary lacks `completed` (4 keys → 5).
- `pnpm test:int`: exit 1; 4 fail, 815 pass.
  - `delete-contribution.int-spec.ts` "refuses a Completed Goal…": resolved instead of rejecting.
  - `goal-references.int-spec.ts` "refuses a Completed… even on a date it was Active…": resolved.
  - `goal-references.int-spec.ts` "refuses a Completed Goal, also for date null": resolved.
  - `goal-references.race.int-spec.ts` "(b) Complete Goal first…": resolved instead of rejecting.
  - `prisma-goal-repository.references.int-spec.ts` "summariesOf answers … completed flags": rows lack `completed`.
- `pnpm test:e2e`: exit 1; 11 fail, 1057 pass.
  - update: "answers 409 goal_completed…" 204/200 → 409; "goal_completed wins over goal_not_active_on_date": got `goal_not_active_on_date`; "…over stale_write": got `stale_write`.
  - delete: "answers 409 goal_completed…": 204 → 409.
  - lifecycle: scenario 4: 200 → 409 on the first edit.
  - list: "carries date, duration…", "lists the Contributions of a Completed Goal…", "answers completed true…": `goal` lacks `completed`.
  - openapi: "defines ContributionListItemDto…" required lacks `completed`; PATCH and DELETE 409 text lacks `goal_completed`.

## Green on entry

Pass now because the behavior already holds or the test only pins an order the code already has;
each must stay green after IMPLEMENTATION.

| Test | Reason |
| --- | --- |
| `GR.spec.ts` it.each "Project archived and Goal Completed: the Project reason wins" | Project check already precedes Completed (D-05-26) |
| `GR.spec.ts`, `GR.int-spec.ts` Reopened Goal cases (3 + 3, date null) | A Reopened Goal is Active; date-check intent kept, no code change needed |
| `C/list-contributions.spec.ts` | The fake `GoalReferences` returns `completed`; `ListContributions` spreads `goal` unchanged (type only) |
| `C/delete-contribution.int-spec.ts` archived reasons and finalized week | Those refusals already precede the Goal state |
| update/delete e2e: `date_in_future`, `week_finalized`, `project_archived`, `goal_archived` wins; 404 deleted ID; 403 foreign | Existing precedence; `goal_completed` is not yet reachable, so these guard the order |
| `E/goals-progress-independence.e2e-spec.ts` Active Goal at 100% | Intent of §2.1 rule 9 on an Active Goal |
| `E/openapi.e2e-spec.ts` drift check vs `packages/api-client/openapi.json` | Code and client still agree; it turns red after the DTO change until `openapi:generate` runs (Plan → Changes 9) |

## Test file hashes

| Test file | SHA-256 |
| --- | --- |
| apps/api/src/modules/contributions/application/delete-contribution.int-spec.ts | 005afdeb0ba35901fcf285f3ea33911b79f568137505216e3e9fedece626bfd1 |
| apps/api/src/modules/contributions/application/list-contributions.spec.ts | b81e71d8cd5483e8adf266a9d458cbf7c32ca31ae2ff7335f1f2ececabb1475a |
| apps/api/src/modules/goals/application/goal-references.int-spec.ts | 369f27908e68ad8821829baa79d4175ea8be1b574755e975f384ff1f5f1d8373 |
| apps/api/src/modules/goals/application/goal-references.race.int-spec.ts | a299701610b4098921c645406d23bdc98399ae8a4cf29fbdc0b44b31e1d68168 |
| apps/api/src/modules/goals/application/goal-references.spec.ts | 9bfe8beff645d0b5dfc150128b960951613321b60ebcab1c9e8e2e0252c4df04 |
| apps/api/src/modules/goals/infrastructure/prisma-goal-repository.references.int-spec.ts | a4bab44695d03c09e44f6f3db8a1e2fce5626b65b27b97b77d85cc808fc1c283 |
| apps/api/test/contributions-delete.e2e-spec.ts | 79f062baf607a9bec253f34f55d133125f90a66a5e6a94a3f62b8d2c941f7c72 |
| apps/api/test/contributions-lifecycle.e2e-spec.ts | 83dcdc119c8a4c76bcf97faf56638a6b73f2a9d0052192d536c20e8995ee35a8 |
| apps/api/test/contributions-list.e2e-spec.ts | 7520575d29244cc3a54cfe85023483db6315eec3eb4a4429030d08e32470d8bd |
| apps/api/test/contributions-update.e2e-spec.ts | a51d082536df3ea5d6ccb5b5a34c971efa117112918d17d47d0df9ad877bbbce |
| apps/api/test/goals-progress-independence.e2e-spec.ts | fef390f1f0d7578835d4cf4e25fece2611bf13222824d40cac6fca572ad7917b |
| apps/api/test/openapi.e2e-spec.ts | 70f4fed7bbe05825c0f5518def30e94bd3e30c1914705036542343ad933b458e |
| apps/api/test/support/goal-references-fakes.ts | 6092fbfffa113b0a45f9293ce6c182e0e0ef59c1370cbea92dad958d385c0819 |
