---
artifact_type: test_report
story: US-06-21-api
layer: api
version: 1
status: APPROVED
updated_at: 2026-12-19T09:04:14Z
produced_by: test-writer
inputs:
  - { path: docs/stories/epic-06/US-06-21-api/story.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-21-api/spec.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-21-api/plan.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-20-api/spec.md, version: 4 }
---

# US-06-21-api — Test report

Paths under `apps/api/`; `m/` = `src/modules/`. One row per file; every test name carries its AC tag.

## Tests

| AC | Test file | What it proves | Level |
| -- | --------- | -------------- | ----- |
| AC-1..4 | `m/focus/application/affected-weeks.spec.ts` | weeks named ascending with `weekEnd`; range bounds (current Monday, +4 weeks); no plan: no `dayBounds`, no completion read; no facts: no query; completed before (D-06-31), in the week (exempt), none recorded, reopened then archived (D-06-30), archived Project; week held with a Goal that stays active not named; each week in its own zone (Kiritimati) | unit |
| AC-1, 4, 5 | `m/focus/application/get-project-archive-impact.spec.ts` | facts `archived:false`/`projectArchived:true`, completions read for Completed only; `goalCount`; none left: 0; call order in one transaction; 404/403 pass through | unit |
| AC-2, 4, 5 | `m/focus/application/get-goal-archive-impact.spec.ts` | facts `archived:true` with live flags; completion only when Completed (value or null); order; 404/403 | unit |
| AC-3, 4, 5 | `m/focus/application/get-goal-completion-impact.spec.ts` | Active: `completed:true` at `Clock.now()` read once; Completed (A1): recorded completion or null; live archive flags; `staysInCurrentWeek` true/false/none; order; 404/403 | unit |
| AC-1, 4, 5 | `m/goals/application/goal-references.spec.ts` | `unarchivedOfProject`: `stateOf` first, repository with caller Workspace, `goalId`/`completed` mapping, archived Project: `[]` and no repository call, 404/403 pass | unit, update |
| AC-1, 4, 5 | `m/projects/application/project-references.spec.ts` | `stateOf`: archived flag, no `findForShare`, 404, 403 | unit, update |
| AC-5 | `m/focus/presentation/impact-params.dto.spec.ts` | both DTOs: non-UUID, 35 chars, non-hex, empty, missing: `is_uuid`; v4 and nil accepted (each paired with a reject) | unit |
| AC-1..4 | `m/focus/presentation/impact.response.dto.spec.ts` | exact keys per DTO; `from` maps weeks; empty list never null | unit |
| AC-1..3, 5 | `m/focus/infrastructure/prisma-weekly-plan-repository.int-spec.ts` | `findCurrentContaining`: Current version only, only the asked Goals, bounds inclusive, ascending, other Workspace ignored, rows unchanged | int, update |
| AC-1, 5 | `m/goals/infrastructure/prisma-goal-repository.references.int-spec.ts` | `unarchivedOfProject`: Active and Completed kept, archived omitted, other Project and foreign Workspace excluded, unknown: none | int, update |
| AC-1, 4, 5 | `m/goals/application/goal-references.int-spec.ts` | contract: Goals kept/omitted, archived Project `[]`, 404 unknown, 403 foreign | int, update |
| AC-1..5 | `m/focus/application/get-action-impact.int-spec.ts` | the three use cases on PostgreSQL: Active/Completed-this-week/completed-before/no-plan Goals; past and beyond-range plans never named; A1 cases (before, no transition, in the week); 404/403; plan, week, Goal, transition and Project rows unchanged | int |
| AC-1..5 | `test/focus-impact.e2e-spec.ts` | bodies, `no-store`, 401 `session_invalid`, 400 `is_uuid`, 404 per route code, 403 `forbidden`; answer equals the plan read (`causesNeedsReview` per week) after the real Goal archive and completion; nothing written | e2e |
| AC-5 | `test/openapi.e2e-spec.ts` | three paths, operation IDs, uuid path params, 200 `Cache-Control`, ApiError 400/401/403/404, required properties, `date` weeks | e2e, update |
| — | 15 fakes: `FakePlans` in six focus specs, `GoalRepository` fakes in seven goals specs and `goal-status-unit.ts`, `goal-transition-unit.ts` | setup only: stub `unarchivedOfProject` / `findCurrentContaining` (reject `unused`); no expectation changed | unit, update |
| — | `test/support/goal-references-fakes.ts` | real fake behavior: `stateOf` (log, archive state, 404/403 by `stateRefusal`), `unarchivedOfProject` (log, args, `unarchivedRows`) | support, update |

