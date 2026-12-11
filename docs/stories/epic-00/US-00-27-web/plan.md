---
artifact_type: implementation_plan
story: US-00-27-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-11T12:50:00Z
produced_by: implementation-planner
inputs:
  - { path: docs/stories/epic-00/US-00-27-web/story.md, version: 2 }
  - { path: docs/stories/epic-00/US-00-27-web/context.md, version: 2 }
  - { path: docs/stories/epic-00/US-00-27-web/spec.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-27-web/spec-review.md, version: 1 }
---

# US-00-27-web — Plan

All paths are under `apps/web/src/`. Move table, import rules and counts: `spec.md` → Design →
Move table / Import rules; this plan does not repeat them.

## Approach

One mechanical move done with `git mv` (renames stay renames), then an import rewrite inside the
moved files, then the two literal-path test edits. The only new code is the repository guard
`components/component-folders.spec.ts`, written first (TEST_FIRST) so it fails on the real
`components/ui` today and passes after the move. Callers outside `components/ui` are not touched:
`@/components/ui/<name>` resolves to `<name>/index.tsx` through `moduleResolution: "bundler"` and
Vitest `tsconfigPaths` (spec → Route). Simplest way: no new abstraction, no index re-export, no
config change.

## Changes

Ordered as the implementor works. "Move" = `git mv`, then only import lines change.

