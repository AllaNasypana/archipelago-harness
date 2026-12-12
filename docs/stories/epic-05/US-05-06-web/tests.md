---
artifact_type: test_report
story: US-05-06-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-12T18:24:43Z
produced_by: test-writer
inputs:
  - { path: docs/stories/epic-05/US-05-06-web/story.md, version: 2 }
  - { path: docs/stories/epic-05/US-05-06-web/spec.md, version: 1 }
  - { path: docs/stories/epic-05/US-05-06-web/plan.md, version: 1 }
  - { path: docs/stories/epic-05/US-05-02-web/spec.md, version: 3 }
---

# US-05-06-web — Tests

Paths are under `apps/web/src/`. `update` = existing file changed (plan matrix M1 to M10).

## Tests

| AC | Test file | Test name (group) | Level |
| --- | --- | --- | --- |
| 1, 5 | `features/goals/schemas/update-progress-form-schema.spec.ts` | progress vectors as text, refuse list incl. `105 -1 7.5 abc 1e2 ' 5' ''`, `040` (M1) | unit (new) |
| 3, 5 | same | note vectors with `stored`, code per reject, both errors at own paths (M1) | unit (new) |
| 5 | `features/goals/schemas/update-goal-progress-schema.spec.ts` | shared note vectors accept/reject, trimmed note, blank → null; replaces "keeps the note %j exactly as sent" (M2) | unit (update) |
| 5 | `features/goals/utils/parse-update-goal-progress-body.spec.ts` | trimmed and blank Note; Note over 500 and control char refused, no `fieldErrors` | unit (update) |
| 5, 6 | `app/api/goals/[id]/progress/route.spec.ts` | absent/trimmed/blank note; own `400` for note over 500 and control char; `400` with `progress_range` and note codes; other field, no `fieldErrors`, `422 goal_progress_unchanged` → `500 unexpected` (M3) | route (update) |
| 6 | `features/goals/utils/to-update-goal-progress-outcome.spec.ts` | `field_errors` for progress, note, both; other field dropped; 15 `unexpected` rows (M4) | unit (new) |
| 6 | `lib/api/update-goal-progress.spec.ts` | `is_int/min/max` → `progress_range`; note codes kept; both fields; other field, no `fieldErrors`, `422` stay `unexpected` (M5) | unit (update) |
| 6 | `features/goals/requests/patch-update-goal-progress.spec.ts` | BFF `400 { fieldErrors }` → `field_errors`; guards for `unexpected` rows (M6) | unit (update) |
| 1-4, 5-6 | `features/goals/hooks/use-update-progress-form.spec.tsx` | live percent error per text, slider kept, cleared by text/slider, `isSameValue` by number, `isBlocked` per cause, Note 500/501/NUL/DEL/tab-LF-CR, trimmed body, blocked submit sends nothing and keeps the banner, api field errors (set, no banner, cleared on change, unknown code) (M7) | hook (update) |
| 1-4, 6 | `features/goals/components/goal-details-gate/update-progress-dialog.spec.tsx` | percent error + `aria-invalid`/`aria-describedby`; hint + Save `aria-disabled`/`aria-describedby`; Note errors and red counter; click, Enter on Save and Ctrl/Cmd+Enter send nothing, no `role="alert"`; api field errors, focus on first field, banner rows; `uk` texts (M8) | component (update) |
| 1, 2 | `features/i18n/messages/progress-dialog-strings.spec.ts` | `errors.progress_range`, `progressDialog.sameValue` in `en` and `uk` (M9) | unit (update) |

Existing tests changed to the new expectation: hook "sends the Note as typed…" → trimmed; "sends invalid text as typed…" → blocked-submit rows; nine save/session tests get a changed percent first (setup only). Dialog: "saves a slider move with a Note…" (trimmed), "sends an unchanged value…" (nothing sent), "Ctrl+Enter from slider and Note" (second opening gets a changed slider), "session-ended redirect" and "failure banner in Ukrainian" (changed percent first). Route and `lib/api` rows with `fieldErrors.progress` moved out of the `unexpected` lists. Dialog and hook specs were scanned for other tests that save without a change: none left.

## Stubs

| File | Stub |
| --- | --- |
| `features/goals/schemas/update-progress-form-schema.ts` | `updateProgressFormSchema` whose parse throws `not implemented` |
| `features/goals/utils/to-update-goal-progress-outcome.ts` | `toUpdateGoalProgressOutcome` throws `not implemented` |

`pnpm exec tsc --noEmit` reports TS2339 only in the hook spec (`progressError`, `noteError`, `isSameValue`, `isBlocked` not returned yet); IMPLEMENTATION adds them.

## Red run

