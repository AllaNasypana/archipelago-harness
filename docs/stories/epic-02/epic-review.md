---
artifact_type: epic_review
epic: EPIC-02
version: 4
status: APPROVED
verdict: PASS
reviewed_commit: 89d0ba7218f8
base_commit: 2816e8b298d6
updated_at: 2026-11-28T18:30:06Z
produced_by: epic-reviewer
inputs:
  - { path: docs/stories/epic-02/backlog.md, version: 7 }
  - { path: docs/stories/epic-02/decisions.md, version: 24 }
  - { path: docs/epics/EPIC-02_Projects_Management.md, commit: 6713c3d23d6b }
feedback:
  - {
      at: 2026-11-28,
      from: HUMAN_EPIC_ACCEPTANCE,
      comment: 'v2 (506c39d1398a) is stale; HEAD 6713c3d is a docs-only commit applying F1, F2, F4–F7, F12–F15; revise as v3 and check each is resolved',
    }
  - {
      at: 2026-11-28,
      from: HUMAN_EPIC_ACCEPTANCE,
      comment: 'v3 (6713c3d23d6b) is stale; HEAD 89d0ba7 is a docs-only commit (07-bff-errors.md, 08-file-roles.md, backlog v7) answering F16, F17, F18; revise as v4 and check each is resolved',
    }
---

# EPIC-02 Projects Management — Epic review

## Verdict

PASS. Every check passes on `89d0ba7218f8`. All 21 stories are `DONE` with one commit each, and
every epic AC is delivered or deferred with a named receiving epic. The merge into `dev` is a
clean fast-forward. `89d0ba7` changes three documentation files only
(`apps/web/docs/patterns/07-bff-errors.md`, `08-file-roles.md`, `docs/stories/epic-02/backlog.md`);
`git diff --stat 6713c3d 89d0ba7 -- apps/web/src apps/api packages infra .github` is empty. It
resolves F16, F17 and F18, and each restored sentence matches the code. No new finding; all open
findings are non-blocking.

## Checks

Run on branch `epic/02-projects-management` from the repo root, 2026-11-28. Logs went to the
session scratchpad, and only their tails were read.

| Command                                                         | Exit | Result                                                                                                                                                                                                                                                  |
| --------------------------------------------------------------- | ---- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `git status --porcelain`                                        | 0    | Modified: `docs/workflow/history.jsonl` and `docs/workflow/workflow-state.yaml` (the harness's EPIC_REVIEW transition), and `docs/stories/epic-02/epic-review.md` (this stage's own output). No app, package or other story file. Same after all checks |
| `pnpm db:up`                                                    | 0    | PostgreSQL + Mailpit healthy                                                                                                                                                                                                                            |
| `pnpm --filter @archipelago/api prisma:generate`                | 0    | generated                                                                                                                                                                                                                                               |
| `pnpm --filter @archipelago/web prisma:generate`                | 0    | generated                                                                                                                                                                                                                                               |
| `pnpm format:check`                                             | 0    | "All matched files use Prettier code style!"                                                                                                                                                                                                            |
| `pnpm turbo run lint typecheck test build --force`              | 0    | 12/12 tasks, 0 cached. api 82 files / 1505 tests passed. web 274 files / 4021 tests passed. api lint 0 warnings. web lint 0 errors, 2 warnings (F9, unchanged)                                                                                          |
| `pnpm --filter @archipelago/api test:int`                       | 0    | 37 files / 375 tests passed                                                                                                                                                                                                                             |
| `pnpm --filter @archipelago/api test:e2e`                       | 0    | 25 files / 438 tests passed                                                                                                                                                                                                                             |
| `pnpm --filter @archipelago/web test:int`                       | 0    | 12 files / 257 tests passed. It again needed a running NestJS and wrote to the dev `app` database (F3)                                                                                                                                                  |
| Fresh-DB migration (`pnpm db:reset`)                            | —    | **Not run.** It is destructive, and the stage contract forbids it. No migration changed since v2. The only epic migration, `20261126132636_add_projects`, applied in `test:int`                                                                         |
| `git fetch origin`                                              | 0    | —                                                                                                                                                                                                                                                       |
| `git merge-tree --write-tree origin/dev HEAD` (and local `dev`) | 0    | Clean, tree `a39d0d23`. `origin/dev` (`33d8300b4ad9`) and local `dev` (`2816e8b298d6`) are both ancestors of HEAD, so the merge is a fast-forward. Local `dev` is 11 commits ahead of `origin/dev`                                                      |

