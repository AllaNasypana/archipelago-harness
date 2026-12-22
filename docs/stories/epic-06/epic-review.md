---
artifact_type: epic_review
epic: EPIC-06
version: 5
status: APPROVED
verdict: PASS
reviewed_commit: ebf3fb4e7353
base_commit: 0795467b4290
updated_at: 2026-12-22T20:38:12Z
produced_by: epic-reviewer
inputs:
  - { path: docs/stories/epic-06/backlog.md, version: 15 }
  - { path: docs/stories/epic-06/decisions.md, version: 33 }
  - { path: docs/epics/EPIC-06_Weekly_Focus_Planning.md, commit: f50d890b4edd }
---

# EPIC-06 Weekly Focus Planning: Epic review

## Verdict

PASS. The docs commit `ebf3fb4` resolves F4 and F14 and brings no new defect, every epic AC is accounted for and the merge preview is clean. No blocking finding is open.

## Checks

Delta review: since `5f2cd60952fa` only `apps/web/docs/patterns/05-context.md` and `docs/design/README.md` changed, so the test suites were not run again. The rows marked "Carried over" ran at the commit they name; the others ran at `ebf3fb4e7353`, from the repository root.

| Command                                                     | Exit        | Result                                                                                                                                                                                                                                    |
| ----------------------------------------------------------- | ----------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `git status --porcelain`                                    | 0           | Only this review and the harness state (`docs/workflow/history.jsonl`, `workflow-state.yaml`), which the harness commits with its own steps                                                                                               |
| `pnpm db:up`                                                | 0           | Carried over from `5f2cd60952fa`: postgres and mailpit healthy                                                                                                                                                                            |
| `pnpm --filter @archipelago/api prisma:generate`            | 0           | Carried over from `5f2cd60952fa`: generated                                                                                                                                                                                               |
| `pnpm --filter @archipelago/web prisma:generate`            | 0           | Carried over from `5f2cd60952fa`: generated                                                                                                                                                                                               |
| `pnpm format:check`                                         | 0           | All files formatted                                                                                                                                                                                                                       |
| `pnpm turbo run lint typecheck test build`                  | 0           | Carried over from `5f2cd60952fa`: 12/12 tasks, **all replayed from the cache**. 3 web lint warnings, 0 errors                                                                                                                             |
| `pnpm turbo run test --force --continue` (uncached), 5 runs | 0 in all 5  | Carried over from `5f2cd60952fa`: Each run: api 3745 passed, web 13839 passed                                                                                                                                                             |
| `pnpm --filter @archipelago/api test:int`, 3 runs           | **1**, 0, 0 | Carried over from `5f2cd60952fa`: Run 1: 1 failed, 1067 passed (`smtp-email-sender.int-spec.ts`, "delivers recipient, sender, subject and body to Mailpit (AC-5)", timed out at 5000 ms, F15). Runs 2 and 3: 101 files, 1068 tests passed |
| `pnpm --filter @archipelago/api test:e2e`, 3 runs           | **1**, 0, 0 | Carried over from `5f2cd60952fa`: Run 1: 1 failed, 1380 passed (`auth-google-link.e2e-spec.ts`, AC-7 "answers 204 with an event, mails a working link…", timed out at 5000 ms, F15). Runs 2 and 3: 58 files, 1381 tests passed            |
| `pnpm --filter @archipelago/web test:int`                   | 0           | Carried over from `5f2cd60952fa`: 22 files, 379 tests passed                                                                                                                                                                              |
| `pnpm test:scripts`                                         | 0           | Carried over from `5f2cd60952fa`: 52 tests passed                                                                                                                                                                                         |
| `pnpm --filter @archipelago/web test:browser`               | not run     | Carried over from `8410e3ba9f4a`: 17 of 18 passed in run 1 (a `signUp` timeout, cause not established), 18 of 18 in run 2. No web product file changed since                                                                              |
| `git fetch origin`                                          | 0           | —                                                                                                                                                                                                                                         |
| `git merge-tree --write-tree origin/dev HEAD`               | 0           | Clean (tree `3f0ee7d`), against `origin/dev` at `0795467b4290`                                                                                                                                                                            |
| `git merge-tree --write-tree dev HEAD`                      | 0           | Clean, same tree. Local `dev` (`8d79d39`) is one unpushed docs commit ahead of `origin/dev`, already in HEAD                                                                                                                              |

Migrations: the epic adds `20261215150647_add_weekly_plans` and `20261219201239_archive_goals_with_project`; none was added since v1. The integration and e2e runs use the test database. A fresh-database run was not made, because this stage never runs `pnpm db:reset`.

## Epic AC delivery

All 47 AC IDs that the epic names are in the backlog Coverage table. The backlog has 50 stories: 49 `DONE` and 1 `DROPPED` (US-06-01-web, contract gap, D-06-24, replaced by US-06-19-web).

