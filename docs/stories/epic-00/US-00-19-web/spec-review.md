---
artifact_type: specification_review
story: US-00-19-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-02T09:51:15Z
produced_by: spec-reviewer
inputs:
  - { path: docs/stories/epic-00/US-00-19-web/story.md, version: 2 }
  - { path: docs/stories/epic-00/US-00-19-web/context.md, version: 2 }
  - { path: docs/stories/epic-00/US-00-19-web/clarification.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-19-web/spec.md, version: 1 }
verdict: PASS
---

# US-00-19-web — Specification review

## Verdict

PASS: the spec covers every story AC, D-03-11, D-03-12 and every Spec-checklist item. Each
change is one class or one token with a class or value assertion. The two findings are
non-blocking wording points.

## Findings

| #   | Severity     | Area         | Spec location              | Finding                                                                                                                                                                                                                                                        | Fix                                                                                                                     |
| --- | ------------ | ------------ | -------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------- |
| F1  | non-blocking | Faithfulness | Out of scope, 4th bullet   | The spec cites 12-tests "Keyboard rules" as if that text were already there. The pinned `apps/web/docs/patterns/12-tests.md` (28 lines) does not have it yet: the text exists only as a D-03-09 Promote that has not been applied. D-03-09 is the real source. | Cite D-03-09 only, or say "(to be promoted to 12-tests)". This does not change the scope.                               |
| F2  | non-blocking | Design       | Exact changes, `theme.css` | The header comment of `theme.css` (l.3–4) says "two oranges: --primary … and --accent-bright". After this change `--ring` is a third orange value. AC-5 names only the `--ring` line comment, so the file header would describe the tokens incompletely.       | Optional: the implementor can add `--ring` to the header sentence while editing the file. This is not required by AC-5. |

## Checked

- Coverage: OK. Story AC-1 is split into spec AC-1 (utility) and AC-1b (option card, D-03-12). AC-2 to AC-5 match the story. Every clarification Spec-checklist line maps to Exact changes or Tests, including whether 9a mentions the option card (yes, in the 9a row) and the Promote list (Open points).
- Testability: OK. AC-1 and AC-1b are class assertions on `utilityBody('focus-ring')` and on the label in `priority-field.spec.tsx`. AC-2 and AC-3 are token and contrast assertions. AC-4 relies on the existing `field-focus`, `input` and `password-input` specs. The visible ring, mouse click and forced colors are named as unprovable in jsdom and handed to US-00-18-ops (D-03-09). That is acceptable for a web story, because automated tests cover the class contract.
- Context: OK. Every quote has a row in the Coverage table. Sources checked:
  - D-03-11 and D-03-12 (`docs/stories/epic-03/decisions.md` l.218–249) match the packet word for word.
  - NFR-005 (BRD l.690–699): the packet quotes only the Requirement line. Its "Keyboard operation" sub-bullets (Tab order, menus, dialogs, tables, browsers) do not bind a change of ring color or offset, so there is no context gap.
  - The D-03-09 quote matches decisions.md l.193–196.
- Faithfulness: OK. I recomputed the contrast numbers with the theme.spec formula: `#cf6a36` gives card 3.64, background 3.43, primary-soft/accent 3.30, muted/secondary 3.31, success-soft 3.30, info-soft 3.30, warning-soft 3.39 and pressed 2.94. These match the story Notes and context R2. Changing the old `#c2410c` ring assertions follows D-03-11 superseding D-01-22 (context R1); it does not hide a defect. Nothing is added beyond the decisions.
- Boundaries: OK. The changes are limited to `src/styles/`, one class in `features/projects/components/priority-field.tsx` (§8 file roles unchanged) and `docs/patterns/`. There is no BFF, no data and no business rule. `docs/design/` is correctly left to the HUMAN_ACCEPTANCE Promote.
- Security: OK. Not applicable: no endpoint, cookie, log or token.
- Contract: OK. `depends_on: null`. No api call and no mirrored field.
- Design (web): OK. There is no mockup panel and no correction. The only UI state that changes is keyboard focus. There are no strings, so no en/uk keys are needed.
- Conventions: OK. No new token, utility or convention. The pattern-doc edits are AC-5.
- Size and quality: OK. Three source files, two specs and two pattern docs. No speculative options.
- Risk: OK. `normal` in both the spec and the story.
- Completeness: OK. A repo grep finds `ring-offset` and `ring-ring` only in `utilities.css`, `priority-field.tsx` and `09-styles.md`. The spec edits all three, so no other user is missed.