Project archive is not compared with a real archive in e2e: until US-06-22-api it does not cascade to its Goals (spec Out of scope); AC-1 is asserted by body and the int test.

## Stubs

Each throws/rejects `not implemented` (no body logic); IMPLEMENTATION fills or replaces them.

| File | Stub |
| ---- | ---- |
| `m/projects/application/project-references.ts` | `stateOf` |
| `m/goals/application/goal-references.ts` | `unarchivedOfProject` |
| `m/goals/application/goal-repository.ts` | abstract `unarchivedOfProject` (declaration) |
| `m/goals/infrastructure/prisma-goal-repository.ts` | `unarchivedOfProject` |
| `m/focus/application/weekly-plan-repository.ts` | abstract `findCurrentContaining` (declaration) |
| `m/focus/infrastructure/prisma-weekly-plan-repository.ts` | `findCurrentContaining` |
| `m/focus/application/affected-weeks.ts` | `AffectedWeeks`, `weeksOf`, type `AffectedWeek` |
| `m/focus/application/get-project-archive-impact.ts`, `get-goal-archive-impact.ts`, `get-goal-completion-impact.ts` | the three use cases, constructors as plan #8..#10 |
| `m/focus/presentation/impact-params.dto.ts` | the two params DTOs, fields without decorators |
| `m/focus/presentation/impact.response.dto.ts` | four response DTOs, `from` throws |

Not touched: `focus.controller.ts`, `focus.module.ts`, `packages/api-client` (routes missing makes the e2e red). Nothing to decorate or regenerate before IMPLEMENTATION.

## Red run

Environment: `pnpm db:up` running; commands one after the other.

| Command | Exit | New failures | Existing |
| ------- | ---- | ------------ | -------- |
| `pnpm --filter @archipelago/api test` | 1 | 68 in 8 files | 3642 pass |
| `pnpm --filter @archipelago/api test:int` | 1 | 31 in 4 files | 1002 pass |
| `pnpm --filter @archipelago/api test:e2e` | 1 | 23 in 2 files | 1320 pass |
| `pnpm --filter @archipelago/api typecheck`, `lint` | 0 | none, no warning | |
| `node scripts/pattern-check.mjs --gate` | 0 | nothing found | |

- `affected-weeks.spec` 11, `get-*-impact.spec` 26, `goal-references.spec` 5, `project-references.spec` 5, `get-action-impact.int-spec` 20, `prisma-weekly-plan-repository.int-spec` 4, `goal-references.int-spec` 3, `prisma-goal-repository.references.int-spec` 4: fail at the call of a stub (`not implemented`), after arrange succeeded; the 404/403 cases at `toBeInstanceOf` / `toBe(refusal)` (stub error instead).
- `impact-params.dto.spec` 14: fail at the assertion: no `is_uuid` in `fieldErrors`, accepted value not kept (no decorators).
- `impact.response.dto.spec` 7: `from` throws `not implemented`.
- `focus-impact.e2e-spec` 19: `404 route_not_found` where 200, 400, 401 or 403 is expected; 404 cases expect `{ code: 'project_not_found' | 'goal_not_found' }`.
- `openapi.e2e-spec` 4: paths and schemas missing.
- Plan-confirm arrange in e2e asserts 201, so a failed arrange is not hidden.

## Green on entry

None.

## Test file hashes

SHA-256 after the red run. Rows without a Tests row above are the 15 fakes with a setup-only stub.