| Epic AC                                     | Story                                              | Status                                                                                 |
| ------------------------------------------- | -------------------------------------------------- | -------------------------------------------------------------------------------------- |
| WF-AC-01                                    | US-06-01-api, 11-api                               | delivered                                                                              |
| WF-AC-02                                    | US-06-01, 02, 04, 18-api; US-06-19-web             | delivered                                                                              |
| WF-AC-03                                    | US-06-04-api; US-06-03-web                         | delivered                                                                              |
| WF-AC-04                                    | US-06-02, 25, 26-api; US-06-02, 26-web             | delivered (D-06-37)                                                                    |
| WF-AC-05                                    | US-06-03, 04-api; US-06-02, 04-web                 | delivered                                                                              |
| WF-AC-06                                    | US-06-02-api; US-06-04-web                         | delivered (shared vectors, ADR-004)                                                    |
| WF-AC-07, 08                                | US-06-02, 07, 25-api; US-06-04-web                 | delivered                                                                              |
| WF-AC-09                                    | US-06-02, 20-api; US-06-03, 04, 20-web             | delivered                                                                              |
| WF-AC-10                                    | US-06-02, 03-api; US-06-03, 04-web                 | delivered                                                                              |
| WF-AC-11                                    | US-06-02-api; US-06-02-web                         | delivered                                                                              |
| WF-AC-12, 14, 15, 20                        | US-06-03, 07-api; US-06-03, 07-web                 | delivered                                                                              |
| WF-AC-13, 18, 19                            | US-06-07, 10, 12-api; US-06-10-web                 | delivered                                                                              |
| WF-AC-16, 17                                | US-06-02-api; US-06-02, 08-web                     | delivered                                                                              |
| WF-AC-21…26                                 | US-06-04, 09-api; US-06-09-web                     | delivered                                                                              |
| WF-AC-27, 28                                | US-06-01, 04, 07, 12, 18-api; US-06-19, 03, 04-web | delivered (finalized weeks seeded, D-06-02)                                            |
| WF-AC-29, 30                                | US-06-03-api; US-06-03-web                         | delivered                                                                              |
| WF-AC-31                                    | —                                                  | deferred to EPIC-08 (D-06-02)                                                          |
| WF-AC-32                                    | US-06-01-api                                       | delivered with a test-written timezone; a real change is deferred to EPIC-09 (D-06-02) |
| WF-AC-33…35                                 | US-06-05, 12, 29-api; US-06-05, 06-web             | delivered                                                                              |
| WF-AC-36…40                                 | US-06-11, 12-api; US-06-11-web                     | delivered                                                                              |
| WF-AC-41…43                                 | US-06-20, 21-api; US-06-20, 21-web                 | delivered                                                                              |
| PRJ-AC-021, 023…025, 027, 028, 032, 034     | US-06-05, 12, 20, 21, 22-api; US-06-22-web         | delivered                                                                              |
| GOAL-AC-23, 24, 28, 31, 32, 34…36           | US-06-03, 07, 12, 21, 22, 23-api; US-06-21, 23-web | delivered                                                                              |
| CON-AC-27                                   | US-06-24-ops                                       | delivered (runbook rows)                                                               |
| ONB-AC-04, 07…22, 24; UI-AC-07, 08          | US-06-13, 14, 15-web                               | delivered (D-06-04, D-06-05)                                                           |
| D-06-26 (NFR-003, ADR-016 §6)               | US-00-36-web, US-00-37-web, US-06-27-ops           | delivered: OF-2 is closed in all four runs (Chrome, Firefox; `next dev`, `next start`) |
| ADR-021 Decision 1, 2, 4 (NFR-005, NFR-006) | US-00-38-ops                                       | delivered, except the `REVIEW` line of `stage-map.yaml` (F11)                          |
| Epic review v1 F5 (NFR-007)                 | US-06-28-web                                       | delivered                                                                              |
| Epic review v2 F7 (BR-023)                  | US-06-29-api                                       | delivered: the sweep checks the same lists and conditions                              |
| Epic review v2 F8 (NFR-005, NFR-006)        | US-06-30-ops                                       | delivered: 24 result lines, all `met`                                                  |
| Epic review v2 F9 (ADR-021)                 | US-00-39-ops                                       | delivered                                                                              |
| Epic review v3 F10 (D-05-19)                | US-06-31-web                                       | delivered: test only, no product code changed                                          |

## Findings

IDs continue from v1 to v4. None is blocking.

