---
artifact_type: implementation_plan
story: US-06-26-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-20T21:54:51Z
produced_by: implementation-planner
inputs:
  - { path: docs/stories/epic-06/US-06-26-web/story.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-26-web/context.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-26-web/spec.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-26-web/spec-review.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-26-api/spec.md, version: 2 }
---

# US-06-26-web — Plan

## Approach

One constant (`MAX_PLAN_GOALS`) is the whole limit in `apps/web`: `usePlanForm` (Select, hint, focus after the last add) and `parseExpectedAttentionQuery` (BFF 1..N) both read it, so 5 → 100 moves both with no new branch (spec → Components). The four C1 texts change in `en.json` / `uk.json`; two doc comments are corrected. The rest is tests: five existing ones change expectation, new ones prove the six-row, 99→100 and 100-row cases. No new file, style, schema or abstraction. Every path under `apps/web/src`.

## Changes

| # | File (modify) | What and why | AC |
| - | ------------- | ------------ | -- |
| 1 | `features/focus/constants.ts` | `MAX_PLAN_GOALS` 5 → 100; doc as in spec → Components (BR-019, D46; api stays authoritative) | AC-1, AC-3 |
| 2 | `features/focus/utils/parse-expected-attention-query.ts` | doc comment only: "1 to 100 of them" (spec text) | AC-3 |
| 3 | `app/api/focus/expected-attention/route.ts` | doc comment only: "1 to 100 Goals" | AC-3 |
| 4 | `i18n/messages/en.json`, `i18n/messages/uk.json` | values of `focus.plan.form.addGoalHint`, `form.maxGoals`, `form.status.noGoals`, `empty.text` = the C1 table in spec → Strings; keys and placeholders (`{count}`, `{min}`, `{max}`) unchanged | AC-4 |

`use-plan-form.ts`, `plan-form/index.tsx` and `plan-status-line.tsx` get no change (spec → Components). Tests are in the matrix (TEST_FIRST writes them). Generated files: none.

## Impact

- Existing tests whose **expectation** changes (matrix rows `update`): `use-plan-form.spec.tsx` l. 139; `plan-form/index.spec.tsx` (`L.en` / `L.uk` `hint` and `maxGoals` literals l. 36–60, "at most 5" case l. 288, "Remove at five rows" l. 306, AC-6 Enter case l. 321 that hides the Select with five Goals); `parse-expected-attention-query.spec.ts` l. 17, 41; `route.spec.ts` l. 89–99; `week-tab-gate/weekly-plan-empty.spec.tsx` and `weekly-plan-create.spec.tsx` (the `empty.text` literal).
- Setup only: fixtures for 6 / 99 / 100 rows are built in the spec files (a local `Array.from` of `EligibleGoal` / `planGoal({ goalId, name })`), no new shared fixture (a second use does not exist). `planVersion` / `planGoal` of `src/test/fixtures/weekly-plan.ts` stay unchanged.
- Rows grow with the count (up to 100): one render pass over rows, one Expected read per selection change (existing debounced hook, one request regardless of count); the Select option list is filtered per render as today. Nothing grows by construction beyond the form's own list; nothing to note otherwise.
- Writes: unchanged bodies; a second submit, conflict and refusals follow the existing paths. Expected route stays `no-store`, no cookie write.
- Must not change: Planned field validation, status order, Total, reorder, leave guard, Enter handling, wizard files.
- Module map `focus` row ("at most 5" → "at most 100", spec-review F1): kept as the Promote item at HUMAN_ACCEPTANCE (option a): `docs/architecture/` is outside the web layer's write paths for IMPLEMENTATION.

## Patterns

