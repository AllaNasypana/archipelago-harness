---
artifact_type: epic_review
epic: EPIC-05
version: 3
status: DRAFT
verdict: PASS
reviewed_commit: 5d84d25a944e
base_commit: f1010277d5b8
updated_at: 2026-12-15T09:42:07Z
produced_by: epic-reviewer
inputs:
  - { path: docs/stories/epic-05/backlog.md, version: 8 }
  - { path: docs/stories/epic-05/decisions.md, version: 20 }
  - { path: docs/epics/EPIC-05_Progress_Tracking.md, commit: 4cc6d28537dd }
---

# EPIC-05 Progress Tracking — Epic review

## Verdict

PASS. This is a delta review of `aa1628ec0599..5d84d25a944e`. The only change is one
`docs(epic-05)` commit, and it touches documents only. It resolves F7, F9, F10, F11, F12, F13 and
F16. F8, F14 and F15 are handed off to EPIC-09 (D-05-31…33). The merge preview is still clean.
Left for the human: accept F4, plus two small non-blocking document follow-ups (F17, F18).

## Checks

Epic branch `epic/05-progress-tracking` at `5d84d25a944e`, repo root, 2026-12-15. This is a delta
review: `HEAD` moved only by `docs/` and `apps/web/docs/patterns/` files. No lint, type, test or
build input changed, so the suite was not run again.

| Command                                          | Exit | Result                                                                                                                                                                             |
| ------------------------------------------------ | ---- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `git status --porcelain`                         | 0    | Only `docs/workflow/workflow-state.yaml` and `history.jsonl` are modified. Both are harness state that the orchestrator wrote for this stage                                       |
| `pnpm db:up`                                     | 0    | carried over from `aa1628ec0599`                                                                                                                                                   |
| `pnpm --filter @archipelago/api prisma:generate` | 0    | carried over from `aa1628ec0599`                                                                                                                                                   |
| `pnpm --filter @archipelago/web prisma:generate` | 0    | carried over from `aa1628ec0599`                                                                                                                                                   |
| `pnpm format:check`                              | 0    | All matched files use Prettier code style                                                                                                                                          |
| `pnpm turbo run lint typecheck test build`       | 0    | carried over from `aa1628ec0599`. 12/12 tasks. api: 3057 tests. web: 11052 tests. web lint has 3 warnings from earlier epics                                                       |
| `pnpm --filter @archipelago/api test:int`        | 0    | carried over from `aa1628ec0599` (819 tests)                                                                                                                                       |
| `pnpm --filter @archipelago/api test:e2e`        | 0    | carried over from `aa1628ec0599` (1068 tests)                                                                                                                                      |
| `pnpm --filter @archipelago/web test:int`        | 0    | carried over from `aa1628ec0599` (347 tests)                                                                                                                                       |
| `git fetch origin`                               | 0    | —                                                                                                                                                                                  |
| `git merge-tree --write-tree origin/dev HEAD`    | 0    | Clean (tree `517274c66962`). `origin/dev` (`f1010277d5b8`) is an ancestor of HEAD. Local `dev` (`4cc6d28537dd`) is an ancestor too, and the preview against it gives the same tree |

Not run: migrations on a fresh database. This stage never runs `pnpm db:reset`. The v2 notes on
the four migrations still hold (see Git, v2 → Checks). AGENTS.md §7 still requires a separate
migration review before any non-local database.

## Epic AC delivery

Carried over from v2. All 24 stories are `DONE`, and no row changes. The diff changes only how
the documents record three rows:

| Epic AC               | Story                                        | Status                                                                                          |
| --------------------- | -------------------------------------------- | ----------------------------------------------------------------------------------------------- |
| D-05-16, 26, 27       | US-05-14-api, 17-web, 18-web, 19-web, 20-ops | delivered. The BRD (BR-014, D24, FR-024, FR-025) and EPIC-04 now agree with them (F10 resolved) |
| D-05-17, 29           | US-05-18-web, US-05-19-web, US-05-20-ops     | delivered. EPIC-04 CON-AC-33a now names Edit and Delete (F11 resolved)                          |
| D-05-20               | US-05-13-api                                 | delivered. ADR-011 has an Amendment that records it (F9 resolved)                               |
| PRG-AC-29, 32, 33, 34 | handed-off parts                             | unchanged: EPIC-08 (D-05-02, D-05-03), EPIC-09 (D-05-03), EPIC-06 (D-05-04)                     |

Deferred manual checks: carried over from v2. Each row has a result. D-05-30 now records the
owner's choice for RR-8 and for Safari-default GD-1 `n/a`.

## Findings

Status of the v2 findings:

- **F7:** resolved. In 09a l. 58 the tag now reads "(US-03-16-web, US-05-04-web)" at the end of
  the sentence.
