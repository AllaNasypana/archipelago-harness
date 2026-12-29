---
artifact_type: specification_review
story: US-08-01-ops
layer: ops
version: 2
status: APPROVED
updated_at: 2026-12-28T22:10:11Z
produced_by: spec-reviewer
inputs:
  - { path: docs/stories/epic-08/US-08-01-ops/story.md, version: 2 }
  - { path: docs/stories/epic-08/US-08-01-ops/context.md, version: 1 }
  - { path: docs/stories/epic-08/US-08-01-ops/clarification.md, version: 1 }
  - { path: docs/stories/epic-08/US-08-01-ops/spec.md, version: 2 }
  - { path: docs/stories/epic-08/US-08-15-web/spec.md, version: 3 }
verdict: PASS
---

## Verdict

PASS: both blocking findings of version 1 are resolved, the fixes agree with the code and its tests, and nothing new
blocks.

## Findings

No open findings. The findings of version 1:

| # | Severity | Area | Spec location | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| F1 | blocking | Ops, failure path | Failure, row "RF-14 (2): the page recovers before Try again is pressed" | resolved | The row now resumes with no dialog and no reload, so "no Updated line" in RF-14 (4) still holds. By the code: the waiting attempt is judged on the review that was read (`use-finalize-week.ts`), so the banner and Retry Finalization show; with the api stopped, the re-read on return finds no review and the banner hides (`finalize-outcome.ts`, `loadError`); the attempt is kept, so (2) can be repeated with its expected result (`finalize-recovery.spec.tsx`, "hides the %s banner with an unread review and brings it back (AC-5)"). RF-7 is out of the row |
| F2 | blocking | Context | Out of scope, row "The focus after a failed Retry Finalization (D-08-20)" | resolved | The row names C4 and the test. The test exists in `finalize-outcome.spec.tsx` and asserts a new banner, Retry again and the focus on the title |

## Checked

Version 2 was read whole. Points marked (v1) rest on the comparison with the code made for version 1; the spec's
Feedback addressed names no change to them.

- **Coverage:** OK. Story AC-1 to AC-4, C1 to C7 and the Spec checklist are in the spec.
- **Testability:** OK. The data add up again: 14 Active Goals, 13 with time, five planned, ten named and three in Other
  goals; Tracked Time 4 h 40 min; 25, 26, then 27 past weeks, all pending when RF-1 runs.
- **Tests (ops: Verification):** OK. Every AC has a named check. Stops, focus targets and texts of the RF rows (v1).
  `prettier --check` of the runbook and `pattern-check --gate` exit 0 on the tree before the edit.
- **Context:** OK. NFR-005, FR-043, WR-AC-44, 45, 50, epic §7.3 and D-08-20 were opened again and match the packet.
  The NFR-005 line "Browsers", not in the packet, is settled for this pass by D65, which is quoted: no `context_gap`.
- **Hand-offs:** OK (v1).
- **Faithfulness:** OK, nothing without a story AC, rule ID or decision.
- **Boundaries:** OK, one runbook file; no app code, CI or production.
- **Security:** OK. The email is never recorded; the command runs with `--silent` on the local database, by the owner.
- **Contract, Design (web):** not applicable to an ops story.
- **Ops:** OK. Failure lines and rollback are stated; the finalized weeks that stay are named.
- **Conventions:** OK, none invented.
- **Size and quality:** OK, one runbook group and six re-run rows.
- **Risk:** `normal` fits: a manual pass on a local test account.

For the owner: Option+Tab in the dialog (RF-9) is likely to be `not met` (context.md R8). It then becomes a web story,
and you decide whether the epic waits for it (C3).
