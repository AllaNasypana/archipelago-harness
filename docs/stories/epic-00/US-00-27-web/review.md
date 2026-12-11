---
artifact_type: review
story: US-00-27-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-11T12:43:03Z
produced_by: story-reviewer
inputs:
  - { path: docs/stories/epic-00/US-00-27-web/story.md, version: 2 }
  - { path: docs/stories/epic-00/US-00-27-web/context.md, version: 2 }
  - { path: docs/stories/epic-00/US-00-27-web/spec.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-27-web/plan.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-27-web/tests.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-27-web/implementation.md, version: 1 }
verdict: PASS
---

# US-00-27-web — Review

## Verdict

PASS. Every check passes. The diff is a pure move: 89 renames, 1 added guard spec, 1 literal-path
edit. Every AC is covered, and there are no blocking findings.

## Checks

| Command | Exit | Result |
|---|---|---|
| `pnpm db:up` | 0 | containers up |
| `pnpm --filter @archipelago/api prisma:generate` | 0 | generated |
| `pnpm --filter @archipelago/web prisma:generate` | 0 | generated |
| `pnpm format:check` | 0 | all files use Prettier style |
| `pnpm turbo run lint typecheck test build` | 0 | 12/12 tasks; api 126 files / 2865 tests, web 558 files / 9735 tests passed; web lint 0 errors, 3 warnings (F3) |
| `pnpm --filter @archipelago/web test:int` | 0 | 18 files / 319 tests passed |
| `node scripts/pattern-check.mjs 50121c0` | 1 | 3 lines, all pre-existing and not added by this story (F2) |
| `git diff -M --name-status 50121c0 -- apps packages infra .github` | — | 89 `R` (36 R100, the rest import-only), 1 `A` `components/component-folders.spec.ts`, 1 `M` `styles/theme.spec.ts`; nothing in `packages`, `infra`, `.github` |
| `ls src/components/ui` | — | 34 folders, each with `index.tsx`, plus 5 flat `.ts` (`button-variants`, `field-label-id`, `field-surface`, `popover-surface`, `toast-pause-context`) |
| grep for old part, hook and helper specifiers in `apps/web/src` | — | none left |
| grep `vi.mock`/`importActual` in `components/ui` (excluding `next/*`) | — | none: no string path is left stale |

## AC coverage

| AC | Test | Passing |
|---|---|---|
| AC-1 | `component-folders.spec.ts` "components/ui has no flat .tsx file"; manual row checked by the reviewer: name-status matches spec → Move table (34 mains, 26 `index.spec.tsx`, 7 parts, 11 hook/helper files with 9 specs, all `R`; the 5 flat `.ts` are absent from the diff) | yes |
| AC-2 | `component-folders.spec.ts`: the real-root case plus three fixture cases (flat `.tsx`/`.spec.tsx` reported by name and `.ts` not; flat `.ts` + `x/index.tsx` pass; no descent into subfolders) | yes |
| AC-3 | `theme.spec.ts` "state-block/index.tsx … (AC-6)" ×2; `date-picker/index.spec.tsx` "reads all five guarded files" + 5 per-file guards; all 558 web spec files pass. Moved specs differ only in import lines (checked line by line) | yes |
| AC-4 | typecheck + build resolve every `@/components/ui/<name>` import; the diff touches no file outside `components/ui` other than the guard and `theme.spec.ts`; the 25 `vi.mock('@/components/ui/error-toast')` lines are unchanged | yes |

## Findings

