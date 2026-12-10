---
artifact_type: implementation_report
story: US-04-07-web
layer: web
version: 2
status: APPROVED
updated_at: 2026-12-10T18:43:15Z
produced_by: next-implementor
inputs:
  - { path: docs/stories/epic-04/US-04-07-web/story.md, version: 2 }
  - { path: docs/stories/epic-04/US-04-07-web/context.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-07-web/spec.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-07-web/plan.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-07-web/tests.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-07-api/spec.md, version: 2 }
feedback:
  - { at: 2026-12-10T18:42:42Z, from: REVIEW, key: implementation_issues }
---

# US-04-07-web — Implementation

## Feedback addressed

| Finding | What changed |
| --- | --- |
| F1 | `(list)/layout.tsx` doc comment rewrapped at 100 (lines 20–22 now 99/97/99 chars); words unchanged. Re-run: `prettier --write` unchanged, web `lint` 0 errors (same 3 warnings outside the diff), `typecheck` exit 0, `vitest run contributions` 90 files / 1377 passed, `pattern-check.mjs 44db686` 34 files / 0 lines |

Paths under `apps/web/src/`; `F/` = `features/contributions/`. Plan numbers in brackets.

## Changes

| File | Change | AC |
| --- | --- | --- |
| `lib/api/list-contributions.ts` | `ContributionRow` + `version`, `goal.archived`, `project.archived`, shape-checked [1] | 1, 3 |
| `lib/api/contribution-refusals.ts` (new) | `DATE_REFUSALS`, `withFormCodes`, `withDateRefusal` [2] | 4 |
| `lib/api/create-contribution.ts` | imports the shared helpers; behavior unchanged [3] | 4 |
| `lib/api/update-contribution.ts` | PATCH call, rebuilt body, expected codes, never throws [4] | 3, 4 |
| `app/api/contributions/[id]/route.ts` | `PATCH` as `goals/[id]`: parse, `{ id }`, `sessionFailureResponse` [32] | 3–5 |
| `F/types.ts`, `F/constants.ts` | `EditableContribution` (`Pick`), body/outcome/value types, `ContributionFormState`; `UPDATE_CONTRIBUTION_FIELDS` [5, 6] | 1–6 |
| `F/schemas/contribution-form-schema.ts` | `updateContributionRequestSchema`; `durationMinutesField` shared with Create [9] | 3, 4 |
| `F/utils/` `is-editable-contribution`, `to-edit-values`, `parse-update-contribution-body`, `to-update-contribution-outcome`, `clear-on-change-register` | pure helpers [7, 8, 10, 12, 14]; `F/server.ts` exports the parser [11] | 1–4 |
| `F/requests/patch-update-contribution.ts` | one `fetch`, outcome as value [13] | 3–5 |
| `F/hooks/use-edit-contribution-form.ts` | Edit form state: prefill baseline, row `version`, invalidate unless session ended, no `requestId` / day total / toast [16] | 2–6 |
| `F/hooks/use-edit-contribution-state.ts`, `use-edit-contribution.ts`, `F/components/edit-contribution-context.ts` | owner state + row snapshot; Context hook throws without Provider [17–19] | 1, 2, 6 |
| `F/hooks/use-contribution-form.ts` | `register` from `clearOnChangeRegister` [15] | – |
| `components/ui/form-dialog.tsx`, `hooks/use-form-dialog-content.ts` | `FormDialog state?`; `FormDialogContent initialFocus?` [20] | 2, 6 |
| `F/components/contribution-form-view.tsx` (new), `contribution-form.tsx` | markup extracted; Add's props unchanged [21, 22] | 2–6 |
| `F/components/edit-contribution-form.tsx`, `-dialog.tsx`, `edit-contribution.tsx`, `contribution-edit-gate.tsx`, `contribution-edit-action.tsx` | Edit owner as sibling after `children`; icon action [23–27] | 1, 2, 6 |
| `F/components/contribution-table.tsx`, `F/index.ts`, `(list)/layout.tsx` | actions cell, export, gate around the list inside its `Suspense` [28–30] | 1 |
| `features/i18n/messages/en.json`, `uk.json` | `contributions.edit.{title,submit,goalHint,action}` [31] | 1, 2 |

