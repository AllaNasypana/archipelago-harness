---
artifact_type: test_report
story: US-06-03-api
layer: api
version: 2
status: APPROVED
updated_at: 2026-12-15T17:53:41Z
produced_by: test-writer
inputs:
  - { path: docs/stories/epic-06/US-06-03-api/story.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-03-api/spec.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-03-api/plan.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-02-api/spec.md, version: 2 }
feedback:
  - { at: 2026-12-15T17:52:14Z, from: IMPLEMENTATION, key: test_gap }
---

# US-06-03-api — Tests

Paths under `apps/api/`; `m/` = `src/modules/`. `update`: expectation changed; `extend`: cases added.

## Tests

| AC | Test file | Test name (short) | Level |
| --- | --- | --- | --- |
| 1, 2, 3, 5 | `m/focus/application/get-weekly-plan.spec.ts` | plan null with zone and no Goal read; one transaction, caller Workspace to both calls; live merge keeps stored allocation; totals `[40,30,20]`, `[100]`, `[60,40]`; version carried; plain Error when a Goal is missing | unit, new |
| 2 | `m/focus/application/confirm-first-plan.spec.ts` | answers what the assembler read (same `stored`, one tx); assembles right after `createFirst`; log order ends `createFirst`, `assemble`, `uow.commit` | unit, update |
| 4 | `m/focus/application/list-eligible-goals.spec.ts` | `take = limit + 1` with caller and decoded cursor; `nextCursor` of last kept item; `null` when none follows; empty page | unit, new |
| 4, 6 | `m/focus/application/eligible-goal-cursor.spec.ts` | P1-P3 round trip; Unicode names; 12 malformed tuples; 3 undecodable strings → `null` | unit, new |
| 4, 6 | `m/focus/presentation/eligible-goals.query.dto.spec.ts` | `limit` 1, 50, 100 pass as numbers; 0 `min`, 101 `max`, -1, 1.5, abc, empty `is_int`; cursor valid; 4 bad cursors `invalid_cursor` | unit, new |
| 1, 2, 3 | `m/focus/presentation/weekly-plan.response.dto.spec.ts` | `plan: null`; ISO ms `confirmedAt`, `originalVersion` 1, exact keys; version 3 keeps `originalVersion` 1; live flags beside stored allocation | unit, new |
| 4 | `m/goals/application/goal-references.spec.ts` | `eligibleForPlan`: `activeOf` then `eligibleIn` (IDs, `after`, `take`); Project attached; `[]` without a repository call | unit, extend |
| 4, 5 | `m/projects/application/project-references.spec.ts` | `activeOf`: caller Workspace and tx reach `findActive`; `{ id, name, priority }`; `[]`; no lock | unit, extend |
| 1, 2, 5 | `m/focus/infrastructure/prisma-weekly-plan-repository.int-spec.ts` | `findCurrent`: `[c, a, b]`, text week, version, `confirmedAt`; `null` and no write; other Workspace → `null`; version 2 drops a Goal | int, extend |
| 2, 3 | `m/focus/application/confirm-first-plan.int-spec.ts` | "stores the plan…" expects the `WeeklyPlanRead`; "does not refuse an archived Goal…" expects `plan.version` 1, `archived`, `project.archived` true; `beforeEach` builds the assembler | int, update |
| 1, 3, 5 | `m/focus/application/get-weekly-plan.int-spec.ts` | live flags with stored allocations, rows unchanged; live rename; `plan: null` for 3 Mondays, tables and `weeks` unchanged; other Workspace | int, new |
| 4, 5 | `m/goals/infrastructure/prisma-goal-repository.eligible.int-spec.ts` | only Active, non-archived Goals of listed Projects (foreign Project ID too); `[]`; order priority, `uk-x-icu` name, id; keyset pages equal unpaged; `take` | int, new |
| 4, 5 | `m/projects/infrastructure/prisma-project-repository.find-active.int-spec.ts` | Active Projects of the Workspace with priority only; `[]` | int, new |
| 4 | `m/goals/application/goal-references.int-spec.ts` | `eligibleForPlan` end to end with an archived Project and a foreign Workspace; `[]` when all Projects are archived | int, extend |
| 1-6 | `test/focus-plan-read.e2e-spec.ts` | plan read: `plan: null` ×4 Mondays (no-store, nothing created); `Europe/Kyiv`; other Workspace; exact keys, order, live names, totals; same body as the `201`; version 2; live flags; `401`, `400` `week`. Eligible: only eligible, keys, no-store; order; paging; in-plan Goal listed; other Workspace empty; `401`; `400` `limit`, `cursor` | e2e, new |
| 2 | `test/focus-plans.e2e-spec.ts` | `201` keys `plan`, `timeZone`, `weekStart`; plan and row keys; live name, flags, Project; totals under `plan` | e2e, update |
| contract, 1, 4, 6 | `test/openapi.e2e-spec.ts` | confirm `required` sets of 4 schemas; `plan` nullable, refers to `WeeklyPlanVersionResponseDto`; `getWeeklyPlan`; `listEligibleGoals`, `EligibleGoal*`; `Cache-Control` on both | e2e, update |

