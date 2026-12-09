---
artifact_type: test_report
story: US-04-05-api
layer: api
version: 1
status: APPROVED
updated_at: 2026-12-09T20:05:00Z
produced_by: test-writer
inputs:
  - { path: docs/stories/epic-04/US-04-05-api/story.md, version: 2 }
  - { path: docs/stories/epic-04/US-04-05-api/spec.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-05-api/plan.md, version: 1 }
---

# US-04-05-api — Tests (TEST_FIRST)

AC numbers follow `spec.md` (AC-1 page and week, AC-2 item, AC-3 filters, AC-4 validation, AC-5 mismatch, AC-6 scope and `401`).

## Tests

| AC | Test file | Test name (summary) | Level |
|---|---|---|---|
| 4 | `packages/shared/src/validation-vectors/date-range.ts` | `dateRangeVectors`: 8 accept, 4 reject (ADR-004 fixture, written here) | vectors |
| 3, 4 | `apps/api/src/modules/contributions/presentation/list-contributions.query.dto.spec.ts` | both vector sides (`date_range_order` under `from` and `to`); `deadlineVectors` format cases for `from` and `to` (`calendar_date` only); `projectId`/`goalId` `is_uuid`; `limit` bounds; `cursor` `invalid_cursor`; unknown and repeated keys; no query | unit |
| 1, 4 | `apps/api/src/modules/contributions/application/contribution-cursor.spec.ts` | round trip, bad shapes, undecodable input never throws | unit |
| 1-5 | `apps/api/src/modules/contributions/application/list-contributions.spec.ts` | current week vs given dates; Goal-ID set logic and empty short-circuit; `limit + 1`; `nextCursor`; one Goal read and one week read per page; item fields; one Unit of Work | unit |
| 1 | `apps/api/src/modules/weeks/application/week-calendar.spec.ts` (add) | `currentWeek`: Wednesday, Sunday 23:59 and Monday 00:00 in UTC and Tokyo, zone change, no entry | unit |
| 2 | `apps/api/src/modules/weeks/application/week-status.spec.ts` | `finalizedOf`: empty input, one Monday per week, finalized/open/no row, year end | unit |
| 2 | `apps/api/src/modules/weeks/infrastructure/prisma-week-repository.int-spec.ts` (add) | `finalizedAmong`: finalized only, other Workspace, no row created, empty input | int |
| 2, 5 | `apps/api/src/modules/goals/application/goal-references.spec.ts` (add) | `idsOfProject` delegates with the caller Workspace; `summariesOf` empty, composed Goal + Project reads, missing ID `Error`, no lock | unit |
| 2, 3, 5 | `apps/api/src/modules/goals/infrastructure/prisma-goal-repository.references.int-spec.ts` (add) | `idsOfProject` all states, foreign/unknown Project `[]`; `summariesOf` columns, foreign/unknown ID absent, no row lock | int |
| 1, 3, 6 | `apps/api/src/modules/contributions/infrastructure/prisma-contribution-repository.list.int-spec.ts` | order, keyset across a date tie, `take`, inclusive bounds, either bound alone, Goal set / null, combined AND, other Workspace, index `contributions_workspace_id_date_id_idx` | int |
| 1-6 | `apps/api/test/contributions-list.e2e-spec.ts` | default week (edges, Tokyo zone), 25 per page and `nextCursor`, `limit` walk, item shape, `weekFinalized`, archived/Completed, each filter and combined, vectors over HTTP, one case per malformed field, mismatch and unknown filters `200` empty, other Workspace, `401` | e2e |
| 1-6 | `apps/api/test/openapi.e2e-spec.ts` (add) | `listContributions`, six optional query parameters, `ContributionPageResponseDto`, `ContributionListItemDto` required fields, `400`/`401` only | e2e |
| 1, 2 | `apps/api/test/support/contribution-fixtures.ts`, `contributions-test-module.ts`, `goal-references-fakes.ts` | helpers: `insertContribution`, `weekStatus`/`listContributions` wiring, fake `idsOfProject`/`summariesOf` | support |
| - | `create-goal`, `update-goal`, `get-goal`, `list-goals`, `count-goals-by-project`, `week-lock`, `create-contribution` specs; `goal-status-unit.ts`, `goal-transition-unit.ts` | `update`: a throwing stub of each new port method in the fakes so they compile (no expectation changed) | update |

