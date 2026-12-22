---
artifact_type: review
story: US-06-18-api
layer: api
version: 2
status: APPROVED
updated_at: 2026-12-16T12:58:00Z
produced_by: story-reviewer
inputs:
  - { path: docs/stories/epic-06/US-06-18-api/story.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-18-api/context.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-18-api/spec.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-18-api/plan.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-18-api/tests.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-18-api/implementation.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-01-api/spec.md, version: 2 }
verdict: PASS
---

# US-06-18-api — Review

## Verdict

PASS. All checks pass, every AC has a passing test, and F1 is resolved. The only remaining
finding (F2) is optional.

## Previous findings

| #   | Status   | Evidence                                                                                                                                                  |
| --- | -------- | --------------------------------------------------------------------------------------------------------------------------------------------------------- |
| F1  | resolved | `planning-range.ts:31-38` is now a bare inclusive compare with a one-sentence doc comment. The Deviations section of `implementation.md` v2 reads "None". |
| F2  | open     | non-blocking; the implementor kept it on purpose                                                                                                          |

## Checks

| Command                                          | Exit | Result                                                                          |
| ------------------------------------------------ | ---- | ------------------------------------------------------------------------------- |
| `pnpm db:up`                                     | 0    | services up                                                                     |
| `pnpm --filter @archipelago/api prisma:generate` | 0    | generated                                                                       |
| `pnpm --filter @archipelago/web prisma:generate` | 0    | generated                                                                       |
| `pnpm format:check`                              | 0    | all files use Prettier style                                                    |
| `pnpm turbo run lint typecheck test build`       | 0    | 12/12 tasks; api 158 files / 3599 tests, web 608 / 11059; api lint 0 warnings   |
| `pnpm --filter @archipelago/api test:int`        | 0    | 97 files, 979 tests                                                             |
| `pnpm --filter @archipelago/api test:e2e`        | 0    | 55 files, 1311 tests                                                            |
| `node scripts/pattern-check.mjs 3cad55f`         | 0    | nothing found; 11 files checked for width, 0 lines to fix                       |
| `git diff 3cad55f -- packages/api-client` (plan) | —    | only `WeekPlanningStateResponseDto`: 3 properties, 2 `nullable`, `required` + 3 |

All checks were re-run on implementation v2. The flaky e2e failure noted in
`implementation.md` (1 of 1311) did not recur: 1311/1311 passed.

The web lint reports 3 warnings, all in files that predate this story. No web file changed.

Test file SHA-256 values match `tests.md` for all five files. There are no test repairs.

## AC coverage

| AC   | Test                                                                                                                                                                                                           | Passing |
| ---- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------- |
| AC-1 | `get-week-planning-state.spec.ts` "names the neighbours of …" (past, current, future, beyond-range); e2e current-week `toEqual`                                                                                | yes     |
| AC-2 | `planning-range.spec.ts` `withinReadableWeeks`; unit and e2e edge weeks `0001-01-01`, `0001-01-08`, `9999-12-13`, `9999-12-20`                                                                                 | yes     |
| AC-3 | `week-calendar.spec.ts` `weekEndOf`; unit "moves lastPlannableWeekEnd …"; e2e clock-move case (`2026-04-26`); OpenAPI: not nullable                                                                            | yes     |
| AC-4 | unit and e2e eleven exact keys; the existing `400`/`401`/`500`/`no-store` e2e cases, unchanged; "writes no week row" now also covers the edge weeks; `get-week-planning-state.int-spec.ts` unchanged and green | yes     |

## Findings

| #   | Severity     | Part                     | File:line                                                              | Finding                                                                                                          | Fix                                       |
| --- | ------------ | ------------------------ | ---------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------- | ----------------------------------------- |
| F1  | resolved     | Readability, Correctness | `apps/api/src/modules/focus/domain/planning-range.ts:31-38`            | The length guard was unreachable and the comment that justified it was false. v2 removes both.                   | none                                      |
| F2  | non-blocking | Readability              | `apps/api/src/modules/focus/application/get-week-planning-state.ts:49` | `readable = { first: FIRST_WEEK_START, last: LAST_WEEK_START }` is rebuilt inside the transaction on every call. | Optional: make it a module-level `const`. |

Boundaries hold:

- `Temporal` and date arithmetic stay in `weeks/domain` (ADR-017).
- `focus` imports only `weeks/contracts`, and `focus/domain` imports nothing from `weeks` (D-06-08).
- The read still runs in one `unitOfWork.run` with `CallerWorkspace.of` (§1, §8, ADR-011).
- There is no new error, row, log line or migration (R7).

Contract: the OpenAPI schema and the generated client match the spec. The two neighbours are
`string | null`, and `lastPlannableWeekEnd` is a required `string`. The spec defines no shared
vectors.

## Promote

- **P1** — `apps/api/docs/api-patterns.md` §4, the "Week" row, "Delivered / still to come" cell. In
  `week position, \`weekAfter\` and \`isMonday\` (US-06-01-api);`, insert after it:
`` `weekEndOf`(Sunday of a Monday) and`FIRST_WEEK_START`beside`LAST_WEEK_START` (US-06-18-api); ``
  This edits an existing rule and adds no new index line.
- **Module map** (`docs/architecture/module-map.md`, status stays `delivered`). Both changes are
  exact insertions rather than full rows, because the full rows do not fit this file's size
  limit.
  - `weeks` row (line 21): replace `the \`IsMonday\` validator and \`LAST_WEEK_START\` in the
    contract (US-06-11-api);`with`the \`IsMonday\` validator and \`LAST_WEEK_START\` in the
    contract (US-06-11-api); \`WeekCalendar.weekEndOf\` (the Sunday of a Monday) and
    \`FIRST_WEEK_START\` (\`0001-01-01\`) in the contract (US-06-18-api);`
  - `focus` row (line 23): after ``and `GET /focus/planning-state?week=<Monday>` (US-06-01-api);``
    insert `the planning state also names \`previousWeekStart\` / \`nextWeekStart\` (\`weekAfter\`
    ∓1, \`null\` outside \`FIRST_WEEK_START\`…\`LAST_WEEK_START\` via \`withinReadableWeeks\`) and
    \`lastPlannableWeekEnd\` (\`weekEndOf\` of the last plannable Monday), US-06-18-api;`

## For the human

- F1 is fixed. `withinReadableWeeks` is now a bare inclusive string compare, like
  `isPlannable`.
- F2 (optional): move `readable` in `get-week-planning-state.ts:49` to a module-level `const`.
  Keep it or change it at acceptance.
- The two neighbours are nullable only at `0001-01-01` (previous) and `9999-12-20` (next), per C1.
  US-06-19-web has to handle `null` there.
- There are no deferred manual checks: `tests.md` has none.
- Residual risk: none found. The read is unchanged apart from three added fields, and it has no
  web consumer yet.
