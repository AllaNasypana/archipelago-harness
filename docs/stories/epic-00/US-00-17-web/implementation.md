---
artifact_type: implementation_report
story: US-00-17-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-11-30T16:45:00Z
produced_by: next-implementor
inputs:
  - { path: docs/stories/epic-00/US-00-17-web/story.md, version: 2 }
  - { path: docs/stories/epic-00/US-00-17-web/context.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-17-web/spec.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-17-web/plan.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-17-web/tests.md, version: 1 }
---

# Implementation — US-00-17-web

## Changes

| File                                                   | Change                                                                                                                              | AC         |
| ------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------- | ---------- |
| `apps/web/src/app/api/projects/[id]/route.int-spec.ts` | Rewritten by TEST_FIRST (SHA-256 `1ff01866...ce7f2`, unchanged by this stage): `fetch` stubbed, no `register`/`createProject`.      | AC-1..AC-6 |
| (none)                                                 | No production code, no stub (tests.md: "Stubs: None"). Story is test-only (spec Summary, R7); the tests were already green on entry. | AC-7       |

## Deviations from the plan

None.

## Green run

Environment: `pnpm db:up` running (`archipelago-postgres-1`); nothing listens on `API_BASE_URL`
(`http://localhost:3001` returned no HTTP answer).

| Command                                                                                | Result                                                  |
| -------------------------------------------------------------------------------------- | ------------------------------------------------------- |
| `API_BASE_URL=http://localhost:3999 pnpm --filter @archipelago/web test:int` (AC-7)    | 12 files, 260 tests passed; exit 0                      |
| `pnpm --filter @archipelago/web test:int` (NestJS stopped, real `.env`)                | exit 0                                                  |
| `pnpm --filter @archipelago/web prisma:generate`                                       | ran                                                     |
| `pnpm --filter @archipelago/web lint`                                                  | 0 errors, 2 warnings (existing, in files the story does not touch, e.g. `priority-field.tsx`) |
| `pnpm --filter @archipelago/web typecheck`                                             | clean (`next typegen && tsc --noEmit`)                  |
| `pnpm --filter @archipelago/web test`                                                  | 279 files, 4182 tests passed                            |
| `pnpm exec prettier --check "apps/web/src/app/api/projects/[id]/route.int-spec.ts"`    | clean                                                   |

AC-7 greps:

- `grep -rLE "stubGlobal\('fetch'" apps/web/src --include='*.int-spec.ts'` lists only
  `auth/google/start/route.int-spec.ts`, `lib/db/session-repository.int-spec.ts`,
  `lib/db/google-flow-repository.int-spec.ts`, the three specs that make no NestJS call (R4).
- `grep -n "register\|createProject"` over `route.int-spec.ts`: no match (AC-1).

## Test repairs

None.

## Notes for review

- The read-back in AC-2 and AC-5 proves the `getProject` adapter and the stored-Bearer wiring on a
  mocked reply, not persistence (spec Open points, C1); persistence stays in the api e2e test.
- `pnpm --filter @archipelago/web lint` exit code was read from its output (0 errors); the two
  warnings pre-date the story.
- `pnpm build` and `format:check` over the repository were not run; only the changed file was checked.
- Promotion to `12-tests.md` is for HUMAN_ACCEPTANCE.
