---
artifact_type: implementation_plan
story: US-03-11-api
layer: api
version: 1
status: APPROVED
updated_at: 2026-12-04T10:44:57Z
produced_by: implementation-planner
inputs:
  - { path: docs/stories/epic-03/US-03-11-api/story.md, version: 2 }
  - { path: docs/stories/epic-03/US-03-11-api/context.md, version: 1 }
  - { path: docs/stories/epic-03/US-03-11-api/spec.md, version: 1 }
  - { path: docs/stories/epic-03/US-03-11-api/spec-review.md, version: 1 }
---

# US-03-11-api — Implementation plan

## Approach

A new `weeks` module in the `projects` layout: domain functions on `temporal-polyfill`, the `WeekCalendar` service re-exported from `contracts/`, and a `TimeZoneHistoryRepository` port with a raw-SQL adapter (pattern 06). `identity` returns the zone it already resolves (C2). Both registration paths call `WeekCalendar.startHistory` inside their existing `unitOfWork.run`, so pattern 01 gives atomicity unchanged. One migration creates the table and backfills it in SQL (D-03-32). An oxlint `no-restricted-imports` config enforces the boundary (C3). No new layer or shared helper; one call per path.

## Changes

Under `apps/api/` unless absolute; spec AC in brackets.

1. **`package.json` (modify), `/pnpm-lock.yaml` (regenerate) [8]:** add `"temporal-polyfill": "1.0.9"` to `dependencies` with `pnpm --filter @archipelago/api add temporal-polyfill@1.0.9 --save-exact` (ADR-017, root §2).
2. **`.oxlintrc.json` (modify) [8]:** the boundary rule in Decisions D2.
3. **`src/modules/weeks/domain/week.ts` (create) [5–7]:**
   - Exports `interface TimeZoneEntry { timeZone: string; effectiveFromWeek: string }`, `weekContaining(instant: Date, timeZone: string): string` and `todayOf(history: readonly TimeZoneEntry[], now: Date): string`.
   - Rules as in the spec "Domain rules". `import { Temporal } from 'temporal-polyfill'`, no `Temporal.Now`.
   - Throws the constant C1 `Error` when no entry owns `now`.
4. **`src/modules/weeks/application/time-zone-history-repository.ts` (create) [1, 5]:** port (abstract class) with `insert(entry: TimeZoneEntry & { workspaceId: string }, tx: TransactionContext): Promise<void>` and `listOf(workspaceId: string, tx: TransactionContext): Promise<TimeZoneEntry[]>`.
5. **`src/modules/weeks/application/week-calendar.ts` (create) [1, 2, 5–7]:** `WeekCalendar(clock: Clock, history: TimeZoneHistoryRepository)` with `startHistory(workspaceId, timeZone, at: Date, tx): Promise<void>` and `today(workspaceId, tx): Promise<string>`, as in the spec "Contract".
6. **`src/modules/weeks/infrastructure/prisma-time-zone-history-repository.ts` (create) [1, 5]:** implements #4 through `prismaClientOf(tx)`, raw SQL on `app.workspace_time_zones`. `${week}::date` in, `to_char(effective_from_week, 'YYYY-MM-DD')` out. A unique violation is rethrown unchanged; no caller in this slice expects it.
7. **`src/modules/weeks/contracts/index.ts` (create) [8]:** only `export { WeekCalendar } from '../application/week-calendar.js'`.
8. **`src/modules/weeks/weeks.module.ts` (create) [1, 2]:** `WeeksModule`.
   - Imports `DatabaseModule`.
   - Provides `Clock → SystemClock`, `TimeZoneHistoryRepository → PrismaTimeZoneHistoryRepository` and `provide(WeekCalendar, [Clock, TimeZoneHistoryRepository])`.
   - Exports `WeekCalendar`.
