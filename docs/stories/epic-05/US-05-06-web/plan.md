---
artifact_type: implementation_plan
story: US-05-06-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-12T18:18:00Z
produced_by: implementation-planner
inputs:
  - { path: docs/stories/epic-05/US-05-06-web/story.md, version: 2 }
  - { path: docs/stories/epic-05/US-05-06-web/context.md, version: 1 }
  - { path: docs/stories/epic-05/US-05-06-web/spec.md, version: 1 }
  - { path: docs/stories/epic-05/US-05-06-web/spec-review.md, version: 1 }
  - { path: docs/stories/epic-05/US-05-02-web/spec.md, version: 3 }
---

# US-05-06-web — Plan

## Approach

The dialog's hook gets one live validation: `updateProgressFormSchema.safeParse` on the watched
`progress` and `note` each render gives a code per field. From it come `progressError`, `noteError`,
`isSameValue` and `isBlocked`. The form shows the errors and the hint line, and Save is
`Button keepFocus disabled={isBlocked}` (renders `aria-disabled`); `onSubmit` returns early when
blocked. The Note rule is `boundedTextField(NOTE_MAX)` in the form schema and in the BFF request
schema (as Contribution), so the body carries the trimmed Note. The api's `400 validation_failed`
travels adapter → route → a new `toUpdateGoalProgressOutcome` → `field_errors` → `setError` and
focus, the precedent of `toUpdateGoalOutcome` and `use-contribution-form`. Nothing new in routes,
dependencies, tokens or classes (R15).

## Changes

Order: types → constants → schemas → utils → adapter → request → hook → component → strings.

| #   | File (create / modify)                                                          | What and why                                                                                                                                                                                                                                       | AC        |
| --- | ------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------- |
| 1   | `features/goals/types.ts` (modify)                                              | `UpdateGoalProgressBody.progress: number`; add `UpdateProgressField = 'progress' \| 'note'`, `UpdateProgressFieldErrors = Partial<Record<UpdateProgressField, string[]>>`; outcome gains `{ kind: 'field_errors'; fieldErrors: ... }`              | 5, 6      |
| 2   | `features/goals/constants.ts` (modify)                                          | `UPDATE_PROGRESS_FIELDS = ['progress', 'note'] as const` (tab order, spec → Components)                                                                                                                                                            | 6         |
| 3   | `features/goals/schemas/update-progress-form-schema.ts` (new)                   | `updateProgressFormSchema: z.ZodType<{ progress: number; note: string \| null }, UpdateProgressFormInput>`: `progress` string → `parseProgressText`, `null` → issue `progress_range`; `note` `boundedTextField(NOTE_MAX)`; doc: codes are messages | 1, 3, 5   |
| 4   | `features/goals/schemas/update-goal-progress-schema.ts` (modify)                | `note: z.preprocess((v) => v ?? '', boundedTextField(NOTE_MAX))`; update the doc comment (trimmed, blank → `null`); `progress`, `version` unchanged                                                                                                | 5         |
| 5   | `features/goals/utils/to-update-goal-progress-outcome.ts` (new)                 | `toUpdateGoalProgressOutcome(body: unknown): UpdateGoalProgressOutcome`: `validation_failed` with `progress`/`note` string arrays (via `UPDATE_PROGRESS_FIELDS`) → `field_errors`, else `unexpected`; same helpers as `to-update-goal-outcome`     | 6         |
| 6   | `lib/api/update-goal-progress.ts` (modify)                                      | `fields: ['progress', 'note']`; keep the failure, then for a `400` map `fieldErrors.progress` → `['progress_range']` (small local `withProgressCode(failure)`, as `withFormCodes`); `note` codes kept; `expected` unchanged (C4)                   | 6         |
| 7   | `features/goals/requests/patch-update-goal-progress.ts` (modify)                | a non-200, non-session answer: `toUpdateGoalProgressOutcome(await response.json().catch(() => null))` (a `401` that is not a session end falls through to it too → `unexpected`)                                                                   | 6         |
| 8   | `features/goals/hooks/use-update-progress-form.ts` (modify)                     | see Hook below; returns the old keys plus `progressError`, `noteError`, `isSameValue`, `isBlocked`, `progressErrorId`/`hintId` stay in the component                                                                                               | 1–4, 5, 6 |
| 9   | `features/goals/components/goal-details-gate/update-progress-form.tsx` (modify) | percent error `p` after the field row, hint `p.hint-line` + `Info`, numeric `Input` sets `aria-invalid`/`aria-describedby`, `DescriptionField error={noteError}`, Save `disabled={isBlocked}` + `aria-describedby` = hint id only while shown      | 1–4       |
| 10  | `features/i18n/messages/en.json`, `uk.json` (modify)                            | add `errors.progress_range` and `goals.details.progressDialog.sameValue` (texts: spec → Strings)                                                                                                                                                   | 1, 2      |

