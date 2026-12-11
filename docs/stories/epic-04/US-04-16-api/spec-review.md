---
artifact_type: specification_review
story: US-04-16-api
layer: api
version: 1
status: APPROVED
updated_at: 2026-12-08T22:17:55Z
produced_by: spec-reviewer
inputs:
  - { path: docs/stories/epic-04/US-04-16-api/story.md, version: 4 }
  - { path: docs/stories/epic-04/US-04-16-api/context.md, version: 2 }
  - { path: docs/stories/epic-04/US-04-16-api/clarification.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-16-api/spec.md, version: 1 }
verdict: PASS
---

# US-04-16-api — Spec review

## Verdict

PASS. The spec covers every story AC, both clarification decisions (D-04-24, C1) and every
Spec-checklist item. It stays inside `contributions` plus one `goals` contract method. The
findings below are non-blocking. F1 needs the owner's attention.

## Findings

| #   | Severity     | Area         | Spec location                      | Finding                                                                                                                                                                                                  | Fix                                                                                                                                                            |
| --- | ------------ | ------------ | ---------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| F1  | non-blocking | Faithfulness | Open points, 1st bullet            | The spec "accepts" a race in which a concurrent second request that missed the lookup is refused by the gate. D-04-24 says "never". Not blocking: the index path that D-04-24 keeps runs after the gate. | The owner accepts the window, or the plan closes it: on a gate refusal, re-run `findByRequestId` in the same `tx` and answer `200` if found, with a unit case. |
| F2  | non-blocking | Contract     | `goals` contract (C1)              | The spec says `Caller` is already exported via `goals/contracts`. `index.ts` exports only `GoalReferences` and `GoalRef`.                                                                                | Export `Caller`, or type `refOf` without it. Drop "no new export".                                                                                             |
| F3  | non-blocking | Testability  | Tests, AC-5 row                    | "takes no lock" cannot be observed as written.                                                                                                                                                           | Have another transaction hold `FOR UPDATE` on the Goal and assert `refOf` returns under a short `lock_timeout`, or drop the clause.                            |
| F4  | non-blocking | Testability  | AC-4, no `app.weeks` row           | `assertOpen` inserts `app.weeks` rows, so the assertion only proves something for a week that has no row yet.                                                                                            | Give the repeat a date in a week with no row, and assert the count is unchanged.                                                                               |
| F5  | non-blocking | Conventions  | Endpoints, `@Res({ passthrough })` | This is the first per-call `201`/`200` in the api. Later ADR-016 §3 creates will reuse it.                                                                                                               | At HUMAN_ACCEPTANCE, promote it together with the `ON CONFLICT` + reload rule (Open points, 2nd bullet).                                                       |

## Checked

- **Coverage:** OK. Story AC-1…AC-4 map to spec AC-1…AC-4. C1 maps to AC-5 and the `goals` contract section. Every clarification Spec-checklist item (status codes, step order, repository, `refOf`, tests) is present. Out of scope matches the clarification.
- **Testability:** OK, except F3 and F4. Error and edge cases (`400`, `401`, foreign or unknown `goalId`, race) each have their own case.
- **Context:** OK. I opened these in their sources: ADR-016 §3 (lines 49–67), D-04-24 (`decisions.md`), NFR-003 (BRD), epic §11 and CON-AC-40. The packet quotes match their sources.
  - NFR-003's first bullet and CON-AC-41, which sit next to quoted rules, do not bind this story. The repeat path writes nothing, and the first-request path keeps Create's `assertOpen`.
  - ADR-016 §3's browser-side bullet (`requestId` generated per dialog) is for web and is out of scope here.
- **Faithfulness:** OK, except F1. AC-4's "Project archived" and "unknown `goalId`" come from D-04-24 ("whatever its own values") with the D-04-20 and D-04-23 codes. `ON CONFLICT … DO NOTHING` plus a reload in the same `tx` is context R2 option 3. It gives the same result as ADR-016 §3 "load on violation" and is not a new convention.
- **Boundaries:** OK. `contributions` reaches `goals` only through `goals/contracts`. No Goal tables are read. No Prisma types are in DTOs. The `app` schema only. No migration (D-04-12 item 7). No cycle: `goals` does not depend on `contributions`.
- **Security:** OK. `SessionGuard` is unchanged. The lookup is scoped by the server-resolved `workspaceId` (ADR-011, NFR-002), so a foreign `requestId` reveals nothing. `requestId` is never returned or logged. No new log fields.
- **Contract:** OK. `200` is added to `createContribution` with the same `ContributionResponseDto`. `openapi:generate` is run and `test/openapi.e2e-spec.ts` checks for drift (pattern 07). No new validation rule, so no new shared vectors (ADR-004).
- **Design (web):** n/a.
- **Ops:** n/a.
- **Conventions:** OK, with F5 to promote. Nothing is invented without an ADR. ADR-016 §3 and ADR-012 Read are followed.
- **Size and quality:** OK. One endpoint behaviour, one repository method, one contract method. No speculative options and no copied rule text.
- **Risk:** OK. The spec's `normal` matches story.md and D-04-12 item 2.