9. **`prisma/schema.prisma` (modify) [4]:** model `WorkspaceTimeZoneRecord` as in the spec "Persistence": `effectiveFromWeek DateTime @db.Date`, `@@unique([workspaceId, effectiveFromWeek])`, FK `onDelete: Restrict`. A schema-only back-relation `workspaceTimeZones` on `Workspace`.
10. **`prisma/migrations/<ts>_add_weeks_workspace_time_zones/migration.sql` (create) [4]:** see Migration.
11. **`src/infrastructure/database/generated/**` (regenerate) [4]:** `prisma:generate`, never edited by hand.
12. **`src/modules/identity/application/account-registration.ts` (modify) [1]:** `RegisteredAccount` gains `timeZone: string`. `create` calls `resolveTimeZone` once, stores the result and returns it.
13. **`src/modules/identity/application/google-sign-in.ts` (modify) [2]:** new `CreatedGoogleAccount = SignedInAccount & { timeZone: string }`, which `create` returns, from one `resolveTimeZone` call. `signInKnown` and `link` are unchanged.
14. **`src/modules/identity/contracts/index.ts` (modify) [2]:** also exports `type CreatedGoogleAccount`.
15. **`src/workflows/registration/register-account.ts` (modify) [1, 3]:**
    - The constructor gains `weeks: WeekCalendar`, after `workspaces`.
    - After `createPersonal`, in the same `run`, it calls `startHistory(workspaceId, account.timeZone, now, tx)`.
    - The outbox and `abandon` handling are unchanged.
16. **`src/workflows/registration/continue-with-google.ts` (modify) [2, 3]:** the same call, in the create branch only.
17. **`src/workflows/registration/registration.module.ts` (modify) [1, 2]:** imports `WeeksModule`, and adds `WeekCalendar` to both `provide(...)` lists in constructor order.
18. **`test/support/registration-test-module.ts` (modify) [3]:** `RegistrationOverrides.timeZoneHistory?: TimeZoneHistoryRepository`, wired with `overrideProvider(TimeZoneHistoryRepository)`.
19. **`test/support/registration-fixtures.ts` (modify) [3]:** `RowCounts` and `rowCounts()` gain `workspace_time_zones`, skipped while the table is missing, as for the other tables. With this, the existing outbox-fails step also proves the history row rolls back.
20. **`test/support/identity-fixtures.ts` (modify) [1–3]:** `cleanIdentity()` deletes `workspace_time_zones` by `workspace_id` before `workspaces`, guarded by `tableExists`. It is the only fixture that deletes `workspaces` (grep of `src/` and `test/`).

## Impact

- **Identity contract:** `RegisteredAccount` and the Google `create` result gain `timeZone`. Their only consumers are the two workflow files. `SignedInAccount`, `issueCredentials`, `signInKnown` and `link` are unchanged.
- **Existing specs that change:**
  - `register-account.spec.ts` and `continue-with-google.spec.ts`: a fake `WeekCalendar` as the new constructor argument. The call-order `log` assertions gain `startHistory` between `createPersonal` and `enqueue`; the sign-in and link cases have none.
  - `account-registration.spec.ts` and `google-sign-in.spec.ts`: the `create` result now includes `timeZone`.
  - The two registration int-specs: rows as in the matrix.
