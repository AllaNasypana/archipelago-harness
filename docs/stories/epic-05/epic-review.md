---
artifact_type: epic_review
epic: EPIC-05
version: 4
status: DRAFT
verdict: PASS
reviewed_commit: 6c767554d576
base_commit: f1010277d5b8
updated_at: 2026-12-15T10:04:14Z
produced_by: epic-reviewer
inputs:
  - { path: docs/stories/epic-05/backlog.md, version: 8 }
  - { path: docs/stories/epic-05/decisions.md, version: 20 }
  - { path: docs/epics/EPIC-05_Progress_Tracking.md, commit: 4cc6d28537dd }
---

# EPIC-05 Progress Tracking — Epic review

## Verdict

PASS. This is a rerun after `HEAD` moved from `5d84d25a944e` to `6c767554d576`. The new commit
is `fix(web)` and changes app code, so the full suite ran again, and every check passed. The merge
preview is still clean. The commit adds two non-blocking findings:

- F4 (extended): it is app code with no story ID.
- F19: one comment line is past the print width. The human should fix it before the merge.

F17 and F18 are still open and non-blocking.

## Checks

Epic branch `epic/05-progress-tracking` at `6c767554d576`, repo root, 2026-12-15. Since
`5d84d25`, only four app files changed (`git diff 5d84d25..HEAD -- apps packages infra .github`),
all in `apps/web/src`. The other changed files are the harness state and this artifact. Every
command below ran now; no row is carried over.

| Command                                          | Exit | Result                                                                                                                                                                                                 |
| ------------------------------------------------ | ---- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `git status --porcelain`                         | 0    | Only `docs/workflow/workflow-state.yaml` and `history.jsonl` are modified. Both are harness state that the orchestrator wrote for this stage                                                           |
| `pnpm db:up`                                     | 0    | —                                                                                                                                                                                                      |
| `pnpm --filter @archipelago/api prisma:generate` | 0    | —                                                                                                                                                                                                      |
| `pnpm --filter @archipelago/web prisma:generate` | 0    | —                                                                                                                                                                                                      |
| `pnpm format:check`                              | 0    | All matched files use Prettier code style                                                                                                                                                              |
| `pnpm turbo run lint typecheck test build`       | 0    | 12/12 tasks. 11 were replayed from cache for the current inputs, and `web:build` ran. api: 3057 tests. web: 11053 tests (+1). web lint: the same 3 warnings from earlier epics, none in a changed file |
| `pnpm --filter @archipelago/api test:int`        | 0    | 81 files, 819 tests                                                                                                                                                                                    |
| `pnpm --filter @archipelago/api test:e2e`        | 0    | 46 files, 1068 tests                                                                                                                                                                                   |
| `pnpm --filter @archipelago/web test:int`        | 0    | 21 files, 347 tests                                                                                                                                                                                    |
| `node scripts/pattern-check.mjs 5d84d25`         | 1    | One line: `contributions-query-key.ts:1`, a comment of 124 columns (F19)                                                                                                                               |
| `git fetch origin`                               | 0    | —                                                                                                                                                                                                      |
| `git merge-tree --write-tree origin/dev HEAD`    | 0    | Clean (tree `5ede4515ab33`). `origin/dev` (`f1010277d5b8`) is an ancestor of HEAD. Local `dev` (`4cc6d28537dd`) is an ancestor too, and the preview against it gives the same tree                     |

Not run: migrations on a fresh database. This stage never runs `pnpm db:reset`. No migration
changed since `5d84d25`. AGENTS.md §7 still requires a separate migration review before any
non-local database.

## Epic AC delivery

No row changed since `5d84d25`: all 24 stories are `DONE`, and the inputs are at the same
versions. The new commit strengthens one row that was already delivered:

