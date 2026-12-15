---
artifact_type: review
story: US-06-02-api
layer: api
version: 2
status: APPROVED
updated_at: 2026-12-15T15:20:48Z
produced_by: story-reviewer
verdict: PASS
inputs:
  - { path: docs/stories/epic-06/US-06-02-api/story.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-02-api/context.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-02-api/spec.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-02-api/plan.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-02-api/tests.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-02-api/implementation.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-01-api/spec.md, version: 2 }
---

# US-06-02-api — Review

## Verdict

PASS — every check passes, every AC is covered by a passing test, and the three blocking findings
of v1 (F1–F3) are resolved; no new finding.

## Checks

Base `2d4e26a`; repo root; run after the round-2 edits (`implementation.md` v2).

| Command | Exit | Result |
| --- | --- | --- |
| `pnpm db:up` | 0 | containers up |
| `pnpm --filter @archipelago/api prisma:generate` | 0 | generated |
| `pnpm --filter @archipelago/web prisma:generate` | 0 | generated |
| `pnpm format:check` | 0 | clean |
| `pnpm turbo run lint typecheck test build` | 0 | 12/12 tasks; api lint 0 warnings 0 errors; api 139 files, 3250 passed; web 608 files, 11053 passed (3 web lint warnings, files outside the diff) |
| `pnpm --filter @archipelago/api test:int` | 0 | 84 files, 840 passed |
| `pnpm --filter @archipelago/api test:e2e` | 0 | 48 files, 1124 passed (incl. `focus-plans`, `openapi` drift) |
| `node scripts/pattern-check.mjs 2d4e26a` | 0 | nothing found; 27 files checked for comment width, 0 lines |
| SHA-256 of the 13 `tests.md` files | — | 12 match; `confirm-weekly-plan.request.dto.spec.ts` differs (recorded repair, below) |

Test repair: the DTO spec is untracked, so no byte diff against the TEST_FIRST copy exists. Its
helpers `goalOf`/`bodyOf` read `rest.length` (line 19 comment); a default parameter does swallow
an explicit `undefined`, so the recorded repair is technical; expectations unchanged, 66 tests
(= the 66 red-run failures). The file was last written before v1 of this review: round 2 left
it as reviewed then.

Round 2 re-read: `git diff` of `monday.validator.ts`, `week-planning-state.query.dto.ts`,
`goal-references.ts`; `weekly-plan.params.dto.ts`, `weekly-plan-repository.ts`,
`weekly-plan.response.dto.ts` in full. `9999-12-20` now appears once in `apps/api/src` (outside
specs); the focus DTOs take every Planned Attention and Goal-count bound from
`focus/domain/weekly-plan.ts`; `packages/api-client` diff is unchanged (OpenAPI still `minimum`
1, `maximum` 100).

## AC coverage

| AC | Test | Passing |
| --- | --- | --- |
| AC-1 | `weekly-plan.spec.ts`; `confirm-first-plan.spec.ts` (lock order, one tx, Clock, request order); `goal-references.spec.ts` `lockForPlan`; repo int "[c, a, b]" rows and positions; use-case int "stores the plan"; e2e "201 … [c, a, b]", "confirmedAt"; revision-trigger catalog int | yes |
| AC-2 | DTO spec over `weeklyPlanVectors` (66 cases, exact keys + codes, transport, `version`); e2e validation `it.each`, whitelist, non-object body; nothing stored | yes |
| AC-3 | `weekly-plan.spec.ts`; use-case unit totals; e2e `[40,30,20]` → 90/10/true and `[100]` → 0/false | yes |
| AC-4 | repo int existing plan → `null`, other Workspace; use-case int race + repeat; e2e second confirm, repeat, simultaneous, Workspace B → `201` A unchanged | yes |
| AC-5 | use-case unit first failing `refOf` stops; int foreign/unknown/first decides; e2e `404`, `403`, both orders, nothing stored | yes |
| AC-6 | `weekly-plan.params.dto.spec.ts`; e2e session `it.each` (`401`) and `week` values with a valid body | yes |

## Findings

v1 findings, re-checked:

