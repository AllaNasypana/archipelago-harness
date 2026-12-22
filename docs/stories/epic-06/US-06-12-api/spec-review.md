---
artifact_type: specification_review
story: US-06-12-api
layer: api
version: 2
status: APPROVED
updated_at: 2026-12-16T11:26:22Z
produced_by: spec-reviewer
inputs:
  - { path: docs/stories/epic-06/US-06-12-api/story.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-12-api/context.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-12-api/clarification.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-12-api/spec.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-11-api/spec.md, version: 2 }
verdict: PASS
---

# US-06-12-api — Spec review

## Verdict

PASS — v2 fixes F1…F4 of the first review and takes F5; the case table, the bases and the
snapshot point now let a test writer build every case without guessing, and the fixes broke
nothing next to them.

## Previous findings

| #   | Status   | Check                                                                                                                                                                                                                |
| --- | -------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| F1  | resolved | Finalized clock `2026-03-25` (Wed of W + 1), after the W + 1 Contribution date `03-24` (R8); sign-in after the move (pattern 03).                                                                                   |
| F2  | resolved | Open base, finalized base, snapshot point and a per-row setup table; restore rows follow BR-011 (row 2: Goal then Project archived; row 5: Project restored before the Goal); 13 × 2 = 26 matches rows 1…13.         |
| F3  | resolved | Out of scope names US-06-07-api (D-06-11, D-06-16).                                                                                                                                                                 |
| F4  | resolved | NFR-003 Out of scope with where it is proven (US-06-02/07-api, ADR-014 lock, EPIC-08).                                                                                                                              |
| F5  | resolved | Priorities seeded (A: P1/P2, B: P2/P2). Recomputed with `expectedAttentionOf` (weights 4·P + 6·P, largest remainder): base `[55, 45]`, Project A P3 `[44, 56]`, Goal A P3 `[47, 53]` — all three correct.        |

## Findings

| #   | Severity     | Area        | Spec location               | Finding                                                                                                                                       | Fix                                                                       |
| --- | ------------ | ----------- | --------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------- |
| F6  | non-blocking | Testability | Test file → Clocks          | Clock values are dates, not instants; with the caller's timezone a time near midnight could shift the week. Any midday instant works.        | Optional: the plan names the instants (e.g. `T12:00:00Z`).                |

## Checked

- Coverage: OK — story AC-1…AC-5, C1…C5 and every Spec-checklist item (finalized W from W + 1,
  how W is made, R1…R3 refusals, `planFullRowsOf` + stored/live fields + bystander, Expected
  moves/stays with two Focus Goals, BR-011 restore order, AC-5 OpenAPI + probes).
- Testability: OK (F6 non-blocking). Checked against code: Expected read keeps request order
  (`get-expected-attention.ts`); plan read live fields are Goal `name`, `completed`, `archived`,
  `project` — no live priority or Expected in the body, so stripped bodies stay equal on rows 3
  and 9; the attention read gives `trackedMinutes` without a plan (US-06-11-api AC-1, AC-5), so
  W + 1 reads work; progress at W + 1 asserts the open week of now (R6).
- Context: OK — every Sources quote met or Out of scope. Opened and confirmed against source:
  GOAL-AC-36 (EPIC-03), WF-AC-28 and WF-AC-35 (EPIC-06), PRG-AC-34 (EPIC-05), PRJ-AC-034
  (EPIC-02), BR-015 (BRD); no neighbouring rule binds the story beyond the packet.
- Faithfulness: OK — nothing beyond story, rule IDs and C1…C5.
- Boundaries: OK — test-only; fixture beside `planRowsOf` in `test/support/`.
- Security: OK — every call under `SessionGuard`; bystander Workspace covers NFR-002.
- Contract: OK — no validation rule, no shared vectors (R9); AC-5 probes target an unmatched
  route → `404 route_not_found`.
- Conventions: OK — ADR-008, ADR-012, ADR-014 followed; nothing new.
- Size and quality: OK — one e2e file, one fixture; no code.
- Risk: OK — `normal` in story and spec.
