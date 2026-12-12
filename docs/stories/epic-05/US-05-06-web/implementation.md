---
artifact_type: implementation_report
story: US-05-06-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-12T18:40:00Z
produced_by: next-implementor
inputs:
  - { path: docs/stories/epic-05/US-05-06-web/story.md, version: 2 }
  - { path: docs/stories/epic-05/US-05-06-web/spec.md, version: 1 }
  - { path: docs/stories/epic-05/US-05-06-web/plan.md, version: 1 }
  - { path: docs/stories/epic-05/US-05-06-web/tests.md, version: 1 }
---

# US-05-06-web — Implementation

Paths under `apps/web/src/`.

## Changes

| File | Change | AC |
| --- | --- | --- |
| `features/goals/types.ts` | `progress: number`; `UpdateProgressField`, `UpdateProgressFieldErrors`; outcome `field_errors` | 5, 6 |
| `features/goals/constants.ts` | `UPDATE_PROGRESS_FIELDS` | 6 |
| `features/goals/schemas/update-progress-form-schema.ts` | stub replaced: `progress` text via `parseProgressText` (`progress_range`), `note` `boundedTextField(NOTE_MAX)` | 1, 3, 5 |
| `features/goals/schemas/update-goal-progress-schema.ts` | Note: `preprocess` + `boundedTextField(NOTE_MAX)` (trimmed, blank → `null`) | 5 |
| `features/goals/utils/to-update-goal-progress-outcome.ts` | stub replaced: `validation_failed` with `progress`/`note` codes → `field_errors`, else `unexpected` | 6 |
| `features/goals/requests/patch-update-goal-progress.ts` | non-200 answer read once, session end kept, rest through the mapper | 6 |
| `lib/api/update-goal-progress.ts` | `fields: ['progress','note']`; `withProgressCode` maps `progress` codes to `progress_range` | 6 |
| `features/goals/hooks/use-update-progress-form.ts` | live `safeParse`; `progressError`, `noteError`, `isSameValue`, `isBlocked`; blocked submit returns early; body from schema output; `field_errors` sets errors and focuses first field; `register` and slider clear the field's error | 1–6 |
| `features/goals/components/goal-details-gate/update-progress-form.tsx` | percent error `p`, hint `p.hint-line` + `Info`, numeric input `aria-invalid`/`aria-describedby`, `DescriptionField error`, Save `disabled={isBlocked}` + `aria-describedby` hint | 1–4 |
| `features/i18n/messages/en.json`, `uk.json` | `errors.progress_range`, `goals.details.progressDialog.sameValue` | 1, 2 |

Both stubs from `tests.md` are removed.

## Deviations from the plan

- The hook returns the Zod message mapped through `errorText` (text), as the hook spec expects; the plan's "codes" stay internal.
- `isHintShown` of the plan is just `isSameValue` in the component: a same value has no percent error.

## Green run

- `pnpm turbo run lint typecheck test --filter=@archipelago/web`: exit 0; 583 files, 10480 tests passed, 0 failed (after the one repair below).
- `node scripts/pattern-check.mjs --gate`: nothing found. `prettier --check` on changed files: clean.

## Test repairs

| File | What changed | Why technical |
| --- | --- | --- |
| `features/goals/components/goal-details-gate/update-progress-dialog.spec.tsx` ("focuses the numeric field first when both fail…") | final input `type(field(), '1')` → `type(field(), '{Backspace}')` | The field holds `70`, so typing `1` appended to `701`, an out-of-range value that legitimately shows the live error. The input data was wrong; the expectation (the error clears on editing) is unchanged. |

## Notes for review

- `aria-invalid`/`aria-describedby` on the numeric `Input` are set by the form itself: the spec's stated exception to pattern 10a (the input is not in `Field`).
- Deferred manual checks (M10, `tests.md` → Deferred manual checks) are left to US-05-07-ops.
- No `any`, no new class, token, dependency or route; the BFF route is unchanged.