| # | File (create / modify) | What and why | AC |
| --- | --- | --- | --- |
| 1 | `components/component-folders.spec.ts` (create) | Repository test (role: test, next to the tree it guards, as `features/server-entries.spec.ts`). `// @vitest-environment node`. Module-local `flatComponentFiles(root: string): string[]` (not exported): `readdirSync(root, { withFileTypes: true })`, no descent, entries that are files ending `.tsx`, returned as names relative to `root` (F3). A `GUARDED_ROOTS` constant `['ui']`, relative to `components/`, so US-04-22…US-00-31 append theirs. Real-root case per guarded root; two `mkdtempSync` fixture cases (spec → Tests and literal paths); temp roots removed in `afterEach`. | AC-2 |
| 2 | `styles/theme.spec.ts` (modify, line ~236) | The two literal paths become `components/ui/state-block/index.tsx` and `components/ui/page-state-block/index.tsx`; assertions unchanged. Edited by TEST_FIRST (expectation row, see matrix `update`). | AC-3 |
| 3 | `components/ui/date-picker.spec.tsx` (modify, guard block ~lines 607–620) then moved by #7 | `FILES` becomes five location-independent paths `components/ui/date-picker/{index.tsx,date-picker-calendar.tsx,date-picker-caption.tsx,use-date-picker.ts,calendar-date.ts}` read with `resolve(process.cwd(), 'src', path)` (the base `theme.spec.ts` `read` uses, line 202), so the later move of the spec needs no further edit. Drop the `existsSync` filter; add one test asserting `sources` has `FILES.length` entries (a missing file throws and fails). Same two assertions per file. | AC-3 |
| 4 | Move `components/ui/<n>.tsx` → `<n>/index.tsx` for the 32 single-file components and `date-picker`, `select` | Per spec → Move table (34 mains). Created folders are kebab-case, named after the file. | AC-1 |
| 5 | Move specs `components/ui/<n>.spec.tsx` → `<n>/index.spec.tsx` (26: the 24 listed + `date-picker`, `select`); `date-picker-caption.spec.tsx` → `date-picker/` and `select-search.spec.tsx` → `select/` keep their names | Spec follows its main (pattern 08 "Tests sit next to the file they test"; ADR-001 Decision 1). | AC-1 |
| 6 | Move parts: `date-picker-{calendar,caption,day,month-caption,weekdays}.tsx` → `date-picker/`; `select-{no-matches,search-field}.tsx` → `select/` | Names kept (C3). | AC-1 |
| 7 | Move single-owner hooks/helpers and their specs from `hooks/` and `lib/utils/` into the owner folder, exactly as spec → Move table (11 source files, 9 specs) | `use-date-picker`, `calendar-date` → `date-picker/`; `use-select`, `select-search` (`.spec.tsx`/`.spec.ts` both) → `select/`; the six hooks → their component folder; `priority-badge-class` → `priority-badge/`. `date-picker-trigger.ts`, `select-trigger.ts`, `use-form-dialog*.ts`, `use-error-toast.ts` stay (out of scope). | AC-1, 4 |
| 8 | Rewrite imports in every moved file (`.tsx`, `.ts`, specs) per spec → Import rules | Same folder `./<file>`; own main from a spec `./index`; other component or flat `.ts` `@/components/ui/<name>`; moved hook → staying hook `@/hooks/<name>` (`use-leave-guard`, `use-form-dialog-value`); `use-date-picker` → `./calendar-date`; `./use-*` and `@/hooks/use-*` / `@/lib/utils/*` of moved files → `./<file>`. Also mocks inside moved specs that name a moved sibling by `@/…` path become `./<file>`. | AC-3, 4 |
| 9 | `hooks/use-toast-lifetime.spec.tsx` (moved by #7) import of `@/components/ui/toast-pause-context` | Keeps `@/components/ui/toast-pause-context` (flat file, path unchanged) and `./use-toast-lifetime` (same folder). Listed so nobody "fixes" it. | AC-4 |
| 10 | `components/ui/date-picker/use-date-picker.spec.tsx` comment (moved from `hooks/`, line 6) | The comment path becomes `components/ui/date-picker/index.spec.tsx`. Comment only. | AC-3 |
| 11 | `button-variants.ts`, `field-surface.ts`, `popover-surface.ts`, `field-label-id.ts`, `toast-pause-context.ts` (no move) | Stay flat, paths unchanged (D-04-37). Only a file here that imports a moved part would change; none does (checked: they import `clsx`/React only). Verify with grep after the move. | AC-1, 4 |

Frozen by the plan: no change to `components/layout`, `features/**`, `app/**`, `src/test/**`,
`eslint.config.mjs`, `vitest.config`, `tsconfig.json`, any `AGENTS.md` or doc (C4).

## Impact

- **Callers outside `components/ui`:** unchanged text, including 25 `vi.mock('@/components/ui/error-toast')`.
  Check: after the move, `git diff -M --name-status` lists no file outside `components/ui`, the
  moved hooks/helpers' old paths, `theme.spec.ts` and the new guard (AC-4).
- **Existing tests whose expectation changes:** only the two literal-path rows below (`update`);
  every other spec moves or changes imports only, so TEST_FIRST records no hash for them. A spec
  that needs only setup (self-import `./index`) is not an expectation change.
- **Directory scanners** (`theme.spec` `sourceFiles`, `intl-scan`, `server-only`, `session-gating`)
  recurse or are rooted elsewhere: unchanged (spec → Tests and literal paths).
- **`features/server-entries.spec.ts`** resolves `/index.tsx`; the moved `components/ui` folders
  are reached through it only by `@/components/ui/<name>`: still resolved.
- **Stale references:** docs naming `components/ui/<file>.tsx` stay stale until HUMAN_ACCEPTANCE
  (spec → Open points → Promote); the implementor lists them in `implementation.md`, edits none.
- **F1 (spec review):** nothing automated proves a spec-less main, or a moved hook, sits in the
  folder the Move table names. AC-1 gets a manual check row (matrix) instead of an invented test.
- **F2:** the import forms are used only in this story; promoted only with the owner's explicit
  yes. The plan carries no promotion.
- **F3:** the guard reports names relative to the scanned root (`a.tsx`, `a.spec.tsx`), the same for
  real and fixture roots; the real-root failure message prefixes the root for the reader.
- **Risk of a silent miss:** a `vi.mock('./x')` or `vi.mock('@/hooks/use-x')` inside a moved spec
  would point at a path that no longer exists and mock nothing; the implementor greps moved specs
  for `vi.mock(` and `vi.importActual(` and rewrites those paths too (typecheck does not see them).

## Patterns

| § | Topic | How the plan follows it (Changes #) |
| --- | --- | --- |
| 08 | File roles | Superseded here, not broken, for component folders (D-04-35: index file is the component) and single-owner hooks/helpers (D-04-37): #4–#8. Tests next to the file they test: #5, #7. The guard is a repository test beside the tree it guards: #1. |
| 09 | Styles | No class set added or changed; `button-variants.ts`, `popover-surface.ts` stay flat and keep their path: #11. |
| 10a | Form primitives | `field-surface.ts`, `field-label-id.ts` stay flat, path unchanged: #11. |
| 12 | Tests | Vitest, `*.spec.ts(x)` next to the code, node environment pragma for the fs test, fixtures on a temp root as `server-entries.spec.ts`: #1. Behaviour of every moved spec untouched: #5, #8. |
| AGENTS.md | §5 / §6 minimal change | No helper shared with `server-entries.spec.ts` (second use does not exist yet; its scanner differs): #1. No weakening: the DatePicker guard gets stricter: #3. |

Pattern check done: `grep` for `existsSync` filters in other source guards found none to
copy; `process.cwd()` + `'src'` is the existing literal-path base (`theme.spec.ts:202`).

## Migration

None (no Prisma, no `bff` change).

## Decisions

- **Move tool:** `git mv` per file, scripted in the implementor's shell from the Move table; chosen
  over copy-and-delete so Git keeps rename detection (story Notes size exception). Not a repository
  script: used once.
- **Rewrite imports with sed over the moved files, then review by `pnpm typecheck`:** typecheck
  catches every broken static import; `vi.mock` string paths are the exception (Impact).
- **Guard shape:** flat `.tsx` fails, `.ts` and folders pass (C1). The optional "every subfolder
  has `index.tsx`" check is not added (spec → Open points; not decided by the owner).
- **Fixture dirs:** `mkdtempSync(join(tmpdir(), 'component-folders-'))`, as the model spec does.
- No Next.js API, file convention or config flag is used (spec → Route cites
  `02-project-structure.md`); no library, no ADR needed.

## AC → test matrix

| AC | Test level | Test file | Cases (incl. boundaries) |
| --- | --- | --- | --- |
| AC-2 | unit | `src/components/component-folders.spec.ts` (new) | real `ui` root has no flat `.tsx`; fixture `a.tsx`, `a.spec.tsx`, `shared.ts` → exactly `a.tsx`, `a.spec.tsx`; fixture `shared.ts`, `x/index.tsx`, `x/index.spec.tsx` → none; a nested `.tsx` in a subfolder is not reported (no descent) |
| AC-3 | unit | `update` `src/styles/theme.spec.ts` | case "uses .state-block and no size-7 on the icon (AC-6)": paths `components/ui/state-block/index.tsx`, `components/ui/page-state-block/index.tsx`; assertions unchanged (red until #4) |
| AC-3 | component | `update` `src/components/ui/date-picker.spec.tsx` (moved to `date-picker/index.spec.tsx`) | "source guards": five new paths, same two assertions each; new case "reads all five files" (`sources.length === FILES.length`); red before #4–#7 because reading a missing file throws |
| AC-3 | all | every moved spec (`components/ui/**/*.spec.ts(x)`, 28 + 9 hook/helper specs) | unchanged expectations; pass after #8 (`pnpm --filter @archipelago/web test`). Not written by TEST_FIRST: they are existing tests; their path/import edits are #5, #7, #8 |
| AC-1 | manual | none (F1; no test decided, no invented one) | Reviewer step, evidence `git diff -M --name-status 50121c0` pasted in `implementation.md`: the 34 `<n>/index.tsx`, 26 `index.spec.tsx`, 7 parts, 11 hook/helper files and 9 specs are `R` entries into the folders of the Move table; the five flat `.ts` are absent from the diff; `ls components/ui` shows 34 folders + 5 `.ts` |
| AC-1 | unit | `src/components/component-folders.spec.ts` | the real-root case above proves no flat `.tsx` remains |
| AC-4 | manual | none | Evidence `git diff -M --stat 50121c0 -- . ':!src/components/ui'` shows only `theme.spec.ts`, the guard and the moved hook/helper old paths; `grep -rn "components/ui/" src --include=*.ts --include=*.tsx` outside `components/ui` lists the same specifiers as at 50121c0 |
| AC-4 | build | `pnpm --filter @archipelago/web typecheck` and `build` | every import of a main component or flat `.ts` still resolves |

TEST_FIRST writes #1, #2, #3 (at the current location of `date-picker.spec.tsx`) and records
`tests.md` rows, including the two manual rows (`not met` until IMPLEMENTATION).

## Checks

Beyond baseline (`pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm build` for
`@archipelago/web`; `pnpm format:check`):

- `pnpm --filter @archipelago/web prisma:generate` before typecheck/test/build (AGENTS.md §6).
- `pnpm --filter @archipelago/web test -- component-folders theme date-picker` (the three edited
  specs).
- `git diff -M --name-status 50121c0` read against the Move table (AC-1, AC-4); no non-`R` entry
  except the new guard, plus content edits in `theme.spec.ts`.
- `grep -rn "vi.mock(\|importActual(" src/components/ui` — every path resolves to an existing file.
- `pnpm exec prettier --write` only on changed/new files; lint warnings for them read, not only the exit code.
