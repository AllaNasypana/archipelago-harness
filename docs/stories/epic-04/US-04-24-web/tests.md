---
artifact_type: test_report
story: US-04-24-web
layer: web
version: 2
status: APPROVED
updated_at: 2026-12-11T16:12:03Z
produced_by: test-writer
inputs:
  - { path: docs/stories/epic-04/US-04-24-web/story.md, version: 2 }
  - { path: docs/stories/epic-04/US-04-24-web/spec.md, version: 2 }
  - { path: docs/stories/epic-04/US-04-24-web/plan.md, version: 1 }
feedback:
  - { at: 2026-12-11T16:11:35Z, from: REVIEW, key: test_gap }
---

# US-04-24-web — Tests

Paths are under `apps/web/src/`; `C/` = `features/contributions/`.

## Tests

| AC | Test file | Test name | Level |
| --- | --- | --- | --- |
| AC-2, AC-3 | `C/components/contribution-form/contribution-form-fixed.spec.tsx` | shows the Goal name in its box and the Project in its own %s group (en, uk) | component, update |
| AC-2 | same | puts the Project group directly above the Goal group | component |
| AC-3 | same | labels the %s Project group "%s" with a decorative icon, no hint and nothing focusable (en, uk) | component |
| AC-2 | same | sends exactly the Goal save keys and no Project name | component |
| AC-1, AC-3 | `C/components/contribution-edit-gate/edit-contribution-dialog.spec.tsx` | shows the Goal name in its box and the Project in its own group, neither a Tab stop | component, update |
| AC-1 | same | puts the Project group directly above the Goal group | component |
| AC-3 | same | labels the %s Project group "%s" with a decorative icon, no hint and nothing focusable (en, uk) | component |
| AC-1 | same | sends exactly the Edit save keys and no Project name | component |
| AC-2 | `C/hooks/use-contribution-form-fixed.spec.tsx` | keeps the opening Goal and today when a re-read gives no form data | hook, update |
| AC-2, AC-3 | `test/goal-contribution-harness.tsx` | helper `fixedProjectBox`; `fixedGoalBox` comment | update |
| AC-1, AC-3 | `test/edit-contribution-harness.tsx` | helper `fixedProject`; `fixedGoal` comment | update |
| AC-4 | existing, unchanged | Goal Details l. 75/82/101/112; Edit l. 79 and Tab wrap; Esc with no edit (hooks) | stay green |
| AC-5 | manual | M-1 below | manual |
| AC-4 | manual | M-2 below | manual |

## Manual checks

| ID | Steps | Evidence | Result |
| --- | --- | --- | --- |
| M-1 (AC-5) | At 320 px open Edit Contribution and Add from Goal Details with a long unbroken Project name | viewport width, dialog, observation: no horizontal page scroll, name wraps in the box | not met |
| M-2 (AC-4) | In a real browser Tab through both dialogs | dialog, key order observed: the Project box is skipped | not met |

## Stubs

None.

## Red run

`pnpm exec vitest run` on the three spec files (apps/web): exit 1, 10 failed, 47 passed.

- fixed spec "shows the Goal name … %s group" (en, uk): `not.toHaveTextContent('Health Plan')` on the Goal box fails, the Project is still inside it.
- fixed spec "puts the Project group directly above…", "labels the %s Project group…" (en, uk): no `group` named "Project" / "Проєкт" (`fixedProjectBox`).
- edit spec "shows the Goal name … neither a Tab stop": `not.toHaveTextContent('Health Plan')` on the Goal box fails.
- edit spec "puts the Project group…", "labels the %s Project group…" (en, uk): no `group` named `/^Project/` / `/^Проєкт/`.
- hook spec "keeps the opening Goal and today…": `not.toHaveTextContent('Health Plan')` on the Goal box fails.

## Green on entry

Re-entry (REVIEW F1): the production code exists, so all 57 cases of the three spec files pass
(`pnpm exec vitest run` on them in apps/web: exit 0, 57 passed). The F1 case "labels the %s
Project group…" (fixed spec, en/uk) passes because the Project group is now rendered; its
expectation is unchanged, only the pattern is written as a literal.

At TEST_FIRST v1 the two "sends exactly the … save keys and no Project name" cases (AC-1, AC-2) pass already: the save bodies are unchanged by design (spec R2), so they guard against regression once the Project field is added.

## Test file hashes

| Test file | SHA-256 |
| --- | --- |
| apps/web/src/test/goal-contribution-harness.tsx | 4e9a34e2f260b3b6418c5052b98875c16a4c377b7c3003711fa3d8afb0c59dd7 |
| apps/web/src/test/edit-contribution-harness.tsx | b928e42166c88bc4743509d1efe5687f4bf737d6e61399d1163361dd42e5b1e2 |
| apps/web/src/features/contributions/components/contribution-form/contribution-form-fixed.spec.tsx | 9d261dd3fab417459895b5ebec2b9008c51765a83c58c116c13843d1428f3433 |
| apps/web/src/features/contributions/components/contribution-edit-gate/edit-contribution-dialog.spec.tsx | ee07f1a797bb5115f2cf0d7933dedc6ed5fd029d530efd5b0c37b8038339aac0 |
| apps/web/src/features/contributions/hooks/use-contribution-form-fixed.spec.tsx | 7a42c434d285140f1260272681bb22e23212a8841bc27481102c0d6f93e7c96b |

## Feedback addressed

| Finding | Change |
| --- | --- |
| F1 | `contribution-form-fixed.spec.tsx:97`: the `RegExp` built from a template literal with no interpolation → the literal `/^Health Plan$/`, as in `edit-contribution-dialog.spec.tsx:109`; no expectation changed; hash re-recorded, other hashes unchanged. Lint: no warning; `pattern-check --width`: 0 lines. |
| F2 | Not changed here: production code (`contribution-form-view/index.tsx`), key `implementation_issues`, owned by IMPLEMENTATION. |
