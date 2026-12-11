---
artifact_type: review
story: US-00-32-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-11T17:10:23Z
produced_by: story-reviewer
inputs:
  - { path: docs/stories/epic-00/US-00-32-web/story.md, version: 2 }
  - { path: docs/stories/epic-00/US-00-32-web/context.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-32-web/spec.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-32-web/plan.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-32-web/tests.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-32-web/implementation.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-27-web/spec.md, version: 1 }
verdict: PASS
---

# US-00-32-web — Review

## Verdict

PASS. The move matches the spec's Move table exactly. Every changed line is an import, a spec
self-import, a relative `vi.mock` id, a TEST_FIRST test line or a required comment rewrap. All
checks pass, and no blocking finding remains.

## Checks

| Command                                          | Exit | Result                                                                                                                |
| ------------------------------------------------ | ---- | --------------------------------------------------------------------------------------------------------------------- |
| `pnpm db:up`                                     | 0    | up                                                                                                                    |
| `pnpm --filter @archipelago/api prisma:generate` | 0    | generated                                                                                                             |
| `pnpm --filter @archipelago/web prisma:generate` | 0    | generated                                                                                                             |
| `pnpm format:check`                              | 0    | all files use Prettier style                                                                                          |
| `pnpm turbo run lint typecheck test build`       | 0    | 12/12 (11 cached); web 560 files, 9814 tests; api 126 files; build 87/87 pages; 3 lint warnings outside the diff (F2) |
| `pnpm --filter @archipelago/web test:int`        | 0    | 18 files, 319 tests passed                                                                                            |
| `node scripts/pattern-check.mjs f3db4d6`         | 1    | 18 §8 lines, 0 width lines. All are false positives of a pure rename (F1)                                             |

Also checked: `ls` of the three roots gives layout 13 folders, i18n 3, providers 2 folders + the
two `.ts` contexts, each as the Move table. A grep finds no old path (`hooks/use-…`, `lib/utils/…`,
flat layout parts, `logo-mark.tsx`) and no deep import into a moved folder.

## AC coverage

| AC   | Test                                                                                                                                                                                                                  | Passing |
| ---- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------- |
| AC-1 | `component-folders.spec.ts`: `it.each` over 5 roots. Folder listing and typecheck/build confirm the Move table                                                                                                        | yes     |
| AC-2 | `component-folders.spec.ts`: existing fixture cases (flat `.tsx`/`.spec.tsx` named, `.ts` allowed, no descent) + `names a flat provider by its path relative to src`                                                  | yes     |
| AC-3 | `theme.spec.ts`: 2 literal paths changed, assertions unchanged. Every moved spec passes; each differs only in import lines/`vi.mock` ids (read line by line). 9814 web tests pass. No new lint warning                | yes     |
| AC-4 | `git diff -M`: outside the moved set only the two TEST_FIRST specs. Callers (`app/`, `shell-profile-menu`, form specs, `features/i18n/index.ts`, `hooks/use-i18n.ts`) are untouched; typecheck and build resolve them | yes     |

Test hashes: `component-folders.spec.ts` and `theme.spec.ts` match `tests.md`. No other test file
had a content change beyond import paths and `vi.mock` ids. `implementation.md` → Test repairs
correctly says none: these are the import-only moves that plan → Impact allows.

## Findings

| #   | Severity     | Part     | File:line                                                                          | Finding                                                                                                                                                                                                                                        | Fix                                                     |
| --- | ------------ | -------- | ---------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------- |
| F1  | non-blocking | Patterns | `scripts/pattern-check.mjs:130,153`                                                | 18 §8 lines: 16 `index.tsx` mains (the tool expects the name `index`; pattern 08 puts the component there), and `Avatar` and `NavList`, which are byte-identical at base. It is a rename false positive and the same defect as US-04-22-web F1 | No story change. Fix the tool before US-00-29/30/31-web |
| F2  | info         | Lint     | `priority-field/index.tsx:37`, `edit-goal.spec.tsx:41`, `edit-project.spec.tsx:36` | All pre-existing, outside the diff                                                                                                                                                                                                             | None                                                    |

## Promote

- **P1** — `apps/web/docs/patterns/08-file-roles.md`, component-folder bullet: replace "Every
  component of `components/ui` has its own kebab-case folder" with "Every component of
  `components/ui`, `components/layout` and `src/providers` has its own kebab-case folder". At the
  bullet's end, add: "In `src/providers` the contexts (`form-dialog-context.ts`,
  `leave-guard-context.ts`) stay flat as `.ts`. (US-00-32-web, D-04-38)"
- **P2** — same file, helper bullet: replace "A helper for `components/layout` or `src/hooks`, or
  one shared by several `components/ui` components, lives in `src/lib/utils/`" with "A helper of
  `src/hooks`, or one shared by several components of `components/ui`, `components/layout` or
  `src/providers`, lives in `src/lib/utils/`". Replace "One used by a single `components/ui`
  component lives in its folder" with "One used by a single such component lives in its folder".
  The examples `focusFirstControl` and `runQuietly` stay (D-04-37).
- **P3** — same file, sub-bullet: replace "Hooks used only by `components/layout`, or by several
  `components/ui` components, live in `src/hooks`; a hook of one `components/ui` component lives
  in its folder" with "Hooks shared by several components of `components/ui`, `components/layout`
  or `src/providers` live in `src/hooks`; a hook of one component lives in its folder" (D-04-37).
- **P4** — same file, Tests bullet: `components/locale-toggle.spec.tsx` →
  `components/locale-toggle/index.spec.tsx`.
- **P5** — `apps/web/docs/web-patterns.md` row 8, "In one line": change "each `components/ui` and
  feature component in its own folder" to "each `components/ui`, `components/layout`,
  `src/providers` and feature component in its own folder".
- **P6** — `apps/web/AGENTS.md:38` and `apps/web/README.md:37`, the `providers/` line: replace the
  comment with "# client providers, one folder each (`<name>/index.tsx`); contexts flat".
- **P7** — stale paths: pattern 05:10 `src/providers/query-provider.tsx` →
  `src/providers/query-provider/index.tsx`. Pattern 09a:11–12 `components/layout/sidebar-nav.tsx`,
  `brand-link.tsx` → `sidebar-nav/index.tsx`, `brand-link/index.tsx`. Pattern 13:15
  `src/hooks/use-leave-guard-state.ts` →
  `src/providers/leave-guard-provider/use-leave-guard-state.ts`.

Module map: none. Line 75 (`providers/leave-guard-provider`) still resolves, and no module or
feature changed.

## For the human

- No manual check is planned: there is no visible change.
- Look at: `git diff -M f3db4d6 --stat` (66 renames, 88+/61−). The only non-import edits are four
  comment rewraps (`logo-mark/index.tsx`, `history-sentinel.ts`, `use-leave-guard-state.ts` ×2)
  with the same words.
- Follow-up (F1): `pattern-check.mjs` §8 still flags every feature `index.tsx` main and every
  renamed file. Without a fix, US-00-29/30/31-web will each produce the same false positives.
- Residual: four feature specs still deep-import `@/features/i18n/components/locale-toggle`. This
  is existing and out of scope (R7), and it still resolves.
