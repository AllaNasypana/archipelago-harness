---
artifact_type: implementation_report
story: US-05-18-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-14T21:40:00Z
produced_by: next-implementor
inputs:
  - { path: docs/stories/epic-05/US-05-18-web/story.md, version: 2 }
  - { path: docs/stories/epic-05/US-05-18-web/spec.md, version: 4 }
  - { path: docs/stories/epic-05/US-05-18-web/plan.md, version: 1 }
  - { path: docs/stories/epic-05/US-05-18-web/tests.md, version: 1 }
---

# US-05-18-web — Implementation

`F/` = `apps/web/src/features/contributions/`, `C/` = `F/components/`.

## Changes

| File | Change | AC |
| --- | --- | --- |
| `F/types.ts` | `LatestContribution` dropped; outcome and section state use `ContributionListItem`; `DeleteRowSource` added | AC-3, 4, 6 |
| `F/utils/to-latest-contributions.ts` | returns whole rows, drops only the cursor | AC-6 |
| `F/requests/get-latest-contributions.ts` | `isEntry` checks all eight fields and nested `goal`/`project` | AC-6 |
| `F/utils/to-reloaded-latest-row.ts` | stub filled: missing data/row `unchanged`, not editable `locked`, other version `fresh` | AC-4 |
| `F/utils/latest-contributions-query.ts` | stub filled: `latestContributionsQueryKey`, used by the options | AC-4 |
| `F/hooks/use-delete-contribution-state.ts` | `latest?: DeleteRowSource`; `handleStale` reads the latest key when given | AC-3, 4 |
| `C/delete-contribution/index.tsx` | `latest?` prop passed to the hook | AC-3, 4 |
| `styles/components.css` | `.data-table-figures` | AC-1 |
| `components/ui/lock-badge/index.tsx` | `canWrap` variant | AC-2 |
| `C/contribution-delete-action/index.tsx` | body moved here; old file deleted | AC-1 |
| `C/contribution-list/contribution-table.tsx` | imports moved action; narrow line is `.data-table-figures sm:hidden` | AC-1 |
| `C/contribution-restriction-badge/index.tsx` | stub filled: the one badge, no action | AC-2 |
| `C/contribution-list/contribution-row-restriction.tsx` | uses the badge component; Restore kept for archived kinds | AC-2 |
| `C/goal-contributions/goal-contribution-table.tsx` | Actions column, Duration hidden below `sm` with its figures line, `canWrap` badge | AC-1, 2 |
| `C/goal-contributions/goal-contributions-gate.tsx` | `DeleteContribution latest={{ goalId: id, to: today ?? '' }}` around the view | AC-3, 4 |

## Deviations from the plan

- `ContributionRowRestriction` decides Restore with `restriction.endsWith('archived')`, not a
  per-kind branch. Same output (`goal-archived`, `project-archived`, `both-archived`).
- `latestContributionsQueryKey` takes `DeleteRowSource` (the plan's inline shape).

## Green run

- `pnpm turbo run lint typecheck test --filter=@archipelago/web`: exit 0; 605 files passed
  (10981 tests). Lint: 0 errors, 3 warnings, all in files this story did not touch.
- `pnpm format:check`: clean. `node scripts/pattern-check.mjs --gate`: 0 lines to fix.
- `pnpm --filter @archipelago/web build`: success.
- `grep contribution-list/contribution-delete-action apps/web/src`: nothing.

## Test repairs

| File | What changed | Why technical |
| --- | --- | --- |
| `C/goal-contributions/goal-contribution-table.spec.tsx` | `NAME` constants `1 h` → `30 min`, `1 год` → `30 хв` | The fixture `entry(1)` is 30 min; the spec fixes the name as the row's duration, date, Goal, so the literal mistyped the fixture's value. Assertion unchanged |
| `C/goal-contributions/goal-contributions-delete.spec.tsx` | Cancel busy check `toBeDisabled()` → `toHaveAttribute('aria-disabled', 'true')` | Cancel uses `keepFocus`, which sets `aria-disabled`, not `disabled` (as `delete-contribution/index.spec.tsx` accepts). Still asserts Cancel is inert while busy |

Both files' hashes in `tests.md` are stale after these repairs.

## Notes for review

- The `latest` route needed no change: it already returned whole rows; only trimming and the
  browser parser widened (AC-6).
- The AC-5 hook case from the plan was not added by TEST_FIRST (see `tests.md` → Green on entry);
  the component case in `goal-contributions-delete-refused.spec.tsx` covers it and is green.
- Deferred manual checks (AC-1, AC-2 at 320/360/640 px) not made.
- Promote items at HUMAN_ACCEPTANCE: spec → Open points.