| Test file | SHA-256 |
| --------- | ------- |
| `m/focus/application/confirm-first-plan.spec.ts` | 2799d24b8068469675092c8aec724f39700be9a7bc7e1d45f884703656cdbe6c |
| `m/focus/application/get-carry-forward.spec.ts` | 543bbe8c307bf79f995fddc7bdfe128baee38de66b1bb7d7e694c80fddafaf41 |
| `m/focus/application/get-weekly-plan.spec.ts` | 5c6647ab9a8d9216cb646e8ef8bab5bbce4d2b189e517433444a3fd165fc58b5 |
| `m/focus/application/list-weekly-plan-versions.spec.ts` | e0ab1257ac600a6a121399da684147bcbeab31b8be20b394c316c6267caaf7ca |
| `m/focus/application/plan-baselines.spec.ts` | bb88218a4e0f16b29cb9b5fcb9bfa05ba43061ddf59e69a514e4dbcccfc2de8b |
| `m/focus/application/save-plan-changes.spec.ts` | 782bf82d552d3a839e8c13320a5fb41e9a2ae6653e4a96b9e7aab9ed5c20a1a0 |
| `m/focus/infrastructure/prisma-weekly-plan-repository.int-spec.ts` | dc708a7384668bd4a01b3e785d92af68d1e74aab8e00fc259abff0b921b0e991 |
| `m/goals/application/count-goals-by-project.spec.ts` | f0efab1a3d8bdd9c68396c4d152bcd770af3de0e19f8b108c118659144f978e0 |
| `m/goals/application/create-goal.spec.ts` | 637f3403c02438f64935ee1c84ed6076e68070d1fd70886c868ec4753690e6b8 |
| `m/goals/application/get-goal.spec.ts` | 607e0a4f7efd7763f17050139e24cffa4de9203ba079ebaf5bbd6531b8d6e380 |
| `m/goals/application/goal-references.int-spec.ts` | 0f1ecb8a75f95d13fded4e11e3c8b3a72fa444f31d42dec3bcac3f6e0c0a36bb |
| `m/goals/application/goal-references.spec.ts` | 6afc670188fa364c1be68845848dfe841101b1d0ed93b179ab5bed69a4bb5b25 |
| `m/goals/application/list-goal-progress-events.spec.ts` | 3220c5c45ceaf9e6bb4bbb35e50c1f3cab7054246ab2b36c4038de76347ad909 |
| `m/goals/application/list-goals.spec.ts` | eb8633c9739e978b17468afc11c5d6814e779103afc23e6dae7eeac49ac7b8c8 |
| `m/goals/application/update-goal-progress.spec.ts` | a0a4214490acc75bcca28cdc7f61e0ca22b713f566eca20f30ce83a220f79ca2 |
| `m/goals/application/update-goal.spec.ts` | e4b8429400562d91cb985fbba9ef36935e87f90701c1b3e0e228612729ec782b |
| `m/goals/infrastructure/prisma-goal-repository.references.int-spec.ts` | 139596e972cc2656f761e42fecf24c69e23a3adf6150f80f24df11a0c68e2ead |
| `m/projects/application/project-references.spec.ts` | 9afe638dbe3be69f60a423bbf7d7bf57c2668f5aab2b69b39d47457839aa7793 |
| `test/openapi.e2e-spec.ts` | 0663ea9b4e2c192996f3b11d95c9e8d21f68b410dfdd55ac5a3df3cb29dee5b5 |
| `test/support/goal-references-fakes.ts` | 71a9a07478398198d5bf35c6ca8cd0d69a76354975d399f3ada5045cda73c59b |
| `test/support/goal-status-unit.ts` | c3611091dde17accdea97647e43bd978f71da73e8a16065b1967257393144a1f |
| `test/support/goal-transition-unit.ts` | 40509683dea682205dc4924b2a7c63505bef7b9ed99b024940dcdb080a30c779 |
| `m/focus/application/affected-weeks.spec.ts` | 7a87e46083ce323b5cd620f04c0d5655622decccf65fcaf70b06bdcf7026cef5 |
| `m/focus/application/get-action-impact.int-spec.ts` | abcf96e433b7e9df9b36bddd0ba734af3c9c87e0f467e152188dc1663e32e503 |
| `m/focus/application/get-goal-archive-impact.spec.ts` | a2194907b052dcbb8c717c1efb20596acfd2710f6de97fa91ea74a5c6a50b11d |
| `m/focus/application/get-goal-completion-impact.spec.ts` | b4617f2896d33fd684f8ff204fb819cf872cfcc8567d49cb5203ecd2ca265af8 |
| `m/focus/application/get-project-archive-impact.spec.ts` | 389869bd8f32175acb4506e706ccf1117a86751ff7a3e898316430a5ce620208 |
| `m/focus/presentation/impact-params.dto.spec.ts` | 9fff0df6bf167821995a9b6da8656be246007b2c6a7536c35957bd58b7d249ca |
| `m/focus/presentation/impact.response.dto.spec.ts` | f5d245f45f9660b977314b4b653084b71d57908dd21954ab87fcbc0ed487601f |
| `test/focus-impact.e2e-spec.ts` | 23b2463cb7e22034f95a60376e9d4e634382a77d9e7cbcdc4016c5d390ec1a19 |