| Epic AC               | Story                                        | Status                                                                                                                                                                           |
| --------------------- | -------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| D-05-16, 26, 27       | US-05-14-api, 17-web, 18-web, 19-web, 20-ops | delivered. `6c76755` makes Goal Details' rows lose Edit and Delete right after Mark as Completed. Before it, they lost them only after the refusal dialog's re-read (owner find) |
| D-05-17, 29           | US-05-18-web, US-05-19-web, US-05-20-ops     | delivered                                                                                                                                                                        |
| D-05-20               | US-05-13-api                                 | delivered. ADR-011 Amendment                                                                                                                                                     |
| PRG-AC-29, 32, 33, 34 | handed-off parts                             | EPIC-08 (D-05-02, D-05-03), EPIC-09 (D-05-03), EPIC-06 (D-05-04)                                                                                                                 |

PRG-AC-01…40 are as the backlog Coverage table records. Deferred manual checks are unchanged:
each row has a result in US-05-20-ops or earlier passes, and D-05-30 records the owner's choices.

## Findings

Status of the earlier findings:

- **F4:** still open, and extended to `6c76755` (below).
- **F17, F18:** still open. The new commit touched no BRD, EPIC-04 or backlog line.
- **F7, F9, F10, F11, F12, F13, F16:** resolved (v3). The new commit does not touch them.
- **F8, F14, F15:** handed off to EPIC-09 (D-05-31, D-05-33, D-05-32).

| #   | Severity     | Part       | Where                                                                                                                        | Finding                                                                                                                                                                                                                                                                                                                                                                                                             | Fix (a story to add, or the human action)                                                                                                                                                       |
| --- | ------------ | ---------- | ---------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| F4  | Non-blocking | Commits    | `c0bbf48 fix(web)`; `3a2a8e2 chore(harness)`; `6c76755 fix(web)`                                                             | `c0bbf48` and `6c76755` change app code without a story ID, so neither went through REVIEW. `3a2a8e2` touches `infra/AGENTS.md` and a frozen `story.md`. `6c76755` also carries the harness state and `epic-review.md` v3 with its code. Its message says the owner asked for it at HUMAN_EPIC_ACCEPTANCE                                                                                                           | Human: accept all three as they are (EPIC-01 F8 precedent). History is not rewritten                                                                                                            |
| F19 | Non-blocking | Commits    | `apps/web/src/lib/utils/contributions-query-key.ts:1` (`6c76755`)                                                            | The JSDoc line is 124 columns. The print width is 100, and the width rule has no exception (`pattern-check`, stage contract). The commit skipped REVIEW, so nothing else caught it. The long comments in `contributions/constants.ts` are older code and are not counted                                                                                                                                            | Human, before the merge: rewrap it into a two-line JSDoc, same words, in one small commit. No behavior changes, so no story is needed                                                           |
| F17 | Non-blocking | Promotion  | EPIC-04 l. 387 (revision log), l. 249 (CON-AC-33a); BRD front matter and Appendix B                                          | Three bookkeeping slips in the F10/F11 edit. (a) The new 2026-12-15 row of EPIC-04's revision log sits above two 2026-12-08 rows, so the log is out of date order. (b) CON-AC-33a cites D-05-17 twice. (c) The BRD's own rules changed (BR-014, FR-024, FR-025), but `version: 1.7`, `updated: 2026-12-08` and Appendix B → Change log are unchanged. The 2026-12-08 BR-008 edit (`20d137a`) set the same precedent | Docs fix at the owner's discretion: move the row to the end of the log, drop the second cite, and decide whether the BRD gets a 1.8 change-log row (D-05-16)                                    |
| F18 | Non-blocking | Carry-over | `backlog.md` v8 → Open questions ("Document changes (v7…)" items 1–3; "Outside this stage"); Coverage row "Feedback story 7" | Some lines still describe work as pending after the diff settled it. Items 1 and 2 (ADR-011, BRD/EPIC-04) are done. Item 3 and the Coverage row "Feedback story 7: … owner action" are now handed off by D-05-33. "Outside this stage" still lists F7 as open, although it is fixed, and F8 as a follow-up, although D-05-31 hands it off. The hand-off line is correct, so EPIC-09 receives every item             | Docs fix (`backlog.md` `version + 1`) when the backlog is next touched: mark items 1–2 done, point item 3, the Coverage row and F8 to D-05-33 / D-05-31, and drop F7. Optional before the merge |

