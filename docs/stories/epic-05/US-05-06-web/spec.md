---
artifact_type: specification
story: US-05-06-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-12T18:10:38Z
produced_by: spec-writer
risk: normal
inputs:
  - { path: docs/stories/epic-05/US-05-06-web/story.md, version: 2 }
  - { path: docs/stories/epic-05/US-05-06-web/context.md, version: 1 }
  - { path: docs/stories/epic-05/US-05-06-web/clarification.md, version: 1 }
  - { path: docs/stories/epic-05/US-05-02-web/spec.md, version: 3 }
---

# US-05-06-web — Check the new progress and Note in Update Progress

## Summary

The Update Progress dialog of US-05-02-web checks its values while the user types: one percent
error, a Note error, the current-value line and an `aria-disabled` Save Progress that sends
nothing. One form Zod schema and the BFF request schema mirror `progressVectors`; the Note is sent
trimmed (C1); the api's `400 validation_failed` field errors show under their fields. NestJS stays
the authority (§8 approved constraint).

## Acceptance criteria

- **AC-1** Given the numeric field holds text that `parseProgressText` refuses (`105`, `-1`,
  `7.5`, `abc`, `1e2`, ` 5`, empty), then from that change on, "Enter a whole number from 0 to
  100." shows under it and the field has `aria-invalid` and `aria-describedby` the error. The
  slider keeps the last valid value (0–100). A valid text (`040` included) or a slider move clears
  the error at once. The dialog opens with no error. _(PRG-AC-02, 09; §3.2; §6 row 03, §6
  correction; R1–R3, R10)_
- **AC-2** Given the parsed percent equals the opening one (by number, `040` = 40, a typed Note
  does not change it), then the muted line "This is the current progress. Choose another value to
  save." shows under the field and Save Progress has `aria-disabled="true"` and
  `aria-describedby` that line. This holds at opening too. A different valid value removes both.
  _(PRG-AC-08; §6 row 06; README → Update Progress dialog; R4–R6)_
- **AC-3** Given a Note that is over 500 UTF-16 units after trimming, then "This value is too
  long." shows under it, the counter turns red and the Note has `aria-invalid`. Given a Note with
  a `\p{Cc}` other than tab, LF and CR, then `errors.control_characters` shows under it. Either
  way Save Progress is `aria-disabled`. Correcting the Note clears the error.
  _(PRG-AC-05; §9 QA; D-05-05; NFR-005; R7, R8; C2)_
- **AC-4** Given Save Progress is `aria-disabled` (AC-1 to AC-3), when it is clicked, Enter is
  pressed on it or Ctrl/Cmd+Enter is pressed in a field, then nothing is sent, the dialog stays
  as it is and the focus stays where it was. No field error has `role="alert"`. _(PRG-AC-08; pattern 9a;
  NFR-005; R9; C3)_
- **AC-5** Given `progressVectors` (ADR-004), then:
  - the form schema accepts `String(value)` of every `progress` accept and refuses every reject
    with `progress_range`;
  - the form schema and `updateGoalProgressRequestSchema` accept every `note` accept with its
    `stored` value and refuse every reject;
  - a saved body carries the parsed number and the Note's `stored` value (blank → `null`);
  - the BFF sends an absent or `null` Note as `null` and refuses a Note over 500 or with a
    refused control character with its own `400 validation_failed`.
    _(PRG-AC-02, 05; BR-016, BR-017; D-05-05; C1)_
- **AC-6** Given the api answers `400 validation_failed` with `fieldErrors` on `progress` and/or
  `note`, then each error shows under its field (`progress` → the AC-1 text, a `note` code →
  `errors.<code>`), the values and the slider stay, no banner shows, the focus goes to the first
  failing field (numeric field, then Note), and editing a field clears its error. A `400` naming
  another field, the BFF's own `400` and `422 goal_progress_unchanged` stay the banner of
  US-05-02-web AC-4. _(PRG-AC-38; FR-049; pattern 07; ADR-008; ADR-016 §6; R11, R12; C4)_

## Out of scope

- Delivered by US-05-02-web, unchanged here: FR-050, D35 (leave guard), FR-051, D37,
  Foundations → Forms (Enter), PRG-AC-04 (sync), §6 row 14 and ADR-016 §6 (banner, no retry),
  ADR-020 (`formatPercent`), NFR-006/NFR-007 layout and colors, BR-032 and the localization
  release gate (both locales below).
- Rewording `errors.control_characters` (it names line breaks and tabs, which a Note keeps): a
  copy fix of the shared key (clarification → Out of scope).
- A field message for `422 goal_progress_unchanged` (C4); stale and refused states:
  US-05-03-web (D-05-01 item 5).
- The browser keyboard pass: US-05-07-ops (D-05-06).

## Design — web

### Route

No new route, page or Next.js API. `app/api/goals/[id]/progress/route.ts` is unchanged: the
schema change reaches it through `parseUpdateGoalProgressBody`
(`01-app/03-api-reference/03-file-conventions/route.md`, as US-05-02-web).

