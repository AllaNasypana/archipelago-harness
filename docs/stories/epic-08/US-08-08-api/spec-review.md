---
artifact_type: specification_review
story: US-08-08-api
layer: api
version: 2
status: APPROVED
updated_at: 2026-12-26T11:10:03Z
produced_by: spec-reviewer
inputs:
  - { path: docs/stories/epic-08/US-08-08-api/story.md, version: 2 }
  - { path: docs/stories/epic-08/US-08-08-api/context.md, version: 2 }
  - { path: docs/stories/epic-08/US-08-08-api/clarification.md, version: 1 }
  - { path: docs/stories/epic-08/US-08-08-api/spec.md, version: 2 }
  - { path: docs/stories/epic-08/US-08-06-api/spec.md, version: 2 }
verdict: PASS
---

# US-08-08-api — Specification review

## Verdict

PASS — the three blocking findings of version 1 are resolved in spec v2, and the fixes broke nothing
next to them. Two notes stay for the owner.

## Previous blocking findings

| # | State | Evidence |
| --- | --- | --- |
| F1 | resolved | "AC-4: no reopen" now asserts an exact set of writing operations. Compared with the current `openapi.json`: outside the five excluded resources there are three such operations today (`POST` and `PUT /focus/plans/{week}`, `PUT /reflections/weeks/{week}/answers`), so with finalize the four the row lists. An undo under `/reflections`, `/weeks`, `/workspace` or on any `{week}` path fails it, whatever its name |
| F2 | resolved | New row "Request DTO: a body is not read (C2)": e2e, a body with `version` and an unknown key gives the same `200`. Same form as `projects-archive.e2e-spec.ts`, "ignores a request body" |
| F3 | resolved | AC-1 states that Goals, Progress Events, Contributions and plans stay as they were, and cites WR-AC-18, PRG-AC-33 and PRD §11; the Tests row cites the same IDs |

## Findings

| # | Severity | Area | Spec location | Finding | Fix |
| --- | --- | --- | --- | --- | --- |
| F4 | non-blocking | Coverage | Side effects, third item | The approved checklist says the Workspace revision "rises once" (R6, R7). For a week without a row it rises by two: the trigger runs per row event, and the insert and the mark are two. The spec says so openly and is right; readers only compare the revision for a difference | None in the spec; the owner should know that the checklist line is not met literally |
| F6 | non-blocking | Conventions | Open points → At acceptance | ADR-014 → Finalization still says the workflow "stores the finalized Reflection through the `reflections` contract". D-08-16 gives that sentence its meaning, but only in the epic's decisions, which later epics do not read | The owner may add a dated note to ADR-014 at acceptance, as its earlier notes were added |

F5 of version 1 (`lock` and `mark` as two calls) is closed: the spec keeps two, the recommended
option, because US-08-09-api compares the confirmation between them.

## Checked

| Area | Result |
| --- | --- |
| Coverage | OK. Story AC-1 to AC-5, D-08-16, C1, C2 and every checklist item are in the spec; F4 on one of them |
| Testability | OK. Each AC is observable and testable alone |
| Tests | OK. Every AC, Errors and precedence case has a row that can observe it. The four existing tests the spec names exist under the quoted titles |
| Context | OK. The packet is unchanged since version 1, which compared its quotes with the sources. Opened again for this version: BR-028, BR-029, WR-AC-18, WR-AC-30, WR-AC-35, PRG-AC-33, PRD §11; the quotes agree and no binding rule is missing |
| Faithfulness | OK. The text added in v2 only states quoted rules and C2 |
| Boundaries | OK. Only `contracts/` cross modules; the workflow owns the controller; `reflections` writes nothing; no module imports the workflow |
| Security | OK. `SessionGuard`, Workspace resolved in the transaction, no ID accepted, no log call |
| Concurrency | OK. Exclusive lock with no upgrade from `FOR SHARE`; state read under it; the Workspace row is locked last, at commit |
| Contract | OK. The response equals the overview item; no shared vectors needed (no new rule) |
| Design (web), Ops | Not applicable |
| Conventions | OK; F6 is a follow-up |
| Size and quality | OK, a small story |
| Risk | OK. `high`: a cross-module transaction |
