---
artifact_type: implementation_plan
story: US-04-24-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-11T16:06:37Z
produced_by: implementation-planner
inputs:
  - { path: docs/stories/epic-04/US-04-24-web/story.md, version: 2 }
  - { path: docs/stories/epic-04/US-04-24-web/context.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-24-web/spec.md, version: 2 }
  - { path: docs/stories/epic-04/US-04-24-web/spec-review.md, version: 2 }
  - { path: docs/stories/epic-04/US-04-23-web/spec.md, version: 3 }
---

# US-04-24-web — Plan

## Approach

One view file changes. `ContributionFormView` already receives `fixedGoal` with `projectName` from
both dialogs (spec R1), so the read-only Project is a label plus a `.readonly-field` group
rendered inline before the fixed-Goal block, and the muted Project line leaves the Goal box (C1).
No state, hook, schema, BFF or string change: the Project is never a form value (R2, R6) and the
label key `contributions.form.project` exists (US-04-23-web). It stays inline because it is one
label and one box, and pattern 9 has each caller add its own `min-h-10`/alignment. The rest is
test work: three delivered expectations move (Project from Goal box to its own group), two
harness helpers are added, new cases prove both dialogs and the sent bodies.

## Changes

| #   | File (create / modify)                                                                       | What and why                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        | AC      |
| --- | -------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------- |
| 1   | `apps/web/src/features/contributions/components/contribution-form-view/index.tsx` (modify)   | Import `Layers` with `Target`; add `projectLabelId = useId()`. When `fixedGoal` is set, before the Goal block render `div.flex.flex-col.gap-2` > `<p id={projectLabelId} className="text-sm font-medium">{texts.project}</p>` + `div role="group" aria-labelledby={projectLabelId} className="readonly-field min-h-10 items-start"` (no `tabIndex`, ref, `focus-ring`, `aria-describedby`) holding `<Layers aria-hidden="true" className="mt-0.5 size-4 shrink-0" />` and `<span className="wrap-anywhere">{fixedGoal.projectName}</span>`. Goal box: drop the muted `projectName` span and the inner `flex-col` wrapper; keep `Target` and `<span className="wrap-anywhere">{fixedGoal.name}</span>`; ref, `tabIndex={-1}`, `focus-ring`, hint and error unchanged. No new export. | 1–5     |
| 2   | `apps/web/src/test/goal-contribution-harness.tsx` (modify)                                   | Add `fixedProjectBox(locale = 'en'): HTMLElement` = `screen.getByRole('group', { name: 'Project' \| 'Проєкт' })`; `fixedGoalBox` doc comment drops "and its Project".                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               | 2, 3    |
| 3   | `apps/web/src/test/edit-contribution-harness.tsx` (modify)                                   | Add `fixedProject(locale = 'en'): HTMLElement` = `inEdit(locale).getByRole('group', { name: L[locale].project })` (add `project` to `L` if absent); `fixedGoal` doc comment drops "and its Project".                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                | 1, 3    |
| 4   | `contributions/components/contribution-form/contribution-form-fixed.spec.tsx` (modify)       | Update l. 52–66 and add cases (Tests below).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        | 2–4     |
| 5   | `contributions/components/contribution-edit-gate/edit-contribution-dialog.spec.tsx` (modify) | Update l. 66–77 and add cases.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      | 1, 3, 4 |
| 6   | `contributions/hooks/use-contribution-form-fixed.spec.tsx` (modify)                          | Update l. 93–104.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   | 2       |

Rows 2–6 are test files: TEST_FIRST writes them, IMPLEMENTATION writes row 1 only. No generated
file, no `types.ts`, hook, util, i18n or `goal-contribution-dialog.tsx` change (spec Components).

## Impact

- Both dialogs gain one non-focusable group between the dialog header and the Goal group (DOM
  order: Close, Project, Goal, Date…); Tab order, first focus (Edit Date, Goal Details Hours),
  `nextFormField` (skips non-fields), `hasChanges` and save bodies are unchanged (R5, R6).
- Add from the list is untouched: `projects` set, `fixedGoal` unset, so the new block does not render.
- Other specs that put "Health Plan" through `fixedGoal` (`use-contribution-form-project.spec.tsx`
  l. 147, `goal-contributions-gate.spec.tsx` l. 151, `to-goal-contribution-form.spec.ts`) assert state
  or the hook, not the Goal box text; they stay as they are. The Goal-group queries in the
  harnesses are by name, so the new group does not collide.

## Patterns

