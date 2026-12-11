---
artifact_type: implementation_report
story: US-04-23-web
layer: web
version: 6
status: APPROVED
updated_at: 2026-12-11T15:20:13Z
produced_by: next-implementor
inputs:
  - { path: docs/stories/epic-04/US-04-23-web/story.md, version: 2 }
  - { path: docs/stories/epic-04/US-04-23-web/context.md, version: 2 }
  - { path: docs/stories/epic-04/US-04-23-web/spec.md, version: 3 }
  - { path: docs/stories/epic-04/US-04-23-web/plan.md, version: 3 }
  - { path: docs/stories/epic-04/US-04-23-web/tests.md, version: 3 }
  - { path: docs/stories/epic-04/US-04-22-web/spec.md, version: 1 }
feedback:
  - { at: 2026-12-11T15:19:06Z, from: REVIEW, key: implementation_issues }
---

# US-04-23-web — Implementation

Paths under `apps/web/src/features/`; `fc/` = `contributions/`.

## Feedback addressed

| Finding        | Change                                                                                                                                                                                                                 |
| -------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| F1 (review v5) | `fc/types.ts` `GoalOption` doc comment rewrapped as a `/** */` block of 3 lines, each ≤ 100 columns; text unchanged. No added line of the diff in `types.ts` is over 100 columns (lines 47, 179, 187 are pre-existing) |

## Changes

| File                                                            | Change                                                                                                                                                                                         | AC     |
| --------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------ |
| `fc/types.ts`                                                   | `GoalOption` `{id,label,projectId}` (doc: name, with Project when another Goal has it); `ProjectOption`; `ContributionFormState` gains optional `projects`, `projectId`, `handleProjectChange` | 1-7    |
| `fc/utils/to-goal-options.ts`                                   | `toGoalOptions(goals, template)`: archived dropped; a Goal whose exact name another offered Goal has is labelled by the template (O2), any other by its name; `projectId`                      | 1-3    |
| `fc/utils/offered-projects.ts`                                  | Stub replaced: Projects owning an offered Goal, in the Projects read's order, `{id, name}`                                                                                                     | 1      |
| `fc/utils/require-contribution-form.ts`                         | Cached `requireAllProjects` joins `Promise.all`; any `null` gives `null`; template from `getMessages(locale).contributions.form.goalOption`; returns `projects`                                | 1      |
| `fc/components/goal-contributions/goal-contribution-dialog.tsx` | Fixed-Goal data gets `projects: []`                                                                                                                                                            | 6      |
| `fc/hooks/use-contribution-form.ts`                             | `chosenProjectId`, derived `projectId`, narrowed `goals`, `handleProjectChange`, Goal fills Project, `hasChanges`; no Project in fixed mode                                                    | 1-5, 7 |
| `fc/components/contribution-form-view/index.tsx`                | When `projects` is defined: optional `Field` + `Select` above Goal; initial focus by existing `focusFirstField`                                                                                | 1, 6   |
| `i18n/messages/en.json`, `uk.json`                              | `contributions.form.project`, `projectPlaceholder` added; `goalOption` restored (O2)                                                                                                           | 1, 6   |

Stub removed: `offered-projects.ts` (tests.md → Stubs: none left; the O2 rule and `goalOption` were the red part).

## Deviations from the plan

None. Project is hook state outside react-hook-form; the save body is untouched. No memo hooks.

## Green run

| Command                                    | Result                                                                                             |
| ------------------------------------------ | -------------------------------------------------------------------------------------------------- |
| `pnpm --filter @archipelago/web lint`      | exit 0, 3 warnings, none in this story's files (priority-field, edit-goal.spec, edit-project.spec) |
| `pnpm --filter @archipelago/web typecheck` | exit 0                                                                                             |
| `pnpm --filter @archipelago/web test`      | exit 0, 560 files, 9790 passed, 0 failed (entry: 6 failed)                                         |
| `pnpm exec prettier --check fc/types.ts`   | exit 0                                                                                             |
| `node scripts/pattern-check.mjs 7009539`   | nothing found, 0 lines to fix                                                                      |

Test file hashes of `tests.md` match after the work (checked: offered-projects, to-goal-options, require-contribution-form, contribution-form, harness).

## Test repairs

None.

## Notes for review

- Manual check (AC-6, 320 px, tests.md): not made, no browser tools; stays `not met`, for "Before accepting" (real-browser re-run: US-04-26-ops).
- `pnpm build` and `format:check` not run; changed files formatted with prettier.
- `projectId` is derived in render (`chosenProjectId` dropped when the re-read no longer offers it): AC-5 without an effect.
- `handleProjectChange` leaves the Goal when it belongs to the new Project (AC-4 hook-level branch only).
- O2 equality is exact string equality of the stored name (ADR-015); collision count is over offered Goals only.
