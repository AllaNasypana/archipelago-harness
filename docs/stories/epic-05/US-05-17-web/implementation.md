---
artifact_type: implementation_report
story: US-05-17-web
layer: web
version: 2
status: APPROVED
updated_at: 2026-12-14T20:19:05Z
produced_by: next-implementor
inputs:
  - { path: docs/stories/epic-05/US-05-17-web/story.md, version: 2 }
  - { path: docs/stories/epic-05/US-05-17-web/spec.md, version: 1 }
  - { path: docs/stories/epic-05/US-05-17-web/plan.md, version: 1 }
  - { path: docs/stories/epic-05/US-05-17-web/tests.md, version: 1 }
  - { path: docs/stories/epic-05/US-05-14-api/spec.md, version: 2 }
feedback:
  - { at: 2026-12-14T20:17:31Z, from: REVIEW, key: implementation_issues }
---

# US-05-17-web — Implementation

Paths under `apps/web/src/`; `F/` = `features/contributions/`.

## Changes

| File | Change | AC |
| --- | --- | --- |
| `components/ui/goal-status-badge/index.tsx` | stub replaced by the moved badge, `status: 'active' \| 'completed'`; old `features/goals/.../goal-status-badge` pair deleted | 1 |
| `features/goals/components/goal-table/index.tsx`, `goal-details-gate/goal-details.tsx` | import the badge from `@/components/ui/goal-status-badge`, in the `@/components/ui` group | 1 |
| `lib/api/list-contributions.ts` | `goal.completed` typed, guarded (non-boolean → `unexpected`), copied | 6 |
| `lib/api/update-contribution.ts`, `delete-contribution.ts` | `expected` + `[409, 'goal_completed']` | 2, 3, 6 |
| `F/types.ts` | `'goal-completed'`, `LockReason`, both outcomes + `goal_completed`, `lockReason` on form state and reload; `ReloadedRow` `locked.row` is a `ContributionListItem` | 1–5 |
| `F/utils/is-editable-contribution.ts`, `contribution-restriction.ts` | `goal.completed`; `'goal-completed'` after `goal-archived` | 1, 4 |
| `F/utils/lock-reason-of.ts` | stub replaced | 5 |
| `F/utils/to-update-…`, `to-delete-contribution-outcome.ts` | `goal_completed` → `{ kind: 'goal_completed' }` | 2, 3 |
| `F/hooks/use-edit-contribution-reload.ts` | `lockReason` state, `isLocked` derived, re-read and week-finalized locks use `lockReasonOf` | 2, 5 |
| `F/hooks/use-edit-contribution-form.ts` | `goal_completed` → `lock('goal_completed')`, `not_editable` → `lock('other')`; returns `lockReason` | 2 |
| `F/hooks/use-delete-contribution-state.ts` | `lockReason` beside `notice`; set on `goal_completed`, `not_deletable`, stale re-read; reset on open | 3, 5 |
| `F/components/contribution-form-view/index.tsx`, `delete-contribution/delete-contribution-dialog.tsx` | Banner text `completedText` for `goal_completed` | 2, 3 |
| `F/components/contribution-list/contribution-row-restriction.tsx` | one `.data-table-tags` span: Finalized, Completed (`GoalStatusBadge`) or `LockBadge` + Restore (archived only) | 1, 4 |
| `features/i18n/messages/en.json`, `uk.json` | two `completedText` keys | 2, 3 |

## Deviations from the plan

- `ReloadedRow` `locked.row` widened from `EditableContribution` to `ContributionListItem`
  (always the case at runtime): `lockReasonOf` needs `weekFinalized`, which `EditableContribution`
  omits. A widening only; `toReloadedRow` is unchanged.

## Green run

After the round-2 edits:

- `pnpm turbo run lint typecheck test --filter=@archipelago/web`: exit 0, 5/5 tasks; 601 files, 10881 tests
  passed, 0 failed. Lint: 0 errors; 3 warnings in files this story does not touch.
- `node scripts/pattern-check.mjs --gate`: 0 lines to fix. Prettier check on changed files: clean.
- `grep` for the old badge path in `apps/web/src`: nothing. `pnpm build` not run (REVIEW's).

## Test repairs

| File | Change | Why technical |
| --- | --- | --- |
| `F/components/delete-contribution/delete-contribution-dialog.spec.tsx` | `stateOf` gains `lockReason: 'other'` | mock shape: the hook state now returns `lockReason`; no expectation changed |

## Notes for review

- Deferred manual checks: none in `tests.md`.
- `uk` copy (A1) and waived mockups (C2) are for HUMAN_ACCEPTANCE.
- Delete `lockReason` is reset on `open`; a retry after a lock cannot occur (confirm is gone).

## Feedback addressed

| Finding | Change |
| --- | --- |
| F1 | `F/types.ts`: `LockReason` and its JSDoc moved above the `DeleteNotice` comment; each comment sits on its own type |
| F2 | `contribution-row-restriction.tsx`: one `<span className="data-table-tags mt-1.5">` picks Finalized / `GoalStatusBadge` / `LockBadge` + `ContributionRestoreAction`; the early return is gone; JSDoc says Restore shows for an archived row only. Same DOM as before |
| F3 | `goal-table/index.tsx`, `goal-details.tsx`: the `@/components/ui/goal-status-badge` import moved into the `@/components/ui` group |
| F4 (note) | Not changed: optional; the joint branch keeps the shared `setNotice('locked')` in one place |
