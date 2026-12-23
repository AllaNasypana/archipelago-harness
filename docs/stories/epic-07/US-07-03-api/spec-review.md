---
artifact_type: specification_review
story: US-07-03-api
layer: api
version: 2
status: APPROVED
updated_at: 2026-12-23T11:10:11Z
produced_by: spec-reviewer
verdict: PASS
inputs:
  - { path: docs/stories/epic-07/US-07-03-api/story.md, version: 1 }
  - { path: docs/stories/epic-07/US-07-03-api/context.md, version: 1 }
  - { path: docs/stories/epic-07/US-07-03-api/clarification.md, version: 1 }
  - { path: docs/stories/epic-07/US-07-03-api/spec.md, version: 2 }
  - { path: docs/stories/epic-07/US-07-02-api/spec.md, version: 1 }
---

# US-07-03-api — Specification review

## Verdict

PASS — F1 is resolved: two Tests rows now observe the generated types, and the generator behaves as
the spec says. No blocking finding is open.

## Findings

| # | Severity | Area | Spec location | Finding | Fix |
| --- | --- | --- | --- | --- | --- |
| F1 | blocking, **resolved** in spec v2 | Tests | Tests, "generated types are current" and "generated union" | v1 had no row that could observe the regenerated client. The first new row fails when `openapi.json` is committed without regenerated types; the second fails when `insights` or a `kind` loses its union or literal | — |
| F2 | non-blocking, still open | Contract | Response DTO table; Tests, "Response DTO: OpenAPI union" | Which bounds the OpenAPI schema declares is now answered, but only in Feedback addressed, and the OpenAPI row still asserts none. Declared: `minimum` / `maximum` on `unallocated` (1, 99) and `plannedAttention` (1, 100); none on the shares and `deviation` | No new spec round needed: PLANNING lets the OpenAPI row assert these bounds, as US-07-02-api does for `progress` |

## Checked

- **Coverage:** OK. Story AC-1 to AC-5, C1 and every Spec-checklist item are in the spec.
- **Testability:** OK. Threshold, tie, cap, empty list and no plan are each observable.
- **Tests:** F1 resolved, F2 open. Checked for the new rows with the pinned `@hey-api/openapi-ts`
  0.99.0, output outside the repository:
  - The committed `openapi.json` gives today's `types.gen.ts` byte for byte. `index.ts` differs in
    one line, which ends in `./types.gen`. `src/generated` was not written.
  - The same document with the four schemas and `insights` added as the spec describes gives
    `Array<A | B | C | D>` of the four types, each with its one literal `kind`.
  - The figures of the other rows (−20 and −26.7; −15 and +10; 4001 of 10000; the tie; the cap)
    follow from the fixtures, and the existing tests the spec names exist.
- **Context:** OK. BR-025, BR-027, D55, epic §5 Insights Rules 1–6 and AD-AC-38 to 40, 45 and 46
  opened again: the quotes agree with the source.
- **Faithfulness:** OK. The v2 changes add tests and notes only; no AC or rule changed.
- **Boundaries:** OK. Pure functions in the `analytics` domain; `focus`, `WeekAttention.of` and the
  attention route are unchanged. The new rows read the generated files and run the generator; the
  api gets no import of or dependency on `@archipelago/api-client` (AGENTS.md §4.1).
- **Security:** OK. Authorization stated as unchanged; no ID accepted; no log added.
- **Contract:** F2. No input, so no shared vectors.
- **Conventions:** OK. The union is the human's choice (Q1), not a new project-wide rule.
- **Size and quality:** OK. No new query, table or layer.
- **Risk:** OK. `normal`: one module, no write, no security change (D-07-01 item 2).
