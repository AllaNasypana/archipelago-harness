---
artifact_type: epic_review
epic: EPIC-04
version: 8
status: DRAFT
verdict: PASS
reviewed_commit: eabcdfb004b1
base_commit: 107c3efe0cf1
updated_at: 2026-12-11T22:56:28Z
produced_by: epic-reviewer
inputs:
  - { path: docs/stories/epic-04/backlog.md, version: 12 }
  - { path: docs/stories/epic-04/decisions.md, version: 35 }
  - { path: docs/epics/EPIC-04_Contributions_Management.md, commit: 35187d01d4cb }
feedback:
  - {
      at: 2026-12-11,
      comment: 'Review v1 (PASS at 72e4191) went stale: HEAD moved to 5cbca06, one docs commit that applies findings F1, F2, F3, F5 and F6. Review the epic again at the current HEAD.',
    }
  - {
      at: 2026-12-11,
      comment: 'Review v2 (PASS at 5cbca06) went stale: HEAD moved to 3eb6d21, one docs commit that applies its findings F9 and F10. Review the epic again at the current HEAD.',
    }
  - {
      at: 2026-12-11,
      comment: 'Review v3 (PASS at 3eb6d21) went stale: HEAD moved to 50121c0, one docs commit that applies its finding F11. Review the epic again at the current HEAD.',
    }
  - {
      at: 2026-12-12,
      key: STALE_INPUT,
      comment: 'decisions.md is v34, read at v33; HEAD moved since the review of 9daef8d6d157 (docs commit c4bf111 on the epic branch after review v5).',
    }
  - {
      at: 2026-12-12,
      key: STALE_INPUT,
      comment: 'decisions.md is v35, read at v34; HEAD moved since the review of c4bf11163a90 (docs commit 8709085 on the epic branch after review v6).',
    }
  - {
      at: 2026-12-12,
      key: STALE_INPUT,
      comment: 'HEAD moved since the review of 87090850634c (harness commit eabcdfb on the epic branch after review v7); delta review.',
    }
---

# EPIC-04 Contributions Management — Epic review

## Verdict

PASS. This is a delta review at `eabcdfb004b1`: since review v7 (`87090850634c`), `HEAD` moved
only by `eabcdfb chore(harness)`, which touches `.claude/`, `docs/workflow/` and `scripts/`
(15 files) and no app, package, infra or story file. `format:check` and the merge preview against
`origin/dev` are clean; the other checks are carried over from v7. Every epic AC stays delivered
or deferred with a reason (D-04-10). No new finding; F12 and F17 stay open and non-blocking.

## Feedback addressed

Status of v7's open findings at `eabcdfb`:

| v7 finding                     | Status                  | Evidence                                                                                                                                                                                                                                                                                                     |
| ------------------------------ | ----------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| F12 duplicated `ProjectOption` | still open (handed off) | The diff touches no `apps/` file; D-04-44 still hands it to EPIC-05                                                                                                                                                                                                                                          |
| F17 backlog version not bumped | still open              | The diff does not touch `backlog.md` (still `version: 12`, `updated_at: 2026-12-11T12:54:37Z`). The harness now states the rule for later epics: `epic-flow.md` → "Fixes after an epic review" item 2 (`version + 1` for `decisions.md` and `backlog.md`). That prevents a repeat; it does not fix this file |

## Checks

Branch `epic/04-contributions-management` at `eabcdfb004b1`, 2026-12-11T22:56Z (UTC). Delta
review: rows marked "carried over from `87090850634c`" are v7's results, kept because no file a
check runs on changed (`git diff --name-only 87090850634c..HEAD`: only `.claude/`,
`docs/workflow/`, `scripts/`; `scripts/` is in no `format:check` glob, lint or test task).

