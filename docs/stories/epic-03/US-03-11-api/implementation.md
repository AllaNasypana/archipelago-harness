---
artifact_type: implementation_report
story: US-03-11-api
layer: api
version: 1
status: APPROVED
updated_at: 2026-12-04T11:00:00Z
produced_by: nest-implementor
inputs:
  - { path: docs/stories/epic-03/US-03-11-api/story.md, version: 2 }
  - { path: docs/stories/epic-03/US-03-11-api/context.md, version: 1 }
  - { path: docs/stories/epic-03/US-03-11-api/spec.md, version: 1 }
  - { path: docs/stories/epic-03/US-03-11-api/plan.md, version: 1 }
  - { path: docs/stories/epic-03/US-03-11-api/tests.md, version: 1 }
---

# US-03-11-api — Implementation

## Changes

Paths under `apps/api/`.

| File | Change | AC |
| ---- | ------ | -- |
| `package.json`, `/pnpm-lock.yaml` | `temporal-polyfill` 1.0.9, exact | 8 |
| `.oxlintrc.json` | plan D2: root ban, three `weeks` overrides | 8 |
| `src/modules/weeks/domain/week.ts` | `weekContaining`, `todayOf`, `TimeZoneEntry` (stub replaced) | 5-7 |
| `src/modules/weeks/application/week-calendar.ts` | `startHistory`, `today` (stub replaced) | 1, 2, 5-7 |
| `src/modules/weeks/infrastructure/prisma-time-zone-history-repository.ts` | raw SQL insert / list (stub replaced) | 1, 5 |
| `src/modules/weeks/weeks.module.ts` | new; exports `WeekCalendar` | 1, 2 |
| `prisma/schema.prisma` | `WorkspaceTimeZoneRecord`, back-relation `Workspace.timeZones` | 4 |
| `prisma/migrations/20261204105503_add_weeks_workspace_time_zones/migration.sql` | table, FK RESTRICT, unique, Monday CHECK, owner backfill | 4 |
| `src/infrastructure/database/generated/**` | regenerated | 4 |
| `identity/application/account-registration.ts` | `RegisteredAccount.timeZone`; `create` resolves once | 1 |
| `identity/application/google-sign-in.ts`, `identity/contracts/index.ts` | `CreatedGoogleAccount`, returned by `create` | 2 |
| `workflows/registration/register-account.ts`, `continue-with-google.ts` | `weeks` ctor arg; `startHistory` after `createPersonal` (create branch only) | 1-3 |
| `workflows/registration/registration.module.ts` | imports `WeeksModule`, provides `WeekCalendar` | 1, 2 |

`contracts/index.ts`, the port and the test support files were final from TEST_FIRST.

## Deviations from the plan

- `AccountRegistration.issueCredentials` takes `Pick<RegisteredAccount, 'userId' | 'session'>`: an existing spec passes a literal without `timeZone`, and credentials do not need the zone. Otherwise none.
- Migration timestamp `20261204105503`; created with `--create-only`, not applied to dev `archipelago` (test DB migrated by `test:int`).

## Green run

All from `apps/api` unless noted.

- `pnpm lint`: exit 0. `pnpm typecheck`: exit 0. `pnpm build`: exit 0.
- `pnpm test`: 100 files, 2061 passed.
- `pnpm test:int`: 56 files, 534 passed (after the repair below; 1 failed before).
- `pnpm test:e2e`: 34 files, 655 passed (`cleanIdentity` still clears registered Workspaces).
- Root `pnpm format:check`: pass. `openapi:generate`: no change in `packages/api-client`.
- `grep temporal-polyfill src test`: only `src/modules/weeks/domain/week.ts`.

AC-8 lint proof (`pnpm lint`, four temporary files, all removed): each failed with `no-restricted-imports`: `temporal-polyfill` in `weeks/application`; `temporal-polyfill` in `goals/`; `../../projects/contracts` from `weeks/application`; `temporal-polyfill/global` in `weeks/domain`. Real tree: exit 0.

## Test repairs

| Test file | What changed | Why it is technical |
| --------- | ------------ | ------------------- |
| `src/modules/weeks/infrastructure/workspace-time-zones-migration.int-spec.ts` | FK target query: `confrelid::regclass::text` replaced by a `pg_namespace` join giving `schema.table` | `regclass::text` omits the schema when it is on the `search_path` (it is), so it returned `workspaces`; the expected `app.workspaces` is unchanged |

## Notes for review

- `todayOf` compares epoch nanoseconds (`bigint`) of each entry's start (`PlainDate.toZonedDateTime(tz)`, start of day); no `Temporal` leaves `weeks/domain`.
- Lint patterns depend on folder depth (plan D2): `weeks` keeps one folder level per layer.
- Migration backfill runs against `users`/`memberships` unqualified, as the pg_temp test requires; the CHECK is in raw SQL (Prisma cannot express it).
- AC-8 absences (no `Temporal` in `contracts/`, only `WeekCalendar` exported, no other week operation) are for REVIEW's diff.
- Human applies the migration to dev after acceptance; deploy migration and code together (spec Open points).
