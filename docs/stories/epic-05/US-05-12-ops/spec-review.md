---
artifact_type: specification_review
story: US-05-12-ops
layer: ops
version: 1
status: APPROVED
updated_at: 2026-12-13T21:31:44Z
produced_by: spec-reviewer
inputs:
  - { path: docs/stories/epic-05/US-05-12-ops/story.md, version: 2 }
  - { path: docs/stories/epic-05/US-05-12-ops/context.md, version: 1 }
  - { path: docs/stories/epic-05/US-05-12-ops/clarification.md, version: 1 }
  - { path: docs/stories/epic-05/US-05-12-ops/spec.md, version: 1 }
  - { path: docs/stories/epic-05/US-05-11-web/spec.md, version: 1 }
verdict: PASS
---

# US-05-12-ops — Specification review

## Verdict

PASS. Every story AC, clarification decision (C1, C2, A1, A2) and Spec-checklist item is in the
spec. Every US-05-11-web deferred check maps to a restated row. The two findings are owner
choices, not defects.

## Findings

| #   | Severity     | Area        | Spec location                                     | Finding                                                                                                                                                                                                                                                                                                                                                                                        | Fix                                                                                                                                                                                                                                                                                                                                    |
| --- | ------------ | ----------- | ------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| F1  | non-blocking | Testability | Rows → PR-9 Safari-default; Open points, bullet 1 | The new PR-9 sentence says plain Tab "then stops" and asks where the focus goes on the next plain Tab. A focus on the page behind is `not met` (NFR-005 Dialogs). But if the focus goes to Safari's own toolbar, Open points leaves the verdict to the owner at the gate. In that case the row has no stated `met` / `not met`. Also, "stops" in the AC-3 §4 text would no longer be accurate. | Owner chooses one before the pass, and the spec writes it into PR-9 and §4. (a) Focus that leaves the page for the browser toolbar is Safari's plain-Tab setting (D-05-15), so it is `met` and recorded. (b) It is `not met` under NFR-005 Dialogs, layer `web`. (c) Keep it as an observation, judged at the gate (the current spec). |
| F2  | non-blocking | Conventions | AC-4; Results item 6                              | The pass-local prefix `X-<n>` (R10) is not a group prefix. But in the PR rows "X" is already the dialog's close control ("Cancel, Save Progress, X"), so "X-1, PR-17" can be misread as a step on that control.                                                                                                                                                                                | Owner keeps `X-<n>`, or picks another free prefix, e.g. `R-<n>` or `U12-<n>` (none is used by a group in runbook §5).                                                                                                                                                                                                                  |

## Checked

- **Coverage:** OK. Story AC-1 to AC-4 → spec AC-1 to AC-4.
  - C1 → Out of scope and Kept results. C2 → Re-run table. A1 → Out of scope ("PR-8 … unchanged"). A2 → AC-4.
  - Every Spec-checklist item has its place in Design → Scope, Steps, Verification and Failure.
  - R1 to R13 are applied.
- **Testability:** OK. Each restated row has an action and an expected text per step.
  - The closing rules for D-4 and D-5 are stated (Results item 5).
  - One unstated verdict is in F1.
- **Context:** OK.
  - Every Sources quote is met or named Out of scope: NFR-006, the epic mobile gate, README → Mobile and README → slider all are.
  - Verified against the source: D-05-14 and D-05-15 (`docs/stories/epic-05/decisions.md`), NFR-005 incl. Dialogs and Browsers (BRD), and the infra/AGENTS.md Recorded pass and re-run rules. The quotes are accurate, and nothing next to them binds the story beyond the packet.
- **Faithfulness:** OK.
  - The D-05-14 look definition matches D-05-14 and US-05-11-web AC-2.
  - The AC-3 §4 text matches D-05-15 (a): from the slider at open, plain Tab reaches the field and the Note.
  - The new "next plain Tab" observation rests on NFR-005 Dialogs and the item that US-05-10-ops left unreported.
  - The PR-17 and PR-19 restatements match US-05-11-web → Deferred manual checks, step for step.
- **Boundaries / Ops:** OK.
  - Only the runbook and `implementation.md` change, with no app code (infra Scope).
  - Pointer steps come after each Tab loop, and Goal Details is reached by keyboard again after PR-17 (infra → Manual verification).
  - No secret, hostname or UUID. Rollback and failure paths are stated.
  - Verified claims about the runbook: PR-20 (1) "As PR-17 to stale", PR-23 "PR-17 steps" and "PR-19 steps", PR-24 (5) and (6) "During PR-17/PR-19", §1 "No screenshot". Each holds, so PR-20 and PR-23 do not change.
- **Security:** OK. Root §7 and §9 are not touched.
- **Contract:** OK.
  - Every row of US-05-11-web → Deferred manual checks has its row in the Mapping.
  - US-05-09-web AC-3 is marked superseded.
  - Kept results name the correct pass and build. Checked against US-05-10-ops `implementation.md` → Re-run, items 3 to 8.
- **Design:** n/a (ops).
- **Conventions:** F2. Otherwise none invented. The "kept" cells in the Re-run table are a readable extension of the earlier tables.
- **Size and quality:** OK. The story is small, and the spec has no code or copied rule text.
- **Risk:** OK. `normal` in both story and spec.
