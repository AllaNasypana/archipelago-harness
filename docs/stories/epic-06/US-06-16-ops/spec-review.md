---
artifact_type: specification_review
story: US-06-16-ops
layer: ops
version: 4
status: APPROVED
updated_at: 2026-12-21T19:07:38Z
produced_by: spec-reviewer
verdict: PASS
inputs:
  - { path: docs/stories/epic-06/US-06-16-ops/story.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-16-ops/context.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-16-ops/clarification.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-16-ops/spec.md, version: 4 }
  - { path: docs/stories/epic-06/US-06-15-web/spec.md, version: 2 }
---

# US-06-16-ops — Spec review

## Verdict

PASS — spec v4 applies the three REVIEW findings (W-9, W-8, P-20) in line with FR-051, NFR-005
Forms and the code; nothing next to them broke and no blocking finding remains.

## Rerun: spec v4 (REVIEW `specification_gap`)

REVIEW's findings are named R-F1 to R-F3 here, to keep them apart from this review's F-numbers.

| #           | Status   | Checked against                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| ----------- | -------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| R-F1 (W-9)  | resolved | "after the last, to Add a goal when shown, else Confirm" matches FR-051 ("no field after it") and `nextFormField` (`apps/web/src/lib/utils/next-form-field.ts`, counts `button[role="combobox"]`); the Select stands after the table (`plan-form/index.tsx`), the hint (no field) replaces it at the limit, so "else Confirm" holds. "Last row's Remove: focus on Add a goal" matches `remove` in `hooks/use-plan-form.ts` (no successor → trigger). |
| R-F2 (W-8)  | resolved | DOM order in `plan-form-row.tsx` / `index.tsx`: handle, Planned, Remove per row (Goal name is text, no Tab stop), then Add a goal, Cancel, Confirm. The handle is disabled with one row, hence "(2+ rows)"; W-8 adds three rows.                                                                                                                                                                                                                     |
| R-F3 (P-20) | resolved | Expected names no version count, agreeing with Design → Failure. W-22 / W-29 still say "Original v1": the pill is `Original v{version}` (`en.json`) of the first version, always 1, so no count is implied.                                                                                                                                                                                                                                          |

Source check this round: FR-051 and NFR-005 "Forms" quotes in context.md match the BRD
(FR-051 l.684, NFR-005 l.712); nothing next to them binds the story beyond the packet.

## Earlier findings of this review

| #          | Status             | Note                |
| ---------- | ------------------ | ------------------- |
| F1, F2, F6 | resolved (v2, v3)  | unchanged in v4     |
| F3–F5      | open, non-blocking | unchanged by choice |

## Findings

| #   | Severity     | Area             | Spec location                      | Finding                                                                                                                                                                         | Fix                                                                |
| --- | ------------ | ---------------- | ---------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------ |
| F3  | non-blocking | Coverage         | W-29; Deferred rows (US-06-11-web) | US-06-11-web AC-7 asks for three long-named plan Goals; P-19/P-20 give one (WF-7); the narrowing is not stated.                                                                 | Optional: state it, or give a second Goal a long name.             |
| F4  | non-blocking | Context          | Re-run table                       | The shared DatePicker and `PillLink` changed by refactor; CL-4, GF-6 and the filter pills are not re-run.                                                                       | Owner choice at approval.                                          |
| F5  | non-blocking | Size and quality | group W                            | Row IDs W-n and week names W3 / W5 read alike.                                                                                                                                  | Optional: another prefix.                                          |
| F7  | non-blocking | Testability      | W-9                                | After Remove of a row that has a successor the code moves the focus to the successor's Planned field (`use-plan-form.ts`); the spec leaves it "record the focus" (Open points). | Optional: state the successor field, so a later pass can judge it. |

## Checked

- Coverage: OK; F3 non-blocking. Every story AC, C1–C6, A1 and the Spec-checklist items present.
- Testability: OK; F7 non-blocking.
- Tests (ops → Verification): OK. Every deferred row of context.md maps to a row; W-8, W-9 and P-20 expected texts now match the rules and the code.
- Context: OK; F4 non-blocking. FR-051, NFR-005 (this round), NFR-006, BR-019, D-06-38 (v1) checked at source.
- Faithfulness: OK. v4 removes contradictions and adds no requirement.
- Boundaries: n/a (ops). One file, `docs/runbooks/keyboard-verification.md`.
- Security: OK.
- Contract: n/a (ops).
- Ops: OK. No secret value; failure per P row; rollback by reverting the runbook.
- Conventions: OK.
- Size and quality: OK; F5 non-blocking.
- Risk: `normal` matches story.md.
