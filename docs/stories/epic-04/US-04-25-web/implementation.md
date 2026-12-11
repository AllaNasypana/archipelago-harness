---
artifact_type: implementation_report
story: US-04-25-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-11T17:50:00Z
produced_by: next-implementor
inputs:
  - { path: docs/stories/epic-04/US-04-25-web/story.md, version: 2 }
  - { path: docs/stories/epic-04/US-04-25-web/spec.md, version: 3 }
  - { path: docs/stories/epic-04/US-04-25-web/plan.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-25-web/tests.md, version: 1 }
---

# US-04-25-web — Implementation

Paths under `apps/web/src/features/contributions/`.

## Changes

| File                                                        | Change                                                                                                             | AC               |
| ----------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------ | ---------------- |
| `utils/goal-contributions-href.ts`                          | `(locale, goalId, projectId \| null, today)` builds the link with `contributionListHref`; `null` drops `projectId` | AC-1, AC-5       |
| `hooks/use-goal-contributions.ts`                           | new `projectId` argument, used only for `href`; reads stay `{ goalId, to }`                                        | AC-1, AC-5, AC-6 |
| `components/goal-contributions/goal-contributions-view.tsx` | required prop `projectId`, passed to the hook                                                                      | AC-1, AC-5       |
| `components/goal-contributions/goal-contributions-gate.tsx` | `projectId={goal?.project.id ?? null}` (archived Project too)                                                      | AC-1, AC-4, AC-5 |

AC-2, AC-3, AC-4 (filter bar side) rest on the delivered list; their tests were green on entry (`tests.md`).

## Deviations from the plan

None.

## Green run

| Command                                                        | Result                                         |
| -------------------------------------------------------------- | ---------------------------------------------- |
| `pnpm turbo run lint typecheck test --filter=@archipelago/web` | exit 0; 560 files, 9810 tests passed, 0 failed |
| `pnpm format:check`                                            | passed                                         |
| `node scripts/pattern-check.mjs` / `--width`                   | nothing found; 0 lines to fix                  |

Lint: no warning in the changed files.

## Test repairs

None.

## Notes for review

- No new string, class, file or dependency; no §8/§9 exception needed.
- Manual check: none planned (spec Tests); AC-3 refresh/Back rests on the URL being the only state.
