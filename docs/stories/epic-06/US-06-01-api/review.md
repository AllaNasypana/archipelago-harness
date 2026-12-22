---
artifact_type: review
story: US-06-01-api
layer: api
version: 1
status: APPROVED
updated_at: 2026-12-15T14:10:00Z
produced_by: story-reviewer
inputs:
  - { path: docs/stories/epic-06/US-06-01-api/story.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-01-api/context.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-01-api/spec.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-01-api/plan.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-01-api/tests.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-01-api/implementation.md, version: 1 }
verdict: PASS
---

# US-06-01-api — Review

## Verdict

PASS — every check passes, each AC has a passing test, the diff follows spec and plan, and there
are no blocking findings.

## Checks

| Command                                          | Exit | Result                                                                                                      |
| ------------------------------------------------ | ---- | ----------------------------------------------------------------------------------------------------------- |
| `pnpm db:up`                                     | 0    | postgres, mailpit healthy                                                                                   |
| `pnpm --filter @archipelago/api prisma:generate` | 0    | client generated                                                                                            |
| `pnpm --filter @archipelago/web prisma:generate` | 0    | client generated                                                                                            |
| `pnpm format:check`                              | 0    | all files formatted                                                                                         |
| `pnpm turbo run lint typecheck test build`       | 0    | 12/12 tasks; api 3149 tests (135 files), web 11053; api lint 0 warnings (3 web warnings, files not in diff) |
| `pnpm --filter @archipelago/api test:int`        | 0    | 826 passed (82 files)                                                                                       |
| `pnpm --filter @archipelago/api test:e2e`        | 0    | 1093 passed (47 files), incl. the openapi drift check                                                       |
| `node scripts/pattern-check.mjs 8d79d39`         | 0    | nothing found; 20 files checked for comment width                                                           |
| plan Checks: `grep -rn "weeks/" …/focus`         | -    | only `contracts/`, plus the `WeeksModule` import in `focus.module.ts` (wiring)                              |
| Test hashes vs `tests.md`                        | -    | all 8 files match; no test repairs                                                                          |

## AC coverage

| AC       | Test                                                                                                                                                             | Passing |
| -------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------- |
| AC-1     | `week.spec.ts` (`weekKindOf`), `week-calendar.spec.ts` (`positionOf`), `get-week-planning-state.spec.ts` (eight fields), int + e2e "no week row", e2e exact keys | yes     |
| AC-2     | `week-planning-state.query.dto.spec.ts` (`calendar_date`, `monday`, `whitelist_validation`, bounds, reject vectors); e2e validation block with `weekRowsOf` `[]` | yes     |
| AC-3     | `planning-range.spec.ts` (edges `C`..`C+4w`, `C+5w`), `weekAfter` (DST, year end, leap), use-case + e2e clock move, e2e edge table                               | yes     |
| AC-4     | use-case `finalizedOf` once for past only; int: seeded `finalized_at`, open/no row, current/future never, other Workspace unseen                                 | yes     |
| AC-5     | `week-calendar.spec.ts`, use-case spec, int and e2e: later `workspace_time_zones` entry keeps `W`'s zone and boundaries                                          | yes     |
| AC-6     | e2e `401` (no and garbage token), `no-store`, `500 { code: 'internal_error' }` with `weekRowsOf` `[]`; unit "no timezone entry" rejects                          | yes     |
| contract | `openapi.e2e-spec.ts`: `getWeekPlanningState`, required `week`, 200/400/401, eight required fields; drift check green                                            | yes     |

## Findings

| #   | Severity     | Part        | File:line                                                   | Finding                                                                                                                                                          | Fix                                                                                    |
| --- | ------------ | ----------- | ----------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------- |
| F1  | non-blocking | Readability | `focus/presentation/week-planning-state.response.dto.ts:22` | `kind` is typed with a literal union instead of `WeekKind` from `weeks/contracts`; follows the `project.response.dto.ts` precedent; the `enum` literal must stay | Optional: `kind!: WeekKind`                                                            |
| F2  | non-blocking | Readability | `focus/presentation/focus.controller.ts:20-24`              | `NO_STORE` and `SESSION_CODES` are now copied in a third controller (`weeks`, `workspaces`)                                                                      | Optional, later: fold into `src/common/` — touches other modules, so not in this story |
| F3  | non-blocking | Correctness | `implementation.md` → Deviations                            | `IsMonday` takes `{ max }` and uses `isCalendarDate` (spec said `IsMonday()`); justified, the observable codes match AC-2 exactly                                | None                                                                                   |

Boundaries: `focus` reaches `weeks`, `workspaces`, `identity` only through `contracts/`; `Temporal`
stays in `weeks/domain` (ADR-017); one read-only `UnitOfWork.run` (pattern 01); no `WeekLock`, no
row written. Security: `SessionGuard` + `@CurrentPrincipal()`, Workspace from `CallerWorkspace`
(ADR-011, pattern 08); no ID accepted; no logging added. Contract: generated client regenerated,
not hand-edited; no shared vectors needed (spec → Shared vectors). Scope: api and api-client only.

## Promote

- **P1** — `docs/architecture/module-map.md`, row `weeks`: append inside the delivered list, after
  "`GET /weeks/of` in `presentation/`": "; the position of a week (`WeekCalendar.positionOf`: Monday,
  Sunday, owning zone, kind current/past/future and the current Monday from one history read),
  `WeekCalendar.weekAfter` (Monday + N calendar weeks) and `isMonday` in the contract
  (US-06-01-api)"; add `EPIC-06` to its epics column.
- **P2** — `docs/architecture/module-map.md`, row `focus` (module table), full row:
  `| \`focus\` | Weekly Plans and their versions (delivered: the D40 planning range — \`PLAN_HORIZON_WEEKS\` = 4, \`isPlannable\`, \`PlanningRange.from\` in \`application/\` for the plan writes — and the read \`GET /focus/planning-state?week=<Monday>\` (kind, finalized, plannable, current and last plannable Monday; no week row written), US-06-01-api; later EPIC-06 stories add plans and versions) | delivered | EPIC-06 | ADR-012, ADR-014, ADR-017, D-06-08 |`
- **P3** — `apps/api/docs/api-patterns.md` §4, Week row, "Delivered" cell: append "; week position,
  `weekAfter` and `isMonday` (US-06-01-api)".

No pattern topic: `IsMonday` stays in `focus` until a second user (spec open point F5).

## For the human

- Spec open points for your decision: F4 — `weekAfter` read as "identity and boundaries of a week"
  under ADR-014 Ownership (D-06-08), no ADR change; F5 — `IsMonday` kept in `focus/presentation`
  rather than `src/common/`.
- F1, F2 above: optional tidy-ups; F2 would touch `weeks` and `workspaces` controllers.
- AC-6 e2e covers `session_invalid` only; `session_expired` comes from the shared `SessionGuard`,
  tested in `identity`.
- No deferred manual checks (`tests.md` has none).
- Follow-up: plan-write stories call `PlanningRange.from` and must refuse outside the range;
  export it through `focus/contracts` only when another module needs it.