| Command                                          | Exit | Result                                                                                                                                                                                     |
| ------------------------------------------------ | ---- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `git status --porcelain`                         | —    | Only `epic-review.md` (this stage's output) and `docs/workflow/workflow-state.yaml` and `history.jsonl` (harness state) are modified. The tree is not dirty                                |
| `pnpm format:check`                              | 0    | All matched files use Prettier code style                                                                                                                                                  |
| `git fetch origin`                               | 0    |                                                                                                                                                                                            |
| `git merge-tree --write-tree origin/dev HEAD`    | 0    | Clean. `origin/dev` (`107c3efe0cf1`) and local `dev` (`e459ebb1b721`) are both ancestors of HEAD                                                                                           |
| `pnpm db:up`                                     | 0    | carried over from `87090850634c`                                                                                                                                                           |
| `pnpm --filter @archipelago/api prisma:generate` | 0    | carried over from `87090850634c`                                                                                                                                                           |
| `pnpm --filter @archipelago/web prisma:generate` | 0    | carried over from `87090850634c`                                                                                                                                                           |
| `pnpm turbo run lint typecheck test build`       | 0    | carried over from `87090850634c`: 12 of 12 succeeded. api: lint 0 warnings; 126 files, 2865 unit tests. web: lint 0 errors, 3 warnings from `dev`; 560 files, 9817 unit tests. Builds pass |
| `pnpm --filter @archipelago/api test:int`        | 0    | carried over from `87090850634c`: 71 files, 701 tests passed                                                                                                                               |
| `pnpm --filter @archipelago/api test:e2e`        | 0    | carried over from `87090850634c`: 42 files, 962 tests passed                                                                                                                               |
| `pnpm --filter @archipelago/web test:int`        | 0    | carried over from `87090850634c`: 18 files, 319 tests passed                                                                                                                               |
| `node --check scripts/harness.mjs`               | 0    | Syntax check of the changed script (not a listed check; no task lints or tests `scripts/`). `node scripts/harness.mjs resolve` (read-only) returns this stage with its new `delta` field   |

Not run: a migration run on a fresh database, because this stage never runs `pnpm db:reset`.
No migration, Prisma schema or code file has changed since v6.

## Epic AC delivery

Carried over from `87090850634c` (the delta touches no story, backlog or decisions file).
Each story's final state was checked in `history.jsonl`. All 41 `DONE` stories, the 31 of v4 and
the 10 new ones, end at `DONE`. US-00-28-web is `DROPPED` (history, 2026-12-11T13:02:27Z): "the
owner widened its scope to src/providers (D-04-38); replaced by US-00-32-web".

| Epic AC   | Story                                                  | Status                                                                                                   |
| --------- | ------------------------------------------------------ | -------------------------------------------------------------------------------------------------------- |
| CON-AC-01 | US-04-04-api, US-04-04-web, US-04-12-web, US-04-23-web | delivered; Project select narrows the Goals (D-04-32, D-04-33, D-04-41)                                  |
| CON-AC-02 | US-04-04-api, US-04-04-web, US-04-23-web               | delivered (shared vectors `contribution.ts`)                                                             |
| CON-AC-03 | US-04-04-web                                           | delivered                                                                                                |
| CON-AC-04 | US-04-04-api, US-04-07-api, US-04-04-web               | delivered                                                                                                |
| CON-AC-05 | US-04-04-api, US-04-07-api, US-04-04-web               | delivered (D-04-22)                                                                                      |
| CON-AC-06 | US-04-02-api, US-04-20-web, US-04-04-web               | delivered (D-04-14, D-04-16)                                                                             |
| CON-AC-07 | US-04-04-api, US-04-07-api, US-04-20-web, US-04-04-web | delivered (D-04-23)                                                                                      |
| CON-AC-08 | US-04-04-api                                           | delivered                                                                                                |
| CON-AC-09 | US-04-06-api, US-04-10-web, US-04-18-web               | delivered, in Add and Edit (D-04-13, D-04-28)                                                            |
| CON-AC-10 | US-04-04-web                                           | delivered (D-04-27)                                                                                      |
| CON-AC-11 | US-04-04-web, US-04-19-web, US-04-12-web               | delivered (D-04-09)                                                                                      |
| CON-AC-12 | US-04-01-api, US-04-04-api, US-04-04-web               | delivered against seeded finalized weeks (D-04-10)                                                       |
| CON-AC-13 | US-04-03-api, US-04-04-api                             | delivered (D-04-21)                                                                                      |
| CON-AC-14 | US-04-03-api, US-04-04-api, US-04-04-web               | delivered                                                                                                |
| CON-AC-15 | US-04-03-api, US-04-04-api, US-04-11-web, US-04-12-web | delivered                                                                                                |
| CON-AC-16 | US-04-03-api, US-04-04-api, US-04-12-web               | delivered (D-04-20)                                                                                      |
| CON-AC-17 | US-04-01-api, US-04-04-api, US-04-04-web               | delivered, seeded (D-04-10)                                                                              |
| CON-AC-18 | US-04-05/07/08-api, US-04-05/07/08-web                 | delivered                                                                                                |
| CON-AC-19 | US-04-07-api, US-04-13-web                             | delivered                                                                                                |
| CON-AC-20 | US-04-07-api, US-04-07-web                             | delivered                                                                                                |
| CON-AC-21 | US-04-01-api                                           | delivered with a second timezone entry written by the test (D-04-10)                                     |
| CON-AC-22 | US-04-01-api                                           | delivered in part; the timezone change itself is deferred to EPIC-09 (D-04-10)                           |
| CON-AC-23 | US-04-07-web, US-04-24-web                             | delivered; Project read-only in Edit (D-04-32 item 4)                                                    |
| CON-AC-24 | US-04-07-api, US-04-07-web, US-04-24-web               | delivered                                                                                                |
| CON-AC-25 | US-04-07-api, US-04-07-web                             | delivered                                                                                                |
| CON-AC-26 | US-04-03/07/08-api, US-04-07/08/14-web                 | delivered (D-04-30, D-04-31)                                                                             |
| CON-AC-27 | US-04-14-web                                           | delivered                                                                                                |
| CON-AC-28 | US-04-07-api, US-04-14-web                             | delivered                                                                                                |
| CON-AC-29 | US-04-08-web                                           | delivered                                                                                                |
| CON-AC-30 | US-04-06-api, US-04-08-api, US-04-06-web, US-04-08-web | delivered                                                                                                |
| CON-AC-31 | US-04-17-api                                           | delivered in part (progress and Goal `version` unchanged); Progress Events deferred to EPIC-05 (D-04-10) |
| CON-AC-32 | US-04-07-web, US-04-13-web, US-04-08-web               | delivered                                                                                                |
| CON-AC-33 | US-04-05-api, US-04-05-web, US-04-11-web               | delivered                                                                                                |
| CON-AC-34 | US-04-05-api, US-04-05-web                             | delivered                                                                                                |
| CON-AC-35 | US-04-05-api, US-04-06-api, US-04-09-web, US-04-25-web | delivered (D-04-06, D-04-25); preset Project filter from Goal Details (D-04-34, D-04-42)                 |
| CON-AC-36 | US-04-09-web, US-04-25-web                             | delivered; the link carries `projectId`, the list never derives it (D-04-42)                             |
| CON-AC-37 | US-04-09-web, US-04-25-web                             | delivered                                                                                                |
| CON-AC-38 | US-04-09-web, US-04-25-web                             | delivered (D-04-15)                                                                                      |
| CON-AC-39 | US-04-05-web, US-04-09-web                             | delivered                                                                                                |
| CON-AC-40 | every api story                                        | delivered                                                                                                |
| CON-AC-41 | US-04-01-api, US-04-04/07/08-api (race int-specs)      | delivered in part; finalization through the Finalize workflow deferred to EPIC-08 (D-04-10)              |
| CON-AC-42 | US-04-05-web, US-04-09-web                             | delivered                                                                                                |

Outside §8:

- The owner's three additions at HUMAN_EPIC_ACCEPTANCE are delivered:
  - Project select in Add, read-only Project in Edit and in Add from Goal Details: US-04-23-web,
    US-04-24-web (D-04-32, D-04-33, D-04-41).
  - Preset Project filter from Goal Details: US-04-25-web (D-04-34, D-04-42).
  - One folder per component: US-00-27-web, US-04-22-web, US-00-29…32-web (D-04-35, D-04-37…40),
    including `src/providers` (D-04-38). Every `components/ui`, `components/layout`,
    `src/providers` and `features/*/components` entry is now a folder with an index, or a flat
    shared `.ts`/context file; `component-folders.spec.ts` guards all five feature roots.
- The keyboard re-run of the changed rows (US-04-26-ops, D-04-36 item 3) is met. CA-6 in Firefox
  stays with EPIC-11 (D-04-11). CA-11 (320 px, Add from the list and from Goal Details) is met in
  Chrome, Firefox and Safari.
- As in v4: the web stories name the epic §9 states 1–16; US-04-15-ops is met except CA-6; the
  BR-008 Deadline change is delivered by US-04-21-api and US-04-21-web.

## Fit, security, commits

- **Fit, security, duplication.** Carried over from `87090850634c`: `eabcdfb` changes no file
  under `apps/`, `packages/`, `infra/` or `.github/`, so the v1, v5 and v6 results hold
  (AGENTS.md §3, §7). F12 remains, handed off to EPIC-05 by D-04-44.
- **Carry-over, decisions.** The delta touches no `docs/stories/epic-04/` file: `backlog.md` v12
  and `decisions.md` v35 are the versions v7 read, so v7's results hold (no `OPEN` entry; every
  hand-off names its epic). The new `epic-flow.md` → "Fixes after an epic review" item 3 asks for
  exactly that ("A later story" is not a receiver), which D-04-44 already meets.
