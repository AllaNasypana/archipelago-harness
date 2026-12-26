---
artifact_type: test_report
story: US-08-10-api
layer: api
version: 1
status: APPROVED
updated_at: 2026-12-26T20:35:35Z
produced_by: test-writer
inputs:
  - { path: docs/stories/epic-08/US-08-10-api/story.md, version: 2 }
  - { path: docs/stories/epic-08/US-08-10-api/spec.md, version: 2 }
  - { path: docs/stories/epic-08/US-08-10-api/plan.md, version: 1 }
  - { path: docs/stories/epic-08/US-08-09-api/spec.md, version: 3 }
---

# US-08-10-api — Tests

Paths are under `apps/api/`. **KEEP** = `test/reflections-week-kept-review.e2e-spec.ts` (new), **REV** =
`test/reflections-week-review.e2e-spec.ts`, **FIN** = `test/reflections-week-finalize.e2e-spec.ts`,
**CONF** = `test/reflections-week-finalize-confirmation.e2e-spec.ts`, **INT** and **RACE** =
`src/workflows/week-finalization/week-finalization{,.race}.int-spec.ts`, **R** =
`src/modules/reflections`, **REPO** = `R/infrastructure/prisma-kept-goals-repository.int-spec.ts` (new).

## Tests

| AC | Test file | Test name | Level |
| --- | --- | --- | --- |
| AC-1 | KEEP | reads a finalized week as before when its Project gets a new name / is archived / is restored | e2e |
| AC-2 | KEEP | reads a finalized week as before when a Goal of it gets a new name / is archived / is completed at 100% / is restored / is reopened / gets a new progress in the current week | e2e |
| AC-1, AC-2 | KEEP | keeps the old names in every place of a week with a plan, the dropped Goal included | e2e |
| AC-1, AC-2 | KEEP | keeps the old names in every place of a week without a plan, the Event-only Goal included | e2e |
| AC-1, AC-2 | `R/application/get-week-review.spec.ts` | reads the kept values once and no Event-only summaries for a finalized week without a plan | unit |
| AC-3 | KEEP | shows the new values for the pending one of two past weeks and keeps the finalized one | e2e |
| AC-3 | REV | lists without a plan the Goals with time, then those with only an Event, with their live state (AC-4) | e2e, existing |
| AC-4 | KEEP | changes no Goal, Project, Progress Event, Contribution or plan when a week is reviewed, saved and finalized | e2e |
| AC-4 | FIN | changes no Goal, Progress Event, Contribution, plan or answers row (AC-1) | e2e, update |
| AC-5 | KEEP | shows after Finalize the confirmed review of a week with a plan, a completed and an archived Goal | e2e |
| AC-5 | KEEP | shows after Finalize the confirmed review of a week without a plan, a completed and an archived Goal | e2e |
| AC-5 | RACE | keeps the compared name when a rename commits before the values are stored | integration |
| AC-5 | RACE | finalizes without waiting for a running Archive of the Project and keeps the Goals not archived | integration |
| AC-6 | CONF | refuses a confirmation once %s (AC-1) | e2e, existing |
| AC-6 | INT | keeps nothing when a failure follows the mark, and keeps on the next call | integration |
| AC-6 | KEEP | keeps what was kept when Finalize is repeated after a rename | e2e |
| AC-7 | KEEP | answers 500 for a finalized week with no kept values of any Goal of the review / the planned Goal with time / the dropped Goal | e2e |
| AC-7 | KEEP | answers 500 for a finalized week without a plan with no kept values of the Event-only Goal | e2e |
| AC-7 | KEEP | answers 200 with empty lists for a finalized week that shows no Goal | e2e |
| D-08-02 | KEEP | shows the new name in the attention of a finalized week, which stays live | e2e |
| AC-1 (scope) | REPO | finds the kept values of the asked Workspace and week only | integration |
| AC-5 | REPO | refuses a week that starts on a Tuesday / a second row of one Workspace, week and Goal / a Goal of another Workspace | integration |
| AC-1, AC-2 (setup) | REV | answers finalized with the instant of finalization beside the figures; gives the cells of a finalized week; takes no plan, Contribution or finalized state from another Workspace | e2e, update |
| Revision trigger | `src/modules/workspaces/infrastructure/workspace-revision-triggers.int-spec.ts` | the catalog case | integration, existing |
| Local command | `scripts/move-test-account-back.command.int-spec.ts` | are all either moved or listed as having no week (AC-7) | integration, existing |

Each AC-7 case also keeps the missing Goals afterwards and asserts `200`, so the `500` cannot come
from anything else.

**Changed test support (`update`, setup only):** `test/support/identity-fixtures.ts`
(`cleanIdentity()` deletes `reflection_goals`, guarded), `reflection-goals-fixtures.ts` (new,
`insertKeptGoals`, guarded), `week-finalization-test-module.ts` (one kept-goals repository;
`reviewOf`), `week-e2e.ts` (`confirmIn` moved here; REV wraps it). The unit spec gives `WeekReview`
a fake repository and lets `GatedWeekRepository` answer a finalized week.

