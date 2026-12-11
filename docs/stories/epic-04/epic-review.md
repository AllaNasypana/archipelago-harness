---
artifact_type: epic_review
epic: EPIC-04
version: 9
status: APPROVED
verdict: PASS
reviewed_commit: f8554d983c04
base_commit: 107c3efe0cf1
updated_at: 2026-12-11T23:34:03Z
produced_by: epic-reviewer
inputs:
  - { path: docs/stories/epic-04/backlog.md, version: 13 }
  - { path: docs/stories/epic-04/decisions.md, version: 36 }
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

PASS. Full review at `f8554d983c04`: since v8 (`eabcdfb004b1`) the epic gained one story,
US-00-33-web (D-04-46, the owner's feedback at HUMAN_EPIC_ACCEPTANCE), which moves four flat
files out of `components/ui` with import rewrites only. Every check passes, the merge preview is
clean, every epic AC stays delivered or deferred with a reason (D-04-10). F17 is resolved
(backlog v13); F12 stays handed off to EPIC-05; one new non-blocking finding (F18).

## Previous findings

| v8 finding                     | Status                  | Evidence                                                                                          |
| ------------------------------ | ----------------------- | ------------------------------------------------------------------------------------------------- |
| F12 duplicated `ProjectOption` | still open (handed off) | US-00-33-web touches neither `types.ts`; D-04-44 still hands it to EPIC-05                        |
| F17 backlog version not bumped | resolved                | `backlog.md` is `version: 13`, `updated_at: 2026-12-11T23:08:22Z`; its Feedback addressed says so |

## Checks

Branch `epic/04-contributions-management` at `f8554d983c04`, 2026-12-11T23:34Z (UTC), repo root.

| Command                                          | Exit | Result                                                                                                                                                                                                        |
| ------------------------------------------------ | ---- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `git status --porcelain`                         | —    | Only `docs/workflow/workflow-state.yaml` and `history.jsonl` (harness state, written by the orchestrator) modified before this stage; no app, package or story file. The tree is not dirty                    |
| `pnpm db:up`                                     | 0    | up                                                                                                                                                                                                            |
| `pnpm --filter @archipelago/api prisma:generate` | 0    | generated                                                                                                                                                                                                     |
| `pnpm --filter @archipelago/web prisma:generate` | 0    | generated                                                                                                                                                                                                     |
| `pnpm format:check`                              | 0    | All matched files use Prettier code style                                                                                                                                                                     |
| `pnpm turbo run lint typecheck test build`       | 0    | 12 of 12 succeeded (web tasks executed, api and packages from cache). api: lint 0 warnings; 126 files, 2865 tests. web: lint 0 errors, 3 warnings (pre-existing on `dev`); 560 files, 9818 tests. Builds pass |
| `pnpm --filter @archipelago/api test:int`        | 0    | 71 files, 701 tests passed                                                                                                                                                                                    |
| `pnpm --filter @archipelago/api test:e2e`        | 0    | 42 files, 962 tests passed                                                                                                                                                                                    |
| `pnpm --filter @archipelago/web test:int`        | 0    | 18 files, 319 tests passed                                                                                                                                                                                    |
| `git fetch origin`                               | 0    |                                                                                                                                                                                                               |
| `git merge-tree --write-tree origin/dev HEAD`    | 0    | Clean. `origin/dev` (`107c3efe0cf1`) and local `dev` (`e459ebb1b721`) are both ancestors of HEAD                                                                                                              |

The 3 web lint warnings are in `components/ui/priority-field/index.tsx`, `edit-goal.spec.tsx` and
`edit-project.spec.tsx`. The folder moves (US-00-27/30/31-web) renamed these files, but each
warned line is already on `dev` unchanged (`aria-invalid` on the radio, `_goal`, `_project`), so
no epic story introduced a warning. Not run: a migration run on a fresh database (this stage never runs `pnpm db:reset`).
US-00-33-web adds no migration or Prisma change; the int and e2e runs applied every migration of
the epic to the test database.

## Epic AC delivery

All 42 `DONE` stories end at `DONE` in `history.jsonl` (US-00-33-web: HUMAN_ACCEPTANCE → DONE,
2026-12-11T23:30:00Z). US-00-28-web is `DROPPED` with its reason ("the owner widened its scope to
src/providers (D-04-38); replaced by US-00-32-web"). US-00-33-web covers no epic AC (backlog
Amendment v13: "no api, ops or epic AC coverage change").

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

- The owner's additions at HUMAN_EPIC_ACCEPTANCE are delivered:
  - Project select in Add, read-only Project in Edit and in Add from Goal Details: US-04-23-web,
    US-04-24-web (D-04-32, D-04-33, D-04-41, D-04-43).
  - Preset Project filter from Goal Details: US-04-25-web (D-04-34, D-04-42).
  - One folder per component: US-00-27-web, US-04-22-web, US-00-29…32-web (D-04-35, D-04-37…40).
  - Flat non-component files out of `components/ui` (2026-12-12): US-00-33-web (D-04-46).
    `button-variants.ts`, `field-surface.ts`, `popover-surface.ts` are in `src/styles/`,
    `field-label-id.ts` in `src/lib/utils/` (100% renames); `components/ui` holds only
    `toast-pause-context.ts` flat, asserted by `component-folders.spec.ts`; no old path is left
    in `apps/web/src`, the rule files or `docs/design`.
- The keyboard re-run of the changed rows (US-04-26-ops, D-04-36 item 3) is met; CA-6 in Firefox
  stays with EPIC-11 (D-04-11). US-00-33-web changes no behaviour, so the pass is not re-run
  (backlog → Order, v13 amendment).
- The BR-008 Deadline change is delivered by US-04-21-api and US-04-21-web (D-04-18).

## Fit, security, commits

- **Fit.** US-00-33-web changes no route, BFF handler, `lib/api` call, api file or migration:
  46 files under `apps/web` (4 renames, 36 import-line rewrites, the guard spec, 5 rule files),
  69 insertions and 56 deletions. The seams v1, v5 and v6 checked (web `lib/api` paths, fields and
  codes against `openapi.json`, route links and redirects, migration order) are unchanged. The
  moved files carry no `'use client'`, so `buttonVariants` stays usable from Server Components
  (pattern 09), and the web build passes.
- **Duplication.** Each moved export (`buttonVariants`, `fieldSurface`, `popoverSurface`,
  `popoverItem`, `fieldLabelId`) is defined once; 39 imports use the new paths. The second
  directory-listing helper in `component-folders.spec.ts` (story review F1) was accepted at the
  story's HUMAN_ACCEPTANCE. F12 remains, handed off.
- **Security.** No runtime, session, cookie, BFF or string change; `app`/`bff` isolation and the
  never-log list are untouched (AGENTS.md §3, §7).
- **Carry-over, decisions.** `decisions.md` v36: no `OPEN` entry, no "needs an ADR" item.
  D-04-46 records the owner's words, and D-04-37 carries its **Amended** line. Every hand-off
  names its epic: D-04-10 → EPIC-05, 08, 09; D-04-11 → EPIC-11; D-04-14 → EPIC-09; D-04-17 →
  EPIC-09; D-04-44 → EPIC-05. The backlog's Carried over table maps every received decision; its
  hand-off line lists D-04-10, 14, 17 and 11, and D-04-44 names its receiver in `decisions.md`.
- **Promotion.** US-00-33-web's Promote P1–P7 are in place verbatim: pattern 08 (the flat-file
  bullet), pattern 09 (table row, `popoverSurface` and `buttonVariants` paths), 09a (Button row),
  10a (`fieldSurface`), `apps/web/AGENTS.md` (`styles/` tree line, Styling paragraph). The index
  `web-patterns.md` needs no new line. See F18 for one repetition.
