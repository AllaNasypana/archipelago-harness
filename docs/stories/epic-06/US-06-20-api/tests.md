---
artifact_type: test_report
story: US-06-20-api
layer: api
version: 2
status: APPROVED
updated_at: 2026-12-17T13:07:07Z
produced_by: test-writer
inputs:
  - { path: docs/stories/epic-06/US-06-20-api/story.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-20-api/spec.md, version: 4 }
  - { path: docs/stories/epic-06/US-06-20-api/plan.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-10-api/spec.md, version: 2 }
feedback:
  - { at: 2026-12-17T13:06:38Z, from: IMPLEMENTATION, key: test_gap }
---

# US-06-20-api — Test report

## Feedback addressed

| Finding (implementation.md → Blocking: test_gap) | Change |
| -- | -- |
| `list-weekly-plan-versions.spec.ts` "keeps each version its stored allocations…" expected the marks on the earlier version 1 | Swapped per AC-3: earlier v1 rows `false`; Current v2 `[true, true]` (g-2 archived, g-1 Completed, no transition, C1). Nothing else changed. |

Paths under `apps/api/`. One row per file; every test name carries its AC tag.

## Tests

| AC | Test file | What it proves | Level |
| -- | --------- | -------------- | ----- |
| AC-1..4 | `src/modules/focus/domain/needs-review.spec.ts` (new) | `inactiveGoalIdsOf`: archived, archived Project, Completed before/in/after the week, no transition, `start` in and `end` out, DST bounds (Kyiv), reopened then archived, latest of two completions, `appliesToWeek: false`, restore/reopen cases; `needsReviewOf`: totals 1, 90, 99, 100, reason order | unit |
| AC-1 | `src/modules/focus/domain/weekly-plan.spec.ts` | `planTotalsOf` has no `needsReview` key (R1) | unit, update |
| AC-2, AC-5 | `src/modules/goals/application/goal-references.spec.ts` | `latestCompletionsOf`: caller Workspace passed, `[]` reads nothing, Map of Goals with a completion, no lock | unit |
| AC-1..3, AC-5 | `src/modules/focus/application/get-weekly-plan.spec.ts` | `positionOf` once with `[WORKSPACE, WEEK]`; past kind total only; current/future causes; completions only for Completed Goals with the two `dayBounds`; null plan reads no Goal; in-week exempt | unit, update |
| AC-1..3, AC-5 | `src/modules/focus/application/list-weekly-plan-versions.spec.ts` | same fakes; only the `current` item marked; past week total only | unit, update |
| AC-5 | `src/modules/focus/application/get-carry-forward.spec.ts` | past source: `needsReviewReasons ['unallocated']`, rows `false` | unit, update |
| AC-5 | `src/modules/focus/application/confirm-first-plan.spec.ts`, `save-plan-changes.spec.ts` | typed `WeeklyPlanRead` fixture gains `needsReviewReasons` | unit, update |
| AC-1, AC-5 | `src/modules/focus/presentation/weekly-plan.response.dto.spec.ts`, `weekly-plan-versions.response.dto.spec.ts` | rows gain `causesNeedsReview`, plans/items `needsReviewReasons`; exact key lists; new mapping case each | unit, update |
| AC-2, AC-5 | `src/modules/goals/infrastructure/prisma-goal-repository.references.int-spec.ts` | `latestCompletionsOf`: latest of several, `reopened`/`archived`/`restored` ignored, no entry without completion, foreign Workspace and unknown ID dropped, `[]`, no row lock | integration |
| AC-1..5 | `src/modules/focus/application/get-weekly-plan.int-spec.ts` | three causes; archived/Project archived + total; in-week exempt (also after archive); before-week cause; latest of two; reopened then archived; past total only; future week; version removal, restores, reopen clear it; restored but still Completed stays; rows unchanged; other Workspace | integration, update |
| AC-5 | `src/modules/focus/application/{confirm-first-plan,get-carry-forward,list-weekly-plan-versions,save-plan-changes}.int-spec.ts` | new fields as spec; carry-forward source is past (all `false`); versions: `current` item only; save: `['unallocated','inactive_goals']`, completed in week `false` | integration, update |
| AC-1..3, AC-5 | `test/focus-plan-read.e2e-spec.ts`, `test/focus-plan-versions.e2e-spec.ts` | key lists; API archive → `['inactive_goals']` + cause (total < 100, Project archived, completed in/before week); `current` vs earlier item; past total only; other user `plan: null` | e2e, update |
| AC-5 | `test/focus-carry-forward.e2e-spec.ts` | current-week source: `a`, `b`, `legacy` causes, `c` not | e2e, update |
| AC-1, AC-4, AC-5 | `test/focus-plans.e2e-spec.ts`, `focus-plan-save.e2e-spec.ts`, `focus-plan-independence.e2e-spec.ts` | bodies and key lists gain the fields; save: completed in week `false`, archived and archived-Project `true`, reasons; `stored()` drops derived fields | e2e, update |
| AC-5 | `test/openapi.e2e-spec.ts` | `required` lists and `properties` (array enum `needsReviewReasons`, boolean `causesNeedsReview`) | e2e, update |

