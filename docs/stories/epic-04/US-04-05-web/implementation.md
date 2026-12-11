---
artifact_type: implementation_report
story: US-04-05-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-09T21:32:25Z
produced_by: next-implementor
inputs:
  - { path: docs/stories/epic-04/US-04-05-web/story.md, version: 2 }
  - { path: docs/stories/epic-04/US-04-05-web/spec.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-05-web/plan.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-05-web/tests.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-05-api/spec.md, version: 1 }
---

# US-04-05-web — Implementation

Paths under `apps/web/src/`.

## Changes

| File                                                                                                                                                  | Change                                                                                                  | AC   |
| ----------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------- | ---- |
| `features/i18n/messages/{en,uk}.json`                                                                                                                 | `common.duration.*`, `contributions.list` block                                                         | 1–6  |
| `features/i18n/utils/format-duration.ts`, `features/i18n/index.ts`                                                                                    | `formatDuration` via `splitMinutes`, `formatInteger`, `formatMessage`; exported                         | 1    |
| `lib/utils/parse-list-cursor.ts`                                                                                                                      | `parseListCursor`, owns `INVALID_CURSOR`                                                                | 7    |
| `features/goals/utils/parse-goal-list-query.ts`, `features/projects/utils/parse-project-list-query.ts`                                                | call `parseListCursor`; behavior unchanged                                                              | 7    |
| `lib/api/list-contributions.ts`                                                                                                                       | `listContributionPage`: limit 25, Bearer only, no-store, timeout, `apiFailure`, shape check, trim to R9 | 7    |
| `features/contributions/constants.ts`, `utils/contribution-list-query.ts`, `requests/get-contribution-list-page.ts`, `hooks/use-contribution-list.ts` | key `['contributions','list',{}]`, never-rejecting request, `usePagedList` hook                         | 2–4  |
| `features/contributions/components/*` (frame, table, fallback, error, empty, list)                                                                    | table per Spec → Row layout, states, Load more                                                          | 1–6  |
| `features/contributions/.gitkeep`                                                                                                                     | deleted (plan #21)                                                                                      | -    |
| `app/api/contributions/route.ts`                                                                                                                      | `GET`: cursor only, 400 / 200 no-store / `bffErrorResponse`                                             | 7    |
| `app/[locale]/(protected)/contributions/{layout,(list)/layout,(list)/page}.tsx`                                                                       | page column, header + Suspense list, metadata                                                           | 1, 3 |

`index.ts` and `types.ts` were final stubs from TEST_FIRST.

## Deviations from the plan

None. No Next.js API beyond the docs the plan cites.

## Green run

| Command                                           | Exit | Result                                                                                                         |
| ------------------------------------------------- | ---- | -------------------------------------------------------------------------------------------------------------- |
| `pnpm --filter @archipelago/web prisma:generate`  | 0    | -                                                                                                              |
| `pnpm --filter @archipelago/web lint`             | 0    | 0 errors, 3 warnings, none in this story's files (priority-field, edit-goal.spec, edit-project.spec: existing) |
| `pnpm --filter @archipelago/web typecheck`        | 0    | clean                                                                                                          |
| `pnpm --filter @archipelago/web test`             | 0    | 443 files, 7707 tests passed, 0 failed (after the repair below)                                                |
| `pnpm --filter @archipelago/web test:int` (DB up) | 0    | 17 files, 297 passed                                                                                           |
| `pnpm --filter @archipelago/web build`            | 0    | route compiled                                                                                                 |
| `pnpm format:check`                               | 0    | clean                                                                                                          |

Test file hashes of `tests.md` still match except the one repaired file (hash changes there).

## Test repairs

- `features/contributions/components/contribution-table-fallback.spec.tsx`, "sizes the Goal bars...": the selector took the first `.skeleton` of each row, which is the Date cell's bar (Date is the first column), so it never reached the Goal bar the assertion names. Changed to `row.children[1]!.querySelector('.skeleton')` (the Goal cell). Technical: selector only; expected widths unchanged.

## Notes for review

- AC-6 manual check (320/360/640/1024/1440 px, en and uk, screenshots) is **not made**: no browser here. It stays `not met` in `tests.md` for HUMAN_ACCEPTANCE.
- The Date cell uses a skeleton bar `w-20`; the plan fixes widths only for the Goal bar.
- The Actions `td` is empty with `px-2 py-1.5 sm:px-4` (mockup `table()`, plan #15).
- Hide-class sets repeat between frame, table and fallback by design (plan Patterns §9, as in Goals).