- **Promotion.** Unchanged: the delta adds no pattern topic, index line or `AGENTS.md` change.
  The harness rules it adds (delta review, `NEEDS_HUMAN`, one commit per round of review fixes,
  the backlog header wording) live in `.claude/` and `docs/workflow/`, where harness rules belong.
- **Commits.** 56 commits on `dev..HEAD`: 41 `feat(<layer>): … (<StoryId>)` commits, one for
  each `DONE` story, and 15 others: the 14 of v7 plus `eabcdfb chore(harness)` (new), which
  touches only `.claude/` (10 files), `docs/workflow/` (4) and `scripts/harness.mjs` (no app
  code), as the Commits rule allows. Nothing is uncommitted beyond this review and the harness
  state.
- **Merge.** Local `dev` (`e459ebb`) still carries 2 unpushed `docs(design)` commits, `d04b55e`
  and `e459ebb`. Both are ancestors of HEAD, so they ride with this merge.

## Findings

No new finding from the delta. F12 and F17 are carried over unchanged (see Feedback addressed).

| #   | Severity     | Part        | Where                                                                           | Finding                                                                                                                                                                                                                                                                                                         | Fix (a story to add, or the human action)                                                                                                                   |
| --- | ------------ | ----------- | ------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| F12 | non-blocking | Duplication | `apps/web/src/features/goals/types.ts:29`, `features/contributions/types.ts:27` | Handed off to EPIC-05 by D-04-44. `type ProjectOption = { id: string; name: string }` is still declared in two features; pattern 08 puts a type of two features in `src/types/` (`types/project.ts`)                                                                                                            | EPIC-05 `backlog-sync` carries D-04-44 over into a web story. Nothing to do in this epic                                                                    |
| F17 | non-blocking | Decisions   | `docs/stories/epic-04/backlog.md` front matter                                  | `8709085` changed the backlog's content (header counts, Open questions, D-04-18 line) but left `version: 12` and `updated_at: 2026-12-11T12:54:37Z`. The stage contract asks for `version + 1` on every content change; a reader pinned at v12 cannot tell the two texts apart. `decisions.md` was bumped (v35) | Human: optional — bump the backlog to v13 in the next docs commit, or accept as is (the epic is closing and no later stage reads this backlog). Not a story |