### Parts checked without a finding

These parts were re-checked against the four changed files. Elsewhere they are unchanged since
`5d84d25` (v2, v3).

- **Fit.**
  - `useGoalState` → `onSettled` now invalidates `CONTRIBUTIONS_QUERY_KEY` next to the Goals List
    key, for Complete, Reopen, Archive and Restore. All four share the one `onSettled`, so the one
    new test (Complete) covers the path.
  - The prefix covers the list, total, latest and day-total reads, so the Contributions List rows
    (`goal.completed`) re-read too.
  - TanStack invalidation is not held (D-05-19). After the tab's own transition, a failed re-read
    shows the error block, as D-05-22 says.
  - No route, BFF path or api field changed.
- **Duplication and file roles.**
  - The prefix moved to `lib/utils/contributions-query-key.ts`, the same home as
    `goal-list-query-key.ts` and `projects-query-key.ts`, now that two features need it.
  - `contributions/constants.ts` re-exports it and does not redefine it.
  - No bare `['contributions']` literal remains elsewhere in `src`.
  - The goals feature imports nothing from the contributions feature.
- **Security.** No handler, guard, session or logging code changed.
- **Promotion.** No `review.md` → Promote item is new. The fix follows the existing query-key
  homes, so no pattern topic needs a line.
- **Commits.** There are 24 `feat(<layer>): … (<StoryId>)` commits, one per `DONE` story. The
  other commits are `c0bbf48`, `6c76755` (F4), `3a2a8e2`, `fcaf96c`, `45eaabe`
  (`chore(harness)`) and `5d84d25` (`docs(epic-05)`).
- **Carry-over, Decisions, Delivery, Deferred.** Inputs unchanged since v3. `decisions.md` v20
  has no `OPEN` entry. The backlog hand-off line names every **Hands off to** line:
  - EPIC-06: D-05-04.
  - EPIC-08: D-05-02, D-05-03.
  - EPIC-09: D-05-03, 08, 10, 20, 31, 32, 33.

## For the human

- **Before merging:**
  - Fix F19: rewrap the comment in one small commit.
  - Accept F4, which now covers `6c76755` too.
  - Optionally, fix F17 and F18 in the same docs commit. Neither blocks the merge.
- **New residual risk.** The Chrome, Firefox and Safari check of `6c76755` is stated only in its
  commit message. No runbook row covers "rows lose Edit and Delete right after Mark as Completed
  on Goal Details", and the US-05-20-ops pass missed the defect. It is worth adding that row to the
  keyboard or re-read runbook when a later pass touches Goal Details (EPIC-09 or the next
  Contributions work).
- **Carried from v2:**
  - The residual risks of the story reviews: US-05-03-api F4, US-05-08-api trigger ownership,
    US-05-04-web count, US-05-15-web global hold store, US-05-16-web blind windows and poll cost,
    and US-05-12-ops PR-23.
  - P-18's finalized W5 row in the local dev database.
  - The flaky Mailpit and outbox int specs. They passed in this run.
  - The note on the migration review.
- **Hand-offs to carry at `/so:epic EPIC-09`:**
  - D-05-03, D-05-08, D-05-10, D-05-20.
  - D-05-31: one `isUuid`.
  - D-05-32: the revision-poll timeout.
  - D-05-33: the design README Restricted-rows line and the mockups. Until it is done, the mockups
    contradict the code, and the code wins.
- **EPIC-06:** D-05-04.
- **EPIC-08:** D-05-02, D-05-03.
- **EPIC-11:** D-3, through D-03-47.
- **Local `dev`** is 2 docs commits ahead of `origin/dev` (`4ef9768`, `4cc6d28`). They go out with
  this epic's merge and push.
