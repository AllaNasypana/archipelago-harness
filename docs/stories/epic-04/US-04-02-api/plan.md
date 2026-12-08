---
artifact_type: implementation_plan
story: US-04-02-api
layer: api
version: 2
status: APPROVED
updated_at: 2026-12-08T11:27:08Z
produced_by: implementation-planner
inputs:
  - { path: docs/stories/epic-04/US-04-02-api/story.md, version: 2 }
  - { path: docs/stories/epic-04/US-04-02-api/context.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-02-api/spec.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-02-api/spec-review.md, version: 1 }
feedback:
  - { at: 2026-12-08T11:24:40Z, from: TEST_FIRST, key: plan_gap }
---

# US-04-02-api — Plan

## Approach

Two thin read use cases in `weeks/application/` reuse `WeekCalendar.today` and `WeekCalendar.weekOf`;
the only new domain code is `weekEndOf` (Monday + 6 calendar days) in `weeks/domain/week.ts`, so only
the domain imports the date library (ADR-017). A `WeeksController` in `weeks/presentation/` exposes
`GET /weeks/today` and `GET /weeks/of`, guarded by `SessionGuard`, with `Cache-Control: no-store`.
`WeeksModule` gains `IdentityModule`, `WorkspacesModule` and the controller. `IsCalendarDate` moves to
`src/common/` with an optional `max`. The ADR-014 lint override is narrowed to exactly the imports C1
approved (#0). No Prisma change, no write, no lock.

## Changes

Paths: `weeks/` = `apps/api/src/modules/weeks/`, `goals/` = `apps/api/src/modules/goals/`.

| #   | File (create / modify)                                    | What and why                                                                                                                 | AC      |
| --- | --------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------- | ------- |
| 0   | `apps/api/.oxlintrc.json` (modify)                        | The `weeks/*.ts` and `weeks/*/**` overrides let through only what C1 approved (note B); domain override unchanged            | 1, 2, 5 |
| 1   | `weeks/domain/week.ts` (modify)                           | `weekEndOf(weekStart: string): string`: `assertMonday`, then + 6 calendar days (never hours, DST)                            | 1, 2, 4 |
| 2   | `apps/api/src/common/calendar-date.validator.ts` (create) | Moved from `goals/presentation/goal-field.validators.ts`; `IsCalendarDate(options?: { max?: string })`; code `calendar_date` | 3       |
| 3   | `goals/presentation/goal-field.validators.ts` (delete)    | Content moved (#2); no other importer. Its spec is deleted with it (moved, `tests.md`)                                       | -       |
| 4   | `goals/presentation/create-goal.request.dto.ts` (modify)  | Import `IsCalendarDate` from `../../../common/calendar-date.validator.js`; nothing else (F4)                                 | -       |
| 5   | `weeks/application/get-today.ts` (create)                 | `GetToday(unitOfWork, callerWorkspace, weekCalendar).execute({ userId })` → `{ today, weekStart, weekEnd }`; model `GetGoal` | 1, 4-6  |
| 6   | `weeks/application/get-week-of-date.ts` (create)          | `GetWeekOfDate(same).execute({ userId, date })` → `{ weekStart, weekEnd }`; `weekOf(...).weekStart`, zone dropped (D-04-17)  | 2, 5, 6 |
| 7   | `weeks/presentation/week-of.query.dto.ts` (create)        | `WeekOfQueryDto { date: string }` with `@IsCalendarDate({ max: '9999-12-26' })`                                              | 3       |
| 8   | `weeks/presentation/week.response.dto.ts` (create)        | `TodayResponseDto`, `WeekResponseDto` (spec → Response DTO); `@ApiProperty({ example, pattern })`; `static from(...)`        | 1, 2    |
| 9   | `weeks/presentation/weeks.controller.ts` (create)         | `WeeksController`: `getToday(principal)`, `getWeekOfDate(principal, query)` (route `of`); spec → Endpoints, Errors           | 1-3, 5  |
| 10  | `weeks/weeks.module.ts` (modify)                          | Imports `IdentityModule`, `WorkspacesModule`; controller; `provide(GetToday, [UnitOfWork, CallerWorkspace, WeekCalendar])`   | 1, 2, 5 |
| 11  | `apps/api/src/app.module.ts` (modify)                     | Add `WeeksModule` to `imports`: it now has an HTTP surface (today reached only through `GoalsModule`)                        | 1, 2    |
| 12  | `packages/api-client/**` (regenerate)                     | `pnpm --filter @archipelago/api openapi:generate`; never edited by hand (pattern 07)                                         | 1, 2    |

- #5 and #6: one `UnitOfWork.run` each: `CallerWorkspace.of` → `WeekCalendar` → `mondayOf` /
  `weekEndOf`. `weekOf` is kept in #6 so a Workspace with no entry gives the `500` (AC-6).
- #10: `GetWeekOfDate` provided the same way; neither use case is exported (HTTP-only).
- #9: decorators and `no-store` header as `account.controller.ts`; `identity` only through
  `identity/contracts` (`SessionGuard`, `CurrentPrincipal`).
- Note A (#2): `max` is compared lexically only after the strict format and range check passes (F4).

Note B (#0): replace the regex `^(\.\./){2}[a-z]` / `^\.\./[a-z]` with a gitignore-style `group` and
negations. Oxlint 1.93 silently drops a regex with a lookahead `(?!…)` (the rule then reports
nothing), so do not use one. Keep the `temporal-polyfill` pattern in each override.

| Files                         | Allowed other-module imports (nothing else)                                                                      |
| ----------------------------- | ---------------------------------------------------------------------------------------------------------------- |
| `src/modules/weeks/*/**`      | `../../identity/contracts/**`, `../../workspaces/contracts/**`; `../../../**` is not a module                    |
| `src/modules/weeks/*.ts`      | `../identity/identity.module.js`, `../workspaces/workspaces.module.js`, `../workspaces/contracts/**`; `../../**` |
| `src/modules/weeks/domain/**` | none (its override is unchanged and wins for the domain)                                                         |

Tested in a scratch copy: `group: ["../../*/**", "!../../../**", "!../../identity/contracts/**",
"!../../workspaces/contracts/**"]` passes both contracts and `../../../common/…`, and rejects
`../../goals/contracts/…`, `../../identity/application/…` and `../../workspaces/workspaces.module.js`;
the module-file group rejects `../goals/goals.module.js` and `../identity/contracts/…`. Message:
"ADR-014: weeks imports none of its dependents; only identity and workspaces contracts (C1)."
Reaching a module through a deeper path (`../../../modules/goals/…`) to slip past it is forbidden.

Order for the implementor: #0 → #1 → #2-#4 → #5-#6 → #7-#9 → #10-#11 → #12.

## Impact

- `goals`: only the import in #4 and the moved spec. `deadlineVectors` tests in
  `create-goal.request.dto.spec.ts` / `update-goal.request.dto.spec.ts` stay green, unchanged (F4).
- `WeekCalendar`, `weeks/contracts/index.ts`, the Prisma schema and `packages/shared` unchanged.
  `WeeksModule` already provides `Clock`; `createE2eApp({ clock })` overrides it.
- `WeeksModule` → `IdentityModule`, `WorkspacesModule`: no cycle (context R1).
- Lint (#0): `weeks` may import the `identity` and `workspaces` contracts and modules, nothing else;
  every dependent (`goals`, `projects`, future `contributions`…) stays banned, which is the guard
  ADR-014 states ("it never imports them"). At `HUMAN_ACCEPTANCE`, ADR-014 Ownership ("depends on no
  other domain module") and the module map line "`weeks` depends on no domain module" need
  rewording, e.g. "no domain module except the foundational `identity`/`workspaces` contracts; never
  its dependents"; the module map's `weeks` row gains the presentation layer (spec → Open points).
  This plan edits neither.
- `Cache-Control: no-store` is asserted on `200` only: `@Header` does not reach bodies written by
  `ApiExceptionFilter`, and error bodies carry no Workspace data (F1). No header logic in the filter.
- OpenAPI gains two paths and three schemas; the drift test runs against the regenerated client.
- No existing test expectation changes (no `update` rows).

## Patterns

| §   | Topic                         | How the plan follows it (Changes #)                                                                                      |
| --- | ----------------------------- | ------------------------------------------------------------------------------------------------------------------------ |
| 1   | Unit of Work                  | Each read is one short `UnitOfWork.run`; no write, no `WeekLock` (#5, #6)                                                |
| 3   | Test levels                   | Domain, use cases, DTO and validator unit; HTTP contract e2e; no integration test (no new adapter or SQL)                |
| 4   | Conventions (ADR-006/008/017) | `YYYY-MM-DD` on the wire; `calendar_date`; `temporal-polyfill` only in `weeks/domain/` (#1); no `Temporal` in a DTO (#8) |
| 7   | HTTP pipeline and errors      | Global pipe → `400 validation_failed`; `ApiErrorBody` on every error; `500` unmapped; OpenAPI regenerated (#7, #9, #12)  |
| 8   | Authentication                | `SessionGuard` + `@CurrentPrincipal()` from `identity/contracts`; `CallerWorkspace.of(userId, tx)` (#5, #6, #9, #10)     |

Layer check (`apps/api/AGENTS.md`): #0 api lint config; #1 domain; #5-#6 application; #7-#9
presentation; #2 `src/common/` (a validator with two module users, no business logic); #10-#11
composition. `weeks` imports only `identity` and `workspaces` contracts and modules, never a
dependent. Searched: no existing `weekEnd`/Sunday helper, no `common/` date validator, no `no-store`
helper (two controllers repeat the literal header; a third repeat adds no abstraction).

## Migration

None. No Prisma model, migration or index change.

## Decisions

- Move `IsCalendarDate` to `src/common/` with an optional `max` rather than copy it: `weeks` cannot
  import `goals` (`goals` depends on `weeks`); this is the second concrete user (apps/api AGENTS).
- `weekEndOf` in the domain, `WeekCalendar` unchanged: a week end in `WeekRef` would widen a contract
  nobody else needs yet.
- `max: '9999-12-26'` keeps the week end inside `YYYY-MM-DD` (ADR-006, spec → Request DTO).
- Narrow the ADR-014 lint override (#0) rather than move the reads out of `weeks/`. C1 answered
  exactly "may `weeks` get a controller that imports `identity` and `workspaces`?" with yes, and
  context → Needs an ADR says none is needed with that answer. The override is ADR-014's literal
  reading written as code, so narrowing it to those two is C1's consequence, and C1 is the approval
  root `AGENTS.md` §5 asks for a lint change. Rejected: a workflow or another module for the reads
  (contradicts the approved spec and C1; `workflows/` is for atomic cross-module use cases); lifting
  the ban entirely (loses the guard against dependents).
- No new library, no ADR.

## AC → test matrix

`test/` = `apps/api/test/`. Vector note: `deadlineVectors.accept` includes dates above `9999-12-26`;
the `WeekOfQueryDto` test filters accept vectors by `value <= '9999-12-26'` and asserts the rest are
rejected.

| AC  | Test level | Test file                                                     | Cases (incl. boundaries)                                                                                                                     |
| --- | ---------- | ------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | unit       | `weeks/domain/week.spec.ts` (add)                             | `weekEndOf`: Monday, month/year end, Feb 29, `0001-01-01`, `9999-12-20`; non-Monday → `RangeError`                                           |
| 1   | unit       | `weeks/application/get-today.spec.ts`                         | midweek, Monday, Sunday as today; three keys only; Workspace by `userId` in one transaction                                                  |
| 1   | e2e        | `test/weeks-today.e2e-spec.ts`                                | `200` body exactly three `YYYY-MM-DD` keys; midweek, Monday, Sunday                                                                          |
| 2   | unit       | `weeks/application/get-week-of-date.spec.ts`                  | Monday, Sunday, midweek, future, before first entry (D-04-17), `0001-01-01`, `9999-12-26`; no zone in result                                 |
| 2   | e2e        | `test/weeks-of.e2e-spec.ts`                                   | `200` body exactly `weekStart`, `weekEnd`; Monday, Sunday, future, before first entry, `9999-12-26`                                          |
| 3   | unit       | `weeks/presentation/week-of.query.dto.spec.ts`                | filtered `deadlineVectors`; `9999-12-26` accept; `9999-12-27`, `9999-12-31`, `0000-01-01`, missing, empty, array reject                      |
| 3   | unit       | `apps/api/src/common/calendar-date.validator.spec.ts` (moved) | existing cases unchanged; `max`: equal accepted, one day over rejected, invalid format still rejected                                        |
| 3   | e2e        | `test/weeks-of.e2e-spec.ts`                                   | `[calendar_date]`: missing, empty, malformed, `2026-02-30`, `0000-01-01`, `9999-12-27`, repeated; `timeZone` → `[whitelist_validation]` (F2) |
| 4   | unit       | `weeks/application/get-today.spec.ts`                         | fake clock + history: New_York, Tokyo 1 ms before / at Monday 00:00 (`WEEK_VECTORS`); Kyiv DST week ends Sunday                              |
| 4   | e2e        | `test/weeks-today.e2e-spec.ts`                                | clock across Monday 00:00 west and east of UTC (entry written by the test): dates follow the zone, not UTC                                   |
| 5   | e2e        | `test/weeks-*.e2e-spec.ts` (both)                             | no token and bad token → `401 session_invalid` on both routes (F3)                                                                           |
| 5   | e2e        | `test/weeks-today.e2e-spec.ts`                                | two Workspaces with different histories get their own answers; no Workspace field in the request (F3)                                        |
| 5   | e2e        | `test/weeks-*.e2e-spec.ts` (both)                             | `Cache-Control: no-store` on every `200` (F3; `200` only, F1)                                                                                |
| 5   | e2e        | `test/openapi.e2e-spec.ts` (unchanged)                        | drift test passes with the regenerated client                                                                                                |
| 6   | unit       | both use-case specs                                           | no entry → the use case rejects                                                                                                              |
| 6   | e2e        | `test/weeks-*.e2e-spec.ts` (both)                             | `withTimeZone: false` → `500 internal_error`; no week row after any call (no row, no lock)                                                   |

`session_expired` is covered by the existing `session-guard.e2e-spec.ts`.

## Checks

Beyond the baseline (`lint`, `typecheck`, `test`, `build`, `format:check`):

- `pnpm --filter @archipelago/api lint` exits 0 (the 4 TEST_FIRST errors gone).
- The override still bites: a throwaway `../../goals/contracts/index.js` import in
  `weeks/application/` and an `identity/contracts` import in `weeks/domain/` each give
  `no-restricted-imports`; the throwaway lines are removed after.
- `pnpm db:up`, then `pnpm --filter @archipelago/api test:e2e` (new `weeks-*.e2e-spec.ts` and
  `openapi.e2e-spec.ts`), not alongside `test:int`.
- `pnpm --filter @archipelago/shared build` first (the DTO spec imports `deadlineVectors`).
- `openapi:generate`, then `git status` shows `packages/api-client` changed only by the two
  operations and three schemas.
- `grep -rn "goal-field.validators" apps/api` returns nothing.

## Feedback addressed

| Finding (TEST_FIRST, `plan_gap`)                                                           | Change                                                                                                                                                          |
| ------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| ADR-014 override in `.oxlintrc.json` rejects #5, #6, #9, #10; `pnpm lint` fails (4 errors) | New #0 narrows the override to the `identity`/`workspaces` imports C1 approved (note B, syntax tested); two lint checks added                                   |
| Plan must pick an ADR-014 amendment or a relocation                                        | Lint narrowing on C1's approval (Decisions); ADR-014 and module-map wording at `HUMAN_ACCEPTANCE` (Impact). Paths #1-#12 unchanged: no test moves, hashes valid |
