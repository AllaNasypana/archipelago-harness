---
artifact_type: specification_review
story: US-04-08-api
layer: api
version: 1
status: APPROVED
updated_at: 2026-12-10T19:54:47Z
produced_by: spec-reviewer
inputs:
  - { path: docs/stories/epic-04/US-04-08-api/story.md, version: 3 }
  - { path: docs/stories/epic-04/US-04-08-api/context.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-08-api/clarification.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-08-api/spec.md, version: 1 }
verdict: PASS
---

# US-04-08-api — Specification review

## Verdict

PASS — every story AC, both clarification decisions (C1, D-04-31) and every Spec-checklist item are
in the spec, testable, faithful to the quoted rules and to the delivered `ContributionGate`; the
three findings below are hints for PLANNING, none blocks.

## Findings

| #   | Severity     | Area        | Spec location                              | Finding                                                                                                                                                                                                                                                                                                 | Fix                                                                                                                            |
| --- | ------------ | ----------- | ------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| F1  | non-blocking | Testability | Tests table, int "each refusal … in order" | The order test names only "both archived → `project_archived`". The D-04-31 order is also proven by finalized week + archived Project/Goal → `week_finalized`; that pairing is also what covers the AC-2 sentence from CON-AC-28 (a later restore cannot matter once the week check comes first).       | Plan adds a finalized-week + archived-entity case to the order tests, mapped to AC-2.                                          |
| F2  | non-blocking | Testability | Tests table, race row                      | "Delete racing an Edit that moves the date → `stale_write`" must be deterministic. The window is between the unlocked `findById` and the conditional `DELETE`. One reliable way: an Edit holds the row lock uncommitted while Delete waits on its `DELETE` (`waitsForLock`), then commits the new date. | Plan names the interleaving and the lock the test waits on, as `update-contribution.race.int-spec.ts` does for edit vs delete. |
| F3  | non-blocking | Size        | Domain rules, last line; Open points       | "An Edit that changes only duration or note … does not block the Delete" restates D-04-31 (and Edit within the same week but to another date _does_ give `stale_write`, which the sentence leaves implicit).                                                                                            | Optional: PLANNING reads D-04-31 as authoritative; a same-week date change yields `409 stale_write`. No spec change is needed. |

## Checked

- Coverage: OK. Story AC-1..4 → spec AC-1..4; C1 (route, `deleteContribution`, `204`) → Endpoints; D-04-31 → Errors order, Domain rules step 3, Persistence; checklist items (use case, repository method, wiring, OpenAPI, race/e2e tests, client regeneration) all present.
- Testability: OK. Each refusal has its own status and code; the race and repeat cases have their own rows (F1, F2 hints).
- Context: OK. Every Sources quote is met or named Out of scope (CON-AC-29/31, FR-025 confirmation → web/EPIC-05; Progress Events → D-04-10; epic §11 Aggregates → nothing stored, R6). Verified at source: BR-015 and BR-014 D24 (BRD lines 218–222), FR-025 (BRD §8.5), ADR-016 §5, D-04-31 (decisions.md), and the epic §3 Delete section and CON-AC-26..31. No binding rule is missing from the packet. D-04-31 itself is in the clarification, not the packet; that is expected because the packet predates it.
- Faithfulness: OK. Nothing beyond story, rules and decisions: `400` on a non-UUID id follows ADR-005 and D-04-31; no `422` and no `goal_completed`, which matches BR-014 D24 and `lockForExisting(date: null)` (no Completed or date check in `goal-references.ts`).
- Boundaries: OK. The work stays in the `contributions` module. Goal and week access goes only through the `goals`/`weeks` contracts via the existing gate. There are no Prisma types in the port, and the raw SQL lives in the module's own adapter in the `app` schema. No workflow is needed, because the gate is the D-04-12 internal function.
- Security: OK. `SessionGuard`, `CallerWorkspace`, and `assertWorkspaceResource` run before any lock, so a foreign row's week is never revealed. The `403` warn comes from the helper only. There is no new log line (NFR-004).
- Contract: OK. There is no form field, so no Shared vectors (stated). The OpenAPI responses list every code. `toApiError` already maps them all (checked in `contributions.controller.ts`). The `openapi.e2e-spec.ts` case and the client regeneration are named.
- Conventions: OK. ADR-005/008/011/012/014/016 are applied as written. The conditional write follows pattern 01, the lock order follows ADR-014 (week, then Project, then Goal, then row), and nothing is retried.
- Size and quality: OK. The story is small: one use case, one port method, one route. There is no code beyond signatures (F3 is minor).
- Risk: OK. `normal`, as in story.md, D-04-12 item 4, and the spec's Open points.
