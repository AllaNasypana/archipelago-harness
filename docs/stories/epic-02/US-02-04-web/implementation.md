---
artifact_type: implementation_report
story: US-02-04-web
layer: web
version: 3
status: APPROVED
updated_at: 2026-11-27T19:25:00Z
produced_by: next-implementor
inputs:
  - { path: docs/stories/epic-02/US-02-04-web/story.md, version: 3 }
  - { path: docs/stories/epic-02/US-02-04-web/context.md, version: 1 }
  - { path: docs/stories/epic-02/US-02-04-web/spec.md, version: 4 }
  - { path: docs/stories/epic-02/US-02-04-web/plan.md, version: 2 }
  - { path: docs/stories/epic-02/US-02-04-web/tests.md, version: 2 }
  - { path: docs/stories/epic-02/US-02-04-api/spec.md, version: 1 }
---

# US-02-04-web — Implementation

Paths under `apps/web/src/`; `F/` = `features/projects/`. This round is the plan v2 / spec v4 delta (return target); the v2-spec build in the working tree is unchanged except where listed. Both stubs of `tests.md` are replaced.

## Changes

| File | Change | AC |
| --- | --- | --- |
| `F/schemas/edit-return-schema.ts` | stub → `from: z.enum(['list'])`, `status: z.enum(PROJECT_STATUS_FILTERS)`, each `.optional().catch(undefined)` | 3 |
| `F/utils/edit-return-target.ts` | stub → `from=list` → `projectListHref(locale, 'all' \| 'active')`, else Details; no query value becomes a path | 3 |
| `F/components/edit-project-gate.tsx` | takes `searchParams`; passes `returnTo` to `EditProject` | 1, 3 |
| `F/components/edit-project.tsx` | prop `returnTo`; back link `returnTo.href`, label "Projects" when `toList` else Project name; passes `returnHref` | 1, 3 |
| `F/components/edit-project-form.tsx` | prop `returnHref`; Cancel `href` = `returnHref` | 3 |
| `F/hooks/use-edit-project-form.ts` | arg `returnHref`; `updated` → toast, `replace(returnHref)`; `archived` → `replace` Details (`leaveFor(href, …)`) | 3, 5 |
| `F/components/project-list-gate.tsx`, `project-table.tsx` | table gets `status`; Active-row Edit `href` + `?from=list` (+ `&status=all` for All) | 1, 3 |
| `app/[locale]/(protected)/projects/[id]/edit/page.tsx` | passes unawaited `searchParams` to the gate (still not async) | 1, 3 |

Verified without change (plan "Exists" rows, 1-4, 6, 9-16, 21, 23-24, 26-28): hide-reset `useLayoutEffect` cleanups, `useEditProject` `isRefreshing` / flag clear, `Banner` tone, i18n keys, BFF route and adapter, `route.int-spec.ts`.

## Deviations from the plan

- Plan 18: the Edit icon link was already not `hidden` below `sm`; no change.
- Plan 22 lists gate props `{ locale, id, searchParams }`; implemented as `{ params, searchParams }` (plan 25, `tests.md` note).

## Green run

| Command | Exit | Result |
| --- | --- | --- |
| `pnpm --filter @archipelago/web lint` | 0 | 0 errors, 2 warnings (existing: `edit-project.spec.tsx` unused `_project`, `priority-field.tsx` aria) |
| `pnpm --filter @archipelago/web typecheck` | 0 | clean |
| `pnpm --filter @archipelago/web test` | 0 | 237 files, 3588 passed, 0 failed |
| `pnpm --filter @archipelago/web test:int` | 0 | 12 files, 257 passed (includes AC-7 `route.int-spec.ts` against NestJS at `API_BASE_URL`) |
| `pnpm format:check` | 0 | all files formatted |

## Test repairs

None.

## Notes for review

- Manual checks M0-M5 of `tests.md` not made (no browser): they stay `not met` for HUMAN_ACCEPTANCE, M0 first (restart `pnpm dev`, rename a Project).
- `edit-project.spec.tsx` `_project` lint warning is in a test file; left as is.
- `prettier` could not address `page.tsx` by path (bracketed directories); formatted by hand, `format:check` passes.
- `test:int` ran with NestJS up; it leaves two users' Projects per run in the dev `app` database (`tests.md` Green on entry).