| #   | Severity     | Part      | Where                                                                                                                  | Finding                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      | Fix (a story to add, or the human action)                                                                                               |
| --- | ------------ | --------- | ---------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| F15 | non-blocking | Checks    | `apps/api/src/infrastructure/email/smtp-email-sender.int-spec.ts:22`, `apps/api/test/auth-google-link.e2e-spec.ts:206` | Tests that send a mail to Mailpit time out at random. In both failed runs Mailpit holds no message from the failed test, so the mail did not arrive late: it never arrived. The cause is not established (600 SMTP connections made one by one afterwards all answered within 13 ms). Why it does not block, unlike F10: this epic changes neither these tests nor the mail code, and CI does not run these suites. The reviews of US-05-02-api, US-05-03-api, US-05-13-api and US-06-03-api record the same kind of timeout | Owner: a small maintenance story after the merge that first finds why the mail is not sent. A longer timeout alone is not shown to help |
| F11 | non-blocking | Decisions | `docs/workflow/stage-map.yaml`                                                                                         | Still open: ADR-021 Decision 4 asks for a `REVIEW` line that runs `test:browser`; there is none                                                                                                                                                                                                                                                                                                                                                                                                                              | Owner or harness change, best before the first EPIC-07 web story                                                                        |
| F12 | non-blocking | Commits   | `67e1b35`, `f50d890`, `8435289`                                                                                        | Non-story commits that touch files outside `docs/`, `.claude/` and `scripts/`. `67e1b35` changes app code and had no story `REVIEW`. This review read its code diff and found no defect; US-06-30-ops verified it on screen                                                                                                                                                                                                                                                                                                  | Human: confirm that they ride with the merge                                                                                            |
| F13 | non-blocking | Commits   | `7fb603e` (US-00-37-web)                                                                                               | Unchanged: it lacks the trailers `Story: US-05-15-web` and `Story: US-05-16-web`, so those two repairs are not counted                                                                                                                                                                                                                                                                                                                                                                                                       | None without rewriting history; note it in the merge message if it is to be counted                                                     |
| F3  | non-blocking | Commits   | `e17f08e`, `1f6b446`, `cb8c055`, `399f2b1`, `05553d9`                                                                  | Unchanged: harness commits that touch `ci.yml`, `package.json`, `.prettierignore` and the `AGENTS.md` files. No app code                                                                                                                                                                                                                                                                                                                                                                                                     | None; listed so that the merge carries no unlisted change                                                                               |

**Findings closed in this version**

| #   | State                                                                                                                                                                                                                          |
| --- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| F4  | resolved by `ebf3fb4`: the query defaults of D-03-42 are stated once, in the `QueryClient` line; the line under it now adds only the mutation default. Both match `QUERY_DEFAULTS` in `src/providers/query-provider/index.tsx` |
| F14 | resolved by `ebf3fb4`: README → EPIC-06 → Plan form states the Tab order of a stacked row and the exception to NFR-005, for this row only. It agrees with D-06-41                                                              |

F1, F2 and F5 to F10 were closed in v2 to v4.

## Other parts checked

The diff `5f2cd60952fa..ebf3fb4e7353` was read in full. It introduces no finding. Checked again:

- **Promotion.** The rule text of both fixes agrees with its decision (D-03-42, D-06-26, D-06-41). The index line of topic 5 needs no change.
- **Decisions.** `decisions.md` is unchanged (v33): all 41 entries are DECIDED.
- **Carry-over.** The diff touches no carried-over item.
- **Commits.** `ebf3fb4` is a `docs(epic-06)` commit. It touches one file outside `docs/`, the pattern topic `apps/web/docs/patterns/05-context.md`, which is documentation and not app code. The branch now has 79 commits over `origin/dev`: 49 `feat` commits and 30 others, the 29 of v4 and this one.

**Delivery**, **Deferred**, **Fit**, **Duplication** and **Security** are carried over from `5f2cd60952fa`: no code, test, story or backlog file changed.

## For the human

- **F15:** decide whether to add the maintenance story. Until then `test:int` and `test:e2e` can fail at random on a developer's machine; CI does not run them.
- **F11** is best settled before the first EPIC-07 web story.
- **Commits to confirm:** `67e1b35`, `f50d890` and `8435289` ride with the merge (F12).
- **Exception to confirm:** the epic has four `track: manual` stories (US-06-16, 24, 27, 30-ops).
- **US-06-30-ops:** at acceptance you settled its three open points (seven rows in W-26, the build commit, the button layout). Its `implementation.md` still shows them as open; the answers are in `history.jsonl`. Widths from 400 to 639 px and VoiceOver on the stacked row were left out by your decision.
- **Not run in the passes:** NVDA (W-11, no Windows machine) and touch, tested by Chrome emulation only. Firefox Ctrl+Enter (F-6) is a known issue.
- **Local data:** the browser runs of review v2 left test users in the local database until `pnpm db:reset`.
- **Follow-ups:**
  - Epic §7 state 09 still says "unless a substantive, valid change exists" and predates D41 (backlog → Open questions).
  - EPIC-07 and EPIC-08 reuse the `analytics` contract `WeekAttention.of` (D-06-23).
- **Local `dev`** is one docs commit (`8d79d39`) ahead of `origin/dev`. It goes out with the merge push.
