---
artifact_type: specification_review
story: US-04-05-api
layer: api
version: 1
status: APPROVED
updated_at: 2026-12-09T19:39:44Z
produced_by: spec-reviewer
inputs:
  - { path: docs/stories/epic-04/US-04-05-api/story.md, version: 2 }
  - { path: docs/stories/epic-04/US-04-05-api/context.md, version: 2 }
  - { path: docs/stories/epic-04/US-04-05-api/clarification.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-05-api/spec.md, version: 1 }
verdict: PASS
---

# US-04-05-api — Specification review

## Verdict

PASS — every story AC, clarification decision (C1, D-04-06, D-04-25, A1–A4) and Spec-checklist
item is in the spec as a testable AC or design rule, module boundaries hold, and no convention is
invented; the findings below are non-blocking clean-ups for the planner.

## Findings

| #   | Severity     | Area             | Spec location                              | Finding                                                                                                                                                                                                                                                                                                                                        | Fix                                                                                                                                                               |
| --- | ------------ | ---------------- | ------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| F1  | non-blocking | Boundaries       | Contract operations, paragraph after table | "joins `projects` for name/archived only if the existing repository already reads Project columns" leaves open a `goals` adapter reading `app.projects`, which `apps/api/AGENTS.md` (no access to another module's persistence) forbids. `PrismaGoalRepository` reads no Project column today, so the condition already resolves to composing. | Planner: `GoalReferences.summariesOf` composes `GoalRepository` (Goal columns only) with `ProjectReferences.summariesOf`; no SQL join on `projects` from `goals`. |
| F2  | non-blocking | Size and quality | Domain rules step 5                        | "one query each" next to a `GoalSummary` that also needs the Projects: the Goal summary is two queries (Goals, then `ProjectReferences.summariesOf`), plus one `weeks` read: three per page, not two.                                                                                                                                          | Planner states the per-page query count as Goals + Projects + weeks; it still meets "one query per page" for each contract (D-03-22).                             |
| F3  | non-blocking | Boundaries       | Open points, last bullet                   | "Module map rows … are updated at implementation" while `module-map.md` says it is updated at the `HUMAN_ACCEPTANCE` of the story.                                                                                                                                                                                                             | Planner keeps the module-map edit at the step the harness assigns (HUMAN_ACCEPTANCE promotion), or names it in the plan if the implementor drafts it.             |
| F4  | non-blocking | Testability      | AC-4                                       | `limit` "not an integer 1–100" and the repeated-key case share one AC with the pair rule; each code (`calendar_date`, `is_uuid`, `is_int`/`min`/`max`, `invalid_cursor`, `whitelist_validation`, `date_range_order`) should be its own matrix row.                                                                                             | Planner: one AC → test row per field and code; the pair rule iterates `dateRangeVectors` both sides.                                                              |

## Checked

- Coverage: OK — story AC-1…AC-5 map to spec AC-1/AC-2 (items), AC-3 (filters, D-04-04, A1), AC-4 (C1, D-04-25), AC-5 (D-04-06, R4), AC-6 (NFR-002, ADR-011, `401`); Spec checklist (index A2, `goals`/`weeks` contract reads A3/A4, OpenAPI regeneration, seeded `finalized_at` D-04-10, other-Workspace test) all present.
- Testability: OK — error and edge cases have their own AC; F4 for the matrix.
- Context: OK — quotes verified against source: FR-023 (BRD l.498), D15 (BRD l.1002), CON-AC-33/34/35/40 (epic l.246–253), epic §5 filtering rules and pagination (l.116–125), D-04-06 and D-04-25 (decisions.md). Nothing next to them binds an api list beyond the packet (CON-AC-36–39 are web). BR-013, NFR-010 named in Out of scope.
- Faithfulness: OK — no added field, limit or rule; BRD D15 "profile timezone" vs BR-018/epic §5 resolved by D-04-14 as the packet records (Drift).
- Boundaries: OK with F1, F3 — `contributions` → `goals`, `weeks` contracts only; no `project_id` column (epic §11); no timezone arithmetic outside `weeks` (ADR-017); no Prisma type in DTOs; `app` schema only.
- Security: OK — `SessionGuard`, Workspace from `CallerWorkspace` (ADR-011), every read scoped by `workspace_id`, no `403`/`404` for foreign filters, no note text logged, bound SQL parameters.
- Contract: OK — `dateRangeVectors` set defined with pair-shaped types, rule IDs in its comment (ADR-004, D-04-02, C1).
- Conventions: OK — ADR-005, 006, 008, 011, 012, 013, 014, 017 and patterns 01, 06, 07, 08, 10 followed; nothing new.
- Size and quality: OK with F2 — one endpoint, one index-only migration, four small contract reads; SQL shown is a schema-level fragment.
- Risk: OK — `normal` in story and spec.
