---
artifact_type: epic_review
epic: EPIC-05
version: 5
status: APPROVED
verdict: PASS
reviewed_commit: 47e74dc6d1f5
base_commit: f1010277d5b8
updated_at: 2026-12-15T10:08:42Z
produced_by: epic-reviewer
inputs:
  - { path: docs/stories/epic-05/backlog.md, version: 9 }
  - { path: docs/stories/epic-05/decisions.md, version: 21 }
  - { path: docs/epics/EPIC-05_Progress_Tracking.md, commit: 4cc6d28537dd }
---

# EPIC-05 Progress Tracking — Epic review

## Verdict

PASS. The full suite passes at `47e74dc6d1f5` and the merge preview is clean. `47e74dc` resolves
F17, F18 and F19, and D-05-34 accepts F4. One new non-blocking finding remains for the human:

- **F20:** `47e74dc` is a `docs(…)` commit, but it also changes one app file. The change is
  comment-only.

## Checks

Epic branch `epic/05-progress-tracking` at `47e74dc6d1f5`, run from the repo root on 2026-12-15.
Every command below ran now; no row is carried over. Since `6c76755`, one app file changed
(`contributions-query-key.ts`, comment only).

| Command                                          | Exit | Result                                                                                                                                                                                          |
| ------------------------------------------------ | ---- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `git status --porcelain`                         | 0    | Only `docs/workflow/workflow-state.yaml` and `history.jsonl` are modified. They are harness state that the orchestrator wrote for this stage                                                    |
| `pnpm db:up`                                     | 0    | —                                                                                                                                                                                               |
| `pnpm --filter @archipelago/api prisma:generate` | 0    | —                                                                                                                                                                                               |
| `pnpm --filter @archipelago/web prisma:generate` | 0    | —                                                                                                                                                                                               |
| `pnpm format:check`                              | 0    | All matched files use Prettier code style                                                                                                                                                       |
| `pnpm turbo run lint typecheck test build`       | 0    | 12/12 tasks: 8 from the cache, and the 4 web tasks ran again. api: 132 files, 3057 tests. web: 608 files, 11053 tests. web lint: the same 3 warnings from earlier epics, none in a changed file |
| `pnpm --filter @archipelago/api test:int`        | 0    | 81 files, 819 tests                                                                                                                                                                             |
| `pnpm --filter @archipelago/api test:e2e`        | 0    | 46 files, 1068 tests                                                                                                                                                                            |
| `pnpm --filter @archipelago/web test:int`        | 0    | 21 files, 347 tests                                                                                                                                                                             |
| `node scripts/pattern-check.mjs 6c76755`         | 0    | Nothing found: 1 file checked, 0 lines to fix (F19 resolved)                                                                                                                                    |
| `git fetch origin`                               | 0    | —                                                                                                                                                                                               |
| `git merge-tree --write-tree origin/dev HEAD`    | 0    | Clean (tree `00dc0a02d10e`). `origin/dev` (`f1010277d5b8`) and local `dev` (`4cc6d28537dd`) are both ancestors of `HEAD`. The preview against local `dev` gives the same tree                   |

Not run: migrations on a fresh database. This stage never runs `pnpm db:reset`. The integration
and e2e runs applied the migrations to the test database. AGENTS.md §7 still requires a separate
migration review before any non-local database.

## Epic AC delivery

All 24 stories are `DONE`, and none is `DROPPED`. PRG-AC-01…40 match the backlog v9 Coverage
table: each is delivered by the stories it names, and some have a part deferred with a decision:

| Epic AC / requirement | Story                                        | Status                                                                                                     |
| --------------------- | -------------------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| PRG-AC-01…28, 30, 31  | as the Coverage table                        | delivered                                                                                                  |
| PRG-AC-29             | US-05-01-api, 04-api, 04-web                 | delivered; a real timezone change → EPIC-09 (D-05-03)                                                      |
| PRG-AC-32             | —                                            | deferred → EPIC-08 (D-05-02)                                                                               |
| PRG-AC-33             | US-05-05-api                                 | delivered; through Finalize → EPIC-08 (D-05-03)                                                            |
| PRG-AC-34             | US-05-05-api                                 | delivered for Contributions; Weekly Focus plans → EPIC-06 (D-05-04)                                        |
| PRG-AC-35…40          | as the Coverage table                        | delivered                                                                                                  |
| D-05-16, 17, 25…29    | US-05-14-api, 17-web, 18-web, 19-web, 20-ops | delivered. `6c76755` (accepted, D-05-34) makes the rows lose Edit and Delete right after Mark as Completed |
| D-05-18, 19, 22…24    | US-05-13-api, 15-web, 16-web, 20-ops         | delivered                                                                                                  |
| D-05-20               | US-05-13-api                                 | delivered. ADR-011 Amendment                                                                               |
| Feedback story 7      | —                                            | handed off → EPIC-09 (D-05-33). Mockup-first was waived per story (US-05-17-web C2, US-05-18-web C1)       |

