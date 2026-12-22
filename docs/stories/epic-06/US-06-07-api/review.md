---
artifact_type: review
story: US-06-07-api
layer: api
version: 3
status: APPROVED
updated_at: 2026-12-15T21:37:59Z
produced_by: story-reviewer
inputs:
  - { path: docs/stories/epic-06/US-06-07-api/story.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-07-api/context.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-07-api/spec.md, version: 3 }
  - { path: docs/stories/epic-06/US-06-07-api/plan.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-07-api/tests.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-07-api/implementation.md, version: 3 }
  - { path: docs/stories/epic-06/US-06-04-api/spec.md, version: 2 }
verdict: PASS
---

# US-06-07-api — Review

## Verdict

PASS — every check passes, every AC is covered, the behavior matches the spec; F5 (b), the
owner's choice at HUMAN_ACCEPTANCE, is applied as recorded (`implementation.md` v3); F3, F4 stay
non-blocking for the owner.

## Checks

Base `10aecf9`; diff = 15 tracked files + 9 untracked (`apps/api`, `packages/api-client`).

| Command | Exit | Result |
| --- | --- | --- |
| `pnpm db:up` | 0 | postgres, mailpit healthy |
| `pnpm --filter @archipelago/api prisma:generate` | 0 | generated |
| `pnpm --filter @archipelago/web prisma:generate` | 0 | generated |
| `pnpm format:check` | 0 | all files use Prettier style |
| `pnpm turbo run lint typecheck test build` | 0 | 12/12 tasks (11 replayed from cache, api build fresh); api lint 0 warnings; api 151 files / 3503 tests, web 608 / 11053 passed. Web lint has 3 warnings, none in a file of the diff |
| `pnpm --filter @archipelago/api test:int` | 0 | 93 files, 939 passed |
| `pnpm --filter @archipelago/api test:e2e` | 0 | 51 files, 1226 passed |
| `node scripts/pattern-check.mjs 10aecf9` | 0 | nothing found (21 files checked for comment width) |
| Test hashes vs `tests.md` | — | 10 of 11 equal; `focus-plan-save.e2e-spec.ts` differs: reverting the recorded `LATER` change gives exactly the `tests.md` hash (`363b1aee…0dd989`), so the repair is that one constant |

## AC coverage

| AC | Test | Passing |
| --- | --- | --- |
| AC-1 vN+1 snapshot, Clock time, older rows unchanged | `plan-change.spec`; `save-plan-changes.spec` (substantive order, Clock, args); repository int `addVersion`; `save-plan-changes.int-spec` v1→v2→v3, last plannable week, other week untouched, all-or-nothing; e2e "a changed plan" ×3 | yes |
| AC-2 order-only, repeat, D-06-16 risk | unit order-only; repository int `reorder`; int order-only, repeat, D-06-16 overwrite (two reorders then substantive at v1 with old order), revision raised; e2e order-only + repeat | yes |
| AC-3 unchanged writes nothing | unit `unchanged`; int rows + revision + week rows equal; e2e revision equal | yes |
| AC-4 stale (below, above, no plan, repeat, race) | unit null/lower/higher/0, `addVersion` false; int below/above/repeat/no plan/other Workspace/with archived new Goal; race (1); e2e ×7 incl. simultaneous | yes |
| AC-5 retained vs newly added ineligible, races | unit retained ignored, new listed ascending, re-added treated as new; int retained ×3 with live flags, order-only retained, new + re-added indexes; race (2)–(4); e2e retained flags, `fieldErrors` new only | yes |
| AC-6 week and shape refusals, finalize race | DTO spec (vectors, `version` bounds, whitelist); int finalized, past, beyond; race (2)/(3) finalize; e2e 422 ×2, `week_finalized`, 400 ×6, whitelist, non-Monday, 401 | yes |
| AC-7 order of checks | unit call order, refOf first, range before finalize, finalize before stale, stale before eligibility; int and e2e precedence cases (foreign Goal on past week, stale on finalized, stale + archived new Goal, finalized past week) | yes |
| contract | `openapi.e2e-spec` `saveWeeklyPlan`; client regenerated (`put`, `SaveWeeklyPlan*` types only), not hand-edited | yes |

## Findings

