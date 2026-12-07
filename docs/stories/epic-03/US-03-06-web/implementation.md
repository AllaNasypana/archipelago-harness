---
artifact_type: implementation_report
story: US-03-06-web
layer: web
version: 2
status: APPROVED
updated_at: 2026-12-03T19:39:04Z
produced_by: next-implementor
inputs:
  - { path: docs/stories/epic-03/US-03-06-web/story.md, version: 2 }
  - { path: docs/stories/epic-03/US-03-06-web/context.md, version: 2 }
  - { path: docs/stories/epic-03/US-03-06-web/spec.md, version: 1 }
  - { path: docs/stories/epic-03/US-03-06-web/plan.md, version: 1 }
  - { path: docs/stories/epic-03/US-03-06-web/tests.md, version: 1 }
  - { path: docs/stories/epic-03/US-03-06-api/spec.md, version: 1 }
feedback:
  - { at: 2026-12-03T19:38:11Z, from: REVIEW, key: implementation_issues }
---

# US-03-06-web — Implementation

Paths under `apps/web/src/`; `F/` = `features/goals/`. All plan rows done; every `tests.md` stub replaced.

## Feedback addressed

| Finding | Change |
| --- | --- |
| F1 (pattern 09) | `F/components/edit-goal.tsx`: form wrapper `card form-card`; `F/components/edit-goal-fallback.tsx`: `cn('card form-card', 'flex flex-col gap-6')`, as `create-goal-fallback.tsx`. Edit Project files untouched. |
| F2-F6 (non-blocking) | Not changed: F2 is the human's M1; F3-F6 are optional and outside the blocking fix. |

## Changes

| Files | Change | AC |
| --- | --- | --- |
| `lib/api/get-goal.ts`, `list-goals.ts` | `Goal.version` (integer ≥ 1 checked), carried | 3 |
| `lib/api/update-goal.ts`, `app/api/goals/[id]/route.ts` | api call (expected codes incl. `goal_archived`; name taken → `fieldErrors.name`) and `PATCH` route, `200 { id }` | 2-4 |
| `app/[locale]/(protected)/goals/[id]/edit/page.tsx` | non-async page, metadata, `Suspense` + gate | 6 |
| `F/schemas/update-goal-schema.ts`, `edit-goal-return-schema.ts` | form and request schemas (`version` 1–max); `from=list` only | 2 |
| `F/utils/` `edit-goal-return-target`, `edit-goal-href`, `parse-update-goal-body`, `to-update-goal-outcome`; `server.ts` | return target, row href, body parser, outcome by `code` | 1-4 |
| `F/utils/goal-view-state.ts` | `isGoalEditable` | 1, 4 |
| `F/utils/goal-resolver.ts`, `use-create-goal-form.ts` | `goalResolver(schema, readDeadline)` replaces `createGoalResolver` | 2 |
| `F/requests/patch-update-goal.ts` | never rejects; 401 by `redirectIfEnded` | 2-4 |
| `hooks/use-stale-edit.ts`, `edit-project.tsx` | moved from `features/projects/hooks/use-edit-project.ts`; old hook and spec deleted | 3 |
| `F/hooks/use-edit-goal-form.ts` | twin of `useEditProjectForm` (D-02-25 sentinel, Deadline `badInput`, warning toast by cause, no invalidation) | 2-5 |
| `F/components/goal-fields.tsx`, `create-goal-form.tsx` | `project` prop `select` / `text`; registration order kept | 1 |
| `F/components/` `goal-project-text`, `edit-goal-form`, `edit-goal`, `edit-goal-fallback`, `edit-goal-gate`, `goal-edit-link` | new; gate redirects `!isGoalEditable` to Details (replace) | 1-6 |
| `F/components/goal-details.tsx`, `goal-table.tsx`, `goal-list-gate.tsx` | Edit action; `filters` prop; ghost icon Edit per editable row | 1 |
| `features/i18n/messages/en.json`, `uk.json` | `goals.edit.*`, `goals.details.edit`, `goals.list.edit` | 2, 4, 6 |

## Deviations from the plan

- `goalResolver` is generic over `Input`/`Output` (not the `schema: unknown` of the stub); the Deadline error is added with one `as FieldErrors<Input>` cast, because the compiler cannot see that both schemas have `deadline`.

## Green run

| Command | Result |
| --- | --- |
| `pnpm --filter @archipelago/web test` | exit 0, 364 files, 6064 passed, 0 failed (red 6069: the 5 fewer are the deleted `use-edit-project.spec.tsx`); rerun after F1: same |
| `pnpm --filter @archipelago/web test:int` | exit 0, 13 files, 275 passed (incl. `goals/[id]/route.int-spec.ts`) |
| `pnpm --filter @archipelago/web typecheck` | exit 0 (rerun after F1) |
| `pnpm --filter @archipelago/web lint` | exit 0, 0 errors, 3 warnings (`priority-field.tsx`, unused `_goal` / `_project` in two specs); rerun after F1: same |
| `pnpm --filter @archipelago/web build` | exit 0 in round 1, `/api/goals/[id]` and the edit route listed; not rerun for the class-only F1 fix |
| `pnpm format:check` | exit 0 (rerun after F1) |

## Test repairs

| File | Change | Why technical |
| --- | --- | --- |
| `F/components/goal-banner.spec.tsx`, `goal-details-gate.spec.tsx`, `goal-progress.spec.tsx`, `F/utils/require-goal.spec.ts`, `require-goals.spec.ts`, `require-no-goals-yet.spec.ts` | `version: 1` added to the `Goal` fixtures | `Goal.version` is required now; plan "Impact" and `tests.md` "Left for IMPLEMENTATION" name them; no assertion touched |

No expectation, count or case was changed, skipped or removed; `use-edit-project.spec.tsx` moved (plan row 14).

## Notes for review

- Manual check M1 (partly typed Deadline, Enter keys, 320 px): not made, no real browser available; stays `not met` and is a **Before accepting** item for the human.
- No api, OpenAPI, ADR, generated client or shared-vector change. No session value or token reaches the browser: the route forwards five known keys and answers `{ id }` or a BFF error.
- No new Next.js API: the plan's doc paths are followed through the Edit Project twins.
