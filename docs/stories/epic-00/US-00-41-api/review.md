---
artifact_type: review
story: US-00-41-api
layer: api
version: 1
status: APPROVED
verdict: PASS
updated_at: 2026-12-25T19:20:02Z
produced_by: story-reviewer
inputs:
  - { path: docs/stories/epic-00/US-00-41-api/story.md, version: 2 }
  - { path: docs/stories/epic-00/US-00-41-api/context.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-41-api/spec.md, version: 3 }
  - { path: docs/stories/epic-00/US-00-41-api/plan.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-41-api/tests.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-41-api/implementation.md, version: 1 }
---

# US-00-41-api — Review

## Verdict

PASS — every check passes, every AC has a passing test, and there is no blocking finding.

## Checks

| Command | Exit | Result |
| --- | --- | --- |
| `pnpm db:up` | 0 | PostgreSQL and Mailpit healthy |
| `pnpm --filter @archipelago/api prisma:generate`, same for `web` | 0 | generated |
| `pnpm format:check` | 0 | all files match |
| `pnpm turbo run lint typecheck test build` | 0 | 12 of 12 tasks (7 cached); api lint 0 warnings, `scripts/` included; the 3 web lint warnings are not in this diff |
| `pnpm --filter @archipelago/shared build` | 0 | built |
| `pnpm --filter @archipelago/api test:int` | 0 | 104 files, 1101 tests passed |
| `pnpm --filter @archipelago/api test:e2e` | 0 | 60 files, 1406 tests passed |
| `pnpm --filter @archipelago/api build`; `find apps/api/dist -name '*move-test-account*'` | 0 | nothing found |
| `git diff --stat 397ad77` and `git status --porcelain` on `apps/api/src apps/api/prisma apps/web packages` | 0 | both empty |
| `node scripts/pattern-check.mjs 397ad77`, `--gate` | 0 | nothing found |
| `awk` for lines over 100 columns in the new files (`pattern-check` does not read `apps/api/scripts/`) | 0 | 4 test titles and 1 SQL line, no comment |

## AC coverage

Files as in `tests.md` (U, B, M, C, P, E).

| AC | Test | Passing |
| --- | --- | --- |
| AC-1 | E "reads as a real past week"; M "all columns", clock change, missing and repeated target time | yes |
| AC-2 | E "leaves the current week open…" | yes |
| AC-3 | M "changes no row of another account" | yes |
| AC-4 | U E1 to E4, accepted hosts, order; B production build; P documented call, E3 | yes |
| AC-5 | U E5; M E6 to E8, second run, email; C all 7 cases | yes |
| AC-6 | P success, E3, E6, E9 without the email or URL; M counts | yes |
| AC-7 | P both catalog cases | yes |

**Test repair.** Six of the seven hashes equal `tests.md`. The e2e file differs as recorded: putting
`read('/contributions', user.token)` back gives exactly the hash of `tests.md`, so the added `from` / `to` and
its comment are the only change. It is technical: without a range the list answers the current week
(`contribution-filter.ts`), and the expected date, minutes and item count are unchanged. The contract names
repairs of a test that cannot reach its assertion; this one reached it with the wrong week selected. I accept it as a
selector fix, a judgement listed below.

**Concurrency, read in the product code.** `ConfirmFirstPlan`, `SavePlanChanges` and `ContributionGate` take the
week row (`WeekLock.assertOpen`), then the Project, then the Goal, all `FOR SHARE`, which conflicts with the
command's `FOR UPDATE`; the raw SQL of C takes the same locks in the same order. Every plan write names at least one
Goal (`planLimitsRefusalOf`, a domain rule), so none can commit between the E8 check and the move.

## Findings

| # | Severity | Part | File:line | Finding | Fix |
| --- | --- | --- | --- | --- | --- |
| F1 | non-blocking | Test design | `apps/api/scripts/move-test-account-back.command.int-spec.ts` (AC-7) | AC-7 compares table names only, as D-08-09 asks. A later table added to `MOVED_COLUMNS` without its `shift` call, or a new time column on a table already listed, passes it and is left unmoved | None here. P1 tells the later story what else to change |

## Promote

- **P1** — `apps/api/docs/patterns/06-persistence-logging.md`, §6, a new bullet at the end. D-08-09 lives in the
  EPIC-08 decisions, and stories of later epics add tables too. No new index row. Text:

```markdown
- A story that adds an `app` table with `workspace_id`, or a week or time column to one, decides whether the local command `apps/api/scripts/move-test-account-back.ts` moves it: add it to `MOVED_COLUMNS` with its `shift` call and to the "all columns" int test, or add the table to `TABLES_WITHOUT_WEEK`. The catalog int test fails only for a table in neither list (D-08-09, US-00-41-api).
```

Module map: no change; no module, contract or workflow is added.

## For the human

- **Look at** `localClient` and `shiftProgressEvents` in `apps/api/scripts/move-test-account-back.ts`: the only guard
  against a wrong database, and the only way past the append-only trigger. The guard judges `client.host` and
  `client.database`, the values `pg` connects with. The trigger goes off and on inside the one transaction, and
  a test proves it is on again after a failure.
- **Accepted risks, unchanged:** an SSH tunnel to a remote database of the same name looks local (A1); the
  reverse lock order for this command only (F4 of the spec approval); progress writes of every account wait
  from the `ALTER` to the commit.
- **Judgement:** the e2e test repair (AC coverage) changed the week the request selects, not what is expected.
- **Follow-ups:** the EPIC-09 story that writes a second timezone entry must decide what the command does
  (spec → Open points). The first web story that calls it uses `--silent` and passes the right `DATABASE_URL`:
  without one the call moves the account in the database of `apps/api/.env`.
- I did not run the command by hand on the development database; the tests run the documented call as a
  child process on `archipelago_test`.