### Components and files (pattern 08; feature `goals`)

| File                                                    | Change                                                                                                                                                                                                                 |
| ------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `schemas/update-progress-form-schema.ts` (new)          | `updateProgressFormSchema`: `progress` string → `parseProgressText`, `null` → issue `progress_range`; `note` `boundedTextField(NOTE_MAX)`. Output `{ progress: number; note: string \| null }`                         |
| `schemas/update-goal-progress-schema.ts`                | `note: z.preprocess((v) => v ?? '', boundedTextField(NOTE_MAX))`, as `createContributionRequestSchema`; doc comment: the Note is trimmed, blank → `null`; `progress`, `version` unchanged                              |
| `hooks/use-update-progress-form.ts`                     | see Form; adds `progressError`, `noteError` (text or `undefined`), `isSameValue`, `isBlocked`; drops nothing it returns                                                                                                |
| `components/goal-details-gate/update-progress-form.tsx` | percent error line, hint line, `DescriptionField error`, Save `disabled={isBlocked}` + `aria-describedby`                                                                                                              |
| `utils/to-update-goal-progress-outcome.ts` (new)        | `toUpdateGoalProgressOutcome(body: unknown): UpdateGoalProgressOutcome`, by `code` (as `toUpdateGoalOutcome`): `validation_failed` with `progress`/`note` string arrays → `field_errors`, anything else → `unexpected` |
| `requests/patch-update-goal-progress.ts`                | non-`200`, non-session answers go through `toUpdateGoalProgressOutcome`                                                                                                                                                |
| `constants.ts`                                          | `UPDATE_PROGRESS_FIELDS = ['progress', 'note'] as const` (tab order)                                                                                                                                                   |
| `types.ts`                                              | `UpdateGoalProgressBody.progress: number`; outcome adds `{ kind: 'field_errors'; fieldErrors: UpdateProgressFieldErrors }` (`Partial<Record<'progress' \| 'note', string[]>>`)                                         |
| `lib/api/update-goal-progress.ts`                       | `fields: ['progress', 'note']`; on that `400`, `fieldErrors.progress` → `['progress_range']`, `note` codes kept; `expected` unchanged (C4)                                                                             |

Reused, not copied: `parseProgressText`, `boundedTextField`, `NOTE_MAX`, `descriptionLength`,
`errorText`, `Button keepFocus`, `DescriptionField`, `.hint-line`. Not imported:
`contributions/utils/clear-on-change-register.ts` (another feature's internals; the hook's own
`register` wrapper clears).

### Form

- **Live rule** (R2): every render the hook runs `updateProgressFormSchema.safeParse` on the
  watched `progress` and `note`; the first issue per path is that field's live code. This dialog
  validates while typing, by the README correction; pattern 10a's on-submit validation stays the
  rule elsewhere (context → Drift).
- **Shown error** per field: the live code, else a server error set by
  `setError(field, { type: 'server', message: code })`; text via `errorText`. `register`
  (progress and note) and `handleSliderChange` call `clearErrors(field)` on change.
- **`isSameValue`** = `parseProgressText(text) === openingProgress`.
- **`isBlocked`** = a live `progress` code, or `isSameValue`, or a live `note` code; server errors
  do not count. `isBusy` keeps its US-05-02-web meaning.
- **Submit**: after the lock check, a blocked form returns before any state change (the banner
  stays as it was). Otherwise the body is the schema output plus the opening `version`.
- **`field_errors`**: set each field's first code, focus the first failing field in
  `UPDATE_PROGRESS_FIELDS` order (`form.setFocus`), no banner, nothing re-sent. `updated`,
  `unexpected`, `session_ended` and the settled invalidation are unchanged.
- `hasChanges`, the guard, the slider rule and the submit lock are unchanged.

### UI states (mockup `02-update-progress.html`)

| State                                         | Shows                                                                                      |
| --------------------------------------------- | ------------------------------------------------------------------------------------------ |
| Default (opening)                             | no error; hint line; Save `aria-disabled` + `aria-describedby` hint                        |
| Changed, valid                                | no hint; Save enabled                                                                      |
| Validation · out of range / not whole / empty | percent error; slider at the last valid value; Save `aria-disabled`, no `aria-describedby` |
| Validation · note over 500                    | `max_length` text under the Note; red counter; Save `aria-disabled`                        |
| Note control character                        | `control_characters` text under the Note; Save `aria-disabled`                             |
| Same value (06)                               | as Default, with or without a Note                                                         |
| Api `400` field errors                        | text under the field(s); values kept; no banner                                            |
| Saving, Server error, Unsaved changes         | as US-05-02-web                                                                            |

### Design

