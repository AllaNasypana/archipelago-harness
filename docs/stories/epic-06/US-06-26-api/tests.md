---
artifact_type: test_report
story: US-06-26-api
layer: api
version: 1
status: APPROVED
updated_at: 2026-12-20T21:13:26Z
produced_by: test-writer
inputs:
  - { path: docs/stories/epic-06/US-06-26-api/story.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-26-api/spec.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-26-api/plan.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-25-api/spec.md, version: 2 }
---

# US-06-26-api — Tests

Spec ACs: AC-1 limits, AC-2 100-Goal write, AC-3 batched reads and locks, AC-4 Expected Attention, AC-5 OpenAPI, AC-6 vectors. Paths are under `apps/api/` unless stated. `update` = existing file whose expectations changed.

## Tests

| AC | Test file | Test name | Level |
| -- | --------- | --------- | ----- |
| AC-1 | src/modules/focus/domain/weekly-plan.spec.ts | bounds are 1 to 100 Goals; 6 and 100 Goals at 1 accepted; 101 Goals: count wins | unit, update |
| AC-2, AC-6 | src/modules/focus/presentation/confirm-weekly-plan.request.dto.spec.ts | goals vectors (1, 6, 100 accepted; 0, 101, repeats refused); 101 keys `array_max_size`; `uuidOf` widened to 4 digits | unit, update |
| AC-2, AC-6 | src/modules/focus/presentation/save-weekly-plan.request.dto.spec.ts | same cases for the save body | unit, update |
| AC-4 | src/modules/focus/presentation/expected-attention.query.dto.spec.ts | 100 UUIDs accepted in order; 101 `array_max_size` (replaces 6) | unit, update |
| AC-3 | src/modules/focus/application/confirm-first-plan.spec.ts | one `refsOf` with all IDs and the caller before `positionOf`; its rejection stops all; 101 Goals `PlanLimitsBrokenError` (replaces six) | unit, update |
| AC-3 | src/modules/focus/application/save-plan-changes.spec.ts | same for the save | unit, update |
| AC-4 | src/modules/focus/application/get-expected-attention.spec.ts | one `refsOf` before `prioritiesOf`; a refusal reads no priority | unit, update |
| AC-3 | src/modules/goals/application/goal-references.spec.ts | `refsOf`: one read for 100 IDs, request order, no lock, `[]` reads nothing | unit |
| AC-3, AC-4 | src/modules/goals/application/goal-references.spec.ts | `refsOf`: `[ok, unknown, foreign]` 404; `[ok, foreign, unknown]` 403 | unit |
| AC-3 | src/modules/goals/application/goal-references.spec.ts | `lockForPlan`: one `lockOfChildren`, then one `findManyForShare`, also for 100 Goals over 100 Projects; refusals as before | unit, update |
| AC-3 | src/modules/projects/application/project-references.spec.ts | `lockOfChildren`: one repository call for 100, `[]` reads nothing, missing plain Error, foreign 403 | unit |
| AC-3 | src/modules/goals/infrastructure/prisma-goal-repository.references.int-spec.ts | `findRefsByIds`: owner and Project, unknown absent, no lock; `findManyForShare`: ascending ID, unknown absent, holds every row | int |
| AC-3 | src/modules/projects/infrastructure/prisma-project-repository.find-for-share.int-spec.ts | `findManyForShare`: ascending, owner and archived, unknown absent, UPDATE of each row waits | int |
| AC-3 | src/modules/focus/application/*.race.int-spec.ts (confirm, save) | unchanged; must stay green with the real `lockForPlan` | int, unchanged |
| AC-2 | test/focus-plans.e2e-spec.ts | confirm of 100 Goals: 201, request order, 100 stored rows; the 101-Goal row replaces "six Goals" | e2e, update |
| AC-2 | test/focus-plan-save.e2e-spec.ts | save of 100 Goals: 200, version 2, request order, 100 stored rows | e2e |
| AC-4 | test/focus-expected-attention.e2e-spec.ts | 100 `goalId` keys: 200, 100 items in request order (replaces "6 Goals"; unused `IDS` helper removed) | e2e, update |
| AC-5 | test/openapi.e2e-spec.ts | Expected query `maxItems: 100`; confirm and save `goals` `minItems: 1`, `maxItems: 100` (new) | e2e, update |
| AC-6 | packages/shared/src/validation-vectors/weekly-plan.ts | `goals`: accept 1, 6, 100; reject `[]`, two repeats, 101 (fixture, run by the DTO specs) | fixture |

AC-3 "number of queries does not depend on N" is proven by the unit call counts (one call per kind) and the int-specs (one statement per method). Double-only edits (the `unused` `findRefsByIds` / `findManyForShare` stubs in other test doubles, no expectation changed): `src/modules/goals/application/count-goals-by-project.spec.ts`, `src/modules/goals/application/create-goal.spec.ts`, `src/modules/goals/application/get-goal.spec.ts`, `src/modules/goals/application/list-goal-progress-events.spec.ts`, `src/modules/goals/application/list-goals.spec.ts`, `src/modules/goals/application/update-goal-progress.spec.ts`, `src/modules/goals/application/update-goal.spec.ts`, `src/modules/projects/application/create-project.spec.ts`, `src/modules/projects/application/get-project.spec.ts`, `src/modules/projects/application/list-projects.spec.ts`, `src/modules/projects/application/project-lifecycle.spec.ts`, `src/modules/projects/application/update-project.spec.ts`, `test/support/goal-status-unit.ts`, `test/support/goal-transition-unit.ts`. `test/support/goal-references-fakes.ts` gains the working fakes (`refsById` option, `findRefsByIds`, `findManyForShare`, `lockOfChildren`).

## Stubs

Throw `not implemented` (or are abstract ports); IMPLEMENTATION fills them.

- `src/modules/goals/application/goal-references.ts`
- `src/modules/goals/application/goal-repository.ts`
- `src/modules/goals/infrastructure/prisma-goal-repository.ts`
- `src/modules/projects/application/project-references.ts`
- `src/modules/projects/application/project-repository.ts`
- `src/modules/projects/infrastructure/prisma-project-repository.ts`

`MAX_FOCUS_GOALS` is still 5, `lockForPlan` and the three use cases still call the old methods.

## Red run

`pnpm --filter @archipelago/api test` (vitest run): exit 1, 79 failed, 3666 passed (`packages/shared` rebuilt first: `pnpm --filter @archipelago/shared build`, the DTO specs read its `dist`); the 9 failing files are listed below.

- weekly-plan.spec.ts (3): bounds `[1, 5, …]` → expected 100; "6 Goals at 1" and "100 Goals at 1" give `goal_count` → expected `null`.
- confirm and save request DTO specs (2 each): the vector rows "six Goals" and "one hundred Goals" are refused with `array_max_size` → expected accepted.
- expected-attention.query.dto.spec.ts (1): 100 UUIDs refused `array_max_size` → accepted.
- confirm-first-plan.spec.ts (23), save-plan-changes.spec.ts (30), get-expected-attention.spec.ts (6): the use case calls `refOf`, the double has only `refsOf` (TypeError at the call) or `refsOf` is never called.
- goal-references.spec.ts (8): `refsOf` stub throws `not implemented` (5); `lockForPlan` calls `lockOfChild` and `findForShare` 5 times, expected 2 statements (3).
- project-references.spec.ts (4): `lockOfChildren` stub throws `not implemented`.

`pnpm --filter @archipelago/api test:int` on the two int-specs: 9 failed (`findRefsByIds` 3, `goals findManyForShare` 3, `projects findManyForShare` 3), each at the `not implemented` stub. `test:e2e` on the four files: 6 failed, 158 passed: 100-Goal confirm, save and Expected Attention answer 400 → expected 201 / 200 / 200; three OpenAPI rows `maxItems: 5` → expected 100.

## Green on entry

Not a re-entry. The 0 and 101 refusal rows, the repeated-Goal vectors and the "no Goal" e2e row pass today because the bound of 5 refuses them too; they guard the boundary after the change.

## Test file hashes

| Test file | SHA-256 |
| --------- | ------- |
| `apps/api/src/modules/focus/application/confirm-first-plan.spec.ts` | 484ec8996e42430652a541510a7c5d4f0b010aa447dc8ce3ebede47f0f2ed089 |
| `apps/api/src/modules/focus/application/get-expected-attention.spec.ts` | a859a83da442028c730f9341b5064fc9ff93e544476b98c7557e896ce10a2465 |
| `apps/api/src/modules/focus/application/save-plan-changes.spec.ts` | 25f146bf463185ff483800961f359b0c2854d52a750c196f5714b4f2cd90480f |
| `apps/api/src/modules/focus/domain/weekly-plan.spec.ts` | ac24d72226b97d2732422c56e4e5f67f1adb39e390259f541be2f6cff109ceb3 |
| `apps/api/src/modules/focus/presentation/confirm-weekly-plan.request.dto.spec.ts` | 9aff87e78bd7eea5db9894ccf5c6c6f6241f634125a88b1ca3c2390035e4037e |
| `apps/api/src/modules/focus/presentation/expected-attention.query.dto.spec.ts` | 9aee0367256e903589e44e86d0c38eaa7dd5c2cd44167bd288ecba19473a8c83 |
| `apps/api/src/modules/focus/presentation/save-weekly-plan.request.dto.spec.ts` | 4aa95256333ad1156a25ea1673b8d39ea73760f1518d398139fb73d2ea28ce64 |
| `apps/api/src/modules/goals/application/count-goals-by-project.spec.ts` | 22b1b9eeaf55f6a5772822f0d4945d0fb29debdd055bdd36736ac12ff9b2bb2b |
| `apps/api/src/modules/goals/application/create-goal.spec.ts` | 8e13938e7568e390dc3f616d79bf3cf14dac66690375336a61eb70071542ab7b |
| `apps/api/src/modules/goals/application/get-goal.spec.ts` | bb8c3cb59d63c5aa7367102a88fa8696ba7d84c9a3092932b6f7ecf513378d7d |
| `apps/api/src/modules/goals/application/goal-references.spec.ts` | 75e8e68479ce9259f4f2b79d6dddbaa912dfee2c582b27c3908a0ae4dbfbd2b4 |
| `apps/api/src/modules/goals/application/list-goal-progress-events.spec.ts` | 38e74e6d448c43c3b48e9639ae66189e5d319986d0627b442f94ebd4f3ae8e86 |
| `apps/api/src/modules/goals/application/list-goals.spec.ts` | 146cb55e2c61035c2f4b0e0eacb37cf5758db26aca00f5ed0ea8760f5dfe5816 |
| `apps/api/src/modules/goals/application/update-goal-progress.spec.ts` | 89007f613247cdb031ce2c9a56a3767c7a6a6a4616d01afbf7b492ed9cf3b246 |
| `apps/api/src/modules/goals/application/update-goal.spec.ts` | 6cdf10aa5161cc41c46b828916d187c004ee99a2cd44fc52fb08c6b04cc79dce |
| `apps/api/src/modules/goals/infrastructure/prisma-goal-repository.references.int-spec.ts` | 7c77de793f71c967161b66d86185449abfaac904c739f19796fed08f625df42d |
| `apps/api/src/modules/projects/application/create-project.spec.ts` | 8af313f51364d2fd0500236d98a083abdacfb4f68ff1b44dc7b1e785e461c3f2 |
| `apps/api/src/modules/projects/application/get-project.spec.ts` | 9600fd5456f44a1aac4d1f3466f29be9a2be2622cdcdb19a0d95c2e78d70b065 |
| `apps/api/src/modules/projects/application/list-projects.spec.ts` | b84ac719f756db10d0b533c835b388f5fc4ef60fc00dffd12df85a9b7f2edf73 |
| `apps/api/src/modules/projects/application/project-lifecycle.spec.ts` | c35e96a2b32244a35fa237ad98f0471639dba8c7c732b9cfb6ca57a86b1295fe |
| `apps/api/src/modules/projects/application/project-references.spec.ts` | 3f6581239719af538ae76fa15ed4b710d7a3423f9715e6b15ab6000d81fb37e4 |
| `apps/api/src/modules/projects/application/update-project.spec.ts` | 62cc1e21f4131450ea49e0c7f78140af31fc3cae4b767af0be75b29fecbbb7ad |
| `apps/api/src/modules/projects/infrastructure/prisma-project-repository.find-for-share.int-spec.ts` | 31fefbf00c9980029e8ad874cdcf9bb1c0102f8db9677af9fb40b3feacbf78ed |
| `apps/api/test/focus-expected-attention.e2e-spec.ts` | 41d06a68db9cced438922ff6aea898e24d2416b814e79f9eec1a57473debc565 |
| `apps/api/test/focus-plan-save.e2e-spec.ts` | 3c287649d7f8c3604716aa757dcca3072579205195949c5f74107b97edcec42c |
| `apps/api/test/focus-plans.e2e-spec.ts` | a72062bd260610848a4fcd47412e08d9c42df186ef9f66e0f8392cc95e3b8dbf |
| `apps/api/test/openapi.e2e-spec.ts` | 5454368a677869aa0ca13eb170f0401bd52c938beab782e65d0b440e22668ec2 |
| `apps/api/test/support/goal-references-fakes.ts` | fac5ec97192311e98666fd15536a98471e5f46da5af4732af4fa80308f2b4ae8 |
| `apps/api/test/support/goal-status-unit.ts` | 569a5dd3155617a6d88a27bf917beabd81039988f64f48dcc0b86de3ec9c287d |
| `apps/api/test/support/goal-transition-unit.ts` | 6d21b90cf68ea263a7875feae1022513be08d3076c346063d98979dfa32005fb |
| `packages/shared/src/validation-vectors/weekly-plan.ts` | fbe51dcaf68e554cb40e0e6927c3fce98cee0c9217e8fd146293be56820fb807 |
