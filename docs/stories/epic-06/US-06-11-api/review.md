---
artifact_type: review
story: US-06-11-api
layer: api
version: 2
status: APPROVED
updated_at: 2026-12-16T11:10:16Z
produced_by: story-reviewer
inputs:
  - { path: docs/stories/epic-06/US-06-11-api/story.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-11-api/context.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-11-api/spec.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-11-api/plan.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-11-api/tests.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-11-api/implementation.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-10-api/spec.md, version: 2 }
verdict: PASS
---

# US-06-11-api — Review

## Verdict

PASS — every check passes, every AC is covered, and the one blocking finding of v1 (F1) is
resolved; F2 stays non-blocking.

Previous round (v1): F1 `resolved` — `shareGoalOf` spreads `goalOf`, `plannedGoalOf` spreads
`shareGoalOf`; each mapper is still an explicit whitelist checked against its DTO (`satisfies` or
a return type), and R stays green.

## Checks

| Command | Exit | Result |
| ------- | ---- | ------ |
| `pnpm db:up` | 0 | up |
| `pnpm --filter @archipelago/api prisma:generate` | 0 | generated |
| `pnpm --filter @archipelago/web prisma:generate` | 0 | generated |
| `pnpm format:check` | 0 | all files match |
| `pnpm turbo run lint typecheck test build` | 0 | 12/12 tasks (11 cached); api unit 158 files, 3578 passed; web 608 files, 11059 passed; api lint 0 warnings, 0 errors; web lint's 3 warnings are outside the diff (no web file changed) |
| `pnpm --filter @archipelago/api test:int` | 0 | 97 files, 979 passed |
| `pnpm --filter @archipelago/api test:e2e` | 0 | 54 files, 1275 passed (drift check of `openapi.json` green) |
| `node scripts/pattern-check.mjs fccb82f` | 0 | nothing found |
| plan → Checks: boundary grep | — | `analytics` non-test files import other modules only via `contracts/` (and `*.module.ts`); only `app.module.ts` imports `analytics`; no `focus/presentation` import outside `focus` |
| plan → Checks: `openapi:generate` no diff | not run | would write to `packages/api-client`; the e2e drift test (O) stands as the evidence |

Test hashes: all 9 files match `tests.md`. The five changed contributions fakes match
`implementation.md` → Test repairs (a rejecting `minutesByGoal` stub, technical only).

## AC coverage

| AC | Test | Passing |
| -- | ---- | ------- |
| AC-1 | D tracked/order; A range, zone, one `summariesOf`, live fields; M week bounds, any Goal state; G live state on every row kind, zone | yes |
| AC-2 | D shares `100*m/t`, planned 0 → `0`, order; R key lists; G order-only save keeps `current.version`; E values | yes |
| AC-3 | D, B, G Original-only Goal → Focus / Unplanned; one version equal | yes |
| AC-4 | D, R, A, G, E tracked 0: minutes 0, shares `null` | yes |
| AC-5 | D, R, M, G, E no plan → `null` versions; other Workspace → zeros | yes |
| AC-6 | G add / edit / move / delete → next read; `planRowsOf`, `weekRowsOf` unchanged | yes |
| AC-7 | A caller `tx`, no Unit of Work; G finalized week, contract = use case; E 200 past/future/far-future, `no-store`, 400 ×4, 401 ×2; O contract | yes |

## Findings

| # | Severity | Part | File:line | Finding | Fix |
| - | -------- | ---- | --------- | ------- | --- |
| F1 | resolved (v2) | Readability | `apps/api/src/modules/analytics/presentation/week-attention.response.dto.ts:131-162` | `goalOf`, `shareGoalOf` and `plannedGoalOf` repeat the same six-field block (`goalId` … `minutes`); a repeated block to fold (story-reviewer → Verdict) | `shareGoalOf = (g) => ({ ...goalOf(g), actual: g.actual })`; `plannedGoalOf = (g) => ({ ...shareGoalOf(g), plannedAttention: g.plannedAttention })`. Still an explicit whitelist, so R "does not copy a field beyond the contract" stays green |
| F2 | non-blocking | Readability | `apps/api/src/modules/analytics/application/week-attention.ts:86` | `versionOf(version: typeof figures.original)` names a type by a local variable | type it `VersionFigures \| null` from `../domain/week-attention.js`; owner's choice |