## Epic AC delivery

All 21 stories are `DONE` and none is `DROPPED`. Neither `6713c3d` nor `89d0ba7` changes code, so
the v2 table holds. The epic file is unchanged since v3.

| Epic AC                    | Story                                          | Status                                                                                                            |
| -------------------------- | ---------------------------------------------- | ----------------------------------------------------------------------------------------------------------------- |
| PRJ-AC-001…008             | US-02-01-api, US-02-01-web, US-02-06-web       | delivered                                                                                                         |
| PRJ-AC-009                 | US-02-02-api, US-02-02-web, US-02-09-web       | delivered. Below 640 px the count shows under the Name (US-02-09-web). The count is `0` until EPIC-03 (D-02-01 b) |
| PRJ-AC-010, 011            | US-02-02-api, US-02-02-web, US-02-05-web       | delivered                                                                                                         |
| PRJ-AC-012                 | —                                              | deferred → EPIC-03 (D-02-01)                                                                                      |
| PRJ-AC-013, 014, 015       | US-02-03-api, US-02-03-web, US-02-02-web       | delivered. The Goal-list part → EPIC-03                                                                           |
| PRJ-AC-016…018, 020        | US-02-04-api, US-02-04-web                     | delivered                                                                                                         |
| PRJ-AC-019                 | US-02-04-web, US-00-12-web                     | delivered. Navigation per D-02-20. The Save toast was removed (US-00-12-web, D-02-22)                             |
| PRJ-AC-021                 | US-02-04-api                                   | the Project-record part is delivered. The rest → EPIC-06 (D-02-03)                                                |
| PRJ-AC-022…024             | US-02-05-api, US-02-05-web                     | delivered                                                                                                         |
| PRJ-AC-025, 032, 033, 037  | US-02-04-api, US-02-05-api                     | partly delivered. The Goal and Focus parts → EPIC-03/06 (D-02-02, D-02-03)                                        |
| PRJ-AC-026                 | —                                              | deferred → EPIC-03/04/05 (D-02-02)                                                                                |
| PRJ-AC-027                 | —                                              | deferred → EPIC-06 (D-02-03)                                                                                      |
| PRJ-AC-028, 034, 041       | US-02-04-api, US-02-05-api                     | partly delivered. Cross-epic tests → EPIC-04/05/06/08 (D-02-04)                                                   |
| PRJ-AC-029                 | US-02-03-web, US-02-05-web                     | delivered. Goal statuses → EPIC-03                                                                                |
| PRJ-AC-030, 031            | US-02-05-api, US-02-05-web, US-00-12-web       | delivered. The Restore toast was removed (US-00-12-web)                                                           |
| PRJ-AC-035, 036, 038…040   | US-02-01…05-api, the web stories, US-00-11-web | delivered                                                                                                         |
| PRJ-AC-042                 | US-00-12-web                                   | delivered: 10 s lifetime, pause on hover, focus and hidden tab, Close (D-02-22). Manual check open (F11)          |
| PRJ-AC-043                 | US-02-07-web, US-02-08-web                     | delivered (D-02-23…25)                                                                                            |
| PRJ-AC-044                 | US-02-07-web, US-02-08-web                     | delivered (`beforeunload` while armed). The browser prompt is a manual check (F11)                                |
| PRJ-AC-045                 | US-02-07-web, US-02-08-web                     | delivered                                                                                                         |
| Carry-over D-01-09, 35, 37 | US-02-01-web, US-00-06-web, US-00-07-web       | delivered                                                                                                         |

**Carry-over.** D-01-09, D-01-35 and D-01-37 are mapped. The backlog lists D-01-01, D-01-02 and
D-01-36 as not received here. Every handed-off decision names its receiving epic: D-02-01…04,
D-02-22 (EPIC-03/04/05), D-02-23 (EPIC-03, EPIC-06), D-02-24 and D-02-25 (EPIC-03), and the new
D-02-26 (EPIC-03).