- Percent error: `<p id={percentErrorId} className="text-sm text-destructive">` inside the
  fieldset after the field row (the `Field` error look). Hint: a `p.hint-line` (`id={hintId}`)
  with `Info` (`aria-hidden`, `mt-0.5 size-4 shrink-0`, as the `goal-progress.tsx` hint) and a
  `span`.
- **Exception to pattern 10a "a field never sets them itself":** the numeric `Input` is not in
  `Field` (it is named by `aria-label` inside the legend's fieldset, US-05-02-web), so it sets
  `aria-invalid` and `aria-describedby` (error id or hint id, the one shown) itself. The Note uses
  `DescriptionField error`, which sets them.
- Mockup drift: no `role="alert"` (C3); the counter counts after trim (R7); Save's
  `aria-describedby` only while the hint shows.
- No new token, class or dependency (R15).

### Strings (`en` / `uk`)

- `errors.progress_range`: Enter a whole number from 0 to 100. / Введіть ціле число від 0 до 100.
- `goals.details.progressDialog.sameValue`: This is the current progress. Choose another value to
  save. / Це поточний прогрес. Оберіть інше значення, щоб зберегти.
- Reused: `errors.max_length`, `errors.control_characters`, `errors.unexpected` (an unknown
  code), `fields.descriptionCounter`.

### BFF and data

| Answer                                                               | BFF                                                         | Client outcome | Shown       |
| -------------------------------------------------------------------- | ----------------------------------------------------------- | -------------- | ----------- |
| api `400 validation_failed`, `fieldErrors` only on `progress`/`note` | `400 { code, fieldErrors }` (`progress` → `progress_range`) | `field_errors` | AC-6        |
| api `400` naming another field, or no `fieldErrors`                  | `500 unexpected`                                            | `unexpected`   | banner      |
| BFF body refused (incl. Note > 500, control char)                    | `400 { code: 'validation_failed' }`                         | `unexpected`   | banner      |
| api `422 goal_progress_unchanged`                                    | `500 unexpected`                                            | `unexpected`   | banner (C4) |

No session effect changes.

### Accessibility

- Errors: text under the field, `aria-invalid` + `aria-describedby`, no `role="alert"` (C3);
  never color alone: the Note over 500 has the error text besides the red counter (NFR-005).
- Save Progress: `Button keepFocus` → `aria-disabled`, focusable, Tab path unchanged; its handler
  sends nothing (pattern 9a).
- Deferred manual check (US-05-07-ops, D-05-06): in Chrome, Firefox, Safari, Save Progress while
  `aria-disabled` is still reached by Tab and looks disabled; at 320 px the percent error and the
  hint line wrap with no horizontal scroll.

### Tests (ADR-001, pattern 12)

New: `update-progress-form-schema.spec.ts` (vectors per AC-5), `to-update-goal-progress-outcome.spec.ts`;
additions in the dialog, hook, request, adapter, BFF schema and route specs; `en` and `uk` for
both new strings.

Existing tests this story makes wrong, rewritten at TEST_FIRST (each submits an unchanged or
invalid value, or expects the Note as typed or an api `400` with `fieldErrors` as `unexpected`):

- `use-update-progress-form.spec.tsx`: "sends the Note as typed and the unchanged value as well
  (C1, C4)"; "sends invalid text as typed, for the BFF to refuse (C1)"; "ignores a second press
  while the first is pending (ADR-016 section 6)"; "invalidates the history and the Goals List and
  re-reads the page (ADR-019)"; "closes only after the invalidation settled, staying busy
  meanwhile (C2)"; "leaves the guard before closing"; "forgets the opener first when it is the
  empty-history button (C2)"; "keeps the opener when it is the section button"; "replaces the page
  for a session end and does nothing else" — each gets a changed percent first where the save
  itself is the subject.
- `update-progress-dialog.spec.tsx`: "saves a slider move with a Note exactly as typed, spaces and
  line breaks kept" (now trimmed); "sends an unchanged value and invalid text as the form holds
  them" (now: nothing sent); "saves with Ctrl+Enter from the slider and from the Note" (second
  opening unchanged); "takes the session-ended redirect for a %s answer, with no banner"; "shows
  the failure banner and the buttons in Ukrainian".
- `route.spec.ts`: "sends an absent note as null and a note as typed, without trimming".
- `update-goal-progress-schema.spec.ts`: "keeps the note %j exactly as sent" (`'  spaced \n'`,
  `''`, `'x'.repeat(501)`).
- `lib/api/update-goal-progress.spec.ts`: the `400 validation_failed` row with
  `fieldErrors.progress` in "returns unexpected for %s until US-05-03-web adds it".

Stay valid: every `400 { code: 'validation_failed' }` row without `fieldErrors` (request, hook and
dialog failure specs) and "parseUpdateGoalProgressBody" refusals.

## Open points

- The hook's per-render `safeParse` is cheap (two fields); the React Compiler memoizes (pattern 1).
- After an api `400`, Save stays enabled when the client rule accepts the value: the api is the
  authority and the user may retry once corrected.
