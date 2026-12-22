---
artifact_type: epic_review
epic: EPIC-06
version: 3
status: DRAFT
verdict: CHANGES_REQUIRED
reviewed_commit: 9eb48b28e073
base_commit: 0795467b4290
updated_at: 2026-12-22T19:28:59Z
produced_by: epic-reviewer
inputs:
  - { path: docs/stories/epic-06/backlog.md, version: 14 }
  - { path: docs/stories/epic-06/decisions.md, version: 33 }
  - { path: docs/epics/EPIC-06_Weekly_Focus_Planning.md, commit: f50d890b4edd }
---

# EPIC-06 Weekly Focus Planning: Epic review

## Verdict

CHANGES_REQUIRED (`backlog_gap`). F7, F8 and F9 are resolved, every epic AC is accounted for and the merge preview is clean. One thing remains: a web test of this epic fails at random in uncached runs (F10). It failed in 1 of 3 runs here, so CI on `dev` can fail after the merge. The cause is now known: the test asserts too early, and the product behaves correctly.

## Checks

All commands ran on `epic/06-weekly-focus-planning` at `9eb48b28e073`, from the repository root, except the row marked as carried over.

| Command                                                     | Exit        | Result                                                                                                                                               |
| ----------------------------------------------------------- | ----------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| `git status --porcelain`                                    | 0           | Only `docs/workflow/history.jsonl` and `workflow-state.yaml`, the harness state written for this stage. Same after the checks                        |
| `pnpm db:up`                                                | 0           | postgres and mailpit healthy                                                                                                                         |
| `pnpm --filter @archipelago/api prisma:generate`            | 0           | generated                                                                                                                                            |
| `pnpm --filter @archipelago/web prisma:generate`            | 0           | generated                                                                                                                                            |
| `pnpm format:check`                                         | 0           | All files formatted, with `apps/web/test-results/.last-run.json` present                                                                             |
| `pnpm turbo run lint typecheck test build`                  | 0           | 12/12 tasks, **all replayed from the cache**: no test ran here. 3 web lint warnings, 0 errors                                                        |
| `pnpm turbo run test --force --continue` (uncached), 3 runs | 0, 0, **1** | api: 3745 passed in each run. Web: 13839 passed in runs 1 and 2; run 3 had 1 failed, 13838 passed (F10)                                              |
| `pnpm --filter @archipelago/api test:int`                   | 0           | 101 files, 1068 tests passed                                                                                                                         |
| `pnpm --filter @archipelago/api test:e2e`                   | 0           | 58 files, 1381 tests passed                                                                                                                          |
| `pnpm --filter @archipelago/web test:int`                   | 0           | 22 files, 379 tests passed                                                                                                                           |
| `pnpm test:scripts`                                         | 0           | 52 tests passed                                                                                                                                      |
| `pnpm --filter @archipelago/web test:browser`               | not run     | Carried over from `8410e3ba9f4a`: 17 of 18 passed in run 1 (a `signUp` timeout, cause not established), 18 of 18 in run 2. No web file changed since |
| `git fetch origin`                                          | 0           | —                                                                                                                                                    |
| `git merge-tree --write-tree origin/dev HEAD`               | 0           | Clean (tree `855ca4d`). `origin/dev` (`0795467b4290`) is an ancestor of HEAD                                                                         |
| `git merge-tree --write-tree dev HEAD`                      | 0           | Clean, same tree. Local `dev` (`8d79d39`) is one unpushed docs commit ahead of `origin/dev`, already in HEAD                                         |

Migrations: the epic adds `20261215150647_add_weekly_plans` and `20261219201239_archive_goals_with_project`; none was added since v1. The integration and e2e runs use the test database. A fresh-database run was not made, because this stage never runs `pnpm db:reset`.

## Epic AC delivery

All 47 AC IDs that the epic names are in the backlog Coverage table. The backlog has 49 stories: 48 `DONE` and 1 `DROPPED` (US-06-01-web, contract gap, D-06-24, replaced by US-06-19-web).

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

## Findings

IDs continue from v1 and v2.

