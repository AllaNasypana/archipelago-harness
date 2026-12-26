---
artifact_type: specification_review
story: US-08-11-api
layer: api
version: 2
status: APPROVED
updated_at: 2026-12-26T21:15:45Z
produced_by: spec-reviewer
inputs:
  - { path: docs/stories/epic-08/US-08-11-api/story.md, version: 2 }
  - { path: docs/stories/epic-08/US-08-11-api/context.md, version: 1 }
  - { path: docs/stories/epic-08/US-08-11-api/clarification.md, version: 1 }
  - { path: docs/stories/epic-08/US-08-11-api/spec.md, version: 2 }
  - { path: docs/stories/epic-08/US-08-10-api/spec.md, version: 2 }
verdict: PASS
---

## Verdict

PASS — both blocking findings of version 1 are resolved in spec v2, and the fixes broke nothing next to
them.

## Findings

None open. The findings of version 1:

| # | Severity | Status | Evidence in spec v2 |
| --- | --- | --- | --- |
| F1 | blocking | resolved | CON-AC-28 is in AC-1 and has an e2e row: Archive and Restore over HTTP after Finalize, seen on the Goal's own read, then an edit and a delete each answer E1 with the account rows and Dashboard equal. Setup step 5 takes the snapshot and the Dashboard after these accepted writes. The Out of scope row is gone; the row on Goal and Project operations says what Archive and Restore are here for, so C2 holds |
| F2 | blocking | resolved | the last Tests row reads the review and the answers after the requests of AC-1 to AC-3 and then after AC-5's own, on one account, against the one baseline of step 4 |

## Checked

- Coverage: OK. All five story ACs, C1 to C3, A1 and every Spec-checklist item are in the spec.
- Testability: OK. Every refusal has an exact status and code; the fields allowed to differ are named.
- Tests: OK. Each case has a row that can observe it. The snapshot and the Dashboard baseline are taken
  again after each accepted write; the review and answers baseline never is, which is what AC-5 needs.
- Context: OK. Opened again and equal to the packet: BR-015, BR-029, WR-AC-30, 34, 35, 39, 40,
  CON-AC-17 to 20, 41, D-04-10, D-08-06. CON-AC-28 is not quoted under EPIC-04, but its text is the last
  sentence of BR-015, which is, so no `context_gap`. The other sources were compared in version 1 and the
  packet has not changed.
- Faithfulness: OK. The added case comes from BR-015, CON-AC-28 and D-04-10.
- Boundaries: OK. No production code; the owners under Domain rules match the module map.
- Security: OK. No endpoint or authorization change.
- Contract: OK. No DTO or OpenAPI change. The new accepted requests match the code: `POST /goals/{id}/archive`
  and `/restore` answer `200`, and `ContributionGate` checks the week before the Goal. The operations
  under `/reflections` match its two controllers.
- Conventions: OK. None invented.
- Size and quality: OK. Still one e2e file; no copied rule text.
- Risk: OK. `normal`: tests only (D-08-01 item 3).
