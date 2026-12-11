---
artifact_type: test_report
story: US-00-27-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-11T13:10:00Z
produced_by: test-writer
inputs:
  - { path: docs/stories/epic-00/US-00-27-web/story.md, version: 2 }
  - { path: docs/stories/epic-00/US-00-27-web/spec.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-27-web/plan.md, version: 1 }
---

# US-00-27-web — Tests

Paths under `apps/web/`.

## Tests

| AC | Test file | Test name | Level |
| --- | --- | --- | --- |
| AC-1, AC-2 | `src/components/component-folders.spec.ts` | components/ui has no flat .tsx file (AC-1, AC-2) | unit (new) |
| AC-2 | same | reports a flat component and a flat spec by name, not a flat .ts (AC-2) | unit (new) |
| AC-2 | same | reports nothing for flat .ts and files in subfolders (AC-2) | unit (new) |
| AC-2 | same | does not descend into subfolders (AC-2) | unit (new) |
| AC-3 | `src/styles/theme.spec.ts` | `components/ui/state-block/index.tsx` and `page-state-block/index.tsx` use .state-block and no size-7 (AC-6) | unit, update |
| AC-3 | `src/components/ui/date-picker.spec.tsx` | reads all five guarded files (US-00-27-web AC-3) | component, update |
| AC-3 | same | `<five paths>` reads no clock and imports no date-fns (x5) | component, update |
| AC-1 | manual | Reviewer: `git diff -M --name-status 50121c0` shows 34 `<n>/index.tsx`, 26 `index.spec.tsx`, 7 parts, 11 hook/helper files and 9 specs as `R` into the Move-table folders; the five flat `.ts` absent; `ls components/ui` = 34 folders + 5 `.ts`. Evidence: output in `implementation.md`. | manual, **not met** |
| AC-4 | manual | Evidence: `git diff -M --stat 50121c0 -- . ':!src/components/ui'` lists only `theme.spec.ts`, the guard, moved hook/helper old paths; `grep -rn "components/ui/" src` outside `components/ui` unchanged vs 50121c0. Evidence in `implementation.md`. | manual, **not met** |
| AC-4 | build | `pnpm --filter @archipelago/web typecheck` / `build` | existing command, not written here |

Moved specs (AC-3 "unchanged expectations") are existing tests, not written here.

## Stubs

None.

## Red run

`pnpm exec vitest run src/components/component-folders.spec.ts src/styles/theme.spec.ts src/components/ui/date-picker.spec.tsx` (in `apps/web`): exit 1, 9 failed, 139 passed.

- component-folders: "has no flat .tsx file" fails at `expect` (69 flat `ui/*.tsx` → `[]`).
- theme.spec: both `state-block`/`page-state-block` `index.tsx` cases fail, ENOENT on the not-yet-moved file.
- date-picker.spec: "reads all five guarded files" and the five per-file cases fail, ENOENT on `date-picker/*` (not yet moved).

Fixture cases (3) pass on entry: they test the guard's module-local helper, not the tree (Green on entry below). Lint of the three files: no warnings.

## Green on entry

- `reports a flat component and a flat spec…`, `reports nothing for flat .ts and files in subfolders`, `does not descend into subfolders`: the helper lives in the spec itself, so they exercise only fixture roots; the move cannot affect them. They prove the guard's rule (AC-2) and the real-root case is the red one.

## Test file hashes

| Test file | SHA-256 |
| --- | --- |
| `apps/web/src/components/component-folders.spec.ts` | b3b24aad2970d837f84646cf4ec52fafa13727267ada6f3abf961952c475db1f |
| `apps/web/src/styles/theme.spec.ts` | ccb8101a8605a1baf87e04d7376f66e461cb4c942716293d4ba8fbae72a587d6 |
| `apps/web/src/components/ui/date-picker.spec.tsx` | f80102947f8390db557a227b1dbac5034e31ec283afff35e54dc9a49b9d20640 |

Note: `date-picker.spec.tsx` is hashed at its current location; IMPLEMENTATION moves it to `date-picker/index.spec.tsx` (plan #5) and its content must otherwise stay.
