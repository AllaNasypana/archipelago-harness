---
artifact_type: specification_review
story: US-00-14-web
layer: web
version: 3
status: APPROVED
updated_at: 2026-11-30T09:12:47Z
produced_by: spec-reviewer
inputs:
  - { path: docs/stories/epic-00/US-00-14-web/story.md, version: 3 }
  - { path: docs/stories/epic-00/US-00-14-web/context.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-14-web/clarification.md, version: 2 }
  - { path: docs/stories/epic-00/US-00-14-web/spec.md, version: 3 }
verdict: PASS
---

# US-00-14-web — Specification review

## Verdict

PASS: spec v3 fixes the REVIEW `specification_gap` (the copied actions-row utility set now has one home, `.form-actions` in `components.css`, per web-patterns §9). Everything else is unchanged from the v2 spec this stage passed, and no blocking finding is open.

## Previous round (spec-review v2)

v2 had no blocking findings. Its non-blocking notes still stand: N1 (README Templates l.73 not quoted in context.md; it agrees with the spec from `sm` up), N2 (C6 departs from the mockups' `flex-col-reverse` below `sm`), N3 (a held Enter started in a radio adds lines in Description once the focus lands there), N4 (step 3 also prevents Enter on `file`/`color` inputs). They are carried below as N1–N4 and need no spec change.

## Findings

| #   | Severity     | Area    | Spec location                      | Finding                                                                                                                                                                                                                                                                          | Fix                                                                                                                                  |
| --- | ------------ | ------- | ---------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| N1  | non-blocking | Context | AC-6; context.md Sources           | README Foundations → Templates l.73 ("the actions last … Cancel left of the submit") binds the actions row and is not quoted in the packet. Verified: it agrees with the spec from `sm` up and says nothing about below `sm`, which C6 decides.                                  | None for the spec; the next packet touching form actions quotes l.73.                                                                |
| N2  | non-blocking | Design  | Form → Actions row; Promotion      | C6 makes the mobile order Cancel above Submit, against the Project mockups and the Goal mockup. Only the Promotion records it.                                                                                                                                                   | For the human at HUMAN_ACCEPTANCE: correct the mobile actions order in `docs/design/README.md` or the mockups with the promotion.    |
| N3  | non-blocking | States  | `handleFormEnterKeyDown` steps 5–6 | A held Enter started in a Priority radio moves the focus to Description once; the repeats then add new lines there. No AC covers this; a stateless handler cannot tell it from a held Enter typed in the textarea.                                                               | None now; US-00-18-ops checks it.                                                                                                    |
| N4  | non-blocking | Scope   | `handleFormEnterKeyDown` step 3    | Step 3 also prevents Enter on `file` and `color` inputs (Enter opens the picker). No form has one.                                                                                                                                                                               | None now; the first story adding one revisits step 3.                                                                                |
| N5  | non-blocking | Tests   | Tests → create/edit specs (AC-6)   | The drawn order below `sm` (Cancel above Submit) cannot be observed in jsdom; the tests prove DOM order, Tab order and the `form-actions` class. Asserting a class name is acceptable here because it is the style home §9 requires, not a query; it does not prove the picture. | None for the spec. US-00-18-ops (keyboard pass of EPIC-02 screens, D-03-02) sees the drawn order; IMPLEMENTATION states this limit.  |
| N6  | non-blocking | Design  | Promotion                          | `.form-actions` is a new shared class but the promotion goes only to §10a; §9 lists the other shared `components.css` classes (`.status-icon`, `.skeleton`) with their rule.                                                                                                     | At HUMAN_ACCEPTANCE: also add one line for `.form-actions` to §9, or keep §10a as the only home and say so in `review.md` → Promote. |

## Checked

- Coverage: story AC-1…5 → spec AC-1…5, AC-2's Tab clause as AC-6; C1, C2, C4, C5, C6, C7 covered, C3 superseded by C6; every Spec-checklist item present. OK.
- Testability: each AC has its spec file and cases; IME (`isComposing`, 229), busy Submit, held Enter, not-opted-in form are separate cases; "fails first" passed to PLANNING. N5.
- Context: verified against source: FR-051 (BRD l.661–669), D36 (l.1172), D37 (l.1180), NFR-005 Forms (l.693), README Foundations → Forms (l.99–105), Templates (l.71–74). Quotes faithful; l.73 missing: N1.
- Faithfulness: everything traces to FR-051, D36, D37, Q38, NFR-005, C1–C7, §9. `.form-actions` adds no behaviour; it moves a set used twice to its §9 home. OK.
- Boundaries: shared code in `lib/utils` (§8: helper outside a feature) and `styles/components.css` (§9: non-interactive markup used twice, `@layer components`); `confirm-dialog.tsx` uses a different set (`flex-col-reverse gap-2`) and is rightly left out. Handler on `<form>`, so `Field` render prop and RHF `register` are untouched. No business rule, no BFF. OK.
- Security: no BFF, cookie, session or logging change. OK.
- Contract: no api call, no mirrored field. OK.
- Design (web): no strings (R7); UI states complete; one visual change (C6): N2, N6.
- Ops: n/a.
- Conventions: none invented; ADR-003 followed (no memoization); promotion target §10a (D-03-01). OK.
- Size and quality: small, one layer, signatures and one class set only, no copied rule text. N3, N4 are notes for later stages.
- Risk: `normal` matches the story. OK.