- **F9:** resolved. ADR-011 → Amendment (2026-12-15, D-05-20) allows only the trigger's write
  into `app.workspaces`. It also records:
  - the catalog test;
  - one Workspace per transaction;
  - the read through the `workspaces` contract;
  - the revision as an opaque decimal string, compared only for equality (this answers the
    US-05-13-api spec's open point);
  - the EPIC-09 rule.

  The amendment matches the migration: `BIGINT`, `DEFERRABLE INITIALLY DEFERRED` row triggers
  running `workspaces_bump_revision()`.

- **F10:** resolved. These now follow D-05-16:
  - BRD BR-014 (cont.), Q25/D24, FR-024 and FR-025;
  - EPIC-04 §3 Edit and §3 Delete, CON-AC-26, §13 item 6, Q-04-2 and the revision log;
  - EPIC-04 `decisions.md` v37, D-04-20 and D-04-31.

  A search for "Completed, non-archived" and for D24 in the BRD, the PRD, EPIC-04, the patterns,
  the module map and the design README finds no remaining contradiction. See F17 for the
  bookkeeping lines.

- **F11:** resolved. CON-AC-33a reads "the list's Edit and Delete".
- **F12:** resolved. Backlog v8 says that no product question is open. Its hand-off line names
  D-05-20 → EPIC-09, and also D-05-31…33. See F18 for the lines that are still stale.
- **F13:** resolved. Pattern 13 now has two bullets: the return re-read with its holds (l. 18,
  about 6 lines at print width) and the revision poll (l. 19, about 4 lines). The poll bullet now
  says "under the same holds", so "It" no longer reads as the poll.
- **F16:** resolved. D-05-30 records both choices, as the owner approved them: at the US-05-20-ops
  gate (no comment, on the stated terms) and in the HUMAN_EPIC_ACCEPTANCE words it quotes.
- **F8, F14, F15:** resolved by hand-off. D-05-31, D-05-33 and D-05-32 are `DECIDED`, each with
  **Hands off to:** EPIC-09, quoting the owner.
- **F4:** still open. The owner's words at HUMAN_EPIC_ACCEPTANCE do not mention it.

New commit `5d84d25` is a `docs(epic-05)` commit. It touches only documentation (`docs/`,
`apps/web/docs/patterns/`) and no app code.

| #   | Severity     | Part       | Where                                                                                                                        | Finding                                                                                                                                                                                                                                                                                                                                                                                                             | Fix (a story to add, or the human action)                                                                                                                                                       |
| --- | ------------ | ---------- | ---------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| F4  | Non-blocking | Commits    | `c0bbf48 fix(web)`; `3a2a8e2 chore(harness)`                                                                                 | Carried from v1 and still not accepted. `c0bbf48` changes app code without a story ID. `3a2a8e2` touches `infra/AGENTS.md` and a frozen `story.md`                                                                                                                                                                                                                                                                  | Human: accept both as they are (EPIC-01 F8 precedent). History is not rewritten                                                                                                                 |
| F17 | Non-blocking | Promotion  | EPIC-04 l. 387 (revision log), l. 249 (CON-AC-33a); BRD front matter and Appendix B                                          | Three bookkeeping slips in the F10/F11 edit. (a) The new 2026-12-15 row of EPIC-04's revision log sits above two 2026-12-08 rows, so the log is out of date order. (b) CON-AC-33a cites D-05-17 twice. (c) The BRD's own rules changed (BR-014, FR-024, FR-025), but `version: 1.7`, `updated: 2026-12-08` and Appendix B → Change log are unchanged. The 2026-12-08 BR-008 edit (`20d137a`) set the same precedent | Docs fix at the owner's discretion: move the row to the end of the log, drop the second cite, and decide whether the BRD gets a 1.8 change-log row (D-05-16)                                    |
| F18 | Non-blocking | Carry-over | `backlog.md` v8 → Open questions ("Document changes (v7…)" items 1–3; "Outside this stage"); Coverage row "Feedback story 7" | Some lines still describe work as pending after the diff settled it. Items 1 and 2 (ADR-011, BRD/EPIC-04) are done. Item 3 and the Coverage row "Feedback story 7: … owner action" are now handed off by D-05-33. "Outside this stage" still lists F7 as open, although it is fixed, and F8 as a follow-up, although D-05-31 hands it off. The hand-off line is correct, so EPIC-09 receives every item             | Docs fix (`backlog.md` `version + 1`) when the backlog is next touched: mark items 1–2 done, point item 3, the Coverage row and F8 to D-05-33 / D-05-31, and drop F7. Optional before the merge |

### Parts checked without a finding

- **Carry-over.** Nine **Hands off to** lines, each naming an epic:
  - EPIC-06: D-05-04.
  - EPIC-08: D-05-02, D-05-03.
  - EPIC-09: D-05-03, 08, 10, 20, 31, 32, 33.

  The backlog hand-off line lists every one of them.

- **Decisions.** No `OPEN` entry in `decisions.md` v20. The ADR that D-05-20 needed is now
  written as the ADR-011 Amendment. ADR-011 stays `Accepted`.
- **Promotion.** Pattern 09a and pattern 13 changed only as F7 and F13 asked. Index row 13 still
  matches the topic. The module map and the api patterns have no reference to a pending
  amendment that the diff would have made stale.
- **Fit, Duplication, Security, Delivery, Deferred.** Carried over from v2: no code changed.

## For the human

- **Before merging:**
  - Accept F4.
  - Optionally, fix F17 and F18 in one docs commit. Neither blocks the merge.
- **Carried from v2:**
  - The residual risks of the story reviews: US-05-03-api F4, US-05-08-api trigger ownership,
    US-05-04-web count, US-05-15-web global hold store, US-05-16-web blind windows and poll cost,
    and US-05-12-ops PR-23.
  - P-18's finalized W5 row in the local dev database.
  - The flaky Mailpit and outbox int specs.
  - The note on the migration review.
- **Hand-offs to carry at `/so:epic EPIC-09`:** D-05-03, D-05-08, D-05-10, D-05-20, plus the
  three new ones:
  - D-05-31: one `isUuid`.
  - D-05-32: the revision-poll timeout.
  - D-05-33: the design README Restricted-rows line and the mockups.

  Until D-05-33 is done, the mockups contradict the code, and the code wins.

- **EPIC-06:** D-05-04.
- **EPIC-08:** D-05-02, D-05-03.
- **EPIC-11:** D-3, through D-03-47.
- **Local `dev`** is 2 docs commits ahead of `origin/dev` (`4ef9768`, `4cc6d28`). They go out with
  this epic's merge and push.