AC-4 (no migration, column or lock): `get-weekly-plan.int-spec.ts` rows unchanged + repository no-lock test.

## Stubs

Filled or replaced by IMPLEMENTATION.

- `src/modules/focus/domain/needs-review.ts`: planned signatures, both functions throw `not implemented`.
- `goals/application/goal-repository.ts`: abstract `latestCompletionsOf` (documented).
- `goals/infrastructure/prisma-goal-repository.ts`: `latestCompletionsOf` rejects `not implemented`.
- `goals/application/goal-references.ts`: `latestCompletionsOf` rejects `not implemented`.
- Fakes (plan Impact): `latestCompletionsOf` `unused` stub in the `FakeGoalRepository` of the seven `goals/application/*.spec.ts` hashed below, `test/support/goal-transition-unit.ts`, `goal-status-unit.ts`; `test/support/goal-references-fakes.ts` answers it from `options.completions`.

## Red run

Environment: `pnpm db:up` running, `archipelago_test`. Each level run alone, JSON reporter.

| Command | Exit | Totals |
| ------- | ---- | ------ |
| `pnpm exec vitest run` | 1 | 71 failed of 3642 |
| `pnpm exec vitest run --config ./vitest.config.integration.ts` | 1 | 29 failed of 1002 |
| `pnpm exec vitest run --config ./vitest.config.e2e.ts` | 1 | 20 failed of 1320 |

All failures in this story's files. Reasons:

- `needs-review.spec.ts` (all), `goal-references.spec.ts` and `prisma-goal-repository.references.int-spec.ts` `latestCompletionsOf` (all): the stub throws `not implemented`.
- `weekly-plan.spec.ts` (6): `planTotalsOf` still returns `needsReview` (extra key).
- `get-weekly-plan.spec.ts`, `list-weekly-plan-versions.spec.ts`: assembler still calls `weeks.weekOf`, absent on the fake (`positionOf` is the contract); the new cases also fail on missing `causesNeedsReview` / reasons.
- `get-carry-forward.spec.ts`, DTO specs, int and e2e "update" rows: expected `needsReviewReasons` / `causesNeedsReview` absent (undefined → value, or missing key in a key list); `openapi.e2e-spec.ts`: `required` lacks both fields.
- Int/e2e new inactive-Goal cases: `needsReview` stays `false`, reasons `undefined` (expected `true`, `['inactive_goals']`).

Re-entry run (v2): `pnpm exec vitest run src/modules/focus/application/list-weekly-plan-versions.spec.ts` exit 0, 16 passed; `pattern-check --gate` 0 lines.

Green on entry (guards, by design): the unit `confirm-first-plan` / `save-plan-changes` fixtures (typing only, the assembler is faked), `focus-plan-independence.e2e-spec.ts`, the int "writes nothing" case, and the "other Workspace" cases that already answer `plan: null`.

Other checks at v1: api lint clean; `pattern-check --gate` 0 lines; `tsc --noEmit` errors only on the new typings IMPLEMENTATION adds.

## Green on entry

Re-entry v2: the fixed test above passes, because IMPLEMENTATION already marks only the Current item (AC-3); the earlier expectation was the defect.

## Test file hashes

SHA-256 re-recorded at v2 (changed: `list-weekly-plan-versions.spec.ts` by this fix, `test/focus-plan-versions.e2e-spec.ts` by the repair implementation.md records) (test files and fakes; the four stubs above are production files and not hashed).

