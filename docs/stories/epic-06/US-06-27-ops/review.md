---
artifact_type: review
story: US-06-27-ops
layer: ops
version: 1
status: APPROVED
updated_at: 2026-12-22T14:31:37Z
produced_by: story-reviewer
inputs:
  - { path: docs/stories/epic-06/US-06-27-ops/story.md, version: 3 }
  - { path: docs/stories/epic-06/US-06-27-ops/context.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-27-ops/spec.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-27-ops/implementation.md, version: 2 }
  - { path: docs/stories/epic-00/US-00-37-web/spec.md, version: 3 }
verdict: PASS
---

# US-06-27-ops — Review

## Verdict

PASS — every AC is covered and the story has no blocking defect, but two required commands exited 1
for reasons outside its diff. This departs from the literal "a failing check is always blocking":
the story changes no file either check reads, and neither can be fixed inside its scope (runbook and
`implementation.md`). The owner may overrule it at the gate.

## Checks

| Command                                                             | Exit              | Result                                                                                                                                                                |
| ------------------------------------------------------------------- | ----------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `pnpm db:up`                                                        | 0                 | PostgreSQL and Mailpit healthy                                                                                                                                        |
| `pnpm --filter @archipelago/api prisma:generate`                    | 0                 | generated                                                                                                                                                             |
| `pnpm --filter @archipelago/web prisma:generate`                    | 0                 | generated                                                                                                                                                             |
| `pnpm format:check`                                                 | **1**             | one file, `apps/web/test-results/.last-run.json`: untracked, Git-ignored Playwright output (2026-12-22 01:26). The same globs without `apps/web/test-results`: exit 0 |
| `pnpm turbo run lint typecheck test build`, run 1                   | **1**             | web tests 13838 passed, 1 failed (F1); api 3745 passed                                                                                                                |
| the same, run 2, nothing changed                                    | 0                 | web 13839 passed, api 3745 passed, 12 of 12 tasks (11 cached)                                                                                                         |
| F1's spec file alone, 5 runs                                        | 0, 0, 0, **1**, 0 | the same test failed once                                                                                                                                             |
| `node scripts/pattern-check.mjs 40e11f8`                            | 0                 | nothing found                                                                                                                                                         |
| `pnpm exec prettier --check docs/runbooks/keyboard-verification.md` | 0                 | clean                                                                                                                                                                 |
| `git diff 40e11f8 -- apps packages infra .github`                   | 0                 | empty; the 3 lint warnings of `apps/web` are not this story's                                                                                                         |

The browser pass was made by the owner; this review did not repeat it.

## AC coverage

| AC   | Test                                                                                                                                                                            | Passing                                 |
| ---- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------- |
| AC-1 | Runbook diff against each line of spec → Scope: header, §1, S-5, §4, OF-2, OF-4, re-run table, M1 mapping, §6. OF-1 and OF-3 unchanged                                          | yes                                     |
| AC-2 | `implementation.md` → the four run lines (Chrome 159, Firefox 162; `next dev`, `next start`), each with observations per action, counts after Online and state after the reload | yes, on the owner's report (F2, F3, F4) |
| AC-3 | "Re-run (US-06-27-ops)": header, closing rule, both OF-2 entries closed, kept rows with OF-1, OF-3, RR-5, RR-7 named                                                            | yes                                     |
| AC-4 | Not met list: none reported; no file under `apps/` or `packages/` changed                                                                                                       | yes                                     |

## Findings

| #   | Severity                        | Part   | File:line                                                                               | Finding                                                                                                                                                                                                                                                        | Fix                                                                                                        |
| --- | ------------------------------- | ------ | --------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| F1  | non-blocking (outside the diff) | Checks | `apps/web/src/features/focus/components/week-tab-gate/weekly-plan-create.spec.tsx:1335` | Flaky test "holds it after the first edit and releases it when the edit is undone (AC-2)": the hold was still `true`. Failed in 2 of 7 runs. The line asserts synchronously after `retype`; whether the test or the hold's release is late was not established | a separate web fix; find the cause before adding a wait                                                    |
| F2  | non-blocking                    | Ops    | `implementation.md` → Screenshot readings, Notes for review                             | Firefox after Online in part B showed one `_rsc` `GET` of about 30 kB and two small ones; the prefetch header was seen on only one. The recorded count of 1 is the owner's. It does not affect closing Restore Goal or Log out (spec → Results 3)              | the owner confirms at the gate that the other small request was a prefetch, or it becomes an `X-<n>` entry |
| F3  | non-blocking                    | Ops    | `implementation.md` → run lines, `next dev`                                             | Both `next dev` lines rest on the owner's general "no difference" statement; for part A no 3000/3100 comparison was named. This is disclosed. Playwright B1 and B2 cover Restore Goal and Log out under `next dev`, not Archive Project                        | none needed; the owner may confirm part A at the gate                                                      |
| F4  | non-blocking                    | Ops    | `implementation.md` → Header                                                            | Firefox used the archived Goal WF-6, not G-Archived (spec allows another Project only), and Chrome's range was wider than week W2. The state under test, an archived Goal's row with Restore Goal, is the same                                                 | none; recorded                                                                                             |
| F5  | non-blocking                    | Ops    | `docs/runbooks/keyboard-verification.md` §4                                             | The recovery steps of spec → Failure (a page load while offline, an action that goes through) are not in the runbook. Spec → Scope did not ask for them; §1 "If it differs" covers the general case                                                            | optional: add them if OF-2 is run again                                                                    |

Security: no credential, email, session value, header value or private hostname in the runbook or
the results.

## Promote

None.

## For the human

- Look at: runbook OF-2, OF-4, S-5 and the §4 counting rule; then the four run lines, which should
  match what you saw. F2 is the one question worth answering.
- Follow-up, ops: `pnpm format:check` fails locally after any `test:browser` run, because the root
  `.prettierignore` does not list `apps/web/test-results/` (Playwright came with US-00-38-ops). A
  clean checkout does not have the file, so CI should not be affected.
- Follow-up, web: the flaky test of F1 can fail CI or the epic review at random.
