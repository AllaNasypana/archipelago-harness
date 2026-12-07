---
artifact_type: specification_review
story: US-03-09-api
layer: api
version: 1
status: APPROVED
updated_at: 2026-12-04T07:50:44Z
produced_by: spec-reviewer
inputs:
  - { path: docs/stories/epic-03/US-03-09-api/story.md, version: 2 }
  - { path: docs/stories/epic-03/US-03-09-api/context.md, version: 1 }
  - { path: docs/stories/epic-03/US-03-09-api/clarification.md, version: 1 }
  - { path: docs/stories/epic-03/US-03-09-api/spec.md, version: 1 }
verdict: PASS
---

# US-03-09-api — Spec review

## Verdict

PASS. The spec covers every story AC and clarification decision (C1–C3) and keeps to the `goals`
module boundaries. It is testable at unit, integration and e2e level. None of the findings blocks it.

## Findings

| # | Severity | Area | Spec location | Finding | Fix |
| --- | --- | --- | --- | --- | --- |
| F1 | non-blocking | Conventions | Response DTO, Open points (A1) | ADR-013 says "One envelope for every list endpoint". The spec does not use it, citing the owner's answer to clarification Q2 ("No cursor"). The ADR's context and decision talk about lists of rows (Contributions, Progress History, Projects, Goals) and never mention aggregates, so reading A1 as a scope limit is defensible. An owner's decision covers it, so it is not invented. Later aggregate reads will meet the same question. | At HUMAN_ACCEPTANCE the human confirms A1. Promote it as one line in pattern 10 or as an ADR-013 note, e.g. "an aggregate read model keyed by a parent ID and bounded by the parent's rows is not a list endpoint: `{ items }` without a cursor". This keeps it from being decided again story by story. |
| F2 | non-blocking | Testability | AC-5 | AC-5 joins two checks that can fail separately: the route is not captured by `:id`, and the OpenAPI document has no drift. | Plan: give each check its own test row (e2e route test and `openapi.e2e-spec.ts`). |
| F3 | non-blocking | Size and quality | Persistence | The SQL selects `project_id::text AS project_id` and then `ORDER BY project_id`. PostgreSQL resolves that name to the text output column, not to the uuid. For canonical lowercase UUIDs the order comes out the same, so behaviour holds, but the phrase "sort by `project_id` as `uuid`" does not match the statement. | Implementor: either order by the uuid column explicitly or drop "as `uuid`". The integration test on order (spec Tests row) catches either way. |
| F4 | non-blocking | Size and quality | Tests, Integration row | "a Project of Goals under an archived Project counted" is garbled. The intent (the count ignores the Project's archive state, AC-1, R1) is clear from AC-1. | Plan: word the row as "Goals of an archived Project are counted". |

## Checked

- **Coverage:** OK. Story AC-1→spec AC-1, AC-2→AC-2 + AC-3, AC-3→AC-4. C1, C2 and C3 plus every
  Spec-checklist item are covered: route before `:id`, SessionGuard, DTO `minimum: 1`, ordering,
  why ADR-013 does not apply, and the three test levels.
- **Testability:** OK. Error (AC-4) and edge cases (AC-2 absent, AC-3 empty `items`) have their own AC. See F2.
- **Context:** OK. Quotes checked against their sources: FR-013 (BRD l.437–441), PRJ-BR-012 /
  PRJ-AC-012 / EPIC-02 §7 / §8 row, D-03-04 (epic-03 decisions) and ADR-013 Response / Unpaged
  lists all match. Nothing next to them binds this story beyond what the packet quotes. D-02-01's
  `0` replacement and ADR-019 gate are the web story's job (Out of scope).
- **Faithfulness:** OK. Nothing is added beyond story, rules and C1–C3. `session_expired` in AC-4
  comes from pattern 08. Counting every status and archive state follows BR-010 / PRJ-BR-012.
- **Boundaries:** OK. Module `goals` only. No `projects` call (D-03-04, C3), so no new dependency.
  The read goes through Unit of Work and `CallerWorkspace` (pattern 08). The DTO is a plain read
  model, not a Prisma type. `app.goals` only. No side effects.
- **Security:** OK. SessionGuard is on the endpoint. The Workspace comes only from the principal and
  no Workspace ID is accepted (ADR-011 Resolution, Lists). There is no `403` path and no log call.
- **Contract:** OK. No validated input, so no shared vectors. The OpenAPI operation `countGoals` is
  regenerated and checked for drift in `openapi.e2e-spec.ts`, and the web client is regenerated in
  US-03-09-web.
- **Design / Ops:** not applicable (api).
- **Conventions:** F1. Every other convention follows existing ADRs: ADR-005 (uuid), ADR-008
  (`ApiError`), ADR-011.
- **Size and quality:** small story, no speculative options. See F3 and F4. The SQL fragment is a
  schema-level hint, which is acceptable.
- **Risk:** `normal` in both story and spec. It is a read-only endpoint with no schema change.
- **Repository fit:** checked. `GoalsController` has `@Get(':id')` with a UUID param DTO, so the
  declaration order matters as the spec says. `provide(...)` wiring, `ApiErrorBody`, `$queryRaw` on
  `app.goals` and `GoalRepository` views in `goal-repository.ts` exist as the spec assumes.