- **Commits.** 57 commits on `dev..HEAD`: 42 `feat(<layer>): … (<StoryId>)` commits, one for
  each `DONE` story (the 41 of v8 plus `f8554d9 … (US-00-33-web)`), and the 15 `docs(…)`,
  `fix(design)` and `chore(harness)` commits of v8, which touch only `docs/`, `.claude/` or
  `scripts/`. As with the earlier story commits, `f8554d9` also carries the story's artifacts,
  the backlog and decisions amend and the harness state. Nothing is uncommitted beyond this
  review and the harness state.
- **Merge.** Local `dev` (`e459ebb`) still carries 2 unpushed `docs(design)` commits, `d04b55e`
  and `e459ebb`; both are ancestors of HEAD, so they ride with this merge.

## Findings

| #   | Severity     | Part        | Where                                                                                                        | Finding                                                                                                                                                                                                                                                                                                                                                                                             | Fix (a story to add, or the human action)                                                                                                                                                                                                                             |
| --- | ------------ | ----------- | ------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| F12 | non-blocking | Duplication | `apps/web/src/features/goals/types.ts:29`, `features/contributions/types.ts:27`                              | Handed off to EPIC-05 by D-04-44. `type ProjectOption = { id: string; name: string }` is still declared in two features; pattern 08 puts a type of two features in `src/types/`                                                                                                                                                                                                                     | EPIC-05 `backlog-sync` carries D-04-44 over into a web story. Nothing to do in this epic                                                                                                                                                                              |
| F18 | non-blocking | Promotion   | `apps/web/AGENTS.md` l.37, l.73; `docs/patterns/08-file-roles.md` l.68–69; `docs/patterns/09-styles.md` l.11 | The home of a shared class string is now stated in four places: the `styles/` tree line (which also lists the three exports, a fact that goes stale with the next file), the Styling paragraph, the pattern 08 bullet and the pattern 09 table. Pattern 09 names it `src/styles/<name>-variants.ts`, the other three `src/styles/<name>.ts`; both fit today's one file, so they do not conflict yet | Human: optional, one `docs` commit. Keep the rule in pattern 09 (one form, e.g. `src/styles/<name>.ts`); pattern 08 says "shared class strings: §9"; the tree line drops the export list. Or accept as is: the lines were approved verbatim at the story's acceptance |

## For the human

- **Confirm at acceptance:** whether F18 is worth a docs commit. If so, it is one `docs` commit
  and then a delta review; otherwise accept it as is. Nothing else is open: D-04-45 recorded the
  answers to F7, F8, F14 and F16, and F17 is fixed.
- **Open owner choices from the story reviews:**
  - US-00-27-web: whether the import forms inside a component folder go into pattern 08.
  - US-04-26-ops N2: relabel "Item 1" and "Item 2" in the runbook.
  - US-00-33-web F1: fold the two listing helpers of `component-folders.spec.ts` (judgement, not
    a defect).
- **F8 note:** the manual checks are recorded by the owner's statement (D-04-45 item 2), with no
  captured observations; that is the owner's call at acceptance.
- **Design debt (F15, resolved by record):** mockups 06, 07 and 10 and epic §6 still draw the
  dialog without the Project; the design README note makes D-04-32/33/34/41/42/43 win over them.
  A later epic that redraws them should remove the note.
- **Harness follow-up (not a finding):** `scripts/pattern-check.mjs` §8 takes a component's name
  from the file basename and diffs without `-M`, so every `<name>/index.tsx` and every moved file
  is flagged, as four story reviews reported (US-04-22-web, US-00-29/30/32-web).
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
