---
artifact_type: test_report
story: US-04-22-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-11T13:27:00Z
produced_by: test-writer
inputs:
  - { path: docs/stories/epic-04/US-04-22-web/story.md, version: 2 }
  - { path: docs/stories/epic-04/US-04-22-web/spec.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-22-web/plan.md, version: 1 }
---

# US-04-22-web — Tests

Paths under `apps/web/`. Only #2 and #8 of the plan are test work (plan → Impact).

## Tests

| AC   | Test file                                  | Test name                                                                     | Level  |
| ---- | ------------------------------------------ | ----------------------------------------------------------------------------- | ------ |
| AC-1 | `src/components/component-folders.spec.ts` | `src/features/contributions/components has no flat .tsx file (AC-1, AC-2)`    | update |
| AC-2 | `src/components/component-folders.spec.ts` | same `it.each` over both roots; `src/components/ui` stays green               | update |
| AC-2 | `src/components/component-folders.spec.ts` | `names a flat file by its path relative to src (AC-2)` (fixture)              | update |
| AC-2 | `src/components/component-folders.spec.ts` | three existing fixture cases, unchanged                                       | update |
| AC-4 | `src/lib/utils/is-date-shape.spec.ts`      | 3 accepts, 10 rejects (moved from `features/contributions/utils/`, unchanged) | unit   |

AC-3, AC-4 callers and the AC-1 layout checks (`ls`, `git diff -M --stat`, `grep`) are the plan's
existing specs and commands: no new test.

Not written: "a missing root throws" (spec) holds by `readdirSync` on a missing path; a test of it
would pass on entry and test Node, not the story.

## Stubs

- `src/lib/utils/is-date-shape.ts`: `isDateShape(value: unknown): value is string`, throws
  `not implemented`. IMPLEMENTATION replaces it by `git mv` of
  `features/contributions/utils/is-date-shape.ts` (plan #1).
- The old `features/contributions/utils/is-date-shape.spec.ts` was moved (plain `mv`, no Git write)
  to `lib/utils/`; the old helper file is still there until IMPLEMENTATION moves it.

## Red run

`pnpm exec vitest run src/components/component-folders.spec.ts src/lib/utils/is-date-shape.spec.ts`
(in `apps/web`), exit 1, 14 failed, 5 passed.

- `src/features/contributions/components has no flat .tsx file`: `expected [ …(94) ] to equal []`
  (49 components + 45 specs flat).
- `isDateShape` 3 accepts and 10 rejects: fail at the stub call, `Error: not implemented`.
- Pass on entry by design: `src/components/ui` root, the path-relative fixture case, the three
  unchanged fixture cases (the guard logic exists; only the real contributions root is red).

Lint of the three files: clean.

## Green on entry

None (not a re-entry).

## Test file hashes

| Test file                                  | SHA-256                                                          |
| ------------------------------------------ | ---------------------------------------------------------------- |
| `src/components/component-folders.spec.ts` | 1933e1a94a31bfcc15c3ee99e8a923621a7cf4c4df8961251ac69e82b3412ba0 |
| `src/lib/utils/is-date-shape.spec.ts`      | bd62b8f64b6e856acb408c0265719e735fe78acc6bb2c242a5be0eedb12ca202 |
