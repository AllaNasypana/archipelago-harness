---
artifact_type: implementation_report
story: US-05-02-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-12T17:45:00Z
produced_by: next-implementor
inputs:
  - { path: docs/stories/epic-05/US-05-02-web/story.md, version: 2 }
  - { path: docs/stories/epic-05/US-05-02-web/context.md, version: 1 }
  - { path: docs/stories/epic-05/US-05-02-web/spec.md, version: 3 }
  - { path: docs/stories/epic-05/US-05-02-web/plan.md, version: 1 }
  - { path: docs/stories/epic-05/US-05-02-web/tests.md, version: 1 }
  - { path: docs/stories/epic-05/US-05-02-api/spec.md, version: 2 }
---

# US-05-02-web — Implementation

Paths under `apps/web/src/`; `gate/` = `features/goals/components/goal-details-gate/`.

## Changes

| File | Change | AC |
| --- | --- | --- |
| `lib/utils/description-length.ts` | `NOTE_MAX` added | AC-2 |
| `features/contributions/constants.ts`, `schemas/contribution-form-schema.ts`, `components/contribution-form-view/index.tsx`, `hooks/use-contribution-form.ts`, `hooks/use-edit-contribution-form.ts` | `NOTE_MAX` removed and imported from `lib/utils` | AC-2 |
| `features/goals/types.ts` | `UpdateGoalProgressBody`, `UpdateGoalProgressOutcome`, `UpdateProgressGoal`, `UpdateProgressFormInput` | AC-3, 4, 6 |
| `features/goals/utils/goal-view-state.ts` | `canUpdateGoalProgress` | AC-1 |
| `features/goals/utils/parse-progress-text.ts` | stub replaced: `^\d{1,3}$`, ≤ 100 | AC-2, 5 |
| `features/goals/schemas/update-goal-progress-schema.ts` | stub replaced: Zod object (`progress` int 0–100, `note` nullable default `null`, `version` 1..max) | AC-6 |
| `features/goals/utils/parse-update-goal-progress-body.ts`, `server.ts` | stub replaced; exported | AC-6 |
| `features/goals/requests/patch-update-goal-progress.ts` | stub replaced: `200` → `updated`, accepted `401` → `session_ended`, else `unexpected` | AC-3, 4 |
| `features/i18n/messages/en.json`, `uk.json` | 11 keys (`goals.details.updateProgress`, `progressDialog.*`) | AC-1–4 |
| `features/goals/hooks/use-update-progress-form.ts` | stub replaced; also returns `opening` (see Deviations) | AC-2–5 |
| `gate/update-progress-form.tsx` (new) | UI only: Goal group, range + `Input` + `%`, `DescriptionField`, banner, actions | AC-2–5 |
| `gate/open-update-progress-form.tsx` (new) | mounts the form per opening from `useFormDialog().isOpen` | AC-2 |
| `gate/update-progress-dialog.tsx` | stub replaced: `FormDialog` over `children` + the open part | AC-2 |
| `gate/update-progress-trigger.tsx` | stub replaced: `FormDialogTrigger` + `Button`; `isEmptyHistory` look and `data-empty-history` | AC-1 |
| `styles/components.css` | `.section-heading-row` | AC-1 |
| `gate/goal-progress.tsx` | heading row with optional `action` | AC-1 |
| `gate/goal-progress-history.tsx` | optional `emptyAction` into the `none` `StateBlock` | AC-1 |
| `gate/goal-details.tsx` | `UpdateProgressDialog` around both sections; triggers when `canUpdateGoalProgress` | AC-1 |
| `lib/api/update-goal-progress.ts` | stub replaced; `expected` only `401 session_*`, `fields: []`, `200` checked with `isGoalBody` | AC-6 |
| `app/api/goals/[id]/progress/route.ts` | stub replaced: `withSameOrigin`, parse → `400`, `200 { id }`, `sessionFailureResponse` | AC-6 |

All stubs of `tests.md` are replaced; no throwing stub remains. No NestJS or api-client change.

## Deviations from the plan

- **`opening` in the hook's result.** The plan says the hook fixes the opening `id`, `progress`, `version`. The Goal name, Project and "Current progress" must also come from the opening read (spec AC-2), and §8 forbids `useState` in the form file. The hook keeps the whole opening Goal in one `useState(goal)` and returns it; the form renders from it.
- **`OpenUpdateProgressForm` in its own file** (plan #14 put it in `update-progress-dialog.tsx`): `pattern-check` §8 allows one component per file.
- **`UpdateProgressFormInput` in `types.ts`** (pattern 08), not beside the hook.
- **Initial focus** is passed as `initialFocus="input[type=range]"` to `FormDialogContent`; the first field would be the slider anyway.

## Green run

| Command | Result |
| --- | --- |
| `pnpm turbo run lint typecheck test --filter=@archipelago/web` | exit 0; 581 files, 10294 tests passed, 0 failed |
| `pnpm --filter @archipelago/web test:int` (DB up) | exit 0; 20 files, 337 passed (incl. `route.int-spec.ts`) |
| `pnpm --filter @archipelago/web build` | exit 0 |
| `pnpm exec prettier --check` on the changed files; `pnpm format:check` | clean |
| `node scripts/pattern-check.mjs` and `--width` | 0 lines to fix |
| `grep -rn NOTE_MAX apps/web/src` for `contributions/constants` | no import left |

Lint: 3 warnings remain, all in files this story does not touch (`priority-field/index.tsx`, `edit-goal.spec.tsx`, `edit-project.spec.tsx`); none in the story's files. The `API_BASE_URL=http://localhost:3999` run of `test:int` was not made.

Test files are byte-identical to the hashes in `tests.md` (SHA-256 prefixes checked after Prettier).

## Test repairs

None.

## Notes for review

- **Manual check (D-05-06)** in `tests.md` stays `not met`: Chrome keyboard and 320 px pass is for the human at acceptance; this stage has no browser.
- `hasChanges` compares `parseProgressText(text)` with the opening number (spec AC-5, C3); the form has no resolver, so unchanged and invalid text are sent as held (C1) and the BFF refuses invalid text with `400`.
- `onSettled` returns `Promise.all` of both invalidations, so `mutateAsync` resolves after the history refetch; `forgetOpener()` runs before `close()` only for `data-empty-history` (C2).
- Open point from the spec stays: a retry after an unseen commit gets `409` and shows the banner until US-05-03-web.
- `handleFormEnterKeyDown` already moves Enter from the range input to the next field; no change to it.