**Decisions.** `decisions.md` v24 (unchanged since v3) has no `OPEN` entry, and no item still needs an ADR. D-02-26
matches the source wording in US-02-08-web `review.md` (For the human, accepted gap F9).

## Findings

v3 had no blocking findings. Its non-blocking findings stand as follows: F16, F17 and F18 are
**resolved** by `89d0ba7`, so F7, F13 and F14, which pointed to them, are closed too. F1, F2, F4–F6,
F12 and F15 stay resolved. F3, F8, F9 and F11 are **still open**, because the commit did not target
them. F10 is updated. No new finding.

| #   | Severity | Part            | Where                                                                                                             | Finding                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 | Fix (a story to add, or the human action)                                                                                                                  |
| --- | -------- | --------------- | ----------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| F1  | medium   | Promotion       | `docs/adr/ADR-004-shared-validation-vectors.md`                                                                   | **Resolved.** The Decision now has the optional `stored` field of an accept entry, and the status line records the amendment (D-02-09).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 | —                                                                                                                                                          |
| F2  | medium   | Promotion       | `docs/architecture/module-map.md`                                                                                 | **Resolved.** Backend `projects` and web `projects` are `delivered`. The `workspaces` contract line names `CallerWorkspace` and `assertWorkspaceResource`, and `projects/contracts/` is noted as empty (only `.gitkeep`). The shared leave guard is listed. All four of its paths exist under `apps/web/src`.                                                                                                                                                                                                                                                                                                           | —                                                                                                                                                          |
| F3  | medium   | Fit / Promotion | `apps/web/src/app/api/projects/[id]/route.int-spec.ts`; `apps/web/docs/patterns/12-tests.md`; `AGENTS.md` §6      | **Still open.** Web `test:int` needs a running NestJS and leaves users and Projects in the dev `app` database. This run did so again.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   | Human: decide the test level. Either document it in `12-tests.md` and AGENTS.md §6, or add a web story that isolates the test.                             |
| F4  | low      | Promotion       | `apps/web/docs/patterns/09-styles.md`                                                                             | **Resolved.** The Banner bullet has one trailing citation, and `.skeleton` is now its own bullet.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       | —                                                                                                                                                          |
| F5  | low      | Promotion       | `apps/web/docs/patterns/06-suspense.md`                                                                           | **Resolved.** The bullet is split into two, and the second now starts "In the layout, `instant = false` lets it read the sidebar cookie…".                                                                                                                                                                                                                                                                                                                                                                                                                                                                              | —                                                                                                                                                          |
| F6  | low      | Promotion       | `apps/web/docs/patterns/06-suspense.md`                                                                           | **Resolved.** The last bullet is rewrapped.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             | —                                                                                                                                                          |
| F7  | low      | Promotion       | `03-url-dialogs.md`; `07-bff-errors.md`                                                                           | **Resolved.** `ConfirmDialog` is cut to its rule: focus on Cancel, and no dismissal while `isBusy`. The component keeps its internals. The `stale_write` bullet is shorter, but it lost promoted content (F17).                                                                                                                                                                                                                                                                                                                                                                                                         | — (F17 resolved)                                                                                                                                           |
| F8  | low      | Duplication     | `features/projects/utils/{to-create,to-update}-project-outcome.ts`, `{parse-create,parse-update}-project-body.ts` | **Still open.** Two pairs of near-copies.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               | Follow-up: merge each pair when the EPIC-03 Goal forms touch them.                                                                                         |
| F9  | low      | Fit             | `features/projects/components/priority-field.tsx:42`; `edit-project.spec.tsx:36`                                  | **Still open.** The same 2 web lint warnings: `aria-invalid` on a native radio (NFR-005 nit) and an unused `_project`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  | Follow-up: a small web fix, or fold it into the next story that touches the form.                                                                          |
| F10 | low      | Commits         | `b838616`, `5e4fe4e`, `9c7498d`, `9092b42`, `9dd7937`, `d5c51b7`, `6713c3d`, `89d0ba7`                            | All 21 story commits are present, each `feat(<layer>): … (<StoryId>)`. The new non-story commit `89d0ba7` (`docs(web):`) touches `apps/web/docs/patterns/07-bff-errors.md`, `08-file-roles.md` and `docs/stories/epic-02/backlog.md` only. `6713c3d` (`docs:`) touches `docs/`, `README.md`, the root and app `AGENTS.md` files and `apps/*/docs/`. No source, package, infra or CI file changed in either. The earlier non-story commits are as recorded in v1 and v2.                                                                                                                                                 | None. Listed for the record.                                                                                                                               |
| F11 | low      | Delivery        | the `tests.md` of the 15 web stories                                                                              | **Still open.** The manual checks are all still `not met`, with no evidence in the repo. They cover 360 px, keyboard, real-browser toasts, system pages, US-00-12-web 10 s / pause, US-02-07-web M1 and M2, US-02-08-web AC-2, AC-3 and AC-5, and US-02-09-web M1. The `beforeunload` prompt (PRJ-AC-044) and the toast timing (PRJ-AC-042) can only be shown in a real browser.                                                                                                                                                                                                                                        | Human: confirm that these passes were made at each `HUMAN_ACCEPTANCE`, or make them once before merging (steps in each story `review.md` → For the human). |
| F12 | low      | Decisions       | `docs/stories/epic-02/decisions.md`                                                                               | **Resolved.** D-02-26 is recorded as DECIDED and hands off to EPIC-03.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  | —                                                                                                                                                          |
| F13 | low      | Delivery        | `docs/stories/epic-02/backlog.md`                                                                                 | **Resolved.** The intro now says "All 21 are `DONE`". The front matter did not change (F18).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            | — (F18 resolved)                                                                                                                                           |
| F14 | low      | Promotion       | `07-bff-errors.md`; `08-file-roles.md`                                                                            | **Resolved as suggested.** "Error toasts" is split into five bullets: where, lifetime, in a form, tones, redirect alert. US-00-12-web P1 and US-01-03/08/11-web are all present. The 08 bullet was cut as v2 suggested. That suggestion dropped two promoted sentences (F16).                                                                                                                                                                                                                                                                                                                                           | — (F16 resolved)                                                                                                                                           |
| F15 | low      | Delivery        | epic §10 row 04; `docs/design/README.md`                                                                          | **Resolved.** Epic row 04 now reads "Error (no success notification, BRD FR-049)", with a change-log row. The design README mockup table (row `03, 05–07`) still names the mockup states "Save success" and "Restore success". The EPIC-02 corrections now state that those states show a withdrawn toast and that the built pages show none. A correction wins over a mockup (AGENTS.md §5.1), so this is resolved by correction.                                                                                                                                                                                      | —                                                                                                                                                          |
| F16 | medium   | Promotion       | `apps/web/docs/patterns/08-file-roles.md`, leave-guard bullet                                                     | **Resolved** by `89d0ba7`. The 08 leave-guard bullet again says `hasChanges` "compares the raw values with the opening ones" (US-02-07-web P2) and "An edit form answering `409 stale_write` awaits `dropSentinel()` before the re-read, and arms again if the re-read brings no new version" (US-02-08-web P1). `dropSentinel` is back in `apps/web/docs` (1 hit). Both match the code: `use-edit-project-form.ts` compares the watched values with `project` (`hasChanges`), awaits `dropSentinel()` (line 142) and re-arms in a layout effect when the re-read brings no new version. The rest of the v2 trim stays. | —                                                                                                                                                          |
| F17 | low      | Promotion       | `apps/web/docs/patterns/07-bff-errors.md`, `stale_write` bullet                                                   | **Resolved** by `89d0ba7`. The 07 `stale_write` bullet again has all three parts of US-02-04-web P1: the hook "invalidates the feature prefix", the remounted form "focuses its first field", and "The conflict `Banner` lives above the key and clears at the next submit". This matches the code: `edit-project.tsx` renders the `Banner` before the form keyed by `project.version`, and the hook invalidates `PROJECTS_QUERY_KEY`. The index line for 07 needs no change.                                                                                                                                           | —                                                                                                                                                          |
| F18 | low      | Delivery        | `docs/stories/epic-02/backlog.md` front matter                                                                    | **Resolved** by `89d0ba7`. The backlog front matter is `version: 7`, `updated_at: 2026-11-28T18:27:54Z`; the body did not change in that commit. This review now pins v7.                                                                                                                                                                                                                                                                                                                                                                                                                                               | —                                                                                                                                                          |

