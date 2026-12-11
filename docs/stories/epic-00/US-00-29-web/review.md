---
artifact_type: review
story: US-00-29-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-11T17:29:23Z
produced_by: story-reviewer
inputs:
  - { path: docs/stories/epic-00/US-00-29-web/story.md, version: 2 }
  - { path: docs/stories/epic-00/US-00-29-web/context.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-29-web/spec.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-29-web/plan.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-29-web/tests.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-29-web/implementation.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-27-web/spec.md, version: 1 }
verdict: PASS
---

# US-00-29-web — Review

## Verdict

PASS. All checks pass. Every AC is covered. The diff has 54 renames into the 20 folders of the
spec's Move table plus the guard spec, and nothing in it changes except import lines, relative
mock ids and four rewrapped comments.

## Checks

Run from the repo root at the working tree on base `3bd01bc`.

| Command                                            | Exit | Result                                                                                                                                                        |
| -------------------------------------------------- | ---- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `pnpm db:up`                                       | 0    | services up                                                                                                                                                   |
| `pnpm --filter @archipelago/api prisma:generate`   | 0    | generated                                                                                                                                                     |
| `pnpm --filter @archipelago/web prisma:generate`   | 0    | generated                                                                                                                                                     |
| `pnpm format:check`                                | 0    | All matched files use Prettier code style                                                                                                                     |
| `pnpm turbo run lint typecheck test build`         | 0    | 12/12 tasks. web: 560 files, 9815 tests passed. api: 126 files, 2865 tests passed. Web lint has 3 warnings, all outside the diff (F2). api lint: 0 warnings |
| `pnpm --filter @archipelago/web test:int`          | 0    | 18 files, 319 tests passed                                                                                                                                    |
| `node scripts/pattern-check.mjs 3bd01bc`           | 1    | 25 lines (20 §8, 5 §9) and 0 width lines. All are false positives of a pure move (F1)                                                                       |
| `shasum -a 256 src/components/component-folders.spec.ts` | —    | `d88d9b7d…398e`, which equals `tests.md`                                                                                                                      |

## AC coverage

| AC   | Test                                                                                                                                                                                                       | Passing |
| ---- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------- |
| AC-1 | `component-folders.spec.ts` `src/features/auth/components has no flat .tsx file`. Also: `ls` shows exactly the 20 folders of the Move table, typecheck and build pass, and `git diff -M --stat` shows 54 renames that match the table | yes     |
| AC-2 | `component-folders.spec.ts`: the root row, plus the existing fixtures. One fixture names a feature-root file by its `src/`-relative path; others show that flat `.ts` files and `x/index.tsx` pass and that the guard does not descend into subfolders | yes     |
| AC-3 | The 22 moved specs pass with only import lines and relative mock ids changed (diff read file by file). Web lint, typecheck, test and build pass, with no warning in a changed file                         | yes     |
| AC-4 | `features/auth/index.ts` and `server.ts` are unchanged (empty diff). The `app/` specs and the goals and projects specs that import `@/features/auth/components/<name>` are untouched and resolve, because typecheck and tests pass | yes     |

## Findings

| #   | Severity     | Part     | File:line                                                                          | Finding                                                                                                                                                                                                                                                                                                                                                                                                                    | Fix                                                                                       |
| --- | ------------ | -------- | ---------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------- |
| F1  | non-blocking | Patterns | `scripts/pattern-check.mjs:55-63,129,153`                                          | There are two kinds of false positive. First, 20 §8 lines flag every `index.tsx` main, because the tool expects a component named `Index`. Pattern 08 covers this: under `features/<feature>/components` the component lives in `index.tsx` (D-04-35, D-04-40). Second, 5 §9 class sets (`forgot-password/index.tsx:35`, `reset-password/index.tsx:50`, `register-form/index.tsx:106`, `sign-in-form/index.tsx:55`, `account-email-gate/resend-verification.tsx:18`) are flagged because `addedLines` runs `git diff` without rename detection on the new path, so it treats every line as added. These lines are byte-identical at base and were moved, not edited: the only hunks in those five files are import lines, so the story did not add or change them (`stage-contract.md` → While working). This is the same tool defect as US-04-22-web F1/F2 and US-00-32-web F1 | No story change. The harness owner should compare an `index.tsx` against its folder name and diff with `-M`, before US-00-30/31-web |
| F2  | info         | Lint     | `components/ui/priority-field/index.tsx:37`, `goals/…/edit-goal.spec.tsx:41`, `projects/…/edit-project.spec.tsx:36` | 3 warnings, all pre-existing and outside the diff                                                                                                                                                                                                                                                                                                                                                                       | None                                                                                      |

Other review parts, all with no finding:

- **Test repairs:** the guard spec hash matches `tests.md`. The moved specs are not `tests.md` rows. Their diffs change only import paths, relative `vi.mock` ids (`../` → `../../`; self-import → `./index`) and the rewrapped comments that `implementation.md` lists. No expectation, case or mock shape changed.
- **Boundaries and security:** the diff touches no session, cookie, token, BFF or route handler code. `'use client'` is kept in 23 files.
- **Framework:** no Next.js API is used. The plan cites `01-app/01-getting-started/02-project-structure.md`, and that file exists.
- **Scope:** only `features/auth/components` and the guard spec changed.
- **Docs:** I grepped the 32 old file names in `apps/web/src`, `apps/web/docs`, README, AGENTS,
  `docs/architecture` and `docs/runbooks`. The only hit is pattern 10a:73
  (`resend-verification.tsx`), which names the file without a folder. That name is still correct
  because the part kept its file name, so there is nothing to promote. No moved file has a
  comment that names an old path.

## Promote

None. Pattern 08 already states the feature component-folder rule (US-04-22-web, D-04-39,
D-04-40). It already says a later area adds its root to `GUARDED_ROOTS`. The module map lists no
auth component path.

## For the human

- There is no manual check (C2).
- Read the diff with rename detection: `git diff -M 3bd01bc -- apps`. Only import lines change,
  plus four comment rewraps (`account-email.tsx`, `register-form/index.spec.tsx`,
  `sign-in-form/index.spec.tsx` ×2), which use the same words.
- Residual risk is low. Outside callers' deep `vi.mock('@/features/auth/components/<name>')`
  ids are byte-identical and resolve to `index.tsx`, so the mocks still apply (tests pass).
- Follow-up (F1): `pattern-check.mjs` still flags every moved `index.tsx` main and every moved
  line. US-00-30-web and US-00-31-web will hit the same false positives until the tool is fixed.
