---
artifact_type: specification_review
story: US-06-26-api
layer: api
version: 2
status: APPROVED
updated_at: 2026-12-20T21:06:23Z
produced_by: spec-reviewer
inputs:
  - { path: docs/stories/epic-06/US-06-26-api/story.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-26-api/context.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-26-api/clarification.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-26-api/spec.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-25-api/spec.md, version: 2 }
verdict: PASS
---

# US-06-26-api — Spec review

## Verdict

PASS — spec v2 fixes both blocking findings of v1 (F1, F2) without breaking the sections next to them; the remaining notes are judgement calls for the human.

## Previous findings

| #   | v1 severity  | Status   | Check in spec v2                                                                                                                                                                                                                      |
| --- | ------------ | -------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| F1  | blocking     | resolved | AC-3 binds confirm and save only (one read, one lock statement per kind, lock order Projects → Goals ascending ID, 404/403 before any lock); AC-4 states the Expected read as one query with no lock, matching Application contracts. |
| F2  | blocking     | resolved | Tests → AC-5 names the existing drift test `openapi.e2e-spec.ts:1553` ("equals the committed packages/api-client/openapi.json (drift check)") as the proof of regeneration; the typecheck clause is gone.                             |
| F3  | non-blocking | open     | Packet note only (D-06-14 not quoted in `context.md`); no spec change needed.                                                                                                                                                         |
| F4  | non-blocking | kept     | `refsOf([])` guard kept for symmetry with `summariesOf`/`prioritiesOf`; the writer's choice is acceptable.                                                                                                                            |
| F5  | non-blocking | resolved | Open points name the module-map `goals` and `projects` rows (`lockForPlan` wording, `refsOf`, `lockOfChildren`) for PLANNING.                                                                                                         |

## Findings

| #   | Severity     | Area  | Spec location      | Finding                                                                                                                                                                                                                                                     | Fix                                                                           |
| --- | ------------ | ----- | ------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------- |
| F6  | non-blocking | Tests | AC-5, Tests → AC-5 | AC-5 says `packages/api-client` "is regenerated"; the drift test observes `openapi.json` only. `src/generated` carries no `maxItems` (v1 review), so its regeneration may produce no diff and nothing observes it — harmless, the command regenerates both. | Optional: say the observable part is `openapi.json`; or leave as is.          |
| F7  | non-blocking | Size  | Open points        | The module-map line also describes Expected Attention as "1–5 distinct Goals … `refOf` per Goal" (`focus` row); that wording changes too.                                                                                                                   | PLANNING adds the `focus` row to the module-map edit named under Open points. |

## Checked

- Coverage: OK — story AC-1..AC-5 → spec AC-1, AC-2/AC-3, AC-4, AC-5, AC-6; C1, C2 and the Spec-checklist present; D-06-38 out of scope (web).
- Testability: OK (F1 resolved); AC-3 and AC-4 each observable alone.
- Tests: OK (F2 resolved; F6). Every AC, the request-order 404/403 and the lock order have a row; existing files and the drift test at `openapi.e2e-spec.ts:1553` verified; the current Expected `maxItems: 5` assertion (l. 1430) is the one the AC-5 row replaces.
- Context: OK (F3). Quotes of BR-019, D46, WF-AC-04, D-06-15, D-06-37 were checked against their sources in v1; v2 changed no rule reference.
- Faithfulness: OK — nothing beyond C1/C2, BR-019/D46; error codes and refusal order unchanged (D-06-10, D-06-14, D-06-15).
- Boundaries: OK (F7) — reads in the owning repositories, crossed through `goals`/`projects` `contracts/`; no Prisma types in DTOs; `app` schema, no migration.
- Security: OK — Workspace check per Goal in request order before any lock (ADR-011, NFR-002); no new endpoint.
- Contract: OK — `weeklyPlanVectors.goals` 1/6/100 accepted, 0/101/repeat refused; no `total` entry over five Goals (context R5).
- Conventions: OK — no new convention.
- Size and quality: OK (F4) — small story, no speculative layer.
- Risk: OK — `normal` matches the story.
