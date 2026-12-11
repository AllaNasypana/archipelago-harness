---
artifact_type: epic_review
epic: EPIC-04
version: 4
status: DRAFT
verdict: PASS
reviewed_commit: 50121c065dd6
base_commit: 107c3efe0cf1
updated_at: 2026-12-11T11:20:00Z
produced_by: epic-reviewer
inputs:
  - { path: docs/stories/epic-04/backlog.md, version: 10 }
  - { path: docs/stories/epic-04/decisions.md, version: 26 }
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
---

# EPIC-04 Contributions Management — Epic review

## Verdict

PASS. Every check passes at `50121c065dd6`, and all 31 stories are `DONE`. Every epic AC is
delivered, or deferred in part with a reason (D-04-10). The merge into `dev` is clean.

The new commit `50121c0` changes documentation only, and it resolves F11. Three non-blocking
findings remain: F4, F7 and F8. There is no new finding.

## Feedback addressed

| v3 finding                                     | Status                    | Evidence at `50121c0`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| ---------------------------------------------- | ------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| F11 module map web `goals` and `contributions` | resolved                  | The web table is now 649 wide, down from 1652 (1108 on `dev`). With runs of spaces squeezed, the rows are: web `goals` 640 bytes, web `contributions` 610, web `projects` 602. `module-map.md` is 20 760 bytes, against 20 267 on `dev`; squeezed, it is 11 246 against 9 011. Both rows keep what the feature covers, its routes, its BFF calls and the decision IDs (D-04-16, D-04-18, D-04-28, D-04-29, D-01-09). Every BFF route and page they name exists under `apps/web/src/app/`. What was cut is feature detail, not a cross-feature rule: invalidating the feature prefix is in web pattern `04-url-filters.md` l.33, and `stale_write` handling is in `07-bff-errors.md` l.21. No pattern file, `AGENTS.md` or the api docs point to the removed text |
| F4 `DATE_SHAPE` written three times            | still open (non-blocking) | No code changed                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| F7 stale backlog lines                         | still open (non-blocking) | `50121c0` did not touch `backlog.md` (v10) or `decisions.md` (v26)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| F8 web manual checks without evidence          | still open (non-blocking) | This needs a human action at acceptance                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |

## Checks

Branch `epic/04-contributions-management` at `50121c065dd6`, run from the repo root on 2026-12-11.

| Command                                            | Exit | Result                                                                                                                                                                                                                                                               |
| -------------------------------------------------- | ---- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `git status --porcelain`                           | —    | Two modified files are harness state, written by `scripts/harness.mjs`: `docs/workflow/workflow-state.yaml` and `history.jsonl`. One untracked file is this artifact. There is no app, docs or design change, so the tree is not dirty (EPIC-03 precedent, as in v1) |
| `pnpm db:up`                                       | 0    | postgres and mailpit are healthy                                                                                                                                                                                                                                     |
| `pnpm --filter @archipelago/api prisma:generate`   | 0    |                                                                                                                                                                                                                                                                      |
| `pnpm --filter @archipelago/web prisma:generate`   | 0    |                                                                                                                                                                                                                                                                      |
| `pnpm format:check`                                | 0    | All matched files use Prettier code style                                                                                                                                                                                                                            |
| `pnpm turbo run lint typecheck test build --force` | 0    | 12 of 12 tasks ran, none cached. api: lint 0 warnings, 126 files and 2865 unit tests passed. web: lint 0 errors and 3 warnings, all on lines older than this epic (as in v1); 557 files and 9730 unit tests passed. Builds pass                                      |
| `pnpm --filter @archipelago/api test:int`          | 0    | 71 files, 701 tests passed; 16 migrations, none pending                                                                                                                                                                                                              |
| `pnpm --filter @archipelago/api test:e2e`          | 0    | 42 files, 962 tests passed                                                                                                                                                                                                                                           |
| `pnpm --filter @archipelago/web test:int`          | 0    | 18 files, 319 tests passed; 3 bff migrations, none pending                                                                                                                                                                                                           |
| `git fetch origin`                                 | 0    |                                                                                                                                                                                                                                                                      |
| `git merge-tree --write-tree origin/dev HEAD`      | 0    | Clean (tree `723d303579cd`). `origin/dev` (`107c3ef`) is an ancestor of HEAD                                                                                                                                                                                         |