Replaced in `confirm-first-plan.spec.ts`: the two "derived totals" tests (now in `get-weekly-plan.spec.ts`).

Fakes extending `GoalRepository` or `ProjectRepository` (13 specs, `test/support/goal-transition-unit.ts`, `goal-status-unit.ts`) got an `eligibleIn()` or `findActive()` rejecting `unused` (the fakes extend the ports, not cast). `goal-references-fakes.ts` and the `project-references.spec.ts` fake work; `test/support/weekly-plan-fixtures.ts` gains `insertPlanVersion`. No other expectation of an existing test changed.

## Stubs

Each rejects `not implemented` or keeps today's behavior:

- `m/projects/application/project-repository.ts` (+abstract `findActive`), `infrastructure/prisma-project-repository.ts` (`findActive`), `application/project-references.ts` (`activeOf`).
- `m/goals/application/goal-repository.ts` (+abstract `eligibleIn`), `infrastructure/prisma-goal-repository.ts` (`eligibleIn`), `application/goal-references.ts` (`EligibleGoal`, `eligibleForPlan`), `contracts/index.ts` (exports `EligibleGoal`).
- `m/focus/application/weekly-plan-repository.ts` (+abstract `findCurrent`), `infrastructure/prisma-weekly-plan-repository.ts` (`findCurrent`).
- New: `m/focus/application/weekly-plan-assembler.ts` (`PlanGoalRow`, `WeeklyPlanRead`, `WeeklyPlanAssembler`), `get-weekly-plan.ts`, `list-eligible-goals.ts`, `eligible-goal-cursor.ts`; `m/focus/presentation/eligible-goals.query.dto.ts` (no validators).
- `m/focus/application/confirm-first-plan.ts`: `WeeklyPlanAssembler` as last constructor argument, unused; `focus.module.ts` provides it; `presentation/weekly-plan.response.dto.ts`: `from` also accepts `WeeklyPlanRead` (POST answers the old body).

Not stubbed: cursor validator, eligible response DTO, routes, use-case providers.

## Red run

Commands, from `apps/api`: `pnpm test` exit 1, 61 failed, 3247 passed; `pnpm test:int` exit 1, 22 failed, 838 passed; `pnpm test:e2e` exit 1, 36 failed, 1119 passed. All failures in Tests-table files. Typecheck, lint, pattern-check gate, prettier: clean.

- Unit `eligible-goal-cursor` (22), `list-eligible-goals` (4), `get-weekly-plan` (8), `goal-references` (3), `project-references` (3): `not implemented` at the stub.
- `eligible-goals.query.dto` (14): no validators → `whitelist_validation`.
- `weekly-plan.response.dto` (4): old `from` throws `TypeError` on a `WeeklyPlanRead`.
- `confirm-first-plan.spec` (3): no `assemble` in `log`; result is not `READ`.
- Int `findCurrent` (4), `eligibleIn` (6), `findActive` (2), `eligibleForPlan` (2), `get-weekly-plan` (6): `not implemented`. `confirm-first-plan` (2): old body, no `timeZone` or `plan`.
- E2E `focus-plan-read` (28): `404 route_not_found` for `200`, `400`, `401`. `focus-plans` (4): `201` body has no `plan`. `openapi` (4): no `getWeeklyPlan`, `listEligibleGoals`, `WeeklyPlanVersionResponseDto`.

