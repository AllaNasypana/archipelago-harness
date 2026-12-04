---
artifact_type: specification
story: US-03-11-api
layer: api
version: 1
status: APPROVED
updated_at: 2026-12-04T10:29:18Z
produced_by: spec-writer
inputs:
  - { path: docs/stories/epic-03/US-03-11-api/story.md, version: 2 }
  - { path: docs/stories/epic-03/US-03-11-api/context.md, version: 1 }
  - { path: docs/stories/epic-03/US-03-11-api/clarification.md, version: 1 }
risk: high
---

# US-03-11-api — Start the weeks module with the timezone of each week

## Summary

A new `weeks` module (ADR-014, first slice per D-03-03) stores each Workspace's timezone history and answers one question for other modules: "today" for a Workspace, as a `YYYY-MM-DD` string. Both registration paths write the first entry in their Unit of Work, and a one-off SQL migration backfills one entry per existing Workspace (D-03-32). No HTTP endpoint changes. The consumer is US-03-12-api (Overdue).

## Acceptance criteria

- **AC-1** Given an email registration, when it commits, then `RegisteredAccount.timeZone` is the resolved name (REG-05), and `workspace_time_zones` has exactly one row for the new Workspace with that `time_zone`. Its `effective_from_week` is the local Monday of the workflow's `now` in that zone. An unaccepted zone gives `'UTC'` in both `users.time_zone` and the row. _(BR-018, BR-001, A2, ADR-014 Timezone per week, C2)_
- **AC-2** Given "Continue with Google", when it creates an account, then the same holds for the Google create result and its row. When it signs in a known `sub` or links an existing account, then no row is written. _(BR-001, A2, ADR-014, C2, R5)_
- **AC-3** Given either registration path, when a step after the `weeks` write fails (or the `weeks` write itself fails), then the original error is rethrown and no user, Workspace, membership or history row remains. _(BR-001, pattern 01, R6)_
- **AC-4** Given rows in `users` / `memberships` (OWNER) / `workspaces` before this migration, when the committed `migration.sql` runs, then every Workspace gets exactly one row. That row has its owner's `users.time_zone` and `effective_from_week = date_trunc('week', users.created_at AT TIME ZONE users.time_zone)::date`. Each value equals the domain `weekContaining(created_at, time_zone)` on the DST-edge vectors (see Test vectors). A zone name PostgreSQL does not know fails the migration. _(D-03-32, ADR-014, A2)_
- **AC-5** Given one history entry and a fake `Clock`, when `today(workspaceId, tx)` is called, then it returns `clock.now()` as a calendar date in that entry's zone. This is correct one millisecond before and at local Monday 00:00 west and east of UTC, across the spring and autumn change in `Europe/Kyiv`, in `UTC` and in `Asia/Kathmandu` (+05:45). _(BR-018, ADR-014, ADR-017 Tests, R11)_
- **AC-6** Given two entries, when "today" is asked, then the winner is the entry whose `effective_from_week` Monday 00:00 in its own zone is the latest instant ≤ now. An entry whose Monday has not started yet is ignored. Tested switching east (`America/New_York` → `Europe/Kyiv`) and west (`Europe/Kyiv` → `America/New_York`), with instants between the two zones' Monday starts. _(D-03-33, D22)_
- **AC-7** Given no entry for the instant (no rows, or now before the first entry's Monday start), when "today" is asked, then it throws a plain `Error`, so the caller's request ends in `500`. There is no fallback zone. _(C1)_
- **AC-8** Given the code, then:
  - Only `src/modules/weeks/domain/**` imports `temporal-polyfill`, and `src/modules/weeks/**` imports no other `src/modules/*`. One oxlint block enforces both, and a deliberately bad import of each kind is shown failing `pnpm lint` once (recorded in `tests.md`).
  - No `Temporal` type appears in `weeks/contracts`. The contract exports only `WeekCalendar` with the two methods below, and no week row, finalized state, lock or other week operation is added. The REVIEW stage checks this against the diff, because no test can prove an absence.
  - _(ADR-017 Boundary, ADR-014 Ownership, D-03-03, C3)_

## Out of scope

- FR-008 timezone change, BR-018 "editable": EPIC-09 writes the second entry; this story only reads two entries correctly (AC-6).
- FR-046 / ADR-014 deletion by `workspace_id`: EPIC-09 `account-deletion`; FK `RESTRICT` keeps it explicit.
- FR-021, epic §2.5, §7 (Overdue): US-03-12-api / US-03-12-web consume `today`.
- ADR-014 other operations, week rows, finalized state, lock: EPIC-04 (D-03-03).
- ADR-014 Web: no endpoint, BFF or OpenAPI change (R1).
- ADR-011 `403` for a foreign resource: `weeks` has no by-ID resource; the caller passes its own resolved `workspaceId` (R2).
- FR-008 "pre-set from the browser": delivered by EPIC-01 (`resolveTimeZone`), reused unchanged.

## Design — api

### Endpoints

None. No controller, DTO, OpenAPI or `packages/api-client` change; both registration endpoints keep their status codes, bodies and errors.

### Module layout — `src/modules/weeks/` (new)

- `domain/` (plain TS + `temporal-polyfill`): `weekContaining(instant: Date, timeZone: string): string`; `todayOf(history: readonly TimeZoneEntry[], now: Date): string`; `TimeZoneEntry { timeZone: string; effectiveFromWeek: string }`.
- `application/`: `WeekCalendar` (the contract service); `TimeZoneHistoryRepository` port (abstract class).
- `infrastructure/`: `PrismaTimeZoneHistoryRepository` (raw SQL for the `date` column).
- `contracts/index.ts`: exports `WeekCalendar` only.
- `weeks.module.ts`: imports `DatabaseModule`; provides `Clock → SystemClock`, the repository, `WeekCalendar`; exports `WeekCalendar`.
- No `presentation/`. `weeks` imports only `src/common/**`, `src/infrastructure/**` and packages (ADR-014 Ownership).

### Contract — `WeekCalendar` (inside the caller's transaction)

- `startHistory(workspaceId: string, timeZone: string, at: Date, tx: TransactionContext): Promise<void>` inserts `(workspaceId, timeZone, weekContaining(at, timeZone))`. The caller passes its `now` and the resolved zone, never a Monday (ADR-017 Other modules).
- `today(workspaceId: string, tx: TransactionContext): Promise<string>` reads the Workspace's entries in `tx` and returns `todayOf(entries, clock.now())` as `YYYY-MM-DD`; throws per AC-7.
- Across the boundary: date `YYYY-MM-DD` string, instant `Date`, zone IANA name (ADR-006, ADR-017, R3).

### Domain rules (owned by `weeks`)

- **Week containing an instant** (BR-018, A2): local date of `instant` in `timeZone`, minus (ISO weekday − 1) days.
- **Start of an entry** (ADR-017 DST, R10): `PlainDate.from(effectiveFromWeek).toZonedDateTime(timeZone)` — start of day even where 00:00 is missing, `compatible`; no 168-hour assumption.
- **Entry owning `now`** (D-03-33, D22): among entries whose start ≤ `now`, the latest start wins.
- **Today** (ADR-014, BR-018): `now` as a `PlainDate` in the owning entry's zone, `toString()`.
- **No owning entry** (C1): `throw new Error('weeks: no timezone entry for the instant')` — constant message, no ID or zone.
- `Temporal` imported explicitly from `temporal-polyfill`; no global patch, no `Temporal.Now`; `now` from `Clock` (ADR-006, ADR-017, R9).

### Identity contract change (C2)

- `RegisteredAccount` gains `timeZone: string` — the value `resolveTimeZone` returned and `users.time_zone` stored.
- `GoogleSignIn.create` returns a new `CreatedGoogleAccount = SignedInAccount & { timeZone: string }`, exported from `identity/contracts`.
- `SignedInAccount`, `signInKnown`, `link`: unchanged; they do not read the zone.

### Registration workflow change

- `register-account.ts`: inject `WeekCalendar`; in the same `run`, after `createPersonal`, call `startHistory(workspaceId, account.timeZone, now, tx)`; outbox unchanged.
- `continue-with-google.ts`: the same call in the create branch only.
- `registration.module.ts`: import `WeeksModule`; add `WeekCalendar` to both `provide(...)` lists.
- `abandon` / throttle behaviour unchanged: a `weeks` failure is "not the caller's failure", like any non-domain error.

### Persistence (`app` schema, owned by `weeks`)

- Model `WorkspaceTimeZoneRecord` → `@@map("workspace_time_zones")` (`Record` suffix, pattern 06).
- `id uuid` PK `dbgenerated("uuidv7()")` (ADR-005).
- `workspace_id uuid NOT NULL`, FK → `workspaces(id)` `ON DELETE RESTRICT`; schema-only back-relation on `Workspace` (ADR-011, pattern 06).
- `time_zone text NOT NULL` (IANA name).
- `effective_from_week date NOT NULL` (`@db.Date`): `${v}::date` in, `to_char(…, 'YYYY-MM-DD')` out, raw SQL only, never selected by the typed client (pattern 06).
- Unique `(workspace_id, effective_from_week)`; also serves the lookup by Workspace.
- `CHECK (extract(isodow FROM effective_from_week) = 1)` in raw migration SQL (ADR-014 "local Monday").

**Migration** — one file, unqualified names, so the pattern 06 `pg_temp` test runs it whole:

1. `CREATE TABLE`, FK, unique index, check.
2. Backfill (D-03-32, the recorded one-time exception to ADR-017): `INSERT INTO workspace_time_zones (workspace_id, time_zone, effective_from_week) SELECT m.workspace_id, u.time_zone, date_trunc('week', u.created_at AT TIME ZONE u.time_zone)::date FROM memberships m JOIN users u ON u.id = m.user_id WHERE m.role = 'OWNER'`. An unknown zone raises a PostgreSQL error, failing the migration.

### Side effects, logging, authorization

- No outbox event, email or log call (R14).
- No authorization of its own: the caller passes the `workspaceId` it resolved via `CallerWorkspace`, or the one registration just created (R2).

### Dependency and lint

- `temporal-polyfill` added to `apps/api` `dependencies`, exact version pinned by the plan (ADR-017, root §2).
- oxlint, everywhere: `temporal-polyfill` forbidden.
- `src/modules/weeks/**`: also forbids any other `src/modules/<m>/`.
- `src/modules/weeks/domain/**`: `temporal-polyfill` allowed; the module ban restated (an override replaces the rule's options).
- Still allowed: `src/common/**`, `src/infrastructure/**`, `@nestjs/*`, `@prisma/*`, `test/support/**`. Avoid relative globs that also catch `../../../common`.

### Test vectors

Instants carry explicit offsets; tests outside `weeks/domain` never import `Temporal`.

| Zone               | Instant                            | Monday     | today      |
| ------------------ | ---------------------------------- | ---------- | ---------- |
| `America/New_York` | `2026-03-15T23:59:59.999-04:00`    | 2026-03-09 | 2026-03-15 |
| `America/New_York` | `2026-03-16T00:00:00-04:00`        | 2026-03-16 | 2026-03-16 |
| `Asia/Tokyo`       | `2026-03-15T23:59:59.999+09:00`    | 2026-03-09 | 2026-03-15 |
| `Asia/Tokyo`       | `2026-03-16T00:00:00+09:00`        | 2026-03-16 | 2026-03-16 |
| `Europe/Kyiv`      | `2026-03-29T23:30:00+03:00` spring | 2026-03-23 | 2026-03-29 |
| `Europe/Kyiv`      | `2026-03-30T00:00:00+03:00`        | 2026-03-30 | 2026-03-30 |
| `Europe/Kyiv`      | `2026-10-25T23:30:00+02:00` autumn | 2026-10-19 | 2026-10-25 |
| `Europe/Kyiv`      | `2026-10-26T00:00:00+02:00`        | 2026-10-26 | 2026-10-26 |
| `UTC`              | `2026-03-16T00:00:00Z`             | 2026-03-16 | 2026-03-16 |
| `Asia/Kathmandu`   | `2026-03-15T23:59:59.999+05:45`    | 2026-03-09 | 2026-03-15 |
| `Asia/Kathmandu`   | `2026-03-16T00:00:00+05:45`        | 2026-03-16 | 2026-03-16 |
| `Europe/Kyiv`      | `2027-01-01T12:00:00+02:00`        | 2026-12-28 | 2027-01-01 |

Two entries (AC-6), entry A from `2026-10-26`, entry B from `2026-11-02`:

- **East** (A `America/New_York`, B `Europe/Kyiv`): at `2026-11-01T23:00:00Z` B has started (`22:00Z`) → `2026-11-02`.
- **West** (A `Europe/Kyiv`, B `America/New_York`): at `2026-11-02T02:00:00Z` B has not started (`05:00Z`), A owns it → `2026-11-02`; at `04:59:59.999Z` A owns it, at `05:00:00Z` B does.

### Test levels (pattern 03)

- AC-5–7 — unit: `weeks/domain/*.spec.ts` (vectors, two entries, empty, before first) and a `WeekCalendar` spec with a fake `Clock` and an in-memory repository.
- AC-1–3 — int: extend `register-account.int-spec.ts` and `continue-with-google.int-spec.ts` (row written; none on sign-in/link; rollback through the real adapter with one failing method).
- AC-4 — int: `pg_temp` run of the committed `migration.sql`; each row equals `weekContaining`; row count = Workspace count; a bad zone fails.
- Adapter — int: `PrismaTimeZoneHistoryRepository` round-trips `effective_from_week` as a string; a duplicate `(workspace_id, week)` is rejected.
- AC-8 — lint proof in `tests.md`, plus review.

## Open points

- **Test cleanup:** `cleanIdentity()` (`test/support/identity-fixtures.ts`) deletes `workspace_time_zones` rows by `workspace_id` before `workspaces`, behind `tableExists`; otherwise every cleanup of a registered Workspace fails on `RESTRICT`. The plan lists any other fixture that deletes `workspaces`.
- **Existing tests:** `RegisterAccount` / `ContinueWithGoogle` unit specs gain a fake `WeekCalendar`.
- **Deploy order:** a registration served by old code after the migration would have no entry and "today" would `500` for it; migration and new code go out in one deploy (single VPS).
- **Failed backfill:** on an unknown zone name the owner corrects that `users.time_zone` and re-runs; no fallback.
- **At HUMAN_ACCEPTANCE:** module-map `weeks` row (delivered, EPIC-03, 04, timezone history and "today") and api-patterns §4 rows Week and Date library (context Drift).