| Test file | SHA-256 |
| --------- | ------- |
| `src/modules/focus/application/confirm-first-plan.int-spec.ts` | `f479667996193d896e7f43603f229b11a8e73133ee901c6f440e98639b50ed54` |
| `src/modules/focus/application/confirm-first-plan.spec.ts` | `d9caad0b27563ef3db8640c658a52b7e878e8539b5f771cafa69e0f16e87bccd` |
| `src/modules/focus/application/get-carry-forward.int-spec.ts` | `b206efcd226eccef1c922223b75c6d5703b4f30ea5d1103be7d7e98e58782d76` |
| `src/modules/focus/application/get-carry-forward.spec.ts` | `746c9fa9e663c57d102b415d84bd437177ab692ab41608c21aa04f0c5d46fd1b` |
| `src/modules/focus/application/get-weekly-plan.int-spec.ts` | `0053b60a7e2b1c76ebc39ce4b5827a290ea6d785ecd894721508328381579718` |
| `src/modules/focus/application/get-weekly-plan.spec.ts` | `cd4b6c1f756156c4237c8a856d86d5acf9fd119170e26853656d267730aa3e71` |
| `src/modules/focus/application/list-weekly-plan-versions.int-spec.ts` | `b8cafa62813f95bd7244d7c34d0888a8904dcfdf5dcb51e374091e895f83e920` |
| `src/modules/focus/application/list-weekly-plan-versions.spec.ts` | `a1e69b964e29f23d42257c2973d0f1233a8bb6164294a8ce5d497e30f7dd7ad6` |
| `src/modules/focus/application/save-plan-changes.int-spec.ts` | `3230e768b1ff35d9979d6383315dfc7a551d49f415b64c723d0c0aaaeefbb825` |
| `src/modules/focus/application/save-plan-changes.spec.ts` | `cc34758e79c030d13c36faf96a9ef10fc1a26fd0208bbb7383bdca0875d11f78` |
| `src/modules/focus/domain/weekly-plan.spec.ts` | `c71baae28778ea310816ce83cd6c66460ac992b67ed66df58114a627a6d96b8b` |
| `src/modules/focus/presentation/weekly-plan-versions.response.dto.spec.ts` | `ff3f4a5f2a405ff73e032b4d10c508d887ffc7b10b2f131b4c8551df340d6264` |
| `src/modules/focus/presentation/weekly-plan.response.dto.spec.ts` | `3efd793f34d18d9c9ff05aedb03624f93e218c69888feb28e796057f72a93caf` |
| `src/modules/goals/application/count-goals-by-project.spec.ts` | `1fbd32bc5a317ff1e4ff62ec44c61cbd9d80ade96d6a2622cfe2369ac28b3322` |
| `src/modules/goals/application/create-goal.spec.ts` | `13c13297b61b8833933c0081e8733e91d03e2ab64529dbb09ec677013ae8ef9b` |
| `src/modules/goals/application/get-goal.spec.ts` | `9f0caa791b675f218bf81c0ce029c86ca4b27f457c9efb34a197c385d0e29ad9` |
| `src/modules/goals/application/goal-references.spec.ts` | `b4a6d0ba67f3d3adc2905bd92ab1c25d9eb340e15905b3cf16e7091ba3c1e834` |
| `src/modules/goals/application/list-goal-progress-events.spec.ts` | `3d1c2d1abb3cb9224008f8f7c3053cf768c6adbb31d1081bd9fbd8472d141b79` |
| `src/modules/goals/application/list-goals.spec.ts` | `d6f179852a1127b3e3b6452efe7bdb001f701e792912569cd0f923d1f2e0675f` |
| `src/modules/goals/application/update-goal-progress.spec.ts` | `7589564de8a74df21f20e05cb61dc82f95fde9cb01afbe81bbc2a052fad6a94f` |
| `src/modules/goals/application/update-goal.spec.ts` | `aa80d590eee73be256e2ea98527cd44b82883c9d82ada7708561b339d3218bf3` |
| `src/modules/goals/infrastructure/prisma-goal-repository.references.int-spec.ts` | `b15e32ad7e944c8aa1a874ed53e1622b1610d92c189641647394435e1161b382` |
| `test/focus-carry-forward.e2e-spec.ts` | `9b3276ac64154b5e68ef7acfe55138c83f01dcee51518edfe4c03eb5dafb50aa` |
| `test/focus-plan-independence.e2e-spec.ts` | `3fb63d21433a50b7ebb7fb87576d001bf8c6cc8706d7d75f9b23db6382013c5c` |
| `test/focus-plan-read.e2e-spec.ts` | `4ed7c335267da349a2a1030642dd75ba89f2b65cf62fab48908499d53011910d` |
| `test/focus-plan-save.e2e-spec.ts` | `ed7af0178e3b5c7bbb85e852a21e9a41472f1e0edbfd20bea752eebb7bf95b91` |
| `test/focus-plan-versions.e2e-spec.ts` | `18320a160cfee3f474b103dbf845fe2122d986068eae5508d324a32902d1136a` |
| `test/focus-plans.e2e-spec.ts` | `b6b138c362568f31055104af1061df34c15c1b779e65db4c53d977e44101620a` |
| `test/openapi.e2e-spec.ts` | `7b52acc9f3b0229c30182c50f1decb00a3efcf5bef3506ec19fe6ceeca78d746` |
| `test/support/goal-references-fakes.ts` | `9bb1b3f1dc4654f09612c03f6cd30b647a401507c41faf427f08f4076c6b6fa9` |
| `test/support/goal-status-unit.ts` | `4fc0e99e7fe53424548d6ce53f89b5678b93871090f8c2d09319dbe12760fae9` |
| `test/support/goal-transition-unit.ts` | `96adec35f9f488a363f81b281ad498db2215edbe242cb0b22b20ee05e5f73685` |
| `src/modules/focus/domain/needs-review.spec.ts` | `e65707c8ad4f59151c56ef1cb97c4ef2e0a970f0eab528d3abe6dab6a4a8883c` |