- **Must not change:** status codes, bodies and errors of `POST /auth/register` and `/auth/google/sign-in`; throttle `abandon` (a `weeks` failure is not the caller's failure); outbox events; OpenAPI and `packages/api-client`.
- **Lint:** the root `no-restricted-imports` rule now covers all of `src/` and `test/`. No file imports `temporal-polyfill` today.
- **For the human at plan approval (spec-review F4):**
  - The migration and the code ship in one deploy. A Workspace that old code registers after the migration has no entry, and its "today" returns `500` (C1).
  - If that ever happens, the repair is to re-run the spec's backfill `INSERT` restricted to Workspaces with no row (`WHERE NOT EXISTS`).
  - If a backfill fails on an unknown zone, the owner corrects that `users.time_zone` and re-runs the migration.
- **Promote at HUMAN_ACCEPTANCE:**
  - the module-map `weeks` row: delivered, EPIC-03 and 04, timezone history and "today";
  - the api-patterns §4 Week and Date library rows (context Drift);
  - the D2 lint rule, as the enforcement of ADR-017 Boundary.

## Migration (api `app`)

1. Edit `schema.prisma`, then run `pnpm --filter @archipelago/api exec prisma migrate dev --create-only --name add_weeks_workspace_time_zones`.
2. Add by hand, after the generated DDL, with unqualified names:
   - `CONSTRAINT workspace_time_zones_effective_from_week_monday_check CHECK (extract(isodow FROM effective_from_week) = 1)`;
   - the spec's backfill `INSERT`, verbatim.
3. Apply with `prisma migrate deploy` (README) to the local database. `globalSetup` migrates the test database. Then run `prisma:generate`.

- One row per existing Workspace (D-03-32); an unknown zone aborts it. Additive; undone only by a new migration.

## Decisions

- **D1 — `temporal-polyfill` 1.0.9:** an exact pin. It is imported as `{ Temporal }` from the root and never from `/global`. ADR-017 is Accepted, so no new ADR is needed.
- **D2 — lint (C3, F5):** one `no-restricted-imports` rule with regex `patterns`. It is restated in each override, because an override replaces the options. Rule and overrides:
  - root: `^temporal-polyfill`;
  - `src/modules/weeks/*.ts`: `^temporal-polyfill`, `^\.\./[a-z]`;
  - `src/modules/weeks/*/**`: `^temporal-polyfill`, `^(\.\./){2}[a-z]`;
  - `src/modules/weeks/domain/**`: `^temporal-polyfill/` (no global patch), `^(\.\./){2}[a-z]`.

  **Probed on oxlint 1.93.0** in a scratch tree:
  - These fail:
    - `../goals/…` from `weeks.module.ts`;
    - `../../goals/…` from a layer file;
    - `temporal-polyfill` outside `weeks/domain`, including in `test/`;
    - `temporal-polyfill/global` in `weeks/domain`.
  - These pass:
    - `temporal-polyfill` in `weeks/domain`;
    - `../../common/…` from `weeks.module.ts`;
    - `../../../common/…` and `../../../../test/support/…` from layer files;
    - `../domain/…`.
  - **Constraint:** the patterns depend on depth, so `weeks` keeps one folder level per layer. A deeper folder means extending the rule.

- **D3 — a repository port**, not a query inside `WeekCalendar`. It matches `projects`, and it lets the unit test use an in-memory fake.
- **D4 — F6 declined:** a Node `Intl` scan of every zone from 2026-01-01 to 2027-02-01 found no Monday whose 00:00 is skipped. A date recalled from memory would be unverified. The start-of-day rule is still implemented as specified (`toZonedDateTime`), and REVIEW reads it.

## AC → test matrix

Spec AC → story AC (spec-review F3):

| Spec AC | Story AC |
| ------- | -------- |
| 1–3     | 1        |
| 4       | 2        |
| 5–7     | 3        |
| 8       | 4, 5     |

Each item gives the spec AC (story AC in brackets), the test level and the file, then the cases.

- **AC-1 (1)**
  - Unit, `src/modules/identity/application/account-registration.spec.ts`: returns the resolved `timeZone`; an unaccepted value gives `'UTC'` in both the inserted user and the result.
  - Unit, `src/workflows/registration/register-account.spec.ts`: one `startHistory(workspaceId, account.timeZone, now, tx)`, after `createPersonal` and before `enqueue`.
  - Integration, `src/workflows/registration/register-account.int-spec.ts`:
    - after commit, exactly one row for the new Workspace;
    - `time_zone` = `users.time_zone`;
    - `effective_from_week` = the Monday of the fake-clock `now` in that zone (`Asia/Tokyo`, `now` Sunday 23:00 local → the previous Monday);
    - an unaccepted zone gives a `'UTC'` row.
- **AC-2 (1)**
  - Unit, `src/modules/identity/application/google-sign-in.spec.ts`: `create` returns `timeZone`, with the `'UTC'` fallback.
  - Unit, `src/workflows/registration/continue-with-google.spec.ts`: create calls `startHistory` once; a known `sub` and a link do not call it.
  - Integration, `src/workflows/registration/continue-with-google.int-spec.ts`: create writes one row (zone, Monday); a known-`sub` sign-in and a link leave the row count unchanged.
- **AC-3 (1):** integration, both registration int-specs, in the all-or-nothing `it.each`:
  - A new "timezone history" step: `timeZoneHistory` is the real adapter with only `insert` rejecting (pattern 03). The same error is rethrown, and `rowCounts` (now including `workspace_time_zones`) is unchanged.
  - The existing outbox-fails step now proves the history row rolls back.
- **AC-4 (2)**
  - Integration, `src/modules/weeks/infrastructure/workspace-time-zones-migration.int-spec.ts` (`pg_temp`, pattern 06):
    - Setup: temp `users`, `workspaces` and `memberships`, because a temp table cannot reference a permanent one. Then the committed file runs whole.
    - Seed: one user per row of the spec's Test vectors (`created_at` = the instant, `time_zone` = the zone), plus a Workspace without an OWNER, which gets no row.
    - The row count equals the number of OWNER Workspaces.
    - Each week equals both the vector's Monday and `weekContaining(created_at, time_zone)`.
    - A `Mars/Olympus` user makes the file reject. No SQLSTATE is pinned.
    - A `pg_constraint` / `information_schema` check of the real `app.workspace_time_zones`: columns, FK `RESTRICT`, unique, check.
  - Integration, `src/modules/weeks/infrastructure/prisma-time-zone-history-repository.int-spec.ts`:
    - `insert` then `listOf` round-trips a `YYYY-MM-DD` string;
    - another Workspace's rows are not listed;
    - a duplicate `(workspace_id, week)` is rejected;
    - a non-Monday is rejected by the check.
- **AC-5 (3)**
  - Unit, `src/modules/weeks/domain/week.spec.ts`: every row of the spec's Test vectors, through both `weekContaining` (Monday) and `todayOf` with one entry (today).
  - Unit, `src/modules/weeks/application/week-calendar.spec.ts`, with `FakeClock` and an in-memory repository:
    - `today` returns the expected date;
    - `startHistory` stores `weekContaining(at, zone)`.
- **AC-6 (3):** unit, `week.spec.ts`, with A from `2026-10-26` and B from `2026-11-02`:
  - East (New York → Kyiv):
    - `2026-11-01T21:59:59.999Z` → `2026-11-01` (A; F2);
    - `22:00:00Z` → `2026-11-02` (B);
    - `23:00:00Z` → `2026-11-02`.
  - West (Kyiv → New York):
    - `2026-11-02T02:00:00Z` and `04:59:59.999Z` → A;
    - `05:00:00Z` → B;
    - `2026-11-02T22:30:00Z` → `2026-11-02` (A would give `11-03`; F1).
  - An entry whose Monday has not started is ignored.
  - The order of the input does not matter.
- **AC-7 (3):** unit, `week.spec.ts` and `week-calendar.spec.ts`:
  - no entries → throws an `Error` with the constant message;
  - `now` 1 ms before the first entry's start → throws;
  - the message contains no ID and no zone.
- **AC-8 (4, 5):** lint, proof recorded in `tests.md`.
  - `pnpm --filter @archipelago/api lint` fails on one temporary bad import of each kind:
    - `temporal-polyfill` in `weeks/application`;
    - `temporal-polyfill` in another module;
    - another module imported from `weeks`;
    - `temporal-polyfill/global` in `weeks/domain`.
  - It passes on the real tree (which imports `src/common`).
  - REVIEW checks the absences in the diff: no `Temporal` in `contracts/`, and no other week operation.

## Checks

- Baseline: `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm build`, `pnpm format:check`.
- `pnpm --filter @archipelago/api prisma:generate`, then `test:int`, then `test:e2e`. They need `pnpm db:up` and the migration applied. The e2e run proves that `cleanIdentity` still clears registered Workspaces.
- `pnpm --filter @archipelago/api openapi:generate`: no drift in `packages/api-client`.
- `grep -rn "temporal-polyfill" apps/api/src apps/api/test`: the only hits are in `src/modules/weeks/domain/`.
- Read `migration.sql`: it is additive, plus the backfill (AGENTS.md §7).
