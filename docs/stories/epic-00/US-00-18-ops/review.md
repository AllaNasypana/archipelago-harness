---
artifact_type: review
story: US-00-18-ops
layer: ops
version: 1
status: DRAFT
updated_at: 2026-11-30T21:29:00Z
produced_by: story-reviewer
inputs:
  - { path: docs/stories/epic-00/US-00-18-ops/story.md, version: 2 }
  - { path: docs/stories/epic-00/US-00-18-ops/context.md, version: 3 }
  - { path: docs/stories/epic-00/US-00-18-ops/spec.md, version: 3 }
  - { path: docs/stories/epic-00/US-00-18-ops/plan.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-18-ops/tests.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-18-ops/implementation.md, version: 3 }
  - { path: docs/stories/epic-00/US-00-16-web/spec.md, version: 3 }
verdict: CHANGES_REQUIRED
---

## Verdict

CHANGES_REQUIRED (`implementation_issues`). The runbook is sound and every automated check passes.
The recorded pass does not meet AC-1 and AC-5, though: the header is incomplete, some `not run`
cells have no reason, some `not met` cells have no defect entry, and the evidence is one blanket
note. This is an ops story, so a manual check without evidence is blocking (stage-contract →
Manual checks; infra/AGENTS.md → Manual verification).

## Checks

| Command                                                                | Exit | Result                                                       |
| ---------------------------------------------------------------------- | ---- | ------------------------------------------------------------ |
| `pnpm db:up`                                                           | 0    | postgres, mailpit healthy                                    |
| `pnpm --filter @archipelago/api prisma:generate`                       | 0    | generated                                                    |
| `pnpm --filter @archipelago/web prisma:generate`                       | 0    | generated                                                    |
| `pnpm format:check`                                                    | 0    | all matched files formatted                                  |
| `pnpm turbo run lint typecheck test build`                             | 0    | 12/12 tasks successful (web: 279 files, 4182 tests passed)   |
| `pnpm exec prettier --check docs/runbooks/keyboard-verification.md`    | 0    | formatted (AC-CMD-1)                                         |
| `git status --porcelain \| grep -E "apps/\|packages/"`                 | 1    | no output: no app or package change (AC-CMD-2)               |
| `git diff --stat 8bf8409 -- apps packages infra .github` (+ untracked) | 0    | empty; only untracked file outside story docs is the runbook |

## AC coverage

| AC   | Test                      | Passing                                                                                                                |
| ---- | ------------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| AC-1 | MC-1, runbook §1–4, §6    | no: header versions and states "not stated" (R1); blanket evidence (R4); Safari-off `not run` unexplained (R2)         |
| AC-2 | MC-2, M-1…M-13            | partly: all `met` except M-9 Safari-off `not met` with no defect entry (R3); no per-cell notes (R4)                    |
| AC-3 | MC-3, F-1…F-9 C/E         | partly: F-2, F-8 Safari-off `not met` with no defect entry (R3); F-7 `not run` (R12) by design                         |
| AC-4 | MC-4, T-, V-, D-, N- rows | partly: Safari-off `not run` for T-1, T-3…T-6, V-, D-2, D-4, D-5, N-1…N-6 with no reason (R2); D-6/D-7 Safari-off (R3) |
| AC-5 | MC-5, defect list         | no: 13 `not met` cells and an empty defect list (R3)                                                                   |

## Findings