### Hook (row 8)

- `useWatch` values → `safeParse`; `codeOf(path)` = first issue message at that path. `progress`
  code `progress_range`; `note` codes `max_length`, `control_characters`.
- `isSameValue = parseProgressText(progressText) === openingProgress`;
  `isBlocked = progressCode || noteCode || isSameValue` (server errors never count).
- `shown error(field) = live code ?? form.formState.errors[field]?.message`, text through
  `errorText` (as `use-edit-goal-form`); the `register` wrapper (both fields) and
  `handleSliderChange` call `form.clearErrors(field)` on change. No import from
  `contributions/utils/clear-on-change-register.ts`.
- `onSubmit`: after the lock check, `if (isBlocked) return` before any state change (banner
  untouched, no focus move). `save` sends `schema.parse` output plus `version`; the `hasChanges`
  guard, slider rule and lock stay.
- `field_errors` branch in `save`: `setError(field, { type: 'server', message: code })` with the
  first code per field, `form.setFocus` on the first of `UPDATE_PROGRESS_FIELDS`, no banner.
  `updated`, `unexpected`, `session_ended`, `onSettled` unchanged.

## Impact

- `UpdateGoalProgressBody.progress` narrows to `number`; the one caller is the hook.
- The BFF route and `parseUpdateGoalProgressBody` are unchanged; the Note is now trimmed there and
  a Note over 500 or with a refused control character gets the BFF's own `400 validation_failed`
  (no `fieldErrors`: banner).
- Existing tests whose expectation changes are the `update` rows below; the `400` rows without
  `fieldErrors` stay valid. Setup-only: tests that save in the dialog or hook start from an
  opening value, so they type a different percent first (listed `update` where the case is changed).
- `errors.max_length` and `errors.control_characters` are reused, `errors.control_characters`
  wording is out of scope (spec).

## Patterns