| § | Topic | How the plan follows it (Changes #) |
| - | ----- | ----------------------------------- |
| 07 | bff-errors | Route logic unchanged; 0 / 101 keep `400 { code: 'validation_failed' }`, no `fieldErrors`, no api call: #1, #3 |
| 08 | file-roles | No new file; each changed file keeps its role (constant, util, route, messages): #1–#4 |
| 09 | styles | No class, token or layout change; nothing to add or reuse: none |
| 10 | localization | `en` and `uk` keys change together, parity kept, counter uses `formatInteger` and needs no plural object (ADR-020): #4 |
| 10a | form-primitives | Shared `Select` and `PlanFormHint` as today; no new primitive: none |
| 11 | bff-session | Expected read stays `no-store`, never ends a session, no cookie write: #3 |
| 12 | tests | Each case once at the lowest level; counts come from `weeklyPlanVectors.goals` of `@archipelago/shared/validation-vectors` (ADR-004), not copied; no assertion on call order: matrix |

## Decisions

- Single constant stays in `focus/constants.ts` (one limit, two readers); no config flag, no second constant for the BFF.
- No count bound added to plan body schemas or a Zod field (spec → Out of scope, R5): the api is authoritative.
- Limit-wording test (AC-4) anchors with a digit boundary: pattern `/\b(of|з) 5(?!\d)/`, plus "1–5", "at most 5", "щонайбільше 5" (spec-review F2). It iterates the strings under `focus.plan` of both message files.
- Counts in tests: 6 / 99 / 100 / 101 are taken from the vector entries (`goals.accept`, `goals.reject` by length), 99 as 100 − 1 for the boundary below.
- Next.js: the Route Handler `GET` convention is unchanged; `apps/web/node_modules/next/dist/docs/01-app/03-api-reference/03-file-conventions/route.md` (as in spec → Route). No other Next.js API used.

## AC → test matrix

| AC | Test level | Test file | Cases (incl. boundaries) |
| -- | ---------- | --------- | ------------------------ |
| AC-1 | unit (hook) | `update` `features/focus/hooks/use-plan-form.spec.tsx` | with 101 eligible Goals: `add` keeps each length of `goals.accept` (1, 2, 6, 100); `isAtMax` false at 99, true at 100; 101st `add` leaves 100 rows; `remove` at 100 → `isAtMax` false. Replaces the l. 139 "five rows" case |
| AC-1 | component | `update` `features/focus/components/plan-form/index.spec.tsx` | Select + counter still offered after six added (en, uk, ≥ 7 eligible); 99 rows + 2 eligible: choosing one → `maxGoals`, no combobox, no counter, focus on the new field; Remove brings the Select back (replaces l. 288 and l. 306 cases); 100 rows, none eligible → `maxGoals`, not `noGoalsLeft`; existing "none left" case stays (no `maxGoals`); l. 321 AC-6 Enter case: its no-Select state comes from two eligible Goals both added, expectation unchanged |
| AC-2 | component | same file | six rows, valid numbers → one `POST` with six goals in row order, `onConfirmed` once; last Expected read carries six IDs in order, each row shows its number; Edit with six → one `PUT` with opened `version` and six goals, `onSaved` once |
| AC-3 | unit | `update` `features/focus/utils/parse-expected-attention-query.spec.ts` | `goals.accept` counts 1, 2, 6, 100 → `ok` in order; `goals.reject` `[]` and 101 → `validation_failed`, no `fieldErrors`; repeated entries not looped (existing "keeps a repeated value" stays). Replaces l. 17 and l. 41 "five / six" cases |
| AC-3 | route handler | `update` `app/api/focus/expected-attention/route.spec.ts` | 100 `goalId` → one api call with 100 in order; 101 → `400 { code: 'validation_failed' }`, no call, no cookie write; the 0 cases stay. Replaces l. 89–99 |
| AC-4 | component | `update` `plan-form/index.spec.tsx` (`L` literals) | exact C1 `en`/`uk` `addGoalHint`, `maxGoals`, `status.noGoals` (1% / 100% filled) |
| AC-4 | component | `update` `week-tab-gate/weekly-plan-empty.spec.tsx`, `weekly-plan-create.spec.tsx` | exact C1 `empty.text`, en and uk |
| AC-4 | unit | same file (`plan-form/index.spec.tsx`) | every string under `focus.plan` in `en.json` / `uk.json` matches none of the anchored patterns (Decisions); one test, no new file |
| AC-1 | manual, deferred | US-06-16-ops (`tests.md` → Deferred manual checks) | plan of more than five Goals at 320 px in en and uk: no horizontal page scroll; Add a goal reached and used by keyboard after the fifth Goal. Evidence: a screenshot per locale and the keyboard steps. Next to the automated AC-1 rows |

## Checks

`pnpm turbo run lint typecheck test --filter=@archipelago/web` (web Prisma client generated first); `pnpm format:check` on changed files; `node scripts/pattern-check.mjs --gate`.