Checked and in order: domain pure (no NestJS, Prisma, Temporal); `WeekAttention.of` takes the
caller's `tx` and opens no Unit of Work, `GetWeekAttention` one `UnitOfWork.run` (pattern 01);
`SessionGuard` + `@CurrentPrincipal()` from `identity/contracts`, Workspace from `CallerWorkspace`
(pattern 08, ADR-011); `minutesByGoal` filters `workspace_id`, no Goal join, `bigint` → `Number`;
`IsMonday` and `IsCalendarDate` reused, `original`/`current` in the pattern 07 `allOf` nullable
form; no `limit`/cursor (pattern 10, an aggregate); no Prisma type in a DTO or contract; no date
arithmetic in `analytics` (ADR-017); nothing logged, nothing written. `weekOf` for a Monday before
the first timezone entry falls back to the earliest entry (`timeZoneOfWeek`), as the focus reads
do, so AC-7 "any valid Monday" holds.

## Promote

**P1** — `apps/api/docs/patterns/07-http-errors.md`, after the `IsCalendarDate` line (topic §7
exists, no index entry):

```markdown
- A week path or query parameter (a Monday) uses `IsMonday({ max: LAST_WEEK_START })` from `weeks/contracts` with `IsCalendarDate({ max: LAST_WEEK_START })`; never rebuilt or imported from another module's `presentation/` (ADR-014, US-06-11-api).
```

**P2** — `docs/architecture/module-map.md`, api table, the `analytics` row becomes:

```markdown
| `analytics`     | The attention calculation: `WeekAttention.of({ caller, weekStart }, tx)` in `contracts/` (one week per call, caller's `tx`): tracked minutes, each Goal's minutes and, per Original (number 1) and Current (number = plan `version`), Focus / Unplanned minutes and unrounded shares; `null` versions without a plan, `null` shares at 0 tracked; live Goal state through one `summariesOf`; stores nothing; the read `GET /analytics/weeks/{week}/attention` (`200` any Monday, `no-store`, no `403`/`404`), US-06-11-api; EPIC-07 adds the Dashboard read models | delivered | EPIC-06, 07         | ADR-011, ADR-014, ADR-017, D-06-23 |
```

**P3** — same file, end of the `contributions` row's Owns cell, append:

```markdown
; `ContributionMinutes.byGoal({ workspaceId, from, before }, tx)` in `contracts/`: minutes per Goal over a date range, any Goal state, Workspace-scoped (US-06-11-api)
```

**P4** — same file, end of the `focus` row's Owns cell, append:

```markdown
; `PlanBaselines.of({ workspaceId, weekStart }, tx)` in `contracts/`: the Original and Current version's Goals and Planned Attention in plan order, `null` without a plan (US-06-11-api)
```

**P5** — same file, `weeks` row, after "`isMonday` in the contract (US-06-01-api)" insert:

```markdown
; the `IsMonday` validator and `LAST_WEEK_START` in the contract (US-06-11-api)
```

**P6** — same file, replace the paragraph "Expected, settled in the specification…" with:

```markdown
- `analytics` reads through the contracts of `contributions`, `focus`, `goals`, `weeks` and `workspaces`, and none of them imports `analytics`; `reflections` reuses `WeekAttention` (EPIC-06 §8, EPIC-08 §5.1, D-06-23).
```

## For the human

- Process: IMPLEMENTATION ran `git mv` for `monday.validator.ts`, so that rename is staged in the
  index (a Git write the stage contract forbids). Harmless for the commit, but the orchestrator
  should know the index is not clean.
- `PlanBaselines` throws a plain `Error` (→ `500`) if a plan lacks version 1 or its Current
  number; an invariant breach, like `summariesOf` on a missing Goal.
- `findVersions` reads every version to pick two (spec → Open points); fine at ≤5 Goals per
  version, a later optimization.
- No deferred manual checks.
