---
artifact_type: implementation_report
story: US-00-41-api
layer: api
version: 1
status: APPROVED
updated_at: 2026-12-25T19:14:46Z
produced_by: nest-implementor
inputs:
  - { path: docs/stories/epic-00/US-00-41-api/story.md, version: 2 }
  - { path: docs/stories/epic-00/US-00-41-api/spec.md, version: 3 }
  - { path: docs/stories/epic-00/US-00-41-api/plan.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-41-api/tests.md, version: 1 }
---

# US-00-41-api — Implementation

## Changes

| File (under `apps/api/`) | Change | AC |
| --- | --- | --- |
| `scripts/move-test-account-back.ts` | Stub replaced by the command: guard E1 to E5, the move in one transaction, `runCommand`, entry block; the planned exports | AC-1 to AC-7 |
| `package.json` | Script `test-account:move-back`; `lint` covers `scripts/` | AC-4, AC-6 |
| `README.md` | Command row and section: call with `--silent`, test database, refusals, second run, no use during a run | AC-5 |
| `test/move-test-account-back.e2e-spec.ts` | One test repair, below | AC-1 |

No change under `src/`, `prisma/`, `apps/web` or `packages/`; no migration, endpoint or new dependency.

## Deviations from the plan

None.

## Green run

With `pnpm db:up`, after `pnpm --filter @archipelago/shared build`; all on the final code.

| Command | Result |
| --- | --- |
| `pnpm turbo run lint typecheck test --filter=@archipelago/api` | 4 tasks successful; 171 files, 3829 tests passed |
| `pnpm --filter @archipelago/api test:int` (whole) | exit 0; 104 files, 1101 passed |
| `pnpm --filter @archipelago/api test:e2e` (whole) | exit 0; 60 files, 1406 passed |
| `pnpm --filter @archipelago/api lint` | exit 0, no warning printed |
| `pnpm --filter @archipelago/api build`; `find apps/api/dist -name '*move-test-account*'` | exit 0; nothing found |
| `git diff --stat 397ad77` and `git status --porcelain` on `apps/api/src apps/api/prisma apps/web packages` | both empty |
| `pnpm format:check` | all files match |
| `node scripts/pattern-check.mjs --gate`, `--width` | 0 lines to fix |

The command was not run by hand: the tests run the documented call as a child process against `archipelago_test`, and the development database was not touched.

## Test repairs

| Test file | What changed | Why it is technical |
| --- | --- | --- |
| `test/move-test-account-back.e2e-spec.ts` ("reads as a real past week") | `GET /contributions` now sends `from` and `to` of the past week, with a one-line comment | The assertion ran and received `[]`: the request selected the wrong week, since without a range the list answers the current week only (FR-023, `contribution-filter.ts`), which the move leaves empty. Only the selector changed; the expected date, minutes and item count are as before and match spec → Tests. No product code was bent to the test |

New SHA-256 of that file: `167e62556a0ccacf35d2c3405ea04ebacc21538abf0af6ba8254e52f4edaed0c`. The other hashes of `tests.md` were not edited by this stage.

## Notes for review

- `pattern-check` does not read `apps/api/scripts/`. Lint covers it; the lines over 100 columns there are test titles and one SQL string, no comment.
- Lock order: `weeks` is read `FOR UPDATE` twice, before the timezone entry and again after the Goals. The second reading serves E7 and the move; the reverse order it can cause is the one accepted in spec → Out of scope (F4).
- SQL identifiers come only from `MOVED_COLUMNS` and literals in the file; values are parameters. A table added to `MOVED_COLUMNS` also needs its `shift` call; AC-7 checks the lists only.
- Judge the e2e repair above (Test repairs): a request selector, not an expectation.
- The E9 text takes the class from `constructor.name` and the code from `error.code`; no message is read.
