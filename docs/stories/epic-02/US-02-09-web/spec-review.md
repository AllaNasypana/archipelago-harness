---
artifact_type: specification_review
story: US-02-09-web
layer: web
version: 3
status: APPROVED
updated_at: 2026-11-28T17:49:47Z
produced_by: spec-reviewer
inputs:
  - { path: docs/stories/epic-02/US-02-09-web/story.md, version: 2 }
  - { path: docs/stories/epic-02/US-02-09-web/context.md, version: 1 }
  - { path: docs/stories/epic-02/US-02-09-web/clarification.md, version: 1 }
  - { path: docs/stories/epic-02/US-02-09-web/spec.md, version: 3 }
verdict: PASS
---

# US-02-09-web — Spec review

## Verdict

PASS — F5 is resolved: below `sm` the skeleton name bars use percentage widths, so the loading
state fits 360 px; no blocking finding remains.

## Previous findings

| #   | Status                    | Note                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| --- | ------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| F1  | resolved                  | (round 2) `wrap-anywhere` on the Name `Link`.                                                                                                                                                                                                                                                                                                                                                                                                                 |
| F2  | still open (non-blocking) | Hover contrast pair is an Open point for the plan; acceptable.                                                                                                                                                                                                                                                                                                                                                                                                |
| F5  | resolved                  | "Skeleton widths": `w-3/4 sm:w-40`, `w-full sm:w-56`, `w-1/2 sm:w-32`. `.skeleton` is an empty `display: block` (`styles/components.css`); a cyclic percentage width counts as `auto` for intrinsic contributions, so the bars add no min-content. The spec's 126 px budget correctly counts the skeleton Actions cell as `px-4` + `w-14` = 88 px (border-box), so the fixed 64 px count bar fits. AC-3, Tests and M1 updated; `ROW_WIDTHS` keys stay unique. |

## Findings

| #   | Severity     | Area             | Spec location | Finding                                                                                                                                                              | Fix                                                                                                                         |
| --- | ------------ | ---------------- | ------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------- |
| F6  | non-blocking | Size and quality | AC-3          | AC-3 now packs five conditions (no scroll, skeleton bar, bar widths, `sm` unchanged, unbroken name) into one sentence; each is still checkable through Tests and M1. | Plan's AC → test matrix may split AC-3 into sub-rows (skeleton classes, link wrap class, M1 cases) so each is traced alone. |

## Checked

- Coverage: OK — story AC-1..AC-5, C1 (one key, copy, no plurals), C2 (skeleton bar, Goals skeleton cell hidden) and every Spec-checklist item are in the spec.
- Testability: OK (F6 non-blocking) — breakpoint by class assertions (R7, ADR-001 Decision 2); 360 px by manual check M1 (R8, ADR-001 Decision 3), not met until HUMAN_ACCEPTANCE.
- Context: OK — re-opened PRJ-BR-002 and PRJ-AC-009 (epic lines 36, 162), README EPIC-02 "List" and D-02-01 Decision; quotes match their sources, nothing adjacent binds the story. FR-013, FR-044, PRJ-AC-012/015 met or named Out of scope.
- Faithfulness: OK — copy per C1 over the illustrative "3 goals"; value `0` per D-02-01; width classes serve AC-3 and add no feature.
- Boundaries: OK — `features/projects/components/` only, no new file, Server/Client roles kept (§8), no BFF or data change.
- Security: OK — no BFF route, cookie, token or logging change.
- Contract: OK — `depends_on: null`; no api call, field or mirrored rule.
- Design (web): OK (F2 open point) — README correction below `sm`, mockup 01 from `sm`, all UI states, key `projects.list.goalsCount` in `en` + `uk`, `messages.spec.ts` key list.
- Ops: n/a.
- Conventions: OK — no plural formatting (web-patterns §10); `formatMessage` reused.
- Size and quality: OK (F6) — still a small presentation story.
- Risk: OK — `normal`.
