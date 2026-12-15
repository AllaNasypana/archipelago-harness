---
artifact_type: implementation_plan
story: US-05-17-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-14T20:20:00Z
produced_by: implementation-planner
inputs:
  - { path: docs/stories/epic-05/US-05-17-web/story.md, version: 2 }
  - { path: docs/stories/epic-05/US-05-17-web/context.md, version: 2 }
  - { path: docs/stories/epic-05/US-05-17-web/spec.md, version: 1 }
  - { path: docs/stories/epic-05/US-05-17-web/spec-review.md, version: 1 }
  - { path: docs/stories/epic-05/US-05-14-api/spec.md, version: 2 }
---

# US-05-17-web — Plan

## Approach

The row restriction stays in two pure utils (`isEditableContribution`, `contributionRestriction`),
which gain `goal.completed`; the row component, `toReloadedRow` and both row actions follow with no
other change. `goal_completed` is a new outcome of Edit and Delete that reaches their existing
locked states. The reason is carried as a `LockReason` (`'goal_completed' | 'other'`): Edit's
`isLocked` boolean becomes derived from a `lockReason` state in `useEditContributionReload`; Delete
keeps `notice === 'locked'` and gains a `lockReason` state next to it. Components only pick the
Banner text from the reason. `GoalStatusBadge` moves to `components/ui` (spec Components row; F1:
its prop is typed `'active' | 'completed'`, so it no longer imports a server adapter's type). No
new route, class, query key or BFF handler.

## Changes

Paths under `apps/web/src/`; `F/` = `features/contributions/`.

| #   | File                                                                                   | What and why                                                                                                                                                                                                                                           | AC         |
| --- | -------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------- |
| 1   | `components/ui/goal-status-badge/index.tsx` + spec (move)                              | Moved from `features/goals/components/goal-status-badge/` (old pair deleted); prop `status: 'active' \| 'completed'` instead of `Goal['status']` (F1)                                                                                                  | AC-1       |
| 2   | `features/goals/components/goal-table/index.tsx`, `goal-details-gate/goal-details.tsx` | import the badge from `@/components/ui/goal-status-badge`                                                                                                                                                                                              | AC-1       |
| 3   | `lib/api/list-contributions.ts`                                                        | `goal` gains `completed: boolean`; `toRow` guard `typeof goal.completed !== 'boolean'` → `unexpected`; copies it                                                                                                                                       | AC-6       |
| 4   | `lib/api/update-contribution.ts`, `delete-contribution.ts`                             | `expected` gains `[409, 'goal_completed']`; the BFF route is unchanged                                                                                                                                                                                 | AC-2, 3, 6 |
| 5   | `F/types.ts`                                                                           | `ContributionRestriction` + `'goal-completed'`; `LockReason = 'goal_completed' \| 'other'`; both outcomes + `{ kind: 'goal_completed' }`; `ContributionFormState.lockReason?`; `EditContributionReload.lockReason: LockReason \| null`, `lock(reason)` | AC-1 to 5  |
| 6   | `F/utils/is-editable-contribution.ts`                                                  | input `goal: { archived; completed }`; false when `goal.completed`                                                                                                                                                                                     | AC-1, 5    |
| 7   | `F/utils/contribution-restriction.ts`                                                  | same input; after the `goal.archived` branch return `'goal-completed'` (D-05-25 order)                                                                                                                                                                 | AC-1, 4    |
| 8   | `F/utils/lock-reason-of.ts` (create)                                                   | `lockReasonOf(row): LockReason` — `'goal_completed'` iff `contributionRestriction(row) === 'goal-completed'`, else `'other'`                                                                                                                           | AC-5       |
| 9   | `F/utils/to-update-contribution-outcome.ts`, `to-delete-contribution-outcome.ts`       | `CODE_OUTCOMES` + `goal_completed` → `{ kind: 'goal_completed' }`                                                                                                                                                                                      | AC-2, 3    |
| 10  | `F/hooks/use-edit-contribution-reload.ts`                                              | `lockReason` state replaces `isLocked` (`isLocked` derived); re-read lock and `handleWeekFinalized` lock use `lockReasonOf(row)` (`classify` result's row); `lock(reason)`                                                                             | AC-2, 5    |
| 11  | `F/hooks/use-edit-contribution-form.ts`                                                | `goal_completed` → `reload.lock('goal_completed')`; `not_editable` → `lock('other')`; returns `lockReason`                                                                                                                                             | AC-2       |
| 12  | `F/hooks/use-delete-contribution-state.ts`                                             | `lockReason` state beside `notice`; `goal_completed` → `'goal_completed'` + `setNotice('locked')`; `not_deletable` → `'other'`; `handleStale` lock → `lockReasonOf(row)`; `open` resets; returned. Focus effect unchanged                              | AC-3, 5    |
| 13  | `F/components/contribution-form-view/index.tsx`                                        | locked Banner description: `edit.locked.completedText` for `goal_completed`, else `edit.locked.text`                                                                                                                                                   | AC-2       |
| 14  | `F/components/delete-contribution/delete-contribution-dialog.tsx`                      | same for `delete.locked.completedText` / `delete.locked.text`                                                                                                                                                                                          | AC-3       |
| 15  | `F/components/contribution-list/contribution-row-restriction.tsx`                      | `goal-completed` → `<GoalStatusBadge status="completed" />` in the same `.data-table-tags` span, no Restore (early return); archived logic unchanged                                                                                                   | AC-1, 4    |
| 16  | `features/i18n/messages/en.json`, `uk.json`                                            | `contributions.edit.locked.completedText`, `contributions.delete.locked.completedText` (spec → Strings)                                                                                                                                                | AC-2, 3    |

Unchanged (spec): `contribution-table.tsx`, both row actions, `to-reloaded-row.ts`, the BFF route,
`GOAL_REFUSAL_CODES`.

## Impact

- `isEditableContribution` / `contributionRestriction` read `goal.completed`, which `ContributionRow`
  (and so `EditableContribution`) supplies after #3. Goal Details' `to-latest-contributions.ts`
  calls neither: untouched (US-05-18-web wires it). `features/goals` keeps its badge via #2.
- Fixtures gain `goal.completed: false` (technical, no expectation change): every builder of a list
  row or NestJS list item, among them `src/test/restore-contribution-harness.tsx`,
  `src/test/edit-contribution-harness.tsx` and the row builders of the matrix specs; `typecheck`
  finds the rest.
- Must not change: Create's `goal_completed` field error; the other lock texts; Close / Cancel
  focus; no toast for a lock; Restore of an archived row.

## Patterns

| §   | Topic        | How the plan follows it (Changes #)                                                                                                    |
| --- | ------------ | -------------------------------------------------------------------------------------------------------------------------------------- |
| 01  | Compiler     | No `useMemo` / `useCallback` / `memo`; `lockReasonOf` is a plain function: #8, #10 to #12                                              |
| 07  | BFF errors   | Mapped by `code`, listed in `expected`, no `fieldErrors`, no toast for a lock: #4, #9                                                  |
| 08  | File roles   | types in `types.ts` (#5), logic in utils (#6 to #9), state in hooks (#10 to #12), components only render (#13 to #15), badge `ui` (#1) |
| 09  | Styles       | No new class set: the existing `badge badge-info` in `.data-table-tags`; second use gets its home in `components/ui`: #1, #15          |
| 09a | Interactive  | No new control; fewer row buttons; focus paths unchanged: #10, #12                                                                     |
| 10  | Localization | Two keys in `en` and `uk` via `useI18n`; the badge reuses `goals.details.statusCompleted`: #1, #16                                     |
| 12  | Tests        | Vitest + Testing Library by role and name; shared harnesses; matrix below                                                              |

## Migration

None.

## Decisions

- **Lock reason shape (spec Open point).** Edit: one `lockReason: LockReason | null` state; `isLocked`
  stays derived, so the form view, the guard and the focus effect keep reading it. Delete: a
  separate `lockReason` beside `DeleteNotice`; a widened notice would touch every `=== 'locked'`.
- **Badge home.** `components/ui` (§8, second feature; `features/goals/index.ts` pulls
  `server-only`); typed `'active' | 'completed'` (F1).
- **F2.** The restore hook's `!isConnected` → `focusPageTitle()` covers the re-read Completed row;
  the rewritten restore spec asserts it.
- No library, Next.js API or config added (spec → Route); no ADR needed.

## AC → test matrix

`F/` = `features/contributions/`, `U` = `F/utils/`, `C` = `F/components/`.

| AC   | Level             | Test file                                                            | Cases                                                                                                                             |
| ---- | ----------------- | -------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| AC-1 | unit, update      | `U/is-editable-contribution.spec.ts`                                 | "Completed Goal row" → `false`; `completed: false` → `true`; archived / finalized stay `false`                                    |
| AC-1 | unit              | `U/contribution-restriction.spec.ts`                                 | Completed only → `goal-completed`; not completed → `null`                                                                         |
| AC-1 | component         | `C/contribution-list/contribution-row-restriction.spec.tsx`          | badge "Completed" / "Виконана", no button                                                                                         |
| AC-1 | component         | `C/contribution-list/contribution-table.spec.tsx`                    | Completed row: badge, no Edit, no Delete; `completed: false`: Edit and Delete, no badge                                           |
| AC-1 | component, update | `C/contribution-list/contribution-delete-action.spec.tsx`            | "shows for a Completed Goal row" → renders nothing                                                                                |
| AC-1 | component (moved) | `components/ui/goal-status-badge/index.spec.tsx`                     | existing cases at the new path                                                                                                    |
| AC-2 | unit              | `U/to-update-contribution-outcome.spec.ts`                           | `goal_completed` → `goal_completed`; `goal_archived` stays `not_editable`                                                         |
| AC-2 | unit              | `F/requests/patch-update-contribution.spec.ts`                       | BFF `409 goal_completed` → outcome                                                                                                |
| AC-2 | component         | `C/contribution-edit-gate/edit-contribution-states.spec.tsx`         | one alert, Completed text en / uk, fields disabled, Close focused, no toast, values kept; other refusals `locked.text`            |
| AC-2 | unit              | `features/i18n/messages/contribution-edit-strings.spec.ts`           | `completedText` en + uk                                                                                                           |
| AC-3 | unit              | `U/to-delete-contribution-outcome.spec.ts`                           | `goal_completed` → `goal_completed`; others stay `not_deletable`                                                                  |
| AC-3 | unit              | `F/requests/delete-remove-contribution.spec.ts`                      | BFF `409 goal_completed` → outcome                                                                                                |
| AC-3 | component         | `C/delete-contribution/delete-contribution-states.spec.tsx`          | one alert, Completed text en / uk, Delete gone, Cancel focused, no toast, list re-read, row stays; others `locked.text`           |
| AC-3 | unit              | `features/i18n/messages/contribution-delete-strings.spec.ts`         | `completedText` en + uk                                                                                                           |
| AC-4 | unit              | `U/contribution-restriction.spec.ts`                                 | Completed + finalized / goal archived / project archived / both → the stronger kind                                               |
| AC-4 | component         | `C/contribution-list/contribution-row-restriction.spec.tsx`          | one badge per combination; archived keeps Restore; finalized no button                                                            |
| AC-4 | component, update | `C/restore-contribution/index.spec.tsx`                              | "keeps a Completed Goal row restorable and editable again" → re-read row Completed, no Edit / Delete / button, title focused (F2) |
| AC-5 | unit              | `U/lock-reason-of.spec.ts` (new)                                     | Completed only → `goal_completed`; + finalized / archived → `other`; open row → `other`                                           |
| AC-5 | unit              | `U/to-reloaded-row.spec.ts`                                          | Completed row → `locked`                                                                                                          |
| AC-5 | hook              | `F/hooks/use-edit-contribution-reload.spec.tsx`                      | stale re-read and `handleWeekFinalized` on a Completed-only row → `goal_completed`; other locked row → `other`                    |
| AC-5 | component         | `C/delete-contribution/delete-contribution-states.spec.tsx`          | `stale_write` re-read finds Completed-only row → Completed text; finalized → `locked.text`                                        |
| AC-6 | unit              | `lib/api/update-contribution.spec.ts`, `delete-contribution.spec.ts` | NestJS `409 goal_completed` → `{ code }` only                                                                                     |
| AC-6 | unit              | `lib/api/list-contributions.spec.ts`                                 | exact `goal` `{ id, name, archived, completed }`; missing / non-boolean `completed` → page `unexpected`                           |
| AC-6 | route handler     | `app/api/contributions/[id]/route.spec.ts`                           | `PATCH`, `DELETE`: `409 { code: 'goal_completed' }`, no cookie write, session kept                                                |

No deferred row: every AC has an automated test. `uk` copy (A1) and the waived mockups (C2) are
confirmed at HUMAN_ACCEPTANCE.

## Checks

- `pnpm --filter @archipelago/web prisma:generate`; `pnpm turbo run lint typecheck test --filter=@archipelago/web`;
  `pnpm --filter @archipelago/web build`; `node scripts/pattern-check.mjs --gate`.
- `grep -rn "features/goals/components/goal-status-badge" apps/web/src` returns nothing.