**Deferred manual checks:** each row has a result in US-05-20-ops or in an earlier pass
(US-05-07, 10, 12-ops). D-05-30 records the owner's choices on RR-8 and GD-1.

## Findings

Status of the earlier findings:

- **F4:** accepted by D-05-34 (`c0bbf48`, `3a2a8e2`, `6c76755`). Closed.
- **F17:** resolved by `47e74dc`:
  - (a) The EPIC-04 revision-log row is last, so the dates are in order.
  - (b) CON-AC-33a cites D-05-17 once.
  - (c) The BRD is 1.8 (`updated: 2026-12-15`), with a change-log row for D-05-16.
- **F18:** resolved by backlog v9:
  - Items 1–2 are marked done.
  - Item 3 and the Coverage row point to D-05-33.
  - F7 is dropped, and F8 points to D-05-31.
  - The item 3 "mockup first was waived" is sourced in the story clarifications named above.
- **F19:** resolved. The comment is now a three-line JSDoc within 100 columns, and `pattern-check`
  is clean.
- **F7, F9–F13, F16:** resolved in v3.
- **F8, F14, F15:** handed off to EPIC-09 (D-05-31, D-05-33, D-05-32).

| #   | Severity     | Part    | Where                                                                         | Finding                                                                                                                                                                                                                                                                                                                                                     | Fix (a story to add, or the human action)                                                                                              |
| --- | ------------ | ------- | ----------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| F20 | Non-blocking | Commits | `47e74dc docs(epic-05)` → `apps/web/src/lib/utils/contributions-query-key.ts` | The commit is typed `docs`, but it changes an app file. The Commits rule allows a non-story commit to touch only `docs/`, `.claude/` or `scripts/`. The change is comment-only: it is the F19 rewrap that v4 recommended. D-05-34 names three commits and not this one. The commit also carries the harness state and `epic-review.md` v4, as `6c76755` did | Human: accept it at HUMAN_EPIC_ACCEPTANCE (or add it to D-05-34). History is not rewritten. No behavior changed, so no story is needed |

### Parts checked without a finding

- **Commits.**
  - There are 31 commits since `dev`. 24 are `feat(<layer>): … (<StoryId>)` commits, one per
    `DONE` story.
  - The other 7 are `c0bbf48` and `6c76755` (F4, accepted), `47e74dc` (F20), `3a2a8e2`,
    `fcaf96c`, `45eaabe` (`chore(harness)`) and `5d84d25` (`docs(epic-05)`).
- **Carry-over.**
  - Every **Carried over** row of the backlog is mapped to a story AC.
  - The hand-off line names every **Hands off to** in `decisions.md` v21:
    - EPIC-06: D-05-04.
    - EPIC-08: D-05-02, D-05-03.
    - EPIC-09: D-05-03, 08, 10, 20, 31, 32, 33.
- **Decisions.** `decisions.md` v21 has no `OPEN` entry. D-05-34 is `DECIDED` and quotes the owner.
  The only needed ADR change, the ADR-011 Amendment (D-05-20), is made.
- **Fit, Duplication, Security, Promotion.** No route, BFF path, api field, migration, guard or
  pattern file changed since `6c76755`. The v4 checks of these parts still hold:
  - Goal transitions invalidate `CONTRIBUTIONS_QUERY_KEY`.
  - The key prefix has one home in `lib/utils`.
  - There are no new handlers.

## For the human

- **Before merging:** accept F20 (comment-only, no behavior change). Nothing else is open.
- **Residual risk:** no runbook row covers "Goal Details rows lose Edit and Delete right after
  Mark as Completed" (`6c76755`). The owner confirmed it in three browsers (D-05-34), and the
  US-05-20-ops pass had missed it. Add the row when a later pass touches Goal Details (EPIC-09 or
  the next Contributions work).
- **Carried from earlier reviews:**
  - The residual risks of the story reviews: US-05-03-api F4, US-05-08-api trigger ownership,
    US-05-04-web count, US-05-15-web global hold store, US-05-16-web blind windows and poll cost,
    and US-05-12-ops PR-23.
  - P-18's finalized W5 row in the local dev database.
  - The flaky Mailpit and outbox int specs. They passed in this run.
  - The migration review (AGENTS.md §7).
- **Hand-offs to carry at `/so:epic EPIC-09`:**
  - D-05-03, D-05-08, D-05-10, D-05-20.
  - D-05-31: one `isUuid`.
  - D-05-32: the revision-poll timeout.
  - D-05-33: the design README Restricted-rows line and the mockups. Until then the code wins.
- **EPIC-06:** D-05-04. **EPIC-08:** D-05-02, D-05-03. **EPIC-11:** D-3, through D-03-47.
- **Local `dev`** is 2 docs commits ahead of `origin/dev` (`4ef9768`, `4cc6d28`). They go out with
  this epic's merge and push.
