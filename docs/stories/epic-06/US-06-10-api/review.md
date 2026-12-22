---
artifact_type: review
story: US-06-10-api
layer: api
version: 3
status: APPROVED
updated_at: 2026-12-16T08:54:07Z
produced_by: story-reviewer
inputs:
  - { path: docs/stories/epic-06/US-06-10-api/story.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-10-api/context.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-10-api/spec.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-10-api/plan.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-10-api/tests.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-10-api/implementation.md, version: 3 }
  - { path: docs/stories/epic-06/US-06-07-api/spec.md, version: 3 }
verdict: PASS
---

# US-06-10-api — Review

## Verdict

PASS — F4 is resolved (`rowOf` is private again), every check passes on the rerun and each AC is
covered by a passing test; F1 and F2 stay non-blocking naming choices for the owner.

## Checks

Base `f17fb3a`; run from the repo root, in order, after implementation v3.

| Command | Exit | Result |
| --- | --- | --- |
| `pnpm db:up` | 0 | PostgreSQL + Mailpit up |
| `pnpm --filter @archipelago/api prisma:generate` | 0 | generated |
| `pnpm --filter @archipelago/web prisma:generate` | 0 | generated |
| `pnpm format:check` | 0 | clean |
| `pnpm turbo run lint typecheck test build` | 0 | 12/12 tasks; api lint 0 warnings; api 3528 tests (154 files), web 11053 (608) |
| `pnpm --filter @archipelago/api test:int` | 0 | 957 passed (95 files) |
| `pnpm --filter @archipelago/api test:e2e` | 0 | 1258 passed (53 files), `openapi.e2e-spec.ts` drift check included |
| `node scripts/pattern-check.mjs f17fb3a` | 0 | nothing found (18 files checked for comment width) |
| `node scripts/pattern-check.mjs --gate` (plan → Checks) | 0 | 0 lines to fix |
| `pnpm --filter @archipelago/api openapi:generate` + clean diff (plan → Checks) | not run | writes under `packages/api-client`; covered by the green drift case of `openapi.e2e-spec.ts` |

Web lint shows 3 warnings, all in files outside this diff (existing).

## AC coverage

Paths under `apps/api/`.

| AC | Test | Passing |
| --- | --- | --- |
| AC-1 | `list-weekly-plan-versions.spec.ts` (flags for 1 and 3 versions, Current by stored `version`); `.int-spec.ts` (v1→v3 list, order-only save keeps `version`/`confirmedAt`); repository int `findVersions` (descending, `version` after order-only save); dto spec (ISO ms); e2e (`200`, `no-store`, version 2, newest first) | yes |
| AC-2 | unit (one `summariesOf` over the union, stored allocations, live names, totals `it.each`); int (v1/v2 stable after v3, v2 `current` false, v3 order with dropped Goals last); repository int (dropped Goal after members); dto spec + e2e (exact keys, no `priority`, no `originalVersion`) | yes |
| AC-3 | unit (`null` → `version: 0`, no `summariesOf`); int (writes nothing for planned and unplanned week; other Workspace → empty); repository int (`null` both cases); e2e (no plan `200` empty, nothing created; second user empty) | yes |
| AC-4 | int (past finalized week); e2e (past, future, far-future `200`; non-Monday / malformed / text `400`; no or garbage token `401`; `no-store`) | yes |
| AC-5 | int (Completed, archived, archived-Project Goal flagged in every version, allocations unchanged; renamed Goal in v1); unit + dto spec (live flags beside stored allocation) | yes |
| contract | `openapi.e2e-spec.ts` (`listWeeklyPlanVersions`, `200` DTO with `Cache-Control`, `400`/`401` `ApiError`, no drift) | yes |

Test hashes: all 10 files listed in `tests.md` still match their SHA-256; `implementation.md` →
Test repairs: none, consistent.

## Findings

Previous blocking finding: **F4 resolved** — `weekly-plan.response.dto.ts:130` is
`function rowOf` again (base form), called only by `snapshotOf` in the same file; no test or
contract change, all test hashes unchanged.

| # | Severity | Part | File:line | Finding | Fix |
| --- | --- | --- | --- | --- | --- |
| F1 | non-blocking | Readability | `apps/api/src/modules/focus/application/weekly-plan-assembler.ts:126` | The new private `rowOf(goal, live)` in `application/` shares its name with `rowOf(row)` in `presentation/weekly-plan.response.dto.ts`, with a different signature and job (stored + live → read row vs. read row → DTO). | Optional: rename the assembler one (e.g. `planGoalRowOf`). Owner's preference. |
| F2 | non-blocking | Contract | `packages/api-client/src/generated/types.gen.ts` | The client has `WeeklyPlanVersionResponseDto` (the plan read's nested Current version, existing) beside the new `WeeklyPlanVersionsResponseDto` (this list); the two differ by one letter. Names are the spec's (Design → Response DTO). | Keep as is (spec-approved), or rename the new envelope (e.g. `WeeklyPlanHistoryResponseDto`) before US-06-10-web consumes it; a rename is a spec change. |

Reviewed and holding: Workspace from `CallerWorkspace.of(principal.userId, tx)` inside one Unit of
Work, plan read by `(workspace_id, week_start)` only, no client ID (ADR-011, pattern §8);
`findVersions` is one `$queryRaw` yielding `p.version` (spec → Persistence); schema-qualified
`app.` tables, no Prisma type past the repository; no lock, no write, no outbox; `SessionGuard`,
`@ApiBearerAuth`, `no-store` as the other focus reads (§7, §8); not paged per D-06-20 (§10);
`assemble` and the plan read's response unchanged after sharing `rowOf` and `snapshotOf`.

## Promote

- **P1** — `docs/architecture/module-map.md`, row `focus` (line 23): at the end of its
  description cell (after "… no lock, stores nothing (BR-021, D-06-19), US-06-09-api") append the
  text below; in its decisions column add `D-06-20` after `D-06-19`. Status stays `delivered`.

  > ; Version History `GET /focus/plans/{week}/versions` (`200`, `{ weekStart, timeZone, version,
  > items }`, not paged, D-06-20): every version newest first, each a whole snapshot (`number`,
  > `confirmedAt`, `original` = number 1, `current` = number equal to the plan's `version`, stored
  > Goals and Planned Attention in the plan's current position order, a dropped Goal after the
  > members, live name and state through one `summariesOf`, totals derived, no priority); one
  > statement (`findVersions`); no plan or another Workspace's plan → `version: 0`, `items: []`;
  > any Monday, no lock, stores nothing, US-06-10-api

No pattern rule: the read reuses settled patterns (03, 07, 08) and introduces none another module
must follow. Pattern §10's last bullet covers a parent-keyed aggregate "bounded by the parent's
rows"; this one is unbounded, but D-06-20 decides it for this read only (Affects: US-06-10-api,
US-06-10-web), so §10 stays as is.

## For the human

- Look at `findVersions` (`prisma-weekly-plan-repository.ts`): the inner join on
  `weekly_plan_goal_positions` drops a version Goal without a position row. Confirm and save always
  write one (D-06-11), so this holds by the writers' invariant, as the spec states; a future writer
  of versions must keep it.
- `test:int`: the implementor saw one unidentified failure in an earlier round; every review run
  (three, across two rounds) was green. A transient failure was observed once, not ruled out.
- F1 and F2 are naming choices; F2 is cheapest to settle before US-06-10-web reads the type.
- The number of versions per week is unbounded and all are returned (spec → Open points,
  D-06-20); fine for the expected users.
- No deferred manual checks (`tests.md` has none).
