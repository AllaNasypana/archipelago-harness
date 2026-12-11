---
artifact_type: implementation_report
story: US-00-32-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-11T18:10:00Z
produced_by: next-implementor
inputs:
  - { path: docs/stories/epic-00/US-00-32-web/story.md, version: 2 }
  - { path: docs/stories/epic-00/US-00-32-web/context.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-32-web/spec.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-32-web/plan.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-32-web/tests.md, version: 1 }
---

# US-00-32-web — Implementation

## Changes

All via `git mv` (renames), paths under `apps/web/src/`. Only import lines changed, plus four
comment rewraps (below). Plan rows 1 and 2 were written at TEST_FIRST and are untouched.

| Plan rows | Change                                                                                                                                                  | AC      |
| --------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- | ------- |
| 3-7       | `providers/`: `query-provider/`, `leave-guard-provider/` (+ `use-leave-guard-state`, `history-sentinel`, `leave-listeners` and specs); contexts flat      | 1, 3, 4 |
| 8-10      | `features/i18n/components/`: `i18n-provider/`, `locale-menu/`, `locale-toggle/`; `../` imports → `../../`, `./i18n-provider` → `../i18n-provider`        | 1, 3, 4 |
| 11-19     | `components/layout/`: 13 folders; parts, single-owner hooks (`use-*`) and helpers moved beside their owner; self-imports in specs `./<n>` → `./index`     | 1, 3, 4 |
| 20        | grep pass: no stale relative import, no `layout/logo-mark.tsx` literal left; `'use client'` kept                                                         | 3       |

Result: `components/layout` 13 folders, `features/i18n/components` 3, `providers` 2 folders + 2 `.ts`
contexts, no flat `.tsx`. Outside the moved set only `component-folders.spec.ts` and
`theme.spec.ts` (TEST_FIRST) differ (`git diff -M HEAD --name-status`).

## Deviations from the plan

None. Comment-only: four moved comment lines (105, 115, 101, 102 columns) rewrapped in
`logo-mark/index.tsx`, `leave-guard-provider/history-sentinel.ts`,
`leave-guard-provider/use-leave-guard-state.ts` (two), because `pattern-check --width` counts a
renamed file as added. Same words.

## Green run

| Command                                                      | Exit | Result                                             |
| ------------------------------------------------------------ | ---- | -------------------------------------------------- |
| `pnpm turbo run lint typecheck test --filter=@archipelago/web` | 0    | 560 files, 9814 tests passed, 0 failed             |
| `pnpm --filter @archipelago/web build`                       | 0    | built                                              |
| `node scripts/pattern-check.mjs --width`                     | 0    | 0 comment lines to rewrap                          |
| `pnpm exec prettier --check` on changed files                | 0    | clean                                              |

The two TEST_FIRST red tests (five cases, tests.md) are green.

## Test repairs

None. Moved specs changed import paths and relative `vi.mock` ids only (`locale-menu`,
`locale-toggle`: `../actions/…`, `../utils/pending-locale-focus` incl. `typeof import(…)` →
`../../…`; self-imports → `./index`); no expectation, case or count changed.

## Notes for review

- `pattern-check.mjs` still prints 18 §8 lines "a component file declares only its component"
  for `profile-menu`, `sidebar-nav` (`NavList`), `i18n-provider` (`I18nContext`), `locale-menu`,
  `locale-toggle` and similar. All are pre-existing declarations that the rename makes look
  added; the story moves files and changes no code (spec Out of scope, R9 keeps `I18nContext`).
- Lint prints 3 warnings, all in files this story does not touch (`ui/priority-field`,
  `goals/components/edit-goal.spec.tsx`, `projects/components/edit-project.spec.tsx`).
- Doc updates (patterns 05, 08, 09a, 13, AGENTS, README, module map) are Promote items for
  HUMAN_ACCEPTANCE, not done here.
