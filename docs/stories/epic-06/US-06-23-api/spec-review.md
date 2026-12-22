---
artifact_type: specification_review
story: US-06-23-api
layer: api
version: 2
status: APPROVED
updated_at: 2026-12-19T21:32:14Z
produced_by: spec-reviewer
inputs:
  - { path: docs/stories/epic-06/US-06-23-api/story.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-23-api/context.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-23-api/clarification.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-23-api/spec.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-22-api/spec.md, version: 3 }
verdict: PASS
---

# US-06-23-api — Specification review

## Verdict

PASS — spec v2 fixes F1 (the repeat answers of a Goal archived with its Project now carry
`true/true` in AC-1 and AC-4, with an e2e row) and takes option (a) for F2; no blocking finding remains.

## Previous findings

| #   | Status   | Check                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| --- | -------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| F1  | resolved | AC-1 now names the no-write repeats (Archive Goal; Complete of a Completed Goal; Reopen of an Active one; ADR-016 §4) answering `200` with `true/true`; AC-4 states the value is the stored mark after the call, `false` only when Archive or Restore writes. Tests row "AC-1: repeat answers" (e2e) asserts each body and the unchanged row. Checked against code: `archive-goal.ts` writes only when `!goal.archived`; `complete-goal.ts` / `reopen-goal.ts` skip the lock and the archived check when the status already matches, so these answers are `200` and read the stored row. |
| F2  | resolved | Option (a): the seeded "not archived Goal under an archived Project" left AC-2; the existing `goals-get` test only gains the key (Tests, AC-2 row).                                                                                                                                                                                                                                                                                                                                                                                                                                      |

## Findings

None.

## Checked

- Coverage: OK — story AC-1…AC-3, C1, C2 and every Spec-checklist item present; story AC-1 "any response with the Goal details shape" now covered for reads and mutation answers.
- Testability: OK — each AC observable alone; the fix added no ambiguity (Edit, Progress and a Restore Goal under an archived Project are refused, so they never answer `true`; consistent with AC-4).
- Tests: OK — every AC and the OpenAPI claim has a row; named existing specs exist (`goals-*.e2e-spec.ts`, `project-archiving.e2e-spec.ts`, `openapi.e2e-spec.ts`, the two `prisma-goal-repository` int specs).
- Context: OK — unchanged from v1: BR-011, GOAL-AC-34/35, D-03-17, D-03-22 verified against source; nothing next to them binds the story further.
- Faithfulness: OK — v2 adds only what story AC-1 and ADR-016 §4 support.
- Boundaries: OK — `goals` only, no cross-module read, no Prisma type in DTOs, `app` schema.
- Security: OK — authorization unchanged and stated (ADR-011, NFR-002); no log added.
- Contract: OK — no validation rule, no Shared vectors; OpenAPI and client regenerated.
- Conventions: OK — none invented.
- Size and quality: OK — small, read-only story.
- Risk: OK — `normal`.
