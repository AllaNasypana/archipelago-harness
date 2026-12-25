---
artifact_type: review
story: US-00-42-api
layer: api
version: 1
status: APPROVED
updated_at: 2026-12-25T16:41:29Z
produced_by: story-reviewer
inputs:
  - { path: docs/stories/epic-00/US-00-42-api/story.md, version: 2 }
  - { path: docs/stories/epic-00/US-00-42-api/context.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-42-api/spec.md, version: 2 }
  - { path: docs/stories/epic-00/US-00-42-api/plan.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-42-api/tests.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-42-api/implementation.md, version: 1 }
verdict: PASS
---

# US-00-42-api — Review

## Verdict

PASS — every check passes, every AC has a passing test, and there is no finding.

## Checks

| Command | Exit | Result |
| --- | --- | --- |
| `pnpm db:up` | 0 | PostgreSQL and Mailpit healthy |
| `pnpm --filter @archipelago/api prisma:generate`, the same for web | 0 | generated |
| `pnpm format:check` | 0 | all files formatted |
| `pnpm turbo run lint typecheck test build` | 0 | 12 tasks (5 from the cache); api 3792 and web 14318 tests passed; api lint 0 warnings; web lint 3 warnings, none in a file of the diff |
| `pnpm --filter @archipelago/shared build` | 0 | built |
| `pnpm --filter @archipelago/api test:int` | 0 | 101 files, 1074 passed |
| `pnpm --filter @archipelago/api test:e2e` | 0 | 59 files, 1404 passed |
| `node scripts/pattern-check.mjs 1673e85` and `--gate` | 0 | nothing found |
| SHA-256 of the six test and support files | - | all equal to `tests.md`; no test repair |
| `git diff` scope | - | one production file; nothing under `apps/api/prisma/`, `packages/`, `infra/` or `.github/` |

The red run was not repeated: it is taken from `tests.md`. It agrees with the old code in the diff.

## AC coverage

| AC | Test | Passing |
| --- | --- | --- |
| AC-1 | `register-account.int-spec.ts` "admits all ten free registrations when the first one reaches the counter last" (real locks); `attempt-throttle.spec.ts` "admits and counts an attempt held at the … lock …" | yes |
| AC-2 | `attempt-throttle.spec.ts` "admits the eleventh…", "refuses an attempt that read the time before a wait started…"; `register-account.int-spec.ts` "admits one of five simultaneous failing registrations…"; `auth-register-throttle.e2e-spec.ts` | yes |
| AC-3 | `attempt-throttle.spec.ts` "keeps a started wait when a success brings the count back…", "keeps the wait another attempt started when every reading is the same millisecond"; T4 in `sign-in-throttle.int-spec.ts` and `confirm-password-reset.int-spec.ts` | yes |
| AC-4 | `attempt-throttle.spec.ts` (account and client lock); one inverted case each in `request-verification-email.spec.ts` and `request-password-reset.spec.ts`. Sign-in and Google sign-in rest on the shared cases, as the spec states (A1) | yes |
| AC-5 | `request-password-reset.spec.ts` "accepts exactly one of two resets for one account…"; the existing unit, int and e2e guards, unchanged | yes |

## Findings

None.

Concurrency, read in the code:

| Question | Answer |
| --- | --- |
| Two requests at once | `lockOrCreate` still takes the row lock; `decide` works on the committed row. A started wait refuses an earlier reading too, so the limit cannot be passed by inverted order |
| Can an admitted earlier reading overwrite a running wait? | No: it is admitted only when no started wait is ahead of it |
| Can giving back a reservation end another attempt's wait? | No: `release` compares `waitUntil` as well; when it differs, only the count is lowered |
| Is "started wait" reliable after storage? | Yes: both times are `timestamptz(3)` and come from one `now` in `freshCounter` and `reserve`, so equality survives the database, also for rows stored before the deploy |
| Retry, failure halfway | Unchanged: a retry is a new attempt; a refusal rolls back its transaction |

## Promote

None. The signatures and rules in api-patterns §9 stay true, and no module contract changes.

## For the human

- **Where to look:** `domain/attempt-counter.ts`, `hasStartedWait` and its use in `decide` and `release`. It is the only production change and serves all five throttled actions.
- **Log change:** when two resets for one account arrive in inverted order, the loser is now refused by the 60 s cooldown, not by the throttle. The answer is the same `429 rate_limited` with `Retry-After`, but the throttle `warn` line is no longer written for it. The line and its rule are unchanged; only the false throttle refusal is gone, so this is not the log change the spec excludes.
- **Residual, accepted in the spec:** in inverted order `Retry-After` can be one second longer than the wait (31 or 61).
- **Commit trailers:** `Story: US-01-12-api`, `Story: US-01-03-api`, `Defect: escaped`.
- **Follow-up:** US-00-40-web can now repeat its search and both proof commands.