Seams checked with no finding:

- **The rest of `89d0ba7`.** Only the two bullets and the backlog front matter changed; no other
  rule was cut or added, and no rule is now stated twice (the 07 and 08 bullets cover different
  rules: the conflict re-read and the leave guard). The `6713c3d` edits checked in v3 are unchanged.
- **Fit, Security.** No code changed since v2, so the v2 checks still hold:
  - The web `lib/api` paths, fields and error codes are in `openapi.json`.
  - There is one `LeaveGuardProvider`, and the shell exits are guarded.
  - No new route, endpoint, cookie or log line was added.
- **Promotion.** With F16 and F17 resolved, every Promote item of the 21 `review.md` files is in
  its topic. The trims of 03 (US-02-05-web P2) and 09 (US-02-04-web P3, US-02-05-web P1) keep the
  rule and drop only component internals.

## For the human

Before you merge:

1. F11: confirm or make the manual browser passes. Above all, check the toast timing
   (PRJ-AC-042), the unsaved-changes prompts (PRJ-AC-043, 044) and the 360 px pass across every
   EPIC-02 page.
2. Decide F3: web `test:int` needs a live NestJS and writes to the dev database.
3. Pushing `dev` also carries the 11 harness commits that are on local `dev` but not on
   `origin/dev`. This is expected.