| §   | Topic                | How the plan follows it (Changes #)                                                                                                                                                                          |
| --- | -------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 01  | React Compiler       | per-render `safeParse` and derived values in the hook, no `useMemo`/`useCallback`, no ref reads in render (#8)                                                                                               |
| 07  | BFF errors           | adapter owns the code mapping and `fields` (#6); the BFF body is mapped by `code` in a util (#5), the request returns outcomes as values (#7)                                                                |
| 08  | File roles           | schemas in `schemas/` (#3, #4), pure mapper in `utils/` (#5), fetch in `requests/` (#7), logic in the hook (#8), JSX only in the component (#9); types only in `types.ts` (#1)                               |
| 09  | Styles               | `.hint-line` and `text-sm text-destructive` reused, no new class (#9); a second use of the percent-error class set does not arise (one element)                                                              |
| 09a | Interactive elements | Save is `Button keepFocus` with `disabled`, so `aria-disabled`; the handler ignores the click, Enter and Ctrl/Cmd+Enter (#8, #9)                                                                             |
| 10  | Localization         | both keys in `en` and `uk`; the error is text from `messages.errors[code]` (#10)                                                                                                                             |
| 10a | Form primitives      | codes are Zod messages, `errorText`, `DescriptionField error`; this dialog validates while typing per the README correction, the one `Input` outside `Field` sets its own ARIA (spec exception) (#3, #8, #9) |
| 12  | Tests                | vectors imported from `@archipelago/shared/validation-vectors`, components by role and accessible name (matrix)                                                                                              |

## Migration

None (no `bff` change).

## Decisions

- No library, route or Next.js API is added; no `node_modules/next/dist/docs` guide is relied on
  beyond the unchanged route handler (`01-app/03-api-reference/03-file-conventions/route.md`).
- Note rule: mirror Contribution in both schemas (clarification C1, recommended Q1).
- The client code `progress_range` is produced by the schema and by the adapter, as
  `duration_range` (pattern 10a).
- No manual row is planned in this story; the keyboard and 320 px checks are in spec →
  Accessibility, deferred to US-05-07-ops (D-05-06). A `manual, deferred` row follows.

## AC → test matrix

Existing tests marked `update` change their expectation (spec → Tests lists them).

| AC       | Level            | Test file                                                                              | Cases |
| -------- | ---------------- | -------------------------------------------------------------------------------------- | ----- |
| 1, 5     | unit             | `features/goals/schemas/update-progress-form-schema.spec.ts` (new)                     | M1    |
| 5        | unit             | `features/goals/schemas/update-goal-progress-schema.spec.ts` (update)                  | M2    |
| 5        | route handler    | `app/api/goals/[id]/progress/route.spec.ts` (update)                                   | M3    |
| 6        | unit             | `features/goals/utils/to-update-goal-progress-outcome.spec.ts` (new)                   | M4    |
| 6        | unit             | `lib/api/update-goal-progress.spec.ts` (update)                                        | M5    |
| 6        | unit             | `features/goals/requests/patch-update-goal-progress.spec.ts` (update)                  | M6    |
| 1–4, 5–6 | hook             | `features/goals/hooks/use-update-progress-form.spec.tsx` (update)                      | M7    |
| 1–4, 6   | component        | `features/goals/components/goal-details-gate/update-progress-dialog.spec.tsx` (update) | M8    |
| 1, 2     | unit             | `features/i18n/messages/progress-dialog-strings.spec.ts` (update)                      | M9    |
| 1, 2     | manual, deferred | US-05-07-ops (D-05-06)                                                                 | M10   |

- **M1** `progressVectors.progress` accept as `String(value)`, reject → `progress_range`; `105`,
  `-1`, `7.5`, `abc`, `1e2`, ` 5`, empty; `040` → 40; `note` accept with `stored`, reject with its
  code; output shape.
- **M2** note accept `stored` (trimmed), blank and absent → `null`, 500 / 501 chars, NUL refused;
  progress vectors; `version` bounds. Replaces "keeps the note %j exactly as sent".
- **M3** absent note → `null`; note trimmed; note > 500 and control char → own `400 { code }`.
  Replaces "sends an absent note as null and a note as typed, without trimming".
- **M4** `progress`, `note`, both; another field → `unexpected`; no `fieldErrors`; non-string
  codes; non-object; `goal_progress_unchanged`, `stale_write` → `unexpected`.
- **M5** `400` `fieldErrors.progress` (`is_int`/`min`/`max`) → `['progress_range']`; `note` codes
  kept; `400` on another field and `422 goal_progress_unchanged` stay `unexpected`; `fields`;
  update the "until US-05-03-web" row.
- **M6** BFF `400 { code, fieldErrors }` → `field_errors`; `400` without `fieldErrors`, `500`,
  network error → `unexpected`; `401` session end unchanged.
- **M7** live `progressError` per invalid text, none at opening, cleared by valid text or slider;
  `isSameValue` by number (`040`), with a Note; `isBlocked` per cause, not for server errors; Note
  500 vs 501, NUL; blocked submit sends nothing and keeps the banner; trimmed Note and parsed
  number in the body; `field_errors` sets errors, focuses the first field, no banner, a change
  clears it. Update (give each a changed percent first): "sends the Note as typed…", "sends
  invalid text as typed…", "ignores a second press…", "invalidates the history…", "closes only
  after…", "leaves the guard…", "forgets the opener…", "keeps the opener…", "replaces the page…".
- **M8** error text, `aria-invalid`, `aria-describedby`, slider at the last valid value for `105`
  and empty; hint and Save `aria-disabled` + `aria-describedby` at opening and same value, gone
  for another value; Note > 500: text, red counter, `aria-invalid`, Save `aria-disabled`; control
  character; click, Enter on Save and Ctrl/Cmd+Enter send nothing, no `role="alert"`; api `400`
  field errors under fields, values kept, focus on the first, no banner; `uk` texts. Update:
  "saves a slider move with a Note exactly as typed…" (now trimmed), "sends an unchanged value and
  invalid text…" (now nothing sent), "saves with Ctrl+Enter…", "takes the session-ended redirect…",
  "shows the failure banner… in Ukrainian".
- **M9** `errors.progress_range` and `progressDialog.sameValue` in `en` and `uk` (spec → Strings).
- **M10** Chrome, Firefox, Safari: Save `aria-disabled` is reached by Tab and looks disabled; at
  320 px the error and hint wrap with no horizontal scroll; evidence: a screenshot per browser.

## Checks

- `pnpm --filter @archipelago/web prisma:generate`, then
  `pnpm turbo run lint typecheck test --filter=@archipelago/web` (read lint warnings for the
  changed files).
- `pnpm format:check` and `node scripts/pattern-check.mjs --gate`.