| # | Severity | Part | File:line | Finding | Fix |
|---|---|---|---|---|---|
| F1 | low | Test repairs | `apps/web/src/components/ui/date-picker/index.spec.tsx:8-9` | Its SHA-256 differs from `tests.md`. With the two import lines reverted (`./index` → `./date-picker`, `@/components/ui/field` → `./field`), the hash is exactly `f8010294…` again. So the only change is the planned import rewrite (plan #8, spec AC-3), which is technical and changes no expectation. But `implementation.md` says the file "moved … unchanged" and lists Test repairs "None". | Non-blocking, because the change is a planned Change, not a repair. A later implementation report may list such import edits under Changes. |
| F2 | info | Patterns §8 | `dropdown-menu/index.tsx:14`, `error-toast/index.tsx:70,77` | `pattern-check` flags these lines only because the files were renamed with edits. All three exist unchanged at 50121c0. `showErrorToast`/`dismissErrorToast` fall under the §8 exception. `useMenuState` is untouched pre-existing code. | None |
| F3 | info | Lint | `priority-field/index.tsx:37`, `edit-goal.spec.tsx:41`, `edit-project.spec.tsx:36` | All 3 warnings are pre-existing. The `priority-field` line moved with its file, and its content is identical at base. No warning is on a line the story added or changed. | None |
| F4 | info | Readability | `implementation.md` → Deviations | The count note says the spec's lists omit `page-state-block`. In fact the spec's "With spec (24)" list includes it. The totals are correct either way. | None |
| F5 | info | Correctness | `component-folders.spec.ts:38` | The real-root failure names files relative to `components/` (`ui/a.tsx`), while spec → Tests says "relative to `src/`". Plan F3 chose root-relative names with the root as prefix. Either way the file is named. | None, or the owner aligns the wording when promoting |

## Promote

- **P1** — `apps/web/docs/patterns/08-file-roles.md`. Replace "No `index.ts` inside subfolders."
  with "No `index.ts` inside subfolders, except a component folder (below)." Then add after
  that bullet:
  ```
  - Every component of `components/ui` has its own kebab-case folder named after it: the component
    in `index.tsx`, its spec in `index.spec.tsx`, and beside them, under their own names, the parts,
    hooks and helpers only it uses, with their tests. `index.tsx` is the component, not a public API;
    callers import `@/components/ui/<name>`. A non-component file shared by several components or
    imported from outside stays flat as `.ts` (`button-variants.ts`). `src/components/component-folders.spec.ts` fails on a flat `.tsx`; a later area adds its root to `GUARDED_ROOTS`. (US-00-27-web, D-04-35, D-04-37)
  ```
- **P2** — same topic, the two single-owner lines (D-04-37):
  - "A helper for `components/ui`, `components/layout` or `src/hooks` lives in `src/lib/utils/`"
    becomes "A helper for `components/layout` or `src/hooks`, or one shared by several
    `components/ui` components, lives in `src/lib/utils/`; one used by a single `components/ui`
    component lives in its folder".
  - "Hooks used only by `components/layout` or `components/ui` live in `src/hooks`" becomes "Hooks
    used only by `components/layout`, or by several `components/ui` components, live in
    `src/hooks`; a hook of one `components/ui` component lives in its folder".
  - In the same topic, the examples "`field.tsx`" and "`error-toast.tsx`" become `field/` and
    `error-toast/`.
- **P3** — stale paths: replace `components/ui/<name>.tsx` with `components/ui/<name>/` in
  `03-url-dialogs.md:9,12,27,29`, `07-bff-errors.md:30` (`error-toast`, `toaster`),
  `09-styles.md:36,39,51,52,62`, `09a-interactive-elements.md:13,58` and
  `10a-form-primitives.md:15,16`. In `10a-form-primitives.md:15`, `lib/utils/select-search.ts`
  becomes `components/ui/select/select-search.ts`.
- **P4** — `apps/web/docs/web-patterns.md` §8 row, "In one line": append "; each `components/ui`
  component in its own folder (`<name>/index.tsx`)".
- Module map: no row changes. `module-map.md:76` names `components/ui/guarded-link` without an
  extension, so it still resolves. `apps/web/README.md` also names no moved file.

## For the human

- **Before accepting:** nothing to do by hand. Both manual rows (AC-1, AC-4) have evidence in
  `implementation.md`, and the reviewer re-ran them (Checks).
- The owner edits `apps/web/AGENTS.md:48` or the tree line, for example: "`components/ui/` — one folder per
  reusable UI primitive (`<name>/index.tsx`); feature-specific components remain within their
  features" (story Notes).
- Owner choice (spec-review F2, plan F2): whether the import forms inside a folder also go into
  P1, i.e. `./<file>` within the folder, `./index` from a spec to its main, and
  `@/components/ui/<name>` to another component. Options are to add one line to P1 or to leave
  them to code review. Later areas (US-04-22-web, US-00-28…31-web) would follow either answer.
- To read the diff, use `git diff -M --stat 50121c0`. Only the import lines and the 3 test files
  carry content changes.
- The reviewer did not open the app in a browser. "Nothing visible changes" rests on 9735 unit
  tests, 319 integration tests, the typecheck and the build.