## Stubs

| File | Content |
| --- | --- |
| `R/application/kept-goals-repository.ts` (new) | the abstract port with the planned signatures; nothing to fill |
| `R/infrastructure/prisma-kept-goals-repository.ts` (new) | both methods reject `not implemented` |
| `R/application/week-review.ts` | only `export` added to `ReviewedGoal` |

No schema, migration, module wiring or constructor was touched. Until `WeekReview` and
`WeekConfirmation` take the port, `typecheck` reports exactly three `TS2554` errors: one in the unit
spec and two in `week-finalization-test-module.ts`.

## Red run

After `pnpm db:up`, one after the other:

| Command (`--filter @archipelago/api`) | Exit | Result |
| --- | --- | --- |
| `pnpm test` | 1 | 1 failed, 3993 passed |
| `pnpm test:int` | 1 | 7 failed, 1137 passed |
| `pnpm test:e2e` | 1 | 16 failed, 1539 passed |
| `pnpm lint` | 0 | no finding |
| `pnpm typecheck` | 2 | the three `TS2554` errors named under Stubs, nothing else |
| `node scripts/pattern-check.mjs --gate` | 0 | nothing found |

| Failing test | Where it fails |
| --- | --- |
| unit: reads the kept values once… | `find` called: expected 1, received 0 |
| REPO: finds the kept values… | stub `insertAll`: `not implemented` |
| REPO: Tuesday; another Workspace | code: expected `23514` / `23503`, received `42P01` (no table) |
| REPO: second row | first raw insert: `relation "app.reflection_goals" does not exist` (the table is the missing behaviour) |
| INT: keeps nothing when a failure… | kept rows after the successful call: expected one, received `[]` |
| RACE: rename | review name: expected `Run`, received `Sprint` |
| RACE: Archive | review: expected not archived, received archived Goals and Project (Finalize did not wait) |
| KEEP: the 3 Project and 5 Goal operations (all but new progress) | review and answers: not equal to those before the operation (live values) |
| KEEP: every place, both weeks | the same equality |
| KEEP: pending of two weeks | the finalized week's review is not equal (live values) |
| KEEP: repeat after a rename | kept rows: expected more than 0, received 0 |
| KEEP: the 4 `500` cases | status: expected 500, received 200 |

## Green on entry

Named by the approved plan as green before the code; each guards behaviour that must survive.

| Test | Reason |
| --- | --- |
| KEEP: a new progress in the current week | the review never showed live progress |
| KEEP: AC-4 | finalization already changes none of these tables |
| KEEP: the two "confirmed review" cases (AC-5) | live values still equal the confirmed ones |
| KEEP: no Goal (AC-7) | nothing to keep |
| KEEP: live attention (D-08-02) | the attention read is live |
| FIN update | the table left out of the comparison does not exist yet |
| REV: three cases with new setup, and the existing AC-3 case | `insertKeptGoals` does nothing without the table |
| CONF, revision trigger, local command | existing cases; they cover the new table once it exists |

## Test file hashes

| Test file | SHA-256 |
| --- | --- |
| `src/modules/reflections/application/get-week-review.spec.ts` | `9bc6ae54a1da64453d56ef46468824eb69669826c49b767c6a293a935ab9e4c5` |
| `src/modules/reflections/infrastructure/prisma-kept-goals-repository.int-spec.ts` | `d82691f910dbbe132081a3bdf5c1ea798d97d8f403517eb654329c692ce0ae75` |
| `src/workflows/week-finalization/week-finalization.int-spec.ts` | `7aec841f015dad76b294c57efcdffecbbb3a7cc12481e469672feb6ec81e0684` |
| `src/workflows/week-finalization/week-finalization.race.int-spec.ts` | `fbadc1ac35c9f9c61cb73f221c2adc4dd6f39a7a5afd592187ebbad9b2c14b57` |
| `test/reflections-week-finalize.e2e-spec.ts` | `7fe36ed1389093b07b7ac0ac765227515b643babd5c8ae066528ba24ab5072b2` |
| `test/reflections-week-kept-review.e2e-spec.ts` | `c7100d085b1e83ea1a9545398df9478af0d1fcdf53493c5a79dfee5222f5ba59` |
| `test/reflections-week-review.e2e-spec.ts` | `6661a91aac88396d1b524517a6aa619c54d385ca425e8dd4128d349791c893dd` |
| `test/support/identity-fixtures.ts` | `4425ba31f0c0114d7e34171953a8b915e40bd02de3be5a52e53312578281ea27` |
| `test/support/reflection-goals-fixtures.ts` | `c808b98f362fca63e5e1ed31b74a0604da8a8a000c66539a4e59fdfd6fd1c88a` |
| `test/support/week-e2e.ts` | `917b35a1d384b708580ee47543606662f2f821cf64c2ebf5d85461cdc6fd9241` |
| `test/support/week-finalization-test-module.ts` | `02755db61b9b0e6a50ca1ef0e0c7ba8b282a86e0a9e1724010ef15e1762ec4a1` |
