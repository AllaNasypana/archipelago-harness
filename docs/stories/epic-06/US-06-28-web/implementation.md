---
artifact_type: implementation_report
story: US-06-28-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-22T12:29:28Z
produced_by: next-implementor
inputs:
  - { path: docs/stories/epic-06/US-06-28-web/story.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-28-web/spec.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-28-web/plan.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-28-web/tests.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-15-web/spec.md, version: 2 }
---

# US-06-28-web — Implementation

## Changes

Paths under `apps/web/src/`.

| File | Change | AC |
| --- | --- | --- |
| `styles/components.css` | `.notice-line-icon` renamed to `.line-icon`, same body, comment covers both line types; `.warning-icon` removed | AC-2 |
| `features/contributions/components/contribution-form-view/day-total-warning.tsx` | icon `line-icon text-warning` | AC-1, AC-3 |
| `features/focus/components/plan-form/plan-notice-line.tsx` | `cn('line-icon', icon)`; `TONES` unchanged | AC-1, AC-3 |
| `features/focus/components/plan-form/plan-form-row.tsx` | hint icon `line-icon text-warning` | AC-1, AC-3 |
| `features/focus/components/week-tab-gate/plan-review-lines.tsx` | reason icons `line-icon text-warning` | AC-1, AC-3 |

## Deviations from the plan

None.

## Green run

| Command | Result |
| --- | --- |
| `pnpm turbo run lint typecheck test --filter=@archipelago/web` | exit 0; 741 test files, 13839 tests passed, 0 failed; lint 0 errors, 3 warnings, none in this story's files |
| `pnpm --filter @archipelago/web test:int` | exit 0; 22 files, 379 tests passed |
| `pnpm --filter @archipelago/web build` | exit 0 |
| `node scripts/pattern-check.mjs --gate` | exit 0; nothing found |

The five test files match the SHA-256 hashes in `tests.md`.

## Test repairs

None.

## Notes for review

- `apps/web/docs/patterns/09-styles.md` still names `.notice-line-icon` and `.warning-icon`; it is updated at `HUMAN_ACCEPTANCE` (spec → Promotion).
- No browser check was run and no manual row is deferred (spec → Tests, "The look").
