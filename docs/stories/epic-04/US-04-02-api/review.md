---
artifact_type: review
story: US-04-02-api
layer: api
version: 1
status: APPROVED
updated_at: 2026-12-08T11:35:04Z
produced_by: story-reviewer
inputs:
  - { path: docs/stories/epic-04/US-04-02-api/story.md, version: 2 }
  - { path: docs/stories/epic-04/US-04-02-api/context.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-02-api/spec.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-02-api/plan.md, version: 2 }
  - { path: docs/stories/epic-04/US-04-02-api/tests.md, version: 2 }
  - { path: docs/stories/epic-04/US-04-02-api/implementation.md, version: 1 }
verdict: PASS
---

# US-04-02-api — Review

## Verdict

PASS. Every check passes and each of AC-1 to AC-6 has a passing test. The diff follows the spec and plan v2. There are no blocking findings and no security issues.

## Checks

Run from the repo root on base `3d87397` plus the working tree.

| Command                                                                           | Exit | Result                                                                                                                                                                             |
| --------------------------------------------------------------------------------- | ---- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `pnpm db:up`                                                                      | 0    | up                                                                                                                                                                                 |
| `pnpm --filter @archipelago/api prisma:generate`                                  | 0    | generated                                                                                                                                                                          |
| `pnpm --filter @archipelago/web prisma:generate`                                  | 0    | generated                                                                                                                                                                          |
| `pnpm format:check`                                                               | 0    | All matched files use Prettier code style                                                                                                                                          |
| `pnpm turbo run lint typecheck test build`                                        | 0    | 12/12 tasks; api 106 files / 2243 tests; web 419 / 7291                                                                                                                            |
| `pnpm --filter @archipelago/api test:int`                                         | 0    | 58 files / 556 tests                                                                                                                                                               |
| `pnpm --filter @archipelago/api test:e2e`                                         | 0    | 36 files / 710 tests, including `weeks-today`, `weeks-of` and the `openapi` drift test                                                                                             |
| plan → Checks: `grep -rn goal-field.validators apps/api`                          | 1    | no match                                                                                                                                                                           |
| plan → Checks: lint bite, run in a scratchpad copy of `.oxlintrc.json` + `weeks/` | —    | 3 throwaway imports (`../../goals/contracts` in `application/`, `../../identity/contracts` in `domain/`, `../goals/goals.module.js` in `weeks/`) each give `no-restricted-imports` |
| OpenAPI (read)                                                                    | —    | `/weeks/of`: `date` is `in: query`, `required`. Both `200` responses declare `Cache-Control: no-store`. Both routes use bearer security. Responses: `200/400/401` and `200/401`    |

