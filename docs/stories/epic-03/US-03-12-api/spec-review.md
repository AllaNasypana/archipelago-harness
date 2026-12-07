---
artifact_type: specification_review
story: US-03-12-api
layer: api
version: 1
status: APPROVED
updated_at: 2026-12-04T11:21:10Z
produced_by: spec-reviewer
inputs:
  - { path: docs/stories/epic-03/US-03-12-api/story.md, version: 2 }
  - { path: docs/stories/epic-03/US-03-12-api/context.md, version: 1 }
  - { path: docs/stories/epic-03/US-03-12-api/clarification.md, version: 1 }
  - { path: docs/stories/epic-03/US-03-12-api/spec.md, version: 1 }
verdict: PASS
---

# US-03-12-api — Specification review

## Verdict

PASS. The spec covers story AC-1..AC-4, decisions D-03-34, C1 and C2, and every item of the
clarification's Spec checklist. It stays a single read in `goals` that gets "today" from the
`weeks` contract, and it has no blocking findings.

## Findings

| #   | Severity     | Area     | Spec location                | Finding                                                                                                                                                                                                                                                                                                                                                                                  | Fix                                                                                                                                                                                                            |
| --- | ------------ | -------- | ---------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| F1  | non-blocking | Coverage | Design → Module wiring; AC-7 | `test/support/project-fixtures.ts` `createUserWithWorkspace()` creates the Workspace with raw SQL and writes no `app.workspace_time_zones` entry. Once `GetGoal` calls `WeekCalendar.today`, every existing Goal-by-ID read that uses this fixture (`test/goals-get.e2e-spec.ts`, int-specs that call `getGoal`) would answer `500` by AC-7. The spec names only `goals-test-module.ts`. | PLANNING lists the fixture change under Changes (the fixture or a goals helper inserts one timezone entry), so existing GET tests keep `200` and AC-7 is tested on purpose with a Workspace that has no entry. |
| F2  | non-blocking | Context  | Open points                  | The module map's `weeks` dependency line names `goals (progress)` only. The spec correctly defers widening it to `goals` until HUMAN_ACCEPTANCE (epic §7, D-03-03).                                                                                                                                                                                                                      | None now; Promote at acceptance.                                                                                                                                                                               |

## Checked

- **Coverage** — OK. Story AC-1..4 → spec AC-1..4. D-03-34 → AC-5. C1 → AC-2. C2 → AC-1. Every
  Spec-checklist item is in the spec. F1 is a plan item.
- **Testability** — OK. Each AC can be tested alone. The boundaries have their own ACs: Deadline
  = today, `null`, Completed, archived with a past Deadline, ±1 min around local midnight east
  and west of UTC. Errors have their own ACs: AC-6 (403/404) and AC-7 (500).
- **Context** — OK. These quotes match their sources: FR-021 (BRD l.481), D13 (BRD l.986), epic
  §2.5, GOAL-AC-38, GOAL-AC-39, ADR-014 "Today" (l.60), and D-03-34 (decisions.md l.524). No rule
  next to them binds the story. BR-018, FR-008 and D-03-33 are named Out of scope, because
  `weeks` implements them.
- **Faithfulness** — OK. The rule matches D13/FR-021. The parent Project is ignored per
  C2/BR-009/epic §2.4. Nothing is written (GOAL-AC-38). AC-5..7 trace to D-03-34, ADR-011 and
  US-03-11-api AC-7.
- **Boundaries** — OK. `goals` → `weeks` runs one way, through `weeks/contracts`. The pure
  `isOverdue` sits in `goals/domain` and compares `YYYY-MM-DD` strings with no `Temporal`
  (ADR-017). The controller has no rule, no Prisma type reaches a DTO, and there is no persistence
  change.
- **Security** — OK. `SessionGuard` is unchanged. Scoping runs before "today" is read (AC-6,
  ADR-011, NFR-002). Nothing new is logged.
- **Contract** — OK. `GoalReadResponseDto` is used only by `getGoal`, with a required boolean
  `overdue`. The list and mutation schemas are unchanged, and the client is regenerated. No
  mirrored input rule, so no shared vectors.
- **Design / Ops** — n/a (api).
- **Conventions** — OK. Everything follows existing ADRs (ADR-006/008/011/012/014/017).
- **Size and quality** — OK. One use case, one domain function, one DTO and the module wiring. No
  copied rule text.
- **Risk** — OK. `normal` in the story and the spec, which fits a read-only computed field.