| #   | Severity                    | Part      | Where                                                                                                                                                                           | Finding                                                                                                                                                                                                                                                                                                                                                                                                                                             | Fix (a story to add, or the human action)                                                                                                                                                                                                                                                                                                                                                                                       |
| --- | --------------------------- | --------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| F10 | blocking (was non-blocking) | Checks    | `apps/web/src/features/focus/components/week-tab-gate/weekly-plan-create.spec.tsx:1335`, "holds it after the first edit and releases it when the edit is undone" (US-06-09-web) | Fails at random in uncached full runs: 1 of 3 here, 1 of 4 in the US-06-29-api review, 2 of 7 in the US-06-27-ops review. v2 could not reproduce it and did not know the cause; both have changed, and a failing check blocks (`AGENTS.md` §5.2). The test reads the hold right after the last key, but the release passes through a chain of effects (`onDirtyChange`, `setGuard`, `useRereadHold`) and can land one task later. See "Probe" below | **Add a web story**, test only: wait for the release at line 1335, and check the other synchronous `isHeld()` assertions that follow an edit (line 1332 has the same chain). The test must still fail when the hold is never released. Done when several `pnpm turbo run test --force` runs in a row pass. Trailers `Story: US-06-09-web`, `Defect: escaped`. No plan form code changes, so the US-06-30-ops results stay valid |
| F14 | non-blocking                | Promotion | `docs/design/README.md` → EPIC-06 → Plan form; D-06-41                                                                                                                          | D-06-41 accepts that the Tab order of a stacked row (handle, Planned, Remove) differs from the visual order, an exception to NFR-005. Only the epic's `decisions.md` and the runbook say so. A later story that reads the README could "fix" it                                                                                                                                                                                                     | Docs fix: one sentence in Plan form, citing D-06-41                                                                                                                                                                                                                                                                                                                                                                             |
| F4  | non-blocking                | Promotion | `apps/web/docs/patterns/05-context.md` lines 10–11                                                                                                                              | Still open: queries `retry: false`, `refetchOnWindowFocus: false` (D-03-42) are stated twice                                                                                                                                                                                                                                                                                                                                                        | Docs fix: drop them from one of the two lines                                                                                                                                                                                                                                                                                                                                                                                   |
| F11 | non-blocking                | Decisions | `docs/workflow/stage-map.yaml`                                                                                                                                                  | Still open: ADR-021 Decision 4 asks for a `REVIEW` line that runs `test:browser`; there is none                                                                                                                                                                                                                                                                                                                                                     | Owner or harness change, best before the first EPIC-07 web story                                                                                                                                                                                                                                                                                                                                                                |
| F12 | non-blocking                | Commits   | `67e1b35`, `f50d890`, `8435289`                                                                                                                                                 | Non-story commits that touch files outside `docs/`, `.claude/` and `scripts/`. `67e1b35` changes app code with the correct trailers. US-06-30-ops has now verified it on screen, but no story `REVIEW` read its code                                                                                                                                                                                                                                | Human: confirm that they ride with the merge                                                                                                                                                                                                                                                                                                                                                                                    |
| F13 | non-blocking                | Commits   | `7fb603e` (US-00-37-web)                                                                                                                                                        | Unchanged: it lacks the trailers `Story: US-05-15-web` and `Story: US-05-16-web`, so those two repairs are not counted                                                                                                                                                                                                                                                                                                                              | None without rewriting history; note it in the merge message if it is to be counted                                                                                                                                                                                                                                                                                                                                             |
| F3  | non-blocking                | Commits   | `e17f08e`, `1f6b446`, `cb8c055`, `399f2b1`, `05553d9`                                                                                                                           | Unchanged: harness commits that touch `ci.yml`, `package.json`, `.prettierignore` and the `AGENTS.md` files. No app code                                                                                                                                                                                                                                                                                                                            | None; listed so that the merge carries no unlisted change                                                                                                                                                                                                                                                                                                                                                                       |

**Blocking findings of v2**

| #   | State                                                                                                                                                                |
| --- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| F7  | resolved by US-06-29-api: the api tests passed in all 3 uncached runs. The new sweep keeps every list and every condition of the old one                             |
| F8  | resolved by US-06-30-ops: W-25, W-26, W-27 and OB-8 (step 3) are `met` at 320 px in Chrome, Firefox and Safari, in `en` and `uk`, on a build that contains `67e1b35` |
| F9  | resolved by US-00-39-ops: Prettier ignores the Playwright output and still checks `apps/web/e2e/`                                                                    |

F1, F2, F5 and F6 were closed in v2.

**Probe (F10).** A throwaway copy of the test outside the repository ran 2400 times under load (16 parallel processes) and polled the hold after the last key. In 153 runs the hold was still set at the point of the assertion. It was released within 2 ms every time and never stayed set.

## Other parts checked

Since `8410e3ba9f4a` the only file changed under `apps` and `packages` is `expected-attention.spec.ts`. The v2 results for **Fit**, **Duplication** and **Security** are carried over and were not repeated. Checked again:

- **Carry-over.** Every Carried over row is mapped. D-06-02 names EPIC-08 (WF-AC-31) and EPIC-09 (a real timezone change).
- **Decisions.** All 41 entries (D-06-01…41) are DECIDED. ADR-021 is Accepted.
- **Deferred.** The three new stories defer no manual row; the results of the earlier rows stand. The rows that `67e1b35` made stale are replaced.
- **Commits.** 48 `feat` commits match the 48 `DONE` IDs one for one. The 29 others are listed in F3 and F12, are `ffbb388` (F2, accepted by the owner), or touch only `docs/`, `.claude/` and `scripts/`. The trailers of US-00-39-ops and US-06-29-api are present.
- **Promotion.** The three new stories have no Promote item. F14 is the one rule found outside its lasting place.

## For the human

- **F10** goes to `backlog-sync` as one small web story. Backlog v14 listed it as an open choice, and no recorded answer accepts the risk. You may still accept it by a decision; CI on `dev` would then fail at random until it is fixed.
- **F4 and F14** fit in the one docs commit before the next review.
- **`67e1b35`:** its code has had no independent review; its look at 320 px is verified.
- **US-06-30-ops:** at acceptance you settled its three open points (seven rows in W-26, the build commit, the button layout). Its `implementation.md` still shows them as open; the answers are in `history.jsonl`. Widths from 400 to 639 px and VoiceOver on the stacked row were left out by your decision.
- **Not run in the passes:** NVDA (W-11, no Windows machine) and touch, tested by Chrome emulation only. Firefox Ctrl+Enter (F-6) is a known issue.
- **Exception to confirm:** the epic has four `track: manual` stories (US-06-16, 24, 27, 30-ops).
- **Local data:** the browser runs of review v2 left test users in the local database until `pnpm db:reset`.
- **Follow-ups:**
  - Epic §7 state 09 still says "unless a substantive, valid change exists" and predates D41 (backlog → Open questions).
  - EPIC-07 and EPIC-08 reuse the `analytics` contract `WeekAttention.of` (D-06-23).
- **Local `dev`** is one docs commit (`8d79d39`) ahead of `origin/dev`. It goes out with the merge push.
