---
artifact_type: implementation_report
story: US-05-19-web
layer: web
version: 2
status: APPROVED
updated_at: 2026-12-14T22:19:48Z
produced_by: next-implementor
inputs:
  - { path: docs/stories/epic-05/US-05-19-web/story.md, version: 2 }
  - { path: docs/stories/epic-05/US-05-19-web/spec.md, version: 2 }
  - { path: docs/stories/epic-05/US-05-19-web/plan.md, version: 1 }
  - { path: docs/stories/epic-05/US-05-19-web/tests.md, version: 1 }
  - { path: docs/stories/epic-05/US-05-14-api/spec.md, version: 2 }
feedback:
  - { at: 2026-12-14T22:18:26Z, from: REVIEW, key: implementation_issues }
---

# US-05-19-web — Implementation

Paths under `apps/web/src/features/contributions/` (`F/`); plan Changes 1-14 done in order.

## Changes

| File                                                                                         | Change                                                                                                     | AC      |
| -------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------- | ------- |
| `F/types.ts`                                                                                 | `ReloadedRow` adds `left`; `EditSection` kept from TEST_FIRST                                              | 4-6     |
| `F/utils/to-reloaded-latest-row.ts`                                                          | items read without the row → `left`; failed or missing read stays `unchanged`; doc rewritten               | 5, 6    |
| `F/hooks/use-delete-contribution-state.ts`                                                   | `handleStale`: `left` like `unchanged` → failed banner (C2 kept)                                           | 7       |
| `F/hooks/use-edit-contribution-reload.ts`                                                    | `section?`: `classify` reads the section's latest key; `left` → `onLeft()`, resolves `true`; `reread` doc | 4-6     |
| `F/hooks/use-edit-contribution-form.ts`                                                      | fourth parameter `section?`, handed to the reload                                                          | 4-6     |
| `F/hooks/use-edit-contribution-state.ts`                                                     | `handleLeft`: forget opener, close, page-title focus, destructive stale-title toast (stub removed)         | 6       |
| `F/components/contribution-edit-action/index.tsx`                                            | moved from `contribution-list/` (old file gone), unchanged                                                 | 1       |
| `F/components/edit-contribution/{index,edit-contribution-dialog,edit-contribution-form}.tsx` | moved from `contribution-edit-gate/` (old three gone); `latest?` builds `section`, passed down             | 1, 3, 6 |
| `F/components/contribution-edit-gate/index.tsx`, `contribution-list/contribution-table.tsx`  | import paths only                                                                                          | 7       |
| `F/components/goal-contributions/goal-contributions-gate.tsx`                                | one `const latest`; `EditContribution` (with it) wraps `DeleteContribution` (with it) and the view         | 1, 3    |
| `F/components/goal-contributions/goal-contribution-table.tsx`                                | `ContributionEditAction` before Delete; comment names Edit                                                 | 1       |

## Deviations from the plan

None. The three moves were done with `mv`; `git` sees them as delete + add.

## Green run

After the last edit of this round:

- `pnpm turbo run lint typecheck test --filter=@archipelago/web`: 5 tasks successful; `test`:
  608 files, 11052 tests passed, 0 failed.
- `lint`: 0 errors; the same 3 warnings in files this story does not touch (`aria-invalid` on a
  radio, unused `_goal` / `_project`).
- `node scripts/pattern-check.mjs --gate`: exit 0, 0 lines to fix.
- `pnpm exec prettier --write` on the two files changed this round: unchanged.
- Not run: `pnpm build` (REVIEW ran it on v1; this round changes no import or route).

## Test repairs

None. No test file was edited.

## Notes for review

- Deferred manual check (320 px, real keyboard ring) left as in `tests.md`.
- Promote at HUMAN_ACCEPTANCE: review → Promote P1, P2.
- Pattern self-check: no `useMemo`/`useCallback` (`latest` is a plain value in a Server
  Component, §01), no new class or string key, no type outside `types.ts`; `EditContribution`
  imported only through its folder `index.tsx`.

## Feedback addressed

- **F1** (blocking): `goal-contributions-gate.tsx` declares the section's row source once
  (`const latest`) and passes `latest={latest}` to `EditContribution` and `DeleteContribution`.
  No behavior or test change; `goal-contributions-gate.spec.tsx` green.
- **F2** (non-blocking): applied — the `reread` doc in `use-edit-contribution-reload.ts` now reads
  "`true` when the re-read settled the conflict (new state, gone or left); else `false`."
