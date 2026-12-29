---
artifact_type: test_report
story: US-00-41-api
layer: api
version: 1
status: APPROVED
updated_at: 2026-12-25T19:08:33Z
produced_by: test-writer
inputs:
  - { path: docs/stories/epic-00/US-00-41-api/story.md, version: 2 }
  - { path: docs/stories/epic-00/US-00-41-api/spec.md, version: 3 }
  - { path: docs/stories/epic-00/US-00-41-api/plan.md, version: 1 }
---

# US-00-41-api — Tests

## Tests

Files (all under `apps/api/`): **U** `scripts/move-test-account-back.spec.ts`, **B** `scripts/production-build.spec.ts`, **M** `scripts/move-test-account-back.int-spec.ts`, **C** `scripts/move-test-account-back.concurrency.int-spec.ts`, **P** `scripts/move-test-account-back.command.int-spec.ts`, **E** `test/move-test-account-back.e2e-spec.ts`. Shared fixture: `test/support/account-rows.ts`.

| AC | Test file | Test name | Level |
| --- | --- | --- | --- |
| AC-1 | E | reads as a real past week | e2e |
| AC-1 | M | all columns: moves every listed column N weeks earlier and leaves every other one (also the counts and `firstWeekStart`, D-05-20 revision) | int |
| AC-1 | M | keeps weekday and local time across a clock change | int |
| AC-1 | M | a missing target time becomes one hour later; a repeated target time becomes the second of the two | int |
| AC-2 | E | leaves the current week open for a new plan, Contribution and progress | e2e |
| AC-3 | M | changes no row of another account | int |
| AC-4 | U | refuses before connecting and names the check (11 rows: E1, E2 x4, E3 x4, E4 x2) | unit |
| AC-4 | U | goes on to connect for each accepted host and database, E9 without the driver text (5 rows) | unit |
| AC-4 | B | holds src/main.ts and nothing from scripts/, imports followed | unit |
| AC-4 | U | keeps a SQLSTATE that starts with a digit in the E9 line | unit |
| AC-4, AC-5 | U | reports the first failing check (4 rows) | unit |
| AC-5 | U | accepts weeks 1 and 52; refuses with the usage line (13 rows) | unit |
| AC-5 | M | E6 unknown email; E7 finalized week; E7 before E8; E8 current and later week; E8 boundary moves | int |
| AC-5 | M | takes the current week in the timezone of the account (E8, Europe/Kyiv) | int |
| AC-5 | M | moves again on a second run, and keeps the Events append-only; finds the account by an email in capitals with spaces | int |
| AC-5 | C | rolls back rows and trigger state on a timeout after the trigger is off | int |
| AC-5 | C | two runs of one account; two accounts, each by its own number of weeks | int |
| AC-5 | C | plan confirmed while the run waits (E8); Contribution committed while it waits; uncommitted week row at the target | int |
| AC-5 | C | moves an account without Events while another has an uncommitted Event | int |
| AC-4, AC-6 | P | the documented call: success, E3, E6, E9 on a closed port | int |
| AC-7 | P | tables are all moved or listed; names a new table that is in neither list | int |

## Stubs

`apps/api/scripts/move-test-account-back.ts`: the planned exports. `moveAccountBack` and `runCommand` reject with `not implemented`; `MOVED_COLUMNS` and `TABLES_WITHOUT_WEEK` are empty; no entry block. The `package.json` script, the `lint` path and the README are IMPLEMENTATION's.

Notes for IMPLEMENTATION and REVIEW:

- The plan's "malformed escape throws `URIError`" holds for `%E0%A4` (used by U), not for a truncated escape like `%A` before `@`, which `pg` re-encodes and accepts.
- `pattern-check --gate` does not read `apps/api/scripts/`; lint and comment width there were checked by hand.

## Red run

After `pnpm --filter @archipelago/shared build`, in `apps/api`, with `pnpm db:up`:

| Command | Result |
| --- | --- |
| `pnpm exec vitest run scripts/` | exit 1; 36 failed, 1 passed (B) |
| `pnpm exec vitest run --config ./vitest.config.integration.ts scripts/` | exit 1; 27 failed of 27 |
| `pnpm exec vitest run --config ./vitest.config.e2e.ts move-test-account` | exit 1; 2 failed of 2 |
| `pnpm test` | 36 failed (all U), 3793 passed |

The existing `test:int` and `test:e2e` suites were not run: no existing file changed. `typecheck`, `oxlint --type-aware src/ test/ scripts/` and Prettier on the new files are clean.

| Failing tests | Where they fail |
| --- | --- |
| U, all 36 | the stub call of `runCommand` (`not implemented`) |
| M: all columns, clock change, missing and repeated time, AC-3, E8 boundary, E8 timezone, second run, email | the stub call of `moveAccountBack` |
| M: E6, E7, E7 before E8, E8 x2 | expected an instance of `MoveRefusal`, received `Error: not implemented` |
| C: trigger off; write at the target | expected `code: '55P03'`, received `not implemented` |
| C: two runs x2; no Events | expected `{ error: undefined }`, received `not implemented` |
| C: confirm; Contribution in flight | `waitsForLock`: expected `true`, received `false` |
| P: success | stdout: expected one JSON line, received `''` (no package script) |
| P: E3, E6, E9 | exit code: expected 1, received 0 (no package script) |
| P: AC-7 x2 | expected `[]` / `['zz_probe']`, received every table with `workspace_id` |
| E: both | the stub call of `moveAccountBack`, after all HTTP setup passed |

B is green by design (plan, Notes for TEST_FIRST): it guards a later change of `src` or the build config.

## Test file hashes

| Test file | SHA-256 |
| --- | --- |
| `apps/api/scripts/move-test-account-back.spec.ts` | `1caa864dd83d979ea4001259014453dc570307dfb7b2241166b8547c8f43c9c0` |
| `apps/api/scripts/production-build.spec.ts` | `fef31811bda8cca586aeeb45d5ab5d32c9b6677c798d1b6bf1265a02521fa58f` |
| `apps/api/scripts/move-test-account-back.int-spec.ts` | `55d596059cb6e01247717cb595621235ff1f73271f4a6f4ac1d0ce72ff2ea7c7` |
| `apps/api/scripts/move-test-account-back.concurrency.int-spec.ts` | `940a1293f5328c7c222f7def871f2745bec727439192f8a40fa4995d2cc4dd34` |
| `apps/api/scripts/move-test-account-back.command.int-spec.ts` | `b380f0383fc365c6015bdbcade178d07c731cb456578b609d4430a67da1b1511` |
| `apps/api/test/move-test-account-back.e2e-spec.ts` | `ebf1f93c4898de706b2505be150b3361b18508f804277a3c403e2948adf33e70` |
| `apps/api/test/support/account-rows.ts` | `9cbcf7e98a7621fc6500b0fa1022ad1fbe50cf83c87e0b4b93382d16277ebc8c` |
