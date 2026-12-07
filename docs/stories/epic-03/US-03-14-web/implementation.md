---
artifact_type: implementation_report
story: US-03-14-web
layer: web
version: 2
status: APPROVED
updated_at: 2026-12-05T22:15:00Z
produced_by: next-implementor
inputs:
  - { path: docs/stories/epic-03/US-03-14-web/story.md, version: 2 }
  - { path: docs/stories/epic-03/US-03-14-web/context.md, version: 2 }
  - { path: docs/stories/epic-03/US-03-14-web/spec.md, version: 1 }
  - { path: docs/stories/epic-03/US-03-14-web/plan.md, version: 1 }
  - { path: docs/stories/epic-03/US-03-14-web/tests.md, version: 2 }
---

# US-03-14-web — Implementation

## Changes

| File (`apps/web/src/features/goals/`) | Change                                                                                                                                                                  | AC            |
| ------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------- |
| `hooks/use-create-goal-form.ts`       | Returns `lockedProject` (Project of `initialProjectId`, undefined once refused); `useEffect` focuses `projectId` after the unlock render                                | AC-1, 2, 4    |
| `components/goal-fields.tsx`          | Required `showProgress` prop drives Progress; dead `initialId` removed (select `defaultValue=""`)                                                                       | AC-1          |
| `components/edit-goal-form.tsx`       | `showProgress={false}`                                                                                                                                                  | AC-1 (no regress) |
| `components/create-goal-form.tsx`     | Text kind while `lockedProject`, else select; `showProgress`                                                                                                            | AC-1, 2, 3, 4 |

## Deviations from the plan

None.

## Green run

- `pnpm --filter @archipelago/web lint`: exit 0 (3 pre-existing warnings).
- `typecheck`: exit 0.
- `test`: exit 0, 388 files, 6659 passed, 0 failed (incl. the rewritten `page.spec.tsx`, tests.md TG-1).
- `prettier --check` on the 4 changed files: clean. `grep initialId apps/web/src`: empty.

## Test repairs

None.

## Notes for review

- Focus after unlock is not unit-tested in the hook alone (tests.md); the form component test covers it.
- Manual check (plan Checks) stays `not met`.