| §   | Topic                | How the plan follows it (Changes #)                                                                                                                                         |
| --- | -------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 01  | React Compiler       | No `useMemo`/`useCallback`/`memo`; plain JSX and `useId`: #1                                                                                                                |
| 08  | File roles           | Edit stays in the UI file of the folder; no extraction, no new file (one label + one box, one importer; D-04-40): #1                                                        |
| 09  | Styles               | `.readonly-field` reused, caller adds `min-h-10 items-start`; no new class set (pattern 9 leaves these to the caller); `wrap-anywhere` on the name for 320 px (NFR-006): #1 |
| 09a | Interactive elements | Read-only text, not a control: no `tabIndex`, no `button`, no `focus-ring`: #1                                                                                              |
| 10  | Localization         | Reuses `contributions.form.project`; no new key, user-authored name untranslated (BR-032): #1                                                                               |
| 10a | Form primitives      | Not a form value, no Field/Select; Enter skips it (`nextFormField`): #1                                                                                                     |
| 12  | Tests                | By role and accessible name, no class queries; changed expectations moved not loosened; manual checks for 320 px and real Tab: #2–#6                                        |

## Migration

None.

## Decisions

- No library, Next.js API, file convention or config flag: no Next.js doc is cited. No ADR needed.
- Inline markup, no shared read-only box: the Goal box has different hint/error/ref wiring.

## AC → test matrix

| AC         | Test level | Test file                                                                                                     | Cases (incl. boundaries)                                                                                                                                                                                                               |
| ---------- | ---------- | ------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| AC-2, AC-3 | component  | `update` `contributions/components/contribution-form/contribution-form-fixed.spec.tsx`                        | the `it.each` en/uk (l. 52–66) renamed "shows the Goal name and, in its own Project group, the Project": Goal box has "Run" and `not.toHaveTextContent('Health Plan')`; `fixedProjectBox` has "Health Plan"; no combobox in the dialog |
| AC-2, AC-3 | component  | `contribution-form-fixed.spec.tsx` (new)                                                                      | Project group precedes Goal group (`compareDocumentPosition`); en "Project" / uk "Проєкт" label; `Layers` svg `aria-hidden`, no `tabindex` on the group, no combobox/textbox/button inside, no hint text                               |
| AC-2       | component  | `contribution-form-fixed.spec.tsx` (new)                                                                      | Save sends sorted keys `['date','durationMinutes','goalId','note','requestId']` (`toEqual`) and `JSON.stringify(body)` `not.toContain('Health Plan')` (as US-04-23 `index.spec.tsx` l. 787)                                            |
| AC-4       | component  | `contribution-form-fixed.spec.tsx` (stay green, unchanged)                                                    | l. 75 first focus Hours; l. 82 Tab Close, Date, Hours, Minutes, Note, Cancel, Add; l. 101 wrap; l. 112 modal                                                                                                                           |
| AC-1, AC-3 | component  | `update` `contributions/components/contribution-edit-gate/edit-contribution-dialog.spec.tsx`                  | l. 66–77 renamed likewise: Goal box "Run" and not "Health Plan"; `fixedProject` has "Health Plan"; keeps its Goal-hint assertion                                                                                                       |
| AC-1, AC-3 | component  | `edit-contribution-dialog.spec.tsx` (new)                                                                     | Project group before Goal group; en/uk label; `Layers` `aria-hidden`, no `tabindex`, nothing focusable inside, no hint text                                                                                                            |
| AC-1       | component  | `edit-contribution-dialog.spec.tsx` (new)                                                                     | `patchBody` sorted keys `['date','durationMinutes','note','version']`; body `not.toContain('Health Plan')`                                                                                                                             |
| AC-4       | component  | `edit-contribution-dialog.spec.tsx` (stay green, unchanged)                                                   | l. 79 focus starts on Date; l. 320 Tab/Shift+Tab wrap, Shift+Tab from Date reaches Close                                                                                                                                               |
| AC-2       | hook       | `update` `contributions/hooks/use-contribution-form-fixed.spec.tsx`                                           | l. 93–104 after `reread(null)`: Goal box "Run" only; `fixedProjectBox` still "Health Plan"; no combobox                                                                                                                                |
| AC-4       | hook       | `use-contribution-form-fixed.spec.tsx` l. 44, `hooks/use-edit-contribution-form.spec.tsx` l. 530 (stay green) | Esc with no edit asks no Unsaved Changes question                                                                                                                                                                                      |
| AC-5       | manual     | tests.md manual row                                                                                           | 320 px: open Edit and Add from Goal Details with a long unbroken Project name; no horizontal page scroll, name wraps in the box. Evidence: viewport width, dialog, observation                                                         |
| AC-4       | manual     | tests.md manual row                                                                                           | Real browser Tab through both dialogs: Project box skipped (full keyboard re-run is US-04-26-ops). Evidence: dialog, key order observed                                                                                                |

AC-5 has automated support only as `wrap-anywhere` in markup (spec Tests); the manual row carries
the proof, listed under "Before accepting" in review.

## Checks

- `pnpm turbo run lint typecheck test --filter=@archipelago/web` (read lint warnings of the changed files).
- `pnpm --filter @archipelago/web exec vitest run src/features/contributions src/features/i18n` as a fast loop.
- `node scripts/pattern-check.mjs --width` before finishing.
- `pnpm build` not required (no route or config change).