## For the human

- **Confirm at acceptance:** whether F17 is worth a docs commit. If so, it is one
  `docs(epic-04)` commit (backlog v13) and then a delta review (`epic-flow.md` → "Fixes after an
  epic review"); otherwise accept it as is. Nothing else is left to confirm: D-04-45 records the
  answers to F7, F8, F14 and F16.
- **Harness commit `eabcdfb`:** reviewed only for its effect on this epic (none on app code,
  checks or story artifacts). It is not app work; it rides with the epic merge like the earlier
  `chore(harness)` commits.
- **F8 note:** the manual checks are recorded by the owner's statement (D-04-45 item 2), with no
  captured observations; that is the owner's call at acceptance.
- **Design debt (F15, resolved by record):** mockups 06, 07 and 10 and epic §6 still draw the
  dialog without the Project; the design README note makes D-04-32/33/34/41/42/43 win over them.
  A later epic that redraws them should remove the note.
- **Open owner choices from the story reviews:**
  - US-00-27-web: whether the import forms inside a component folder go into pattern 08.
  - US-04-26-ops N2: relabel "Item 1" and "Item 2" in the runbook.
- **Harness follow-up (not a finding):** `scripts/pattern-check.mjs` §8 takes a component's name
  from the file basename and diffs without `-M`. Every `<name>/index.tsx` and every moved file is
  therefore flagged, as four story reviews reported (US-04-22-web, US-00-29/30/32-web).
- **Residual risks:**
  - No migration run was made on a fresh database.
  - Finalization racing a mutation is proven only with a seeded `finalized_at`; EPIC-08 proves it
    through Finalize (D-04-10).
  - EPIC-05 must prove that Progress Events stay untouched (CON-AC-31).
  - US-04-26-ops did not re-run CA-3 and CE-3; their expected text already fits the new order.
  - A failed Projects read now also hides Add Contribution (US-04-23-web A1, accepted).
  - Arriving at the list from Goal Details reads the total once more, because the total key
    `{ to, projectId, goalId }` differs from the section's `{ goalId, to }`. The values are equal.
- **Hand-offs to pass on:**
  - D-04-10 → EPIC-05, EPIC-08, EPIC-09
  - D-04-14 → EPIC-09 (§10 item 6)
  - D-04-17 → EPIC-09
  - D-04-11 (CA-6 with F-6) → EPIC-11 (D-03-47)
  - D-04-44 (`ProjectOption` to `src/types/project.ts`, F12) → EPIC-05
