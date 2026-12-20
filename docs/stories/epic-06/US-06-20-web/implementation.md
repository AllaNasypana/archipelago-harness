---
artifact_type: implementation_report
story: US-06-20-web
layer: web
version: 3
status: APPROVED
updated_at: 2026-12-20T11:52:19Z
produced_by: next-implementor
inputs:
  - { path: docs/stories/epic-06/US-06-20-web/story.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-20-web/spec.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-20-web/plan.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-20-web/tests.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-20-api/spec.md, version: 4 }
feedback:
  - { at: 2026-12-20T11:46:27Z, from: TEST_FIRST, key: rerun }
  - { at: 2026-12-20T11:51:09Z, from: REVIEW, key: implementation_issues }
---

# US-06-20-web — Implementation

Result: **PASS**. tests.md v2 rewrote the index.spec test that expected the old web-derived line; all story tests and package checks are green.

## Changes

Paths under `apps/web/src/`.

| File | Change | AC |
| - | - | - |
| `lib/api/get-weekly-plan.ts` | `toReasons` (stub removed); `toGoal` requires boolean `causesNeedsReview`; `toPlan` requires reasons | AC-6 |
| `lib/api/list-weekly-plan-versions.ts` | `toItem` maps reasons through `toReasons` | AC-5, AC-6 |
| `features/i18n/messages/en.json`, `uk.json` | `reviewReasons.{unallocated,inactiveGoals}`, `rowNeedsReview`; `inactiveHint` removed | AC-1, 2, 4 |
| `week-tab-gate/plan-goal-cell.tsx` | `needsReviewLabel`: `TriangleAlert` (`text-warning-text`, aria-hidden) + `sr-only` label after the state badge | AC-1, 3 |
| `week-tab-gate/plan-review-lines.tsx` (new) | one `.hint-line` per reason, only when `inactive_goals` is present | AC-1, 2 |
| `week-tab-gate/plan-table.tsx` | `isSnapshot` removed; Not allocated from `unallocated > 0`; causing row `bg-warning-soft hover:bg-warning-soft`; renders `PlanReviewLines` | AC-1…5 |
| `week-tab-gate/weekly-plan-view.tsx` | web-derived hint and imports removed | AC-4 |
| `week-tab-gate/history-body.tsx`, `plan-version-badges.tsx` | `isSnapshot` dropped; doc comment | AC-5 |
| `styles/theme.css`, `styles/theme.spec.ts` | comments only; `--warning-text` comment moved above the declaration (≤100) | — |

## Deviations from the plan

None.

## Green run

| Command | Result |
| - | - |
| `pnpm turbo run lint typecheck test --filter=@archipelago/web` | exit 0; 5/5 tasks; 12926 passed, 0 failed (after the F1 fix) |
| `pnpm --filter @archipelago/web test:int` | exit 0, 379 passed |
| `node scripts/pattern-check.mjs --gate` | nothing found |
| `grep inactiveHint` / `isSnapshot` in src | none |


## Test repairs

| File | What changed | Why technical |
| - | - | - |
| `app/api/focus/plans/[week]/route.spec.ts` | api body `nestPlan` gains `causesNeedsReview: false` on its Goal and `needsReviewReasons: ['unallocated']` | setup: the strict reader (AC-6) refuses a body without them; no expectation changed. Not listed in tests.md |

## Feedback addressed

| Finding | Change |
| - | - |
| REVIEW F1 (`theme.css:44`, 114 chars) | The `--warning-text` comment now sits on its own line above the declaration (88 chars); value unchanged. Prettier: unchanged. |
| REVIEW F2 (non-blocking) | None: covered by §9 hint-line icon rule, as the review states. |

## Notes for review

- Pattern-check mechanical findings: none (`--gate`; it does not scan CSS). `theme.css` lines 23 and 34 are over 100 but untouched by this story. Promotions (§9 warning-token line, row-highlight
  pattern, module map wording) are left for HUMAN_ACCEPTANCE per spec Open points.
