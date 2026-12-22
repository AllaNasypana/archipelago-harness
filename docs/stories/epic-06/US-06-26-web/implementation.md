---
artifact_type: implementation_report
story: US-06-26-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-20T22:06:02Z
produced_by: next-implementor
inputs:
  - { path: docs/stories/epic-06/US-06-26-web/story.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-26-web/spec.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-26-web/plan.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-26-web/tests.md, version: 1 }
---

# US-06-26-web — Implementation

## Changes

Paths under `apps/web/src/`.

| File | Change | AC |
| ---- | ------ | -- |
| `features/focus/constants.ts` | `MAX_PLAN_GOALS` 5 -> 100, doc per spec (BR-019, D46) | AC-1, AC-2, AC-3 |
| `features/focus/utils/parse-expected-attention-query.ts` | doc comment "1 to 100" | AC-3 |
| `app/api/focus/expected-attention/route.ts` | doc comment "1 to 100 Goals" | AC-3 |
| `features/i18n/messages/en.json`, `uk.json` | C1 values of `focus.plan.form.addGoalHint`, `form.maxGoals`, `form.status.noGoals`, `empty.text`; keys and placeholders unchanged | AC-4 |

`use-plan-form.ts`, `plan-form/index.tsx`, `plan-status-line.tsx` unchanged: they read the constant (spec -> Components). No stubs existed (tests.md).

## Deviations from the plan

None.

## Green run

| Command | Result |
| ------- | ------ |
| `pnpm turbo run lint typecheck test --filter=@archipelago/web` | exit 0; 740 files, 13822 tests passed, 0 failed |
| `pnpm --filter @archipelago/web test:int` | exit 0; 22 files, 379 passed |
| `node scripts/pattern-check.mjs --gate` | 0 lines to fix |
| `pnpm exec prettier --check` on changed files | clean |

Deferred manual check (320 px, keyboard): left to US-06-16-ops (tests.md).

## Test repairs

| File | What changed | Why technical |
| ---- | ------------ | ------------- |
| `features/focus/components/plan-form/index.spec.tsx` (3 lines: limits "sixth Goal" en/uk, confirm six, edit six) | `expect(queryByRole('combobox', { hidden: true })).not.toBeNull()` -> `expect(queryAllByRole('combobox', { hidden: true })).not.toHaveLength(0)` | The Select renders a trigger button and a hidden native select, both role combobox; `queryByRole` throws on multiple matches, so the assertion was never reached. Same expectation: a Select is offered after five rows. |

## Notes for review

- No §8 or §9 exception needed.
- Module map `focus` row ("at most 5" -> "at most 100") stays the Promote item at HUMAN_ACCEPTANCE (plan -> Impact).
