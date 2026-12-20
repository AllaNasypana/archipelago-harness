---
artifact_type: implementation_report
story: US-06-09-web
layer: web
version: 7
status: APPROVED
updated_at: 2026-12-20T01:13:09Z
produced_by: next-implementor
inputs:
  - { path: docs/stories/epic-06/US-06-09-web/story.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-09-web/spec.md, version: 6 }
  - { path: docs/stories/epic-06/US-06-09-web/plan.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-09-web/tests.md, version: 6 }
  - { path: docs/stories/epic-06/US-06-09-api/spec.md, version: 2 }
verdict: PASS
feedback:
  - { at: 2026-12-20T01:06:54Z, from: IMPLEMENTATION, key: test_gap }
  - { at: 2026-12-20T01:11:47Z, from: REVIEW, key: implementation_issues }
---

# US-06-09-web — Implementation (re-entry from REVIEW v3)

Plan v2 rows 2-12 built. This round moves two types and two helpers out of the hook file (F4);
behavior is unchanged and all tests pass. Verdict `PASS`.

## Feedback addressed

| Finding | Change |
| --- | --- |
| F4 (blocking, §8) | `Guard` and `Swap` moved to `features/focus/types.ts`; `guardWith` and `isHeldBlock` moved, unchanged, to `features/focus/utils/create-guard.ts` and imported by the hook. `pattern-check 732b43a` and `--gate`: nothing found |
| F3, F5 (low) | not changed: optional, outside the blocking finding |

## Changes

| File | Change | AC |
| --- | --- | --- |
| `utils/carried-equal.ts` | `carriedEqual`: weekStart, version, Goal order, id, name, project name, value, `planGoalState` | 2 |
| `utils/reread-carry.ts` | `rereadCarry` (Re-read table, `swap`); `isSameCarry` (value compare of two outcomes) | 2, 7 |
| `hooks/use-lost-focus.ts` | `useLostFocus`: last focused element removed and focus on body | 2, 7 |
| `types.ts` | `RereadState` (block + latest); `Guard`, `Swap` | 2, 5, 7 |
| `utils/create-guard.ts` | `guardWith` (same object when unchanged), `isHeldBlock` (hold of the page re-read) | 2, 5 |
| `hooks/use-plan-form.ts` | `onDirtyChange`: effect reports the guard flag, mount cleanup reports `false` | 5 |
| `hooks/use-weekly-plan-create.ts` | `useWeeklyPlanCreate(carry)`: block + latest, guard `{isDirty,isSaving}`, re-read applied in render, hold end, swap focus, pending `startEmpty`, Activity restore from latest | 1-5, 7 |
| `components/week-tab-gate/weekly-plan-create.tsx` | prop `carry`; `failed` = heading + `WeekLoadError`; banner from `baseline`; offer from `latest` | 1-4, 7 |
| `components/week-tab-gate/index.tsx` | renders the block when eligible Goals are read; Load error only for a failed eligible read | 7 |

## Deviations from the plan

- `isSameCarry` (not in the plan) decides "a new read": the gate hands a fresh object on each
  server render, so identity would re-apply every render. Equal reads are no news.
- A `null` carry while the block is Empty is applied at once (also after Cancel), as a test
  states; it is state-derived, not only an arrival.

## Runtime loop reported by the human ("Maximum update depth", setDirty)

Found and fixed. Cause: `setDirty`/`setSaving` always returned a new guard object and the
`onDirtyChange` effect depends on the callback, so an unstable callback re-ran the effect, set
state, and re-rendered without end. Fix: `guardWith` returns the same object when nothing
changes (a repeated report bails out), and the carry comparison is by value. The existing specs
that pass a fresh `{ carried: null }` per render ("Too many re-renders" before the fix) and the
dirty tests of `weekly-plan-create.spec.tsx` cover it; I did not add a test (not my stage).

## Green run

- `pnpm turbo run lint typecheck test --filter=@archipelago/web`: exit 0, 674 files, 12582 tests passed, 0 failed;
  lint 0 errors (3 warnings in files this story does not touch).
- `prettier --write` on the 3 changed files: unchanged. `node scripts/pattern-check.mjs 732b43a` and `--gate`: nothing found.

## Test repairs

None.

## Notes for review

- Deferred manual checks (NFR-005, NFR-006) left.
- Empty → Load error swap moves the focus to the page title only when the focused element left.
