---
artifact_type: review
story: US-06-26-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-20T22:08:44Z
produced_by: story-reviewer
inputs:
  - { path: docs/stories/epic-06/US-06-26-web/story.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-26-web/context.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-26-web/spec.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-26-web/plan.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-26-web/tests.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-26-web/implementation.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-26-api/spec.md, version: 2 }
verdict: PASS
---

# US-06-26-web — Review

## Verdict

PASS — every check passes, each AC has a passing test, the diff is the plan (one constant, two doc comments, four `en`/`uk` values) and the one test repair is technical and recorded.

## Checks

| Command | Exit | Result |
| ------- | ---- | ------ |
| `pnpm db:up` | 0 | postgres, mailpit healthy |
| `pnpm --filter @archipelago/api prisma:generate` | 0 | generated |
| `pnpm --filter @archipelago/web prisma:generate` | 0 | generated |
| `pnpm format:check` | 0 | all files formatted |
| `pnpm turbo run lint typecheck test build` | 0 | 12/12 tasks; web 740 test files passed, api 166 |
| `pnpm --filter @archipelago/web test:int` | 0 | 22 files, 379 tests passed |
| `node scripts/pattern-check.mjs 581befb` | 0 | nothing found, 0 lines |
| `node scripts/pattern-check.mjs --gate` (plan → Checks) | 0 | 8 files, 0 lines |
| `pnpm exec eslint` on the 8 changed `.ts`/`.tsx` files (apps/web) | 0 | no warning, no error |

## AC coverage

Paths under `apps/web/src/features/focus/` unless stated.

| AC | Test | Passing |
| -- | ---- | ------- |
| AC-1 | `hooks/use-plan-form.spec.tsx`: "keeps every add up to %i rows" (vector lengths 1, 2, 6, 100; `isAtMax` only at 100), "adds no 101st row … after a Remove"; `components/plan-form/index.spec.tsx` → PlanForm limits: Select and counter after the sixth Goal (en, uk), limit hint at the 100th Goal with focus on its field (en, uk), Select back after Remove at 100, limit hint not none-left at 100 rows (en, uk), none-left below 100 (en, uk); AC-6 Enter case reworked to the none-left branch. 320 px / keyboard: deferred | yes |
| AC-2 | `plan-form/index.spec.tsx`: "posts six Goals in row order and reads their Expected in that order", "sends the opened version and six Goals in row order, then calls onSaved" | yes |
| AC-3 | `utils/parse-expected-attention-query.spec.ts` (accept/reject count vectors of `weeklyPlanVectors.goals`, repeated entries left to the api); `apps/web/src/app/api/focus/expected-attention/route.spec.ts` (100 forwarded once in order; 0, other keys, 101 → 400, no api call, no cookie write) | yes |
| AC-4 | `plan-form/index.spec.tsx` `L`/`T` literals (`addGoalHint`, `maxGoals`, `status.noGoals`) and "has no 1–5, of 5 or at most 5 under focus.plan" (en, uk); `components/week-tab-gate/weekly-plan-create.spec.tsx` (`empty.text`, en, uk) | yes |

## Findings

| # | Severity | Part | File:line | Finding | Fix |
| - | -------- | ---- | --------- | ------- | --- |
| F1 | non-blocking | Test design | `plan-form/index.spec.tsx` (edit six) | AC-2 says the Expected read carries six IDs "in both" Create and Edit; only the Create test asserts it. The read is the same hook in both modes (`usePlanForm` → `useExpectedAttention`), so the Create case covers it once (§5.2 Tests). | None needed; noted for the trace. |

Notes from the review (no finding):

- Test repairs: four test files match their `tests.md` hashes. `plan-form/index.spec.tsx` differs; with its three `queryAllByRole(…).not.toHaveLength(0)` lines put back to `queryByRole(…).not.toBeNull()` it hashes to the recorded `f06b5569…`, so the recorded repair is the only change. It is technical: the shared `Select` exposes two `combobox` roles (trigger and hidden native select), on which `queryByRole` throws; the expectation (a Select offered after five rows) is unchanged.
- Strings: the four values equal spec → Strings (C1) in `en` and `uk`; keys and placeholders unchanged; no remaining "1–5" / "of 5" / "at most 5" / "з 5" / "щонайбільше 5" in either message file (grep). No line under the Select names a number (D-06-38).
- Contract: the BFF bound 1..100 equals US-06-26-api (D-06-37, `weeklyPlanVectors.goals` 100 accepted / 101 refused); the tests import the vectors (ADR-004), no copied count cases.
- Boundaries/security: no new call, route, cookie or session path; Expected route logic unchanged (`no-store`, no cookie write, `bffErrorResponse`); the plan bodies keep no count bound, the api is authoritative (spec → Out of scope).
- Data access: up to 100 rows render in one pass; one debounced Expected read per selection change, URL of at most 100 UUIDs (well under URL limits). Nothing grows past the form's own list.
- Concurrency: no write path changed; POST/PUT bodies, `version` and `409 stale_write` handling as before.
- Framework: no Next.js API added; the Route Handler convention doc cited in the plan exists.
- Patterns §07–§12, §10a: nothing in the diff breaks them; `MAX_PLAN_GOALS` stays the one limit in `constants.ts` (§8).

## Promote

- P1 — `docs/architecture/module-map.md`, row `focus` (status `delivered` unchanged): replace the fragment ``rows from the shared `Select`, at most 5,`` with ``rows from the shared `Select`, at most 100, the lines under it naming no upper limit (US-06-26-web, D-06-37, D-06-38),``; in the same row replace ```GET /api/focus/expected-attention?goalId=…` (no `withSameOrigin`, `no-store`,`` with ```GET /api/focus/expected-attention?goalId=…` (1 to 100 Goal IDs, no `withSameOrigin`, `no-store`,``.

No pattern topic: the story settles no convention another feature must follow.

## For the human

- Deferred to the epic's verification pass: 1 check(s), `tests.md` → Deferred manual checks (320 px with more than five rows in `en`/`uk`; Select by keyboard after the fifth Goal).
- Look at the C1 wording in the UI once: the counter "Goals selected: {count}." / "Обрано цілей: {count}." under the Select at 0–99 rows, and the hint "This plan cannot take more goals." that replaces the Select only at 100 rows.
- Residual risk: a plan of many rows makes the Edit form long; layout below `sm` is unchanged and is covered by the deferred 320 px check.