| #   | Severity     | Part        | File:line                                               | Finding                                                                                                                                                                                                                                                                                                                                           | Fix                                                                                                                                                                                                                                        |
| --- | ------------ | ----------- | ------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| R1  | blocking     | Ops         | implementation.md "Manual checks" header                | AC-1 and D-03-09 (3) require the macOS version, the Keyboard navigation state and the three browser versions. All of them are "not stated", as is the dev-tools Tab stop (D-03-09 (4)). So MC-1 is not met.                                                                                                                                       | Get the exact versions, the Keyboard navigation state and the dev-tools yes/no from the owner, and record them.                                                                                                                            |
| R2  | blocking     | Ops         | implementation.md table rows 3, 8; "Left for the human" | Safari-off has `not run` cells with no reason and no runner (infra/AGENTS.md → Manual verification): T-1, T-3…T-6, V-1, V-2, D-2, D-4, D-5, N-1…N-6. T-5 exists only for Safari-off, and its only real cell is unrun. T-5 is the evidence that Safari-off skips are browser behaviour (D-03-09 (2)).                                              | The owner runs these cells in Safari-off (Option+Tab for links and buttons), or gives a reason and a runner for each. T-5 Safari-off must have a result.                                                                                   |
| R3  | blocking     | Ops         | implementation.md row 2; defect list                    | M-9, F-2 C/E, F-8 C/E, D-6a…d and D-7a…d are `not met` in Safari-off, yet the defect list is empty. That breaks AC-5, MC-5 and runbook §1. The owner's "expected behaviour" contradicts the label: under D-03-09 (2), a plain-Tab skip is noted, not a defect, so a cell cannot be both.                                                          | For each cell, record what the owner saw with Option+Tab. If the control was reached and behaved as expected, the cell is `met` with a D-03-09 note. Otherwise it is `not met` with a defect entry (page, width, browser and mode, layer). |
| R4  | blocking     | Ops         | implementation.md "Evidence"                            | Spec AC-1, tests.md MC-1 to MC-4 and runbook §1 ("a text note is the evidence") ask for a note per cell. The table instead has one blanket note, "Checked manually by the owner; no screenshots taken", and almost every note cell is empty. A check without evidence is not met.                                                                 | Add a short observation per cell or per grouped row from the owner, e.g. "focus on Cancel", "loops; behind unreachable", "focus to h1".                                                                                                    |
| R5  | non-blocking | Correctness | runbook §5 T-1; spec T-1                                | The expected text "filter, Create Project" contradicts the build. `projects/page.tsx` renders `ProjectPageHeader` (title + Create Project) before `ProjectStatusFilter`. The owner's Chrome note (garbled) reads "first Create Project, then filter" and was marked `met` against visual order (NFR-005). US-03-13-ops would copy the wrong text. | Reword the T-1 expected result to "Create Project (page header), then the filter, then per row…", citing `page.tsx`, and log it under Deviations. Ask the owner to restate the T-1 note.                                                   |
| R6  | non-blocking | Ops         | implementation.md row F-1                               | F-1 Safari-off is `met` with "Tab … only name to description". That means plain Tab skips the priority group, Cancel and Submit. Whether Option+Tab reached them is not recorded.                                                                                                                                                                 | Same as R3: note the Option+Tab result (D-03-09 (2)).                                                                                                                                                                                      |
| R7  | non-blocking | Readability | runbook §5 F-1, V-2                                     | "the picture's order" does not name a picture.                                                                                                                                                                                                                                                                                                    | Say "visual order".                                                                                                                                                                                                                        |

Not a finding: F-6 Firefox "only Cmd+Enter". FR-051 requires Cmd+Enter on macOS, and
`form-enter-keydown.ts:32` accepts both. Scope, security and the runbook form all hold: there is no
secret, hostname, email or credential, every row has its action and expected result, and the global
"if it differs" rule is in §1.

## Promote

None. D-03-09 already holds the Safari-off and results-table rules for this epic. Once US-03-13-ops
reuses the checklist, a general "recorded manual pass" rule for `infra/AGENTS.md` can be weighed there.

## For the human

**Before accepting.** The next IMPLEMENTATION round cannot ask you anything, so give it these answers
from your pass:

1. Your macOS version, whether Keyboard navigation was on, the exact Chrome, Firefox and Safari
   versions, and whether a Next.js dev-tools Tab stop appeared (R1).
2. Safari with Tab-highlight off: run T-1, T-3…T-6, V-1, V-2, D-2, D-4, D-5 and N-1…N-6, using
   Option+Tab for links and buttons. If a cell is not run, give the reason (R2).
3. For M-9, F-2, F-8, D-6a…d and D-7a…d in Safari-off, say whether Option+Tab reached the control
   and whether it then behaved as expected. "Yes" makes the cell `met` with a note; "no" makes it a
   defect with its layer (R3).
4. A short note of what you saw for each row or row group (R4), and the T-1 note restated (R5).

**Residual risk.** The checklist feeds US-03-13-ops. Fix T-1 now (R5) so the Goal pass does not copy
the wrong expected text.