The existing drift check in `openapi.e2e-spec.ts` turns red once IMPLEMENTATION adds the route until `openapi.json` is regenerated (plan #22).

## Stubs

Production files created or edited only so tests compile (every body throws `not implemented`; IMPLEMENTATION fills or replaces them):

- `apps/api/src/modules/weeks/application/week-status.ts` (new `WeekStatus.finalizedOf`), `week-calendar.ts` (`currentWeek`), `week-repository.ts` (abstract `finalizedAmong`), `infrastructure/prisma-week-repository.ts` (stub), `contracts/index.ts` (export `WeekStatus`).
- `apps/api/src/modules/goals/application/goal-repository.ts` (abstract `idsOfProject`, `summariesOf`), `goal-references.ts` (`idsOfProject`, `summariesOf`, type `GoalSummary`), `contracts/index.ts` (export `GoalSummary`), `infrastructure/prisma-goal-repository.ts` (stubs).
- `apps/api/src/modules/contributions/application/contribution-cursor.ts`, `list-contributions.ts` (new, with `ContributionListItem`), `contribution-repository.ts` (abstract `list`, `ContributionListFilter`), `infrastructure/prisma-contribution-repository.ts` (stub), `presentation/list-contributions.query.dto.ts` (bare class, no validation).
- Not stubbed (IMPLEMENTATION adds): validators, response DTOs, controller route, `weeks.module.ts` and `contributions.module.ts` providers, migration and schema index, `openapi.json`.

## Red run

- `pnpm --filter @archipelago/shared build` then `pnpm --filter @archipelago/api typecheck` and `lint`: exit 0; `pnpm format:check`: clean.
- `pnpm --filter @archipelago/api test`: exit 1, 162 failed, 2508 passed (no existing test failed; all failures are in the 6 files below).
  - `contribution-cursor.spec.ts` 17/17, `week-status.spec.ts` 5/5, `list-contributions.spec.ts` 19/19: stub throws `not implemented`.
  - `week-calendar.spec.ts` 7 (`currentWeek`), `goal-references.spec.ts` 6 (`idsOfProject`, `summariesOf`): `not implemented`.
  - `list-contributions.query.dto.spec.ts` 108/108: the bare stub class declares no validation, so the pipe rejects every query (no accept case passes, no reject case yields its code).
- `pnpm --filter @archipelago/api test:int` (DB up): exit 1, 19 failed, 629 passed.
  - `prisma-week-repository.int-spec.ts` 5, `prisma-goal-repository.references.int-spec.ts` 5, `prisma-contribution-repository.list.int-spec.ts` 9: `not implemented`; the index test fails because `contributions_workspace_id_date_id_idx` does not exist.
- `pnpm --filter @archipelago/api test:e2e` (DB up): exit 1, 52 failed, 802 passed.
  - `contributions-list.e2e-spec.ts` 50: `404` instead of `200`/`400`/`401` (no route), bodies without `items`.
  - `openapi.e2e-spec.ts` 2: no `listContributions` operation, no `ContributionListItemDto` required fields.

## Green on entry

Re-entry only; none.

## Test file hashes

| Test file | SHA-256 |
|---|---|
| `packages/shared/src/validation-vectors/date-range.ts` | 3f2353a9d152f514ec7148c625abb3b1a41b90811625282faebbbca872a93647 |
| `apps/api/src/modules/contributions/application/contribution-cursor.spec.ts` | 5f05c011d69b960833fcd9b5765463dcfcecddc1c6d275fb1163af3a6fa70a9c |
| `apps/api/src/modules/contributions/application/list-contributions.spec.ts` | 0f161cfb1ca44d480ade89199af7c66984dab7c6ff6b5e2bceef8b50f0a9bb1b |
| `apps/api/src/modules/contributions/presentation/list-contributions.query.dto.spec.ts` | 75ab7c917f4a8f4fea894e2d3846ff044ded467b1466e5993de119797bc24960 |
| `apps/api/src/modules/contributions/infrastructure/prisma-contribution-repository.list.int-spec.ts` | 959cb3057f8ee541552b7758b28c8abec22c8c548f9411abe48dd674011de201 |
| `apps/api/src/modules/weeks/application/week-status.spec.ts` | 1450b7b5b99b750b4147924bd86702fb0f6a340740d1b54fc4ff7a294aac0d42 |
| `apps/api/src/modules/weeks/application/week-calendar.spec.ts` | 7a9605b00e5da485b2429349c58fd534d4b808733203249e493de700b171050b |
| `apps/api/src/modules/weeks/infrastructure/prisma-week-repository.int-spec.ts` | 2e0f87990493cd83bcc7c44d670b61e6dc79aa3619d10561ebee2809d755c8bd |
| `apps/api/src/modules/goals/application/goal-references.spec.ts` | acb9c9dd58544c01650f5e6235837339dc89793171b93c18c85861b586940c2c |
| `apps/api/src/modules/goals/infrastructure/prisma-goal-repository.references.int-spec.ts` | efbdb2b7c27fe4e713cb4c8073b22481a0eae8b17997e4d2fa4a6705522b0666 |
| `apps/api/test/contributions-list.e2e-spec.ts` | 23a6cb39752ffc5ca8b94bc3f1db1c3a6842c26ad0a8fc075167f67c03be78bd |
| `apps/api/test/openapi.e2e-spec.ts` | 12999c60c4e0a32d9da399d742941af89e5cac47c3600c1e153ed01004fbb085 |
| `apps/api/test/support/contribution-fixtures.ts` | 47b484f126f410d15f5db29b22b118bac117cc69fbeeca62832fb17865c70c07 |
| `apps/api/test/support/contributions-test-module.ts` | 7a26ba88ecb9239c7065a4c178cdeaa647b641ca3797af0b6173b2970fb866f4 |
| `apps/api/test/support/goal-references-fakes.ts` | 2c48cd790da90678b6b91c92a1033dfa34e578e3df0f964d54848ad9c9429b08 |
| `apps/api/test/support/goal-status-unit.ts` | dab148657ebca7bd6b060123b9c35991f059f29a26b2aad78ed96b59eacc52d6 |
| `apps/api/test/support/goal-transition-unit.ts` | 8818954ab2eb9682fc7c28de3f27b7159b49ddbead89eaf04161333b7faed8c8 |
| `apps/api/src/modules/goals/application/create-goal.spec.ts` | 24d26c355144680c22332f0a2b3ce66b314bfeab9e2aead261b8c136746998cb |
| `apps/api/src/modules/goals/application/update-goal.spec.ts` | 0ac6e0dacb4e72914b9bbc18aa8333b259cd87b3246c8b4db4b427134a09e9c8 |
| `apps/api/src/modules/goals/application/get-goal.spec.ts` | 61128fa2bf794d0c2713d81ea47b36e8ebc25a1a648a3aa3398ee9bd1eddc1e0 |
| `apps/api/src/modules/goals/application/list-goals.spec.ts` | 14cc37f450f0b1405081f2fab6a6fbd39bdeb6874eb6d2bf8e3030e857add5e3 |
| `apps/api/src/modules/goals/application/count-goals-by-project.spec.ts` | 3be56d91c6a43874d3b1e59968eec060cb403edda55d03f39870690841c9a513 |
| `apps/api/src/modules/weeks/application/week-lock.spec.ts` | ae965c8d1439e1273c0a1cf524672cda5804009e445acac547d191852a377f97 |
| `apps/api/src/modules/contributions/application/create-contribution.spec.ts` | e4087ad10706471ec1ce7b2d131fcef9a3f9218d7e3c7ed585cd68e1ba2e20f4 |