| # | Severity | Status | Evidence |
| --- | --- | --- | --- |
| F1 | blocking | resolved | `weekly-plan-repository.ts` starts at its import; no `STUB` / `not implemented` left under `focus/` or in `goal-references.ts` (grep, non-spec files) |
| F2 | blocking | resolved | `LAST_WEEK_START` and its comment only in `monday.validator.ts:5-6` (exported); both DTOs import it |
| F3 | blocking | resolved | `goal-references.ts:24-29`: the refusal is named for `lockForNew`/`lockForExisting`; `lockForPlan` only locks |
| F4 | non-blocking | resolved | `weekly-plan.response.dto.ts:12-16` uses `MIN_/MAX_PLANNED_ATTENTION` |

New findings:

| # | Severity | Part | File:line | Finding | Fix |
| --- | --- | --- | --- | --- | --- |
| F5 | non-blocking | Correctness | `implementation.md` → Deviations | "None", while round 2 changed `monday.validator.ts` and `week-planning-state.query.dto.ts`, outside plan Changes. Justified by F2 and listed in Changes | None needed |
| F6 | non-blocking | Readability | `goal-references.ts:25` | Class comment names `focus` but cites only the Contribution rules (BR-014, D-04-08) | Optional: add BR-019 / D-06-01 at the next edit |

Checked and fine: layering (`focus` → `goals`/`weeks`/`workspaces`/`identity` contracts only; no
cross-module repository; no Prisma type in DTOs); one `UnitOfWork.run`, no catch; ADR-014 order
(`assertOpen` → Projects asc → Goals asc → own rows), `refOf` before any lock; `ON CONFLICT DO
NOTHING` → `409 stale_write`, no `P2010` catch; `week_start` raw SQL only; composite FKs,
`uuidv7()`, RESTRICT, CHECKs and four revision triggers in a non-destructive `--create-only`
migration; Workspace from session only; `403` without detail; no log calls, no secrets; OpenAPI
and client regenerated (e2e drift green); vectors at the ADR-004 path with rule IDs, iterated by
the DTO spec; scope limited to `apps/api`, `packages/shared`, `packages/api-client`.

## Promote

- **P1** — `apps/api/docs/patterns/01-unit-of-work.md`, after the `version` edit bullet (line 23),
  insert:
  `- The first create of a versioned resource keyed by a natural key (a week's plan) carries
  \`version: 0\` (\`@IsInt @Min(0) @Max(0)\`, ADR-012 One name) and inserts with
  \`ON CONFLICT (<natural key>) DO NOTHING RETURNING\`; no row back, a repeat included, is
  \`409 stale_write\` (ADR-016 §1), not re-read into \`200\` as a \`requestId\` create. No
  \`P2010\` catch, no retry (US-06-02-api).`
- **Module map** `docs/architecture/module-map.md`, replace the `focus` row:
  `| \`focus\` | Weekly Plans and their versions: the D40 planning range (\`PLAN_HORIZON_WEEKS\` = 4, \`isPlannable\`, \`PlanningRange.from\`) and \`GET /focus/planning-state?week=<Monday>\` (US-06-01-api); confirm the first plan \`POST /focus/plans/{week}\` (\`version: 0\`; tables \`weekly_plans\`, \`weekly_plan_versions\`, \`weekly_plan_version_goals\`, \`weekly_plan_goal_positions\`; order in position rows apart from versions, D-06-11; \`weeks\` \`assertOpen\`, then \`goals\` \`lockForPlan\`, then the insert in one transaction; an existing plan or a lost race → \`409 stale_write\`; Needs Review derived, not stored), US-06-02-api; later EPIC-06 stories add the read, refusals and new versions | delivered | EPIC-06 | ADR-012, ADR-014, ADR-016, ADR-017, D-06-08, D-06-09, D-06-11 |`
- **Module map**, `goals` contract bullet (line 33), append: `lockForPlan` takes the `GoalRef`s
  `refOf` answered and locks the distinct Projects (`lockOfChild`) then the Goals (`FOR SHARE`),
  each in ascending ID, with no lifecycle or date check; `refOf` also serves `focus`
  (US-06-02-api).

## For the human

- Spec-review F3 (open): `lockForPlan` trusts the `projectId` from `refOf` (a Goal never changes
  Project); the alternative is to resolve and compare inside `goals`, as `lock()` does.
- Known gaps by spec A1 until US-06-04-api: a past or beyond-range week and an ineligible Goal are
  stored; a finalized week answers `500` (`WeekFinalizedError` unmapped). The epic must not merge
  into `dev` before US-06-04-api is accepted.
- No `(plan_id, position)` unique (spec Open points); US-06-07-api's reorder must keep 1…n.
- No deferred manual checks.