Not run: a migration run on a fresh database, because this stage never runs `pnpm db:reset`. The
three new migrations sort after the last one on `dev`, and `test:int` and `test:e2e` applied them
in order.

**No code changed since v1.** `git diff --stat 3eb6d21 50121c0` touches 1 file,
`docs/architecture/module-map.md`, with 12 insertions and 12 deletions.
`git diff --stat 72e4191 50121c0 -- apps/api/src apps/web/src apps/api/prisma apps/web/prisma packages infra .github`
prints nothing. For that reason the v1 results for Delivery, Fit, Security and Duplication still
hold, and they are carried over below without another read.

## Epic AC delivery

Every story's `DONE` was checked in `history.jsonl`: 31 stories, the same 31 as the backlog table.
No story is `DROPPED`.

| Epic AC   | Story                                                  | Status                                                                                                   |
| --------- | ------------------------------------------------------ | -------------------------------------------------------------------------------------------------------- |
| CON-AC-01 | US-04-04-api, US-04-04-web, US-04-12-web               | delivered                                                                                                |
| CON-AC-02 | US-04-04-api, US-04-04-web                             | delivered (shared vectors `contribution.ts`)                                                             |
| CON-AC-03 | US-04-04-web                                           | delivered                                                                                                |
| CON-AC-04 | US-04-04-api, US-04-07-api, US-04-04-web               | delivered                                                                                                |
| CON-AC-05 | US-04-04-api, US-04-07-api, US-04-04-web               | delivered (D-04-22)                                                                                      |
| CON-AC-06 | US-04-02-api, US-04-20-web, US-04-04-web               | delivered (D-04-14, D-04-16)                                                                             |
| CON-AC-07 | US-04-04-api, US-04-07-api, US-04-20-web, US-04-04-web | delivered (D-04-23)                                                                                      |
| CON-AC-08 | US-04-04-api                                           | delivered                                                                                                |
| CON-AC-09 | US-04-06-api, US-04-10-web, US-04-18-web               | delivered, Add and Edit (D-04-13, D-04-28)                                                               |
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
| CON-AC-23 | US-04-07-web                                           | delivered                                                                                                |
| CON-AC-24 | US-04-07-api, US-04-07-web                             | delivered                                                                                                |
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
| CON-AC-35 | US-04-05-api, US-04-06-api, US-04-09-web               | delivered (D-04-06, D-04-25)                                                                             |
| CON-AC-36 | US-04-09-web                                           | delivered                                                                                                |
| CON-AC-37 | US-04-09-web                                           | delivered                                                                                                |
| CON-AC-38 | US-04-09-web                                           | delivered (D-04-15)                                                                                      |
| CON-AC-39 | US-04-05-web, US-04-09-web                             | delivered                                                                                                |
| CON-AC-40 | every api story                                        | delivered                                                                                                |
| CON-AC-41 | US-04-01-api, US-04-04/07/08-api (race int-specs)      | delivered in part; finalization through the Finalize workflow deferred to EPIC-08 (D-04-10)              |
| CON-AC-42 | US-04-05-web, US-04-09-web                             | delivered                                                                                                |

Outside §8:

- The web stories name the epic §9 states 1–16.
- NFR-006 (Add Contribution at 320 px) is row CA-11 of US-04-15-ops, and it is met.
- The keyboard pass, US-04-15-ops, is met on every row except CA-6, which goes to EPIC-11 (D-04-11).
- The BR-008 Deadline change is delivered by US-04-21-api and US-04-21-web.

## Fit, security, commits

- **Fit, security, duplication.** These are carried over from v1, since no code changed:
  - Every web adapter path and error code is in `openapi.json`.
  - BFF handlers sit under `/api`, and every mutating handler has `withSameOrigin`.
  - Every `lib/api` adapter added by this epic is `server-only`.
  - Every handler of `ContributionsController` and `WeeksController` has `SessionGuard`.
  - Module access goes through `contracts/` only, and there is no new log call.
  - The duplication finding is F4.
