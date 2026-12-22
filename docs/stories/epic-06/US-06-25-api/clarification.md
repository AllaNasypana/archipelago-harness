---
artifact_type: clarification
story: US-06-25-api
layer: api
version: 1
status: APPROVED
interview: done
updated_at: 2026-12-20T16:39:17Z
produced_by: story-clarifier
inputs:
  - { path: docs/stories/epic-06/US-06-25-api/story.md, version: 2 }
---

# US-06-25-api — Clarification

## Questions

### Q1 [rules] — Do the other two BR-019 rules join the domain function

- **Status:** answered
- **Question:** BR-019 and D-06-10 list four shape rules (1–5 Goals, no Goal twice, each Planned
  Attention an integer 1–100, total ≤ 100); D-06-34 and the owner's words name only the count and
  the total. Do "no Goal twice" and "each Planned Attention an integer 1–100" join the same
  domain function?
- **Why it matters:** the function's inputs, its refusal cases, AC-1's boundaries and the unit
  cases of AC-1…AC-3 grow by two rules if yes.
- **Recommended:** No — count and total only, as D-06-34 decided. Below the DTO the other two
  already have a database line (CHECK `planned_attention BETWEEN 1 AND 100`, unique Goal per
  version and per plan), while count and total have none.
- **Answer:** "Ні, лише кількість і сума (рекомендовано)"
- **Decision:** The domain function checks the count (1–5 Goals) and the total Planned Attention
  (≤ 100) only; "no Goal twice" and "each Planned Attention an integer 1–100" stay with the DTO
  and the database constraints.

## Decisions

- C1 (Q1): the one `focus/domain` function checks the count (1–5) and the total (≤ 100) only, as
  D-06-34 states.

## Assumptions

- None.

## Out of scope

- "No Goal twice" and "each Planned Attention an integer 1–100" in the domain function: they stay
  in the request DTO (D-06-10) with their database line (unique indexes, CHECK).
- Any change to the DTO checks, the HTTP answers, OpenAPI or the generated client (AC-4).
- The Expected read query DTO, which also reads the count constants (a read, D-06-15).

## Needs an ADR

- None.

## Spec checklist

- The domain function: its name, input (`PlanGoal[]` or the allocations), the two refusals (count
  outside 1–5, total above 100), built on the constants of `domain/weekly-plan.ts` and
  `planTotalsOf`, no second copy of a limit.
- The refusal: its class in `domain/errors.ts`, its `code`, and what `toApiError` does with it
  (ADR-008 Mapping, D-06-10), given that over HTTP the DTO answers first.
- Where `ConfirmFirstPlan` and `SavePlanChanges` call it: before anything is stored and ahead of
  the D-06-14 / D-06-17 chain, so the HTTP order of refusals is unchanged.
- Boundaries: 0, 1, 5, 6 Goals; totals 100 and 101.
- Test levels: AC-1 in the `domain/` spec; AC-2, AC-3 in the use-case specs with fakes (nothing
  reaches `createFirst` / `addVersion` / `reorder`); AC-4 is the existing DTO, integration, e2e
  and OpenAPI suites run unchanged, and an empty `packages/api-client` diff.
- Existing fixtures that call a use case directly (use-case specs, int-specs,
  `test/support/analytics-test-module.ts` callers) stay within the limits.
- Authorization, Workspace scoping and concurrency: unchanged, stated as such.

## Story changes

Edits to story.md, applied after confirmation:

- Notes: the sentence "Candidate question for CLARIFICATION: … join the same function." is
  replaced by: "Out of scope (clarification Q1): the other BR-019 rules (distinct Goals, each
  Planned Attention an integer 1–100) stay with the DTO and the database constraints; the
  function checks the count and the total only."
- ACs unchanged.