Residual risks and follow-ups:

- **Open web convention.** Locale-aware date, number and plural formatting has no ADR (AGENTS.md
  §5). The first EPIC-03+ web story that formats a date, number or plural is `BLOCKED` until an
  ADR is proposed and accepted.
- **EPIC-03.**
  - Create and Edit Goal reuse the leave guard and its dialog (D-02-23…26).
  - Add the `projects` contract method for the parent's state (D-02-02).
  - Replace the Goals `0` column, the `Goals: 0` line and "No goals yet" with real data
    (D-02-01, PRJ-AC-012).
  - Merge the F8 pairs.
  - Move `NoControlCharacters` to `common/`, and extract the unique-violation detector at its
    third copy.
- **EPIC-03/04/05.** No success toast on their own transitions (D-02-22).
- **EPIC-04/05.** Archive racing an in-flight Contribution or Progress request (epic §13.7).
- **EPIC-04/05/06/08.** The cross-epic immutability tests (D-02-04).
- **EPIC-06.**
  - The Weekly Focus effects and Priority snapshots (D-02-03, §13.5).
  - The onboarding step that reuses Create (D-01-09).
  - The Weekly Focus form adopts the guard (D-02-23).
- **Known limits accepted at story level.**
  - The toast lifetime depends on sonner mounting `toast.custom` once (US-00-12-web).
  - `leave()` has a 500 ms fallback for throttled background tabs (US-02-07-web).
  - If Log out fails after Discard, the form stays unguarded until its values change again
    (US-02-07-web F4).
  - D-02-20 overrides the epic text for an Edit started from the list.
  - A `403` confirms that an ID exists (ADR-011).

## Feedback addressed

| Re-entry item (HUMAN_EPIC_ACCEPTANCE, 2026-11-28) | What changed                                                                                                                                                     |
| ------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| v3 stale: HEAD moved to `89d0ba7`                 | All checks were run again on `89d0ba7218f8`, and they pass. `reviewed_commit`, the inputs (backlog v7, the epic at `89d0ba7`) and the merge preview were updated |
| Check that F16, F17, F18 are resolved             | Each was checked against the diff and against the code it describes, and marked **resolved** (Findings). For the human item 1 (the restore commit) was removed   |
| `89d0ba7` is documentation-only                   | Confirmed: it touches three docs files; the diff of `apps/web/src`, `apps/api`, `packages`, `infra` and `.github` since `6713c3d` is empty                       |
