---
artifact_type: test_report
story: US-04-23-web
layer: web
version: 3
status: APPROVED
updated_at: 2026-12-11T15:13:19Z
produced_by: test-writer
inputs:
  - { path: docs/stories/epic-04/US-04-23-web/story.md, version: 2 }
  - { path: docs/stories/epic-04/US-04-23-web/spec.md, version: 3 }
  - { path: docs/stories/epic-04/US-04-23-web/plan.md, version: 3 }
---

# US-04-23-web — Tests

Paths are under `apps/web/src/`; `fc/` = `features/contributions/`, `c/` = `components/`. `update` = an existing file whose fixture shape or expectation changed (none loosened). Spec v3 replaces O1 (Goal label = name only) by O2: a Goal whose name another offered Goal has is labelled "{goal} — {project}", any other by its name. Only the O1 tests changed in this round; the Project tests of earlier rounds are kept.

## Tests

| AC   | Test file                                                                        | Cases                                                                                                                                                  | Level             |
| ---- | -------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ | ----------------- |
| 1    | `fc/utils/offered-projects.spec.ts`                                              | read order; unoffered and archived dropped; once; id+name only; empty                                                                                  | unit              |
| 1, 3 | `fc/utils/to-goal-options.spec.ts`                                               | `projectId` on each option; unique name -> name; same-named pair suffixed; template given; archived / case-differing: no suffix (O2)                   | unit, update      |
| 1    | `fc/utils/require-contribution-form.spec.ts`                                     | `projects`; `null`; redirect; order; unoffered absent; `getMessages` mocked per locale: collision uses its template (F8); archived same-name no suffix | unit, update      |
| 1    | `fc/c/contribution-form/index.spec.tsx`                                          | Project above Goal, placeholder en/uk; read order, no "All"; unique names as the name; focus; `projects` `[]`                                          | component, update |
| 1, 2 | same                                                                             | O2: two "Run" Goals listed "Run — Health Plan", "Run — Career"; after choosing Career: "Run — Career"                                                  | component, update |
| 1    | `fc/c/` gate, add-action, empty-gate, add-contribution specs                     | fixture shape and Goal label (unique names) only                                                                                                       | unit, update      |
| 1-5  | `fc/hooks/use-contribution-form-project.spec.tsx`                                | narrowing, fill from Goal, own Project keeps Goal and error (hook only, F3), other Project clears, re-read drops Project, no data, fixed mode          | hook              |
| 2    | `fc/c/contribution-form/index.spec.tsx`                                          | Project chosen: Goals narrowed; one-Goal Project                                                                                                       | component, update |
| 3    | same                                                                             | Goal first: Project shown, trigger shows the Goal, list narrowed, Goal in it; same-named Goal: trigger "Run — Career", Project Career (O2)             | component, update |
| 4    | same                                                                             | other Project after a refused Goal: cleared, error gone, narrowed                                                                                      | component, update |
| 5    | `fc/hooks/use-contribution-form(-saved).spec.tsx`                                | re-read drops Project (all Goals, error stays) / keeps it                                                                                              | hook, update      |
| 6    | `features/i18n/messages/contribution-form-strings.spec.ts`                       | `project`, `projectPlaceholder`, and `goalOption` (kept, same in en and uk); the O1 "no template" case removed                                         | unit, update      |
| 6    | `fc/c/contribution-form/index.spec.tsx`                                          | label, not required; search above 8, none at 2; Enter, Ctrl/Cmd+Enter; Tab order                                                                       | component, update |
| 6    | manual (below)                                                                   | 320 px                                                                                                                                                 | manual            |
| 7    | `fc/c/contribution-form/index.spec.tsx`                                          | Esc, outside, close ask; Cancel none; body keys; `goal_required` under Goal, focus                                                                     | component         |
| 7    | existing `contribution-form-fixed.spec.tsx`, `edit-contribution-dialog.spec.tsx` | fixed-Goal and Edit show no combobox                                                                                                                   | component         |

Harness `test/contribution-form-harness.tsx` (hashed): `FORM` and `FORM_SHARED` labels are the Goal names; `FORM_SAME_NAME` (two Goals "Run") now carries the server labels "Run — Health Plan" and "Run — Career"; helpers `projectField`, `chooseProject`, `listedOptions`, `L.project` kept.

## Manual checks

| AC  | Check                      | Steps                                                                                                                                                                                    | Evidence                                                                                         | Result  |
| --- | -------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------ | ------- |
| 6   | Add Contribution at 320 px | Sign in, open Contributions, set the viewport to 320 px wide, open Add Contribution with Projects and Goals whose names are 60+ characters, open the Project and Goal lists, choose both | Screenshot of the dialog and of an open Project list; note whether the page scrolls horizontally | not met |

jsdom has no layout (spec-review F2); the real-browser re-run of the new field is US-04-26-ops (R9).

