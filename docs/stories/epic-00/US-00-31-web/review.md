---
artifact_type: review
story: US-00-31-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-11T18:11:34Z
produced_by: story-reviewer
inputs:
  - { path: docs/stories/epic-00/US-00-31-web/story.md, version: 2 }
  - { path: docs/stories/epic-00/US-00-31-web/context.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-31-web/spec.md, version: 2 }
  - { path: docs/stories/epic-00/US-00-31-web/plan.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-31-web/tests.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-31-web/implementation.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-27-web/spec.md, version: 1 }
verdict: PASS
---

# US-00-31-web — Review

## Verdict

PASS. Every check passes, and every AC is covered. The diff is 76 renames plus the guard edit.
Apart from import, `export … from` and `vi.mock` paths, the only edits are comment rewraps.
There are no blocking findings.

## Checks

| Command | Exit | Result |
| ------- | ---- | ------ |
| `pnpm db:up` | 0 | up |
| `pnpm --filter @archipelago/api prisma:generate` | 0 | generated |
| `pnpm --filter @archipelago/web prisma:generate` | 0 | generated |
| `pnpm format:check` | 0 | all files match Prettier |
| `pnpm turbo run lint typecheck test build` | 0 | 12/12 tasks (11 replayed from cache); web 560 files / 9817 tests; api 126 / 2865 |
| web lint warnings | — | 3 warnings, all pre-existing. `_goal` at `edit-goal-gate/edit-goal.spec.tsx:44` is absent from the `git diff -M -U0` added lines (it shifted from :41 under a rewrapped comment). `aria-invalid` and `_project` are outside the diff |
| `pnpm --filter @archipelago/web test:int` | 0 | 18 files / 319 tests |
| `node scripts/pattern-check.mjs c2a9997` | 1 | 34 lines, none of them changed by this story (F2) |
| `node scripts/pattern-check.mjs --width` | 0 | 77 files, 0 lines to rewrap |
| Test hashes vs `tests.md` (`shasum -a 256 -c`) | 0 | all 39 match |
| plan Checks: `find` layout | — | 0 flat files, 0 sub-folders, 21 folders, 21 `index.tsx`, 20 `index.spec.tsx`; the parts match the spec's Folder map |
| plan Checks: `grep "vi.mock('../(utils\|hooks\|types\|constants)"` | 1 | no match |
| every relative import / `vi.mock` target under `components/` resolves | — | 0 unresolved |
| `git diff -M --name-status c2a9997 -- apps packages` outside `features/goals/components` | — | only `components/component-folders.spec.ts` (M) |

## AC coverage

| AC | Test | Passing |
| -- | ---- | ------- |
| AC-1 | `component-folders.spec.ts` root `features/goals/components` (no flat `.tsx`), plus the layout listing above (21 folders, parts as in the Folder map, no sub-folder, role folders unchanged) | yes |
| AC-2 | `component-folders.spec.ts`: the new `GUARDED_ROOTS` row and the existing fixture cases (name the flat file, no descent); red run in `tests.md` names 38 files | yes |
| AC-3 | the 38 moved specs (hashes match, expectations unchanged), plus web lint, typecheck, test and build with no new warning | yes |
| AC-4 | `git diff` is empty for `features/goals/index.ts`, `server.ts` and every file outside `components/` except the guard; `goals/(list)/page.spec.tsx:14` unchanged; typecheck and build resolve the folder imports | yes |

## Findings

| # | Severity | Part | File:line | Finding | Fix |
| - | -------- | ---- | --------- | ------- | --- |
| F1 | non-blocking | Correctness | `goal-table-frame/index.tsx` (the `Props` JSDoc); `implementation.md` → Changes, Deviations | Most of the 11 comment rewraps (forced by `pattern-check --width`; see F2) keep their words. This one does not: "without Project and Actions" became "without Project/Actions". `implementation.md` says "words unchanged" and "Deviations: None", which is not quite accurate. The meaning is the same and no behaviour changes. The spec rewraps were made at TEST_FIRST (hashes match), so no test change is unrecorded. | Owner's choice: accept as is, or restore "Project and Actions" over two comment lines |
| F2 | non-blocking | Patterns | the 34 lines printed by `pattern-check.mjs c2a9997` | None of these lines is in the rename-aware added set (`git diff -M -U0`); they moved verbatim. 21 of them are §8 "declares only its component" hits on `<n>/index.tsx`. Those are false positives: the script expects the name `Index` from the basename, but pattern 08 says `index.tsx` is the component. `goal-table/index.tsx:20` is one of these, not "a second component" as `implementation.md` says. The rest (`GoalFormShape` in `goal-fields/index.tsx:22`, the §9 class sets shared with `projects`, `contributions` and `auth`) already existed and are out of scope (`stage-contract.md` → While working; spec Out of scope). | None in this story (For the human) |

Security and boundaries: no code path, request, cookie or data access changes. `features/goals`
still imports nothing of `features/contributions` (D-04-29), and the `contributions` slot prop is
untouched. No Next.js API is used, so the framework check does not apply. The doc path cited in
the plan, `01-app/01-getting-started/02-project-structure.md`, exists. No string is added. Scope:
web only.

## Promote

- **P1** — `docs/runbooks/keyboard-verification.md`, the GF-3, GF-4, GF-5, GF-15 and GL-8 rows and
  the two `n/a` lines (lines 237–263, 378, 392): replace `create-goal-form.spec.tsx` with
  `create-goal-form/index.spec.tsx`, `goal-fields.spec.tsx` with `goal-fields/index.spec.tsx`
  and `goal-table.spec.tsx` with `goal-table/index.spec.tsx`. `edit-goal-form.spec.tsx` keeps its
  name, because parts keep their names. No index entry is needed.

No pattern change: pattern 08 already covers feature component folders (US-04-22-web, D-04-40).
No module-map change: the `goals` row names no files.

## For the human

- Read the diff with `git diff -M --stat c2a9997` (76 renames, 29 of them at 100% similarity, plus
  the guard edit). The only non-path edits are the comment rewraps (F1).
- Tool follow-up, not this story's to fix (`scripts/` is out of scope): `pattern-check.mjs`
  - takes the expected component name from the basename, so every `<n>/index.tsx` is flagged
    under §8;
  - diffs each path without `-M`, so moved files count as all-new lines.

  Both hit every component-folder move (US-00-27…32-web). A fix would take the folder name for
  `index.tsx` and use rename detection.
- Residual risk: none to behaviour. With `features/goals/components` added, `GUARDED_ROOTS` now
  covers all five `features/*/components` roots and every area listed in D-04-36 item 1.
- Pre-existing, outside the diff (no action in this story): the `_goal` / `_project` unused-arg
  lint warnings in the edit-page specs; `GoalFormShape` sits outside `types.ts`.
