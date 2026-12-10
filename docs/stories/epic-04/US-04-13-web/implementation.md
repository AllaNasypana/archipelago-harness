---
artifact_type: implementation_report
story: US-04-13-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-10T21:45:00Z
produced_by: next-implementor
inputs:
  - { path: docs/stories/epic-04/US-04-13-web/story.md, version: 2 }
  - { path: docs/stories/epic-04/US-04-13-web/context.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-13-web/spec.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-13-web/plan.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-13-web/tests.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-07-api/spec.md, version: 2 }
---

# US-04-13-web — Implementation

Paths under `apps/web/src/`; `F/` = `features/contributions/`. Plan numbers in brackets.

## Changes

| File | Change | AC |
| --- | --- | --- |
| `F/utils/is-date-shape.ts`, `F/server.ts` [3, 4] | `YYYY-MM-DD` shape check, exported for the route | 1 |
| `F/constants.ts` [2] | `WEEK_OF_QUERY_KEY` outside `['contributions']` | 1 |
| `F/utils/week-of-query.ts`, `F/requests/get-week-of-date.ts` [5, 8] | week read as a value; every failure is `failed`, never redirects | 1 |
| `app/api/weeks/of/route.ts` [10] | `GET`: bad `date` → 400 with no NestJS call; else `getWeekOf`; no cookie, no `withSameOrigin` | 1 |
| `F/hooks/use-cross-week-line.ts`, `F/components/cross-week-line.tsx` [14, 20] | two week reads → sentence; always-mounted `role="status"` | 1, 6 |
| `F/utils/to-reloaded-row.ts` [6] | `gone` / `locked` / `fresh` / `unchanged`; no data → `unchanged` (D3) | 2–5 |
| `F/utils/to-update-contribution-outcome.ts` [7] | maps `stale_write`, `*_archived`, `contribution_not_found`, `week_finalized` by code | 2–5 |
| `hooks/use-stale-edit.ts` [11] | optional `{reread, onUnchanged}`; without it the path is as before | 2 |
| `F/hooks/use-url-contribution-filters.ts` [12] | URL filters → list key | 2, 4, 5 |
| `F/hooks/use-edit-contribution-reload.ts` [13] | current row, lock, stale re-read, `week_finalized` classification | 2–5 |
| `F/hooks/use-edit-contribution-form.ts` [15] | one form for the whole opening; new outcomes; guard off when locked; `isBusy` includes the re-read; focus effect | 1–6 |
| `F/hooks/use-edit-contribution-state.ts`, `components/edit-contribution{,-dialog,-form}.tsx` [16, 17] | `handleDeleted` (close, title focus, destructive toast) passed down as `onDeleted` | 4 |
| `F/components/contribution-form-view.tsx` [21] | `fieldset disabled` lock, notice order, locked Close-only actions | 1–3, 6 |
| `F/components/day-total-warning.tsx`, `styles/components.css` [18, 19] | shared `.notice-line` | 6 |
| `F/types.ts` [1] | new outcome kinds, `WeekOfOutcome`, `ReloadedRow`, optional form-state fields, reload option/result types | 1–6 |
| `features/i18n/messages/en.json`, `uk.json` [22] | six keys | 1–4 |
| `hooks/use-form-dialog-state.ts`, `providers/form-dialog-context.ts` | `forgetOpener()` (see Deviations) | 4 |

## Deviations from the plan

- **Focus on Date (#15):** `form.reset()` drops registered fields until the next render, so `setFocus('date')` inside `reset` did nothing. An effect on the replaced row calls `setFocus('date')`, or focuses Close when locked.
- **Stale banner (#21):** shown only when `isStale && !isRereading` (the test expects none while the re-read runs). In `useStaleEdit`'s custom path the flag clears inside the transition when `reread` finds nothing, so the stale banner never flashes before the save-failed one.
- **`forgetOpener` (#16):** `dialog.openerRef.current = null` fails the `react-hooks/immutability` lint rule. A `forgetOpener()` was added to the shared dialog state hook and `FormDialogValue`; no other caller changes.
- **Types (#13):** `EditContributionReloadOptions` / `EditContributionReload` moved to `types.ts` (pattern 08); the stub exported them from the hook.
- **Stale flag unchanged for locked and gone:** a locked row keeps `isStale` true; the locked banner takes precedence in the view.

## Green run

| Command | Result |
| --- | --- |
| `pnpm --filter @archipelago/web test` | exit 0; 539 files, 9384 passed, 0 failed |
| `pnpm --filter @archipelago/web lint` | exit 0; 3 warnings, none in a file this story changed |
| `pnpm --filter @archipelago/web typecheck` | exit 0 |
| `pnpm --filter @archipelago/web build` | exit 0; `/api/weeks/of` listed |
| `pnpm format:check` | exit 0 |
| `node scripts/pattern-check.mjs` | 0 lines to fix |

Edit Goal and Edit Project specs pass unchanged. Not run: `test:int` (no BFF change that needs a database).

## Test repairs

None.

## Notes for review

- Manual check M1 (keyboard + 320 px, `tests.md`) is not made: no real browser here. It stays `not met` for the human at acceptance.
- A1 (a row filtered out reads as deleted) and spec-review F1/F2 stand as approved; confirm at acceptance.
- The `fieldset className="contents"` wraps Date, Duration and Note in Add too; with `disabled` absent it changes no behavior and Add specs pass.
- The `docs/architecture/module-map.md` `contributions` row is updated at acceptance (spec Open points).
- Pre-existing lint warnings (`priority-field.tsx`, `edit-goal.spec.tsx`, `edit-project.spec.tsx`) are untouched.