## Stubs

None. `fc/utils/offered-projects.ts` and the `fc/types.ts` additions of the first round already exist in the tree. IMPLEMENTATION must give `fc/utils/to-goal-options.ts` the `template` parameter and the O2 rule (plan #2), make `fc/utils/require-contribution-form.ts` pass `getMessages(locale).contributions.form.goalOption` again (#4) and restore `contributions.form.goalOption` in `en.json` and `uk.json` (#8).

Typecheck is red until then: `to-goal-options.spec.ts` calls `toGoalOptions(goals, template)` against the one-parameter v2 signature (TS2554).

## Red run

`pnpm exec vitest run` in `apps/web`: exit 1, 3 files failed, 6 tests failed, 9784 passed (full suite). `pnpm exec eslint` over the five changed files: no warnings.

- `to-goal-options.spec.ts` "labels each of two same-named Goals" (O2): labels `Run`, `Run` received -> expected `Run — Health Plan`, `Run — Work`.
- `to-goal-options.spec.ts` "uses the template it is given": `['Біг','Біг']` -> expected `['Біг / Здоров’я','Біг / Робота']`.
- `require-contribution-form.spec.ts` (2, en and uk) "labels same-named Goals with the template of the request": `['Run','Run','Goal 4']` -> expected suffixed labels of that locale's template.
- `contribution-form-strings.spec.ts` (2): `contributions.form.goalOption` undefined -> expected `'{goal} — {project}'`; the key-set case fails on the missing key.

## Green on entry

- `contribution-form/index.spec.tsx` O2 cases ("Run — <Project>" list; same-named Goal chosen first), the other form, hook, gate and action specs: the form renders the `label` of `GoalOption` as given, so a fixture that already carries the server label passes. The label rule itself is red in `to-goal-options.spec.ts` and `require-contribution-form.spec.ts` above.
- `to-goal-options.spec.ts` "no suffix for a same-named Goal of an archived Project", "names differing only in case", "drops a Goal of an archived Project", "carries the id", "empty list": pass on the one-parameter v2 code, which never suffixes; they guard that the O2 rule counts offered Goals only and compares names exactly.
- `require-contribution-form.spec.ts` "no suffix when the same-named Goal belongs to an archived Project": same reason.
- Fixed-Goal and Edit regression rows (AC-7), "returns no Project state for a fixed Goal", and the Project tests of the earlier rounds (state, narrowing, focus, Tab order, Stay/Discard, body keys): the first-round implementation is in the working tree.

## Test file hashes

| Test file                                                | SHA-256                                                          |
| -------------------------------------------------------- | ---------------------------------------------------------------- |
| fc/utils/offered-projects.spec.ts                        | e4eb10406189b905255dd620410d6e019d000054e65263c3ad52a10ee46053aa |
| fc/utils/to-goal-options.spec.ts                         | b728197c8f943ac665b6dde7287be3b574b0711caca3aa0d9f62b2f09070d069 |
| fc/utils/require-contribution-form.spec.ts               | 5347465f141b78b0c4c960a700b633cc6339cbfce3d402bc6baba88d30b80594 |
| fc/c/contribution-form/index.spec.tsx                    | 2294608829b1ecb17c0236d029cf37464dd08b4ab5e34de610eab32ccf21c110 |
| fc/c/contribution-form-gate/index.spec.tsx               | 4b4e4aecd6294997da9ac28ebbbd469e9f5e5b17e0f8c0663cfcbf57d26065c4 |
| fc/c/contribution-add-action/index.spec.tsx              | dafc5389fd41f5c74166e932e178604ecb140e13282684c861da5d5ebba204d3 |
| fc/c/contribution-list-empty-gate/index.spec.tsx         | b95237c892f66d46cca30c9ecfaadaef1eaec2f15e6f1f19bc29e65c89fec76a |
| fc/c/add-contribution/index.spec.tsx                     | fcad9647cba041600b1ff8a328455fb8212594b13ba1b942bf67a517548cf89d |
| fc/hooks/use-contribution-form-project.spec.tsx          | 337ed350e4361763ee2a73a80d4addf670721533ec168371f4c9688fc498d0d4 |
| fc/hooks/use-contribution-form.spec.tsx                  | dee3490fb5f10381a9ac89e643a49d56ce846c96415b347dd942d12cd3ee883c |
| fc/hooks/use-contribution-form-saved.spec.tsx            | 5dcb7aaf074818378561d49a32042354d43b69422e47bb4d128e6a7a790fec9a |
| features/i18n/messages/contribution-form-strings.spec.ts | b6264205c7f89d6d8824fef82010c7248bfc0a3945dbf795953202a750f500e9 |
| test/contribution-form-harness.tsx                       | 0d9d287dc771bf2c2be8b02999c57c013ac2682983a23a171dd80fa3fa2a3b6c |