`pnpm exec vitest run <the ten spec files above + update-goal-schema.spec.ts as neighbour>` (apps/web): exit 1, 172 failed, 426 passed (the rest are existing tests).

- `update-progress-form-schema.spec.ts` 42: stub call, `Error: not implemented`.
- `to-update-goal-progress-outcome.spec.ts` 19: stub call, `Error: not implemented`.
- `update-goal-progress-schema.spec.ts` 16, `parse-update-goal-progress-body.spec.ts` 3, `route.spec.ts` 3 (trim, two refused Notes): the note stays as sent (`'  spaced \n'` → `'spaced'`), a refused Note is accepted (`true → false`).
- `update-goal-progress.spec.ts` 5, `route.spec.ts` 4 field-error rows: `400 fieldErrors` is `500 unexpected` (expected `400 validation_failed`, `progress_range`).
- `patch-update-goal-progress.spec.ts` 3: `{ kind: 'unexpected' }` → expected `field_errors`.
- `progress-dialog-strings.spec.ts` 3: the two keys and the key-set equality are missing.
- `use-update-progress-form.spec.tsx` 36: `progressError`, `noteError`, `isSameValue`, `isBlocked` are `undefined`; blocked submits call `fetch` once (expected 0); trimmed Note and `070` body sent as typed.
- `update-progress-dialog.spec.tsx` 38: hint and error texts not found, Save not `aria-disabled`, unchanged or invalid Save sends a request (`fetch` called, expected 0).

## Green on entry

Guards of behavior that already holds and must stay (no behavior is missing, so they cannot be red):

- `patch-update-goal-progress.spec.ts`: five `unexpected` rows (`400` other field, `400` without `fieldErrors`, `422 goal_progress_unchanged`, `500`, `500` with field errors).
- Hook spec: "counts the trimmed Note" (R7, `descriptionLength` trims already); "keeps the banner for a 400 naming another field" and "…a 422 goal_progress_unchanged" (C4).
- Dialog spec: "keeps the banner and no field error" for another field, the BFF's own `400` and `422 goal_progress_unchanged` (C4).

## Deferred manual checks

| AC | Steps | Expected | Evidence to capture |
| --- | --- | --- | --- |
| 1, 2 (M10) | In Chrome, Firefox and Safari, open a Goal Details page, press Update Progress, leave the value unchanged and press Tab until Save Progress has the focus; then type `abc`; then set a different value | Save Progress is reached by Tab in all three and looks disabled for the unchanged and invalid cases, enabled for the different value | one screenshot per browser of the focused disabled Save |
| 1, 2 (M10) | Resize the window to 320 px with the dialog open, once with `abc` typed and once at the opening value | the percent error and the hint line wrap, no horizontal scroll | screenshot at 320 px for each state |

## Test file hashes

| Test file | SHA-256 |
| --- | --- |
| `apps/web/src/features/goals/schemas/update-progress-form-schema.spec.ts` | 80fe25f002cacb4fb1f3c51edf601f4af36fcb904bf3ff93d0ef7538d0589706 |
| `apps/web/src/features/goals/schemas/update-goal-progress-schema.spec.ts` | 106e39c935b56d995980222fd6a7da6603b0c20cc571c401e8d1bf24799fe13e |
| `apps/web/src/app/api/goals/[id]/progress/route.spec.ts` | 22ab25acbf80a828dbb02e1e7d5df8f283c3384429b46508ac86f1ddc85c5b70 |
| `apps/web/src/features/goals/utils/to-update-goal-progress-outcome.spec.ts` | 104ccacb9594e946474d410a9515ff3a6095a3087d261467939aa4e0c115ea3a |
| `apps/web/src/features/goals/utils/parse-update-goal-progress-body.spec.ts` | 7c23d8e45b17338dded022c8b1fd407f47d85228d5d7d4421426db715c0b4b0c |
| `apps/web/src/lib/api/update-goal-progress.spec.ts` | 8949088392aeee7afceca2d5d5082e767fad50673671a0ef5116476b62e3d796 |
| `apps/web/src/features/goals/requests/patch-update-goal-progress.spec.ts` | 53a5bc2a0853c1b099aca936923a5f1294651f22575eda9f797a1158fe95ac05 |
| `apps/web/src/features/goals/hooks/use-update-progress-form.spec.tsx` | 351e8396fa558090104d575234e9b5e7d0a6e915612299e6d09e4ddb382f1317 |
| `apps/web/src/features/goals/components/goal-details-gate/update-progress-dialog.spec.tsx` | 6100747cd2e8c49826788d79c08be48616e98a7ae0b972f617cf94a60349b6b2 |
| `apps/web/src/features/i18n/messages/progress-dialog-strings.spec.ts` | 384927c7a6c151c80985d63f42eab97f79f3c4d317e78b4a16c1f80d749ad760 |