Round 1: the drift check in `openapi.e2e-spec.ts` was green, red after the DTO change until regenerated (plan #21).

## Green on entry

`focus-plan-read.e2e-spec.ts` order test (AC-4): `eligibleIn` already sorts by `uk-x-icu`. Round 1: "stale write does not call the assembler".

## Feedback addressed

| Finding | Change |
| --- | --- |
| test_gap: e2e order had Latin before Cyrillic | Expects `Zeta, Гра, Їжа, Яблуко, apple, Banana, Same, Same` (ADR-018). Only this hash changed. `pnpm test:e2e`: exit 0, 1155 passed. |

## Test file hashes

| Test file | SHA-256 |
| --- | --- |
| `m/focus/application/confirm-first-plan.int-spec.ts` | f41ead0a7aea47ae73765174f0711d5c8232c9b5ced47471e17917dd0a88e55c |
| `m/focus/application/confirm-first-plan.spec.ts` | 892afe839e4d493760ffe6c2df1feb37345e24716956dd1005ea0c391f21e0ef |
| `m/focus/application/eligible-goal-cursor.spec.ts` | fddb572f2e3374112b2d9ccd151308aae862edf292b88b1870d11af7b88a3f10 |
| `m/focus/application/get-weekly-plan.int-spec.ts` | 82dd1ba2e6468e3bca51e53ea6bd7fcda261afe4f3ea66e865d405686a81139e |
| `m/focus/application/get-weekly-plan.spec.ts` | 001cee34f30f6c50bc71f5883965a3dd446a1e4b3b2937818a21c49e0c00c560 |
| `m/focus/application/list-eligible-goals.spec.ts` | 566ed7351df04517058f9a07cbbb8df0a1c455e1ee8cd9f2707de3afe969ea00 |
| `m/focus/infrastructure/prisma-weekly-plan-repository.int-spec.ts` | af1aebdd539c70ef9e4b376c4faeba9038680a2b015b7236d1d230ea5fedbbad |
| `m/focus/presentation/eligible-goals.query.dto.spec.ts` | f480e82bb960c844a37175b83169ca68634274b94e5babf14bc363e9436617b0 |
| `m/focus/presentation/weekly-plan.response.dto.spec.ts` | 1c6ec9b5021116f1bc6bf4bb9aac6874458dd57363e69fec583cd32a115b2cfd |
| `m/goals/application/count-goals-by-project.spec.ts` | 5db15699f0289104f63a53176fed366cb3f4306a7d0634064a8abeb59654ed6c |
| `m/goals/application/create-goal.spec.ts` | 7f98ca45d664c24ea46e2926d158f0aa015a77b58d5184abef16ca4e060308f2 |
| `m/goals/application/get-goal.spec.ts` | 808d7363914b80e38a505f57b573e909de1e406629cf3b8c0d01f73b9fd958c2 |
| `m/goals/application/goal-references.int-spec.ts` | 2250879da307998f0fd647e5f9bab5bced20f18d247a8a31820c0bd36bbed10b |
| `m/goals/application/goal-references.spec.ts` | 887bd0b4b4d85c1745086874ed204931ddfe009bb7662b55f871eaec9532ba05 |
| `m/goals/application/list-goal-progress-events.spec.ts` | 787f979ab40301b639159c4ec6dcaa4471674a01485862a17a78a505a47ea68a |
| `m/goals/application/list-goals.spec.ts` | 86196f6203ff9900a3a7afbe3200705df17c3e8166011cdb45d2a0be3690a1f4 |
| `m/goals/application/update-goal-progress.spec.ts` | 2f12e6ef70bdd30c62f07cd7d35b00f093a608bc0f758447c6a6eb22ff974138 |
| `m/goals/application/update-goal.spec.ts` | 9423bfe05d6d3797918e7ce7a8d6cc12fbe05c81392f82b9ff42d7de6e756c4c |
| `m/goals/infrastructure/prisma-goal-repository.eligible.int-spec.ts` | eca1b70e10987a16ac66a386e056f38257010173d05b305100fe74e2d0948e23 |
| `m/projects/application/archive-project.spec.ts` | 6ac50d37a55b36383712b3e9532abec23a57ee67a7eccab381a846ef894fafec |
| `m/projects/application/create-project.spec.ts` | afe64a238e0e46e98f7ad8b9a82ed2887e728d4ad585101d45b10e30b40c6ff9 |
| `m/projects/application/get-project.spec.ts` | 2da42250c3aad4ff09d3b83f4372d7793953d7d73b8e035b56af0e66d7bb37bd |
| `m/projects/application/list-projects.spec.ts` | fe5863f26e7fdfc743e674cd8cbc9adca2b350610781e7d44966f4caba308eea |
| `m/projects/application/project-references.spec.ts` | 628205e82f03766b4492ad10085bb79de0b6bcfb9b0d6f10d97a1e8557af3f58 |
| `m/projects/application/restore-project.spec.ts` | f9e5c3c9894290b2b6868695f6f22af0eb2fa243bd4fb64202024150d7db43a4 |
| `m/projects/application/update-project.spec.ts` | 4a2ef19b3fb9e403559896b9ce3f4f13a5f3527c2e06b30e2678bfd33d4019a5 |
| `m/projects/infrastructure/prisma-project-repository.find-active.int-spec.ts` | 5850036115b19ba7c773cc9e6d15edeb3c18f8d07ef24680107eacc84afe8e61 |
| `test/focus-plan-read.e2e-spec.ts` | ab1f03d3797029b36b2352cf98d4064e113114e5d1203c281e80945cb36ca18e |
| `test/focus-plans.e2e-spec.ts` | d9136c5f79156fe0cb9a298f25d3c8dd6807b58f04157f53041b2961b07b8406 |
| `test/openapi.e2e-spec.ts` | b5dedec96a6600736beecb1a16e5d2fb483d7431dc4002fad2de2c89a19c2e24 |
| `test/support/goal-references-fakes.ts` | 0d115083c82e5a89d1dc96447a651258eaf8fbe887e6a6d28830d789663016ec |
| `test/support/goal-status-unit.ts` | 566ff506b4d2e6814c2f7688565afb0fba487d6a542d6663f80373031b8421a9 |
| `test/support/goal-transition-unit.ts` | 45b2066a2fb19279b28035235420a3cb0c6e7ad96fa811643864e530bdc4eff1 |
| `test/support/weekly-plan-fixtures.ts` | 0fb61bd6b218a11d2a43fb9fe5baadc070a4b24ab1d90f2c76dc8f74e6fc7754 |