Test repairs: the SHA-256 of all nine files listed in `tests.md` matches. The deleted `goals/presentation/goal-field.validators.spec.ts` is the planned move (plan #3, `tests.md`). Its cases are all present in `common/calendar-date.validator.spec.ts` with the same expectations; only the import, the probe property name and the describe title changed, and `max` cases were added. Nothing was loosened.

## AC coverage

| AC                                                                              | Test                                                                                                                                   | Passing |
| ------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------- | ------- |
| AC-1 today and current week, three keys                                         | `weeks/domain/week.spec.ts` (`weekEndOf`), `weeks/application/get-today.spec.ts`, `test/weeks-today.e2e-spec.ts` "the answer"          | yes     |
| AC-2 week of a date (future, before first entry, Mon/Sun, `9999-12-26`)         | `weeks/application/get-week-of-date.spec.ts`, `test/weeks-of.e2e-spec.ts` "the answer"                                                 | yes     |
| AC-3 invalid `date` → `[calendar_date]`, unknown param → `whitelist_validation` | `weeks/presentation/week-of.query.dto.spec.ts`, `src/common/calendar-date.validator.spec.ts`, `test/weeks-of.e2e-spec.ts` "validation" | yes     |
| AC-4 zone of the week around Monday 00:00 (New York, Tokyo, Kyiv DST)           | `get-today.spec.ts` (`WEEK_VECTORS`, DST), `test/weeks-today.e2e-spec.ts` "the zone of the week"                                       | yes     |
| AC-5 `401`, own Workspace only, `no-store` on `200`                             | both e2e files "session and Workspace"; `session_expired` in the existing `session-guard.e2e-spec.ts`                                  | yes     |
| AC-6 no entry → `500`; no week row, no lock                                     | both use-case specs; both e2e files "no timezone entry" (`weekRowsOf` stays empty on `500` and `200`)                                  | yes     |

## Findings

| #   | Severity     | Part               | File:line                                         | Finding                                                                                                                                                                                      | Fix                                                                             |
| --- | ------------ | ------------------ | ------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------- |
| 1   | non-blocking | Readability        | `weeks/presentation/week.response.dto.ts:29-40`   | `TodayResponseDto.from` repeats the `weekStart`/`weekEnd` assignments of `WeekResponseDto.from`                                                                                              | Optional: `Object.assign(new TodayResponseDto(), week)` in both, or leave as is |
| 2   | non-blocking | Boundaries         | `apps/api/.oxlintrc.json` (weeks `*/**` override) | `!../../../**` lets an import that reaches a module through `../../../modules/<m>/…` past the ADR-014 guard. Plan note B records this and forbids it by rule; lint does not catch it         | None now; the module-boundary check at `EPIC_REVIEW` should look for it         |
| 3   | non-blocking | Correctness (test) | `test/weeks-today.e2e-spec.ts:178`                | The `?workspaceId=` probe asserts only `not.toEqual(b.body)`. `today` has no query DTO, so the parameter is silently ignored, not refused. The answer is still the caller's own (AC-5 holds) | Optional: assert `toEqual(a.body)`                                              |

Boundaries hold:

- `weeks` imports only `identity/contracts`, `workspaces/contracts` and their module classes.
- `temporal-polyfill` is used only in `weeks/domain/` (`weekEndOf`). No `Temporal` type appears in a DTO or contract.
- There is no Prisma and no write, and `WeekLock` is not used.
- Each read is one `UnitOfWork.run` (pattern 01) with `CallerWorkspace.of(userId, tx)` (pattern 08, ADR-011).

Security holds:

- `SessionGuard` is on both routes.
- No Workspace ID is accepted from the request.
- Nothing is logged.
- `500` leaks no detail.
- No secrets in the diff.

Generated client: regenerated, not hand-edited. It adds two operations and two schemas, and the drift test passes.

## Promote

- **P1** — `apps/api/docs/patterns/07-http-errors.md`, after the query DTO bullet:
  "A calendar-date field (`YYYY-MM-DD`, Gregorian, years 0001–9999) uses `IsCalendarDate({ max? })` from `src/common/calendar-date.validator.ts` (code `calendar_date`; `max` is an inclusive `YYYY-MM-DD` bound reported under the same code). It is never rebuilt per module (D-03-16, US-04-02-api)."
  No new index row: §7 already covers it.
- **Module map, `weeks` row** (full row):
  `| \`weeks\` | Per-week timezone, week identity and boundaries, "today", finalized state (delivered: timezone history per Workspace, "today", week of a local date, week rows and the \`assertOpen\` lock, and the reads \`GET /weeks/today\` and \`GET /weeks/of\` in \`presentation/\`; EPIC-08 adds "mark finalized") | delivered | EPIC-03, 04 | ADR-014, ADR-017, D-03-03, D-04-08 |`
- **Module map, lines 33–34**, replace "`weeks` depends on no domain module (ADR-014)." with:
  "`weeks` imports only the `identity` and `workspaces` contracts (and their modules) for its protected reads, and never imports its dependents (ADR-014, US-04-02-api C1)."

## For the human

- **ADR to amend:** ADR-014 → Ownership says `weeks` "depends on no other domain module". The code and the lint message now allow `identity` and `workspaces` contracts on the strength of C1, so the ADR text contradicts the code. Suggested wording: "depends on no domain module except the foundational `identity`/`workspaces` contracts; it never imports its dependents."
- **What to look at in the diff:**
  - `apps/api/.oxlintrc.json`: the ADR-014 ban changed from a regex to a `group` with negations. This is a lint-rule change that rests on C1 (plan Decisions). I confirmed that it still rejects dependents and keeps the domain override.
  - `IsCalendarDate` moved to `src/common/`; `goals` changed only its import.
  - `WeeksModule` was added to `AppModule`.
- **Residual risks:**
  - `Cache-Control: no-store` is set on `200` only. Error bodies carry no Workspace data (plan F1).
  - Finding 2: a deep-path import can get past the lint guard.
- **Follow-ups:**
  - US-04-20-web consumes `getToday`.
  - US-04-13-web may need the finalized state as an additive field (spec → Open points, A1).