- **Commits.** The epic has 31 `feat(<layer>): … (<StoryId>)` commits, one for each `DONE`
  story. It also has 11 other commits:
  - `4804bae`, `35187d0`, `20d137a`, `20a08e1`, `7443079`, `e7780d2`, `7136db0`, `a2e100d`:
    unchanged since v1.
  - `5cbca06`: the v1 docs fixes, as in v2.
  - `3eb6d21`: the v2 docs fixes (F9, F10), as in v3.
  - `50121c0` (new). It touches only `docs/architecture/`, which is documentation, not app code.
    It is the standing-rule docs commit for v3's F11.

  Nothing is uncommitted.

- **Merge.** Local `dev` (`e459ebb`) carries 2 unpushed `docs(design)` commits, `d04b55e` and
  `e459ebb`. `git merge-base --is-ancestor` confirms that `dev` and `origin/dev` are both
  ancestors of HEAD (re-checked at `50121c0`), so both commits ride with this merge.

## Findings

| #   | Severity     | Part        | Where                                                                                                                                       | Finding                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              | Fix (a story to add, or the human action)                                                                                                                                                                      |
| --- | ------------ | ----------- | ------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| F4  | non-blocking | Duplication | `apps/web/src/lib/api/get-today.ts:9`, `get-week-of.ts:9`, `features/contributions/utils/is-date-shape.ts:1`; `app/api/weeks/of/route.ts:2` | Unchanged since v1. `DATE_SHAPE` is written three times. The `weeks/of` route imports `isDateShape` from the Contributions feature.                                                                                                                                                                                                                                                                                                                                                                                  | Fix it in the next web story that touches these files: keep one `isDateShape` in `lib/utils/`. Not worth its own story.                                                                                        |
| F7  | non-blocking | Decisions   | `backlog.md` v10; `decisions.md` header                                                                                                     | Unchanged since v2. `backlog.md` still says "One product question is `OPEN` (D-04-06)", which was decided on 2026-12-09. It still lists D-04-18's "today" as "owner to confirm". Its "Handed off by this backlog" line lacks D-04-17 → EPIC-09 and D-04-11 (CA-6) → EPIC-11. Those hand-offs are in `decisions.md`, which is what the Carry-over check reads. `decisions.md` is still at `version: 26`, its `updated_at` was not changed after `5cbca06`, and its intro does not mention the two new hand-off lines. | `backlog-sync` corrects these lines the next time it touches the backlog, and bumps `decisions.md` to v27 then. Human: at acceptance, confirm that D-04-18 reads "today" as the api's today, or say otherwise. |
| F8  | non-blocking | Manual      | "Before accepting" checks of US-04-05, 06, 07, 08, 09, 10, 13, 14, 19 and 21-web                                                            | Unchanged since v1. No artifact holds evidence for: the 320 px views of the list states, Edit, Delete, the Restore wrap and the saved line; the `uk` range text and its hydration in Chrome and Safari; the screen-reader announcement of the day-total warning. Automated tests cover the same ACs.                                                                                                                                                                                                                 | Human: at acceptance, confirm these were seen, or name any you want run before the merge.                                                                                                                      |

## For the human

- **Confirm at acceptance:**
  - the F8 manual checks
  - the D-04-18 reading of "today" (F7)
- **Residual risks:**
  - No migration run was made on a fresh database.
  - Finalization racing a mutation is proven only with a seeded `finalized_at`. EPIC-08 proves it
    through Finalize (D-04-10).
  - EPIC-05 must prove that Progress Events stay untouched (CON-AC-31).
- **Hand-offs to pass on:**
  - D-04-10 → EPIC-05, EPIC-08, EPIC-09
  - D-04-14 → EPIC-09 (§10 item 6)
  - D-04-17 → EPIC-09
  - D-04-11 (CA-6 with F-6) → EPIC-11 (D-03-47)