| # | Severity | Part | File:line | Finding | Fix |
| --- | --- | --- | --- | --- | --- |
| F1 | resolved | Readability | `apps/api/src/modules/focus/presentation/focus.controller.ts:231-233` | v1: no blank line before `@Put('plans/:week')` | Done: one blank line inserted |
| F2 | resolved | Readability | `apps/api/src/modules/focus/application/save-plan-changes.ts:86,96` | v1: `stored` named both the `addVersion` boolean and the `StoredPlan` | Done: the boolean is `added`; `stored` is only the `findCurrent` result |
| F3 | non-blocking | Readability | `save-plan-changes.ts:49-66` vs `confirm-first-plan.ts:44-61` | Steps 1–4 (Workspace, `refOf` loop, `positionOf` + `planningRefusalOf` and the two throws, `assertOpen`) are a verbatim copy; the plan approved the parallel shape. Folding them touches `confirm-first-plan.ts`, outside the plan | Owner: (a) keep as is; (b) a follow-up extracting one `focus/application` helper (e.g. `openWeekFor(…)` returning `{ caller, refs }`) used by both |
| F4 | non-blocking | Readability | `focus.controller.ts:242-261` | The `400/401/403/404/422` OpenAPI decorators of `saveWeeklyPlan` repeat `confirmWeeklyPlan`'s verbatim | Owner: (a) keep; (b) one `applyDecorators` constant for the shared plan-write responses |
| F5 | resolved | Correctness | `prisma-weekly-plan-repository.ts` `lockForSave`, `save-plan-changes.ts:115` | v2: a plan row with no Current version answered `409 stale_write`. Owner chose (b) | Done: both places throw a plain `Error` → `500 internal_error`, logged once (pattern 07, "Everything else is `500 internal_error`"); same form as `weeks`/`identity` repositories; `null` from `lockForSave` now means only "no plan", as the port doc and `StalePlanWriteError` comment say; no test touched (hashes as above) |

Boundaries, security, contract and patterns hold: `focus` imports only `goals`, `weeks`,
`workspaces` contracts; no Prisma type leaves `infrastructure/`; `app` schema only; one
`UnitOfWork.run` with explicit `tx` (pattern 01); `assertOpen` before own rows, lock order week
→ plan `FOR UPDATE` → Projects → Goals `FOR SHARE` (ADR-014); ADR-012 conditional write in the
`updateMany` form; `SessionGuard` + `CallerWorkspace.of` + `refOf` per Goal (pattern 08); plan
read by the caller's `workspace_id` only; mapping only in `presentation/` via the existing
`toApiError` (pattern 07); `version` `@IsInt @Min(1) @Max(2147483647)` (pattern 01); no log call
added; no shared vector needed (ADR-004, spec). Test repair: technical only (the moved Clock
outran the access token; pattern 03 last row), recorded in `implementation.md`.

## Promote

- **P1** — `apps/api/docs/patterns/01-unit-of-work.md`, after the ADR-012 edit bullet — insert:
  "A save of a versioned resource whose part is outside its versions (a plan's order, D-06-16)
  locks the row `FOR UPDATE` and compares `version` before any other check that may refuse;
  that part alone is written without incrementing `version` (a later save at the same version
  may overwrite it), a versioned change is the conditional write above (US-06-07-api)."
  No index change (§1 exists).
- **P2** — `docs/architecture/module-map.md`, `focus` row (line 23): replace the trailing
  "; later EPIC-06 stories add new versions" with: "; save a changed plan
  `PUT /focus/plans/{week}` (`version` ≥ 1, `200`, same body as the read): a change of Goals or
  Planned Attention stores version N + 1 (`addVersion`, ADR-012 conditional write), a new order
  alone rewrites positions with no version (D41, D-06-16), an unchanged save writes nothing;
  checks `404`/`403` → range `422` → `409 week_finalized` → plan row `FOR UPDATE`, a `version`
  other than Current or no plan `409 stale_write` (D-06-17) → `lockForPlan`, refusals of Goals of
  the Current version ignored (BR-022), the rest `409` with `fieldErrors`; positions: request
  order, then the plan's other Goals in previous order (`positionsAfter`), US-06-07-api". Status
  stays `delivered`; add `D-06-16, D-06-17` to its decisions column.

## For the human

- No Deferred manual checks (`tests.md` has none).
- ADR-012 note pointing to D-06-16 (spec Out of scope, C4) is for this acceptance, not a stage.
- F3, F4 need your choice (F5 applied as (b)); neither blocks.
- Residual risk accepted in D-06-16: two order-only saves (or an order-only and a later
  substantive save) at the same `version` — the last order wins with no `409`; no version or
  allocation is lost (int test proves it).
- Lock order differs from the confirm (plan row before Goals); the spec's deadlock argument holds
  in the race tests (no other writer locks a plan row).