## Deviations from the plan

- `isEditableContribution` takes a structural `{ weekFinalized; goal: { archived }; project: { archived } }`, not the `Pick` the plan names: the test-writer's spec passes objects with only those fields (the `Pick` fails typecheck).
- `ContributionEditAction` types `row` as `ContributionListItem` (what the table passes; the harness row has the same fields).
- `useEditContributionForm(row, today)` returns `today` for the Date `max`; `EditContributionDialog` takes `row` and `today` (renders nothing when either is null).
- `DATE_REFUSALS` is exported from `contribution-refusals.ts` so Create's `withRefusedField` keeps its Goal branch.

## Green run

| Command | Result |
| --- | --- |
| `pnpm exec vitest run` (apps/web) | exit 0; 531 files, 9266 tests passed, 0 failed |
| `API_BASE_URL=http://localhost:3999 pnpm test:int` (DB up) | exit 0; 18 files, 312 passed |
| `pnpm exec tsc --noEmit` / `pnpm typecheck` | no errors |
| `pnpm lint` | exit 0, 0 errors; 3 warnings, none in a file this story touched (`priority-field.tsx`, `edit-goal.spec.tsx`, `edit-project.spec.tsx`) |
| `pnpm build` | exit 0 |
| `pnpm exec prettier --check` on every changed file | clean |
| `node scripts/pattern-check.mjs` | nothing found (34 files, 0 lines) |

Not run: `pnpm format:check` over the repository (formatted only changed files, as the contract says); the manual check below.

## Test repairs

| File | What changed | Why technical |
| --- | --- | --- |
| `F/components/contribution-table.spec.tsx` | one fixture override `goal: { id, name }` gained `archived: false` | fixture shape: `ContributionRow.goal` now requires `archived`; typecheck failed; expectations untouched |
| `F/utils/to-latest-contributions.spec.ts` (not in `tests.md`) | row fixture gained `version: 1`, `goal.archived`, `project.archived` | mock shape of the widened `ContributionRow`; typecheck failed; expectations untouched |
| `app/api/contributions/latest/route.spec.ts` (not in `tests.md`) | the api fixture `nestItem` goal gained `archived: false` | mock shape: the real api sends it (`ContributionGoalDto`); `toRow` now checks it, so the route answered 500 |
| `F/hooks/use-edit-contribution-form.spec.tsx` "counts Minutes as a change" | action: `clear` Minutes, then type `5` (was: type `5` after `30`) | the field has `maxLength={2}` (Add's markup), so typing after "30" inserts nothing and the test cannot reach its assertion; the expectation (Unsaved Changes asked) is unchanged |
| same file, "returns the focus to the page title when the row action is gone after the save" | the PATCH reply is held until after `reread([])`, then released | setup/timing: with an instant reply the save closes inside `await save()`, before `reread([])`, so the opener was still connected and the title could not be reached; now the list re-reads while the save is in flight, as `mutateAsync` awaiting `invalidateQueries` does for real. Expectation unchanged |

The test hashes in `tests.md` for the last two files and `contribution-table.spec.tsx` no longer match.

## Notes for review

- **Manual check AC-7 (320 px, NFR-006): not made.** No browser here; it stays `not met` for the human at `HUMAN_ACCEPTANCE` (screenshots of list with Edit actions and the open dialog, no horizontal page scroll).
- `ContributionFormState` makes `goals`, `goalId`, `handleGoalChange` and `dayTotalWarning` optional; the view defaults the first two and shows `DayTotalWarning` only when `dayTotalWarning !== undefined` (Add returns `string | null`, Edit omits it).
- `useEditContributionForm` creates a `fixedGoalRef` the view assigns; Edit never focuses it (no Goal refusal in Edit).
- Edit focus: `initialFocus="[data-date-picker-trigger]"`; Add keeps `focusFirstField`.
- A saved row that then leaves the list: `onSettled` returns the `invalidateQueries` promise, so the list re-read finishes before the dialog closes and focus falls back to `main h1`.
- Pattern-doc and module-map updates (03 second owner, `contributions` row "Edit delivered") are for acceptance, per the spec.
- Existing, untouched warnings (3 lint warnings above) are reported, not fixed.
