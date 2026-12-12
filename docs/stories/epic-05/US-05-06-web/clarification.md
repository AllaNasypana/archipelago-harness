---
artifact_type: clarification
story: US-05-06-web
layer: web
version: 1
status: APPROVED
interview: done
updated_at: 2026-12-12T18:07:07Z
produced_by: story-clarifier
inputs:
  - { path: docs/stories/epic-05/US-05-06-web/story.md, version: 2 }
---

# US-05-06-web — Clarification

## Questions

### Q1 [scope] — Progress Note: mirror the Contribution Note or send as typed

- **Status:** answered
- **Question:** D-05-05 says the Progress Note follows the Contribution Note rules, whose web
  mirror (`boundedTextField(NOTE_MAX)`) trims and turns blank into `null` in the form schema and
  in the BFF request schema. US-05-02-web C4 sends the Note as typed, untrimmed, and its BFF
  schema has no Note rule. Should this story mirror Contribution in both schemas, or only check
  the Note in the dialog and keep sending it as typed?
- **Why it matters:** It decides the body sent, whether the BFF refuses a 501-character Note
  itself, and which existing tests change (`context.md` → Existing code).
- **Recommended:** Mirror Contribution in the form schema and in
  `updateGoalProgressRequestSchema`: one Note rule checked by `progressVectors.note` with
  `stored`; the api trims the same way, so nothing stored changes.
- **Answer:** "Mirror Contribution (Recommended)"
- **Decision:** The Progress Note uses `boundedTextField(NOTE_MAX)` in the dialog form schema and in `updateGoalProgressRequestSchema`: trimmed, blank = `null`, the BFF refuses over 500 and control characters. Supersedes US-05-02-web C4 ("as typed").

### Q2 [states] [copy] — Note with a control character

- **Status:** answered
- **Question:** A Note with a control character other than tab, LF or CR is refused by the
  vectors (`control_characters`); story AC-2 lists only "over 500". Is it shown while typing
  with Save disabled, like over 500? Which text: the existing `errors.control_characters` says
  "Remove line breaks, tabs and other control characters.", which is wrong for a Note that
  keeps line breaks and tabs.
- **Why it matters:** A Zod schema that refuses the value must show a state; the wording is
  shared with the Contribution Note.
- **Recommended:** Like over 500: error under the Note while typing, Save disabled. Keep the
  existing message, as the Contribution Note does, and log the wording for a copy fix outside
  this story.
- **Answer:** "Like over 500, keep copy (Recommended)"
- **Decision:** A Note with a refused control character shows `errors.control_characters` under the Note while typing and disables Save Progress; the existing message is reused unchanged.

### Q3 [a11y] — `role="alert"` on field errors

- **Status:** answered
- **Question:** The mockup gives the percent and Note errors `role="alert"`; pattern 10a says
  errors are text under the field with no per-field `role="alert"`. Which applies?
- **Why it matters:** An alert that appears and changes while typing is announced on every
  keystroke.
- **Recommended:** Pattern 10a: `aria-invalid` plus `aria-describedby`, no alert.
- **Answer:** "Pattern 10a (Recommended)"
- **Decision:** Field errors are text under the field with `aria-invalid` and `aria-describedby`; no `role="alert"`.

### Q4 [bff] — `422 goal_progress_unchanged`

- **Status:** answered
- **Question:** The api's `422 goal_progress_unchanged` (with `fieldErrors.progress`) is in
  neither this story nor US-05-03-web; with Save disabled for the current value it is reachable
  only by tampering. Should it stay the generic banner?
- **Why it matters:** It decides whether the adapter adds `[422, 'goal_progress_unchanged']`.
- **Recommended:** Yes, leave it as `unexpected` (the banner); the BFF's own `400` (no
  `fieldErrors`) stays the banner too.
- **Answer:** "Stay the banner (Recommended)"
- **Decision:** `422 goal_progress_unchanged` and the BFF's own `400` stay the `unexpected` outcome (the banner); no adapter mapping is added.

## Decisions

- C1 (Q1): The Progress Note mirrors the Contribution Note in the form schema and in the BFF
  request schema (`boundedTextField(NOTE_MAX)`); the body carries the trimmed Note or `null`.
  Supersedes US-05-02-web C4; the three "as typed" tests listed in `context.md` are rewritten.
- C2 (Q2): A refused control character in the Note is a state like over 500: error under the Note
  while typing, Save Progress `aria-disabled`; message `errors.control_characters` unchanged.
- C3 (Q3): Field errors follow pattern 10a: no per-field `role="alert"`.
- C4 (Q4): `422 goal_progress_unchanged` and the BFF's own `400` stay the generic banner.

## Assumptions

- None.

## Out of scope

- Rewording `errors.control_characters` (it names line breaks and tabs, which a Note keeps): a
  copy fix for the shared key, outside this story (Q2).
- A field message for `422 goal_progress_unchanged` (Q4).

## Needs an ADR

- None.

## Spec checklist

- Form Zod schema: percent via `parseProgressText` with one client code and the one message
  (R1, R3, R11); Note via `boundedTextField(NOTE_MAX)` (C1); tested with `progressVectors`
  (`progress`, `note` with `stored`).
- BFF request schema: the same Note rule, tested with `progressVectors.note`; the body sent (C1);
  the existing tests that change.
- UI states: percent error while typing and when it clears (R2), slider on invalid text (R10),
  current-value line and Save `aria-describedby` (R4-R6), Note over 500 with counter (R7, R8),
  Note control character (C2), Save `aria-disabled` and the ignored submit (R9).
- Accessibility: `aria-invalid`, `aria-describedby`, no `role="alert"` (C3); not by color alone.
- Api `400 validation_failed`: adapter `fields`, the `field_errors` outcome, codes to messages
  (R11), values kept, focus to the first failing field (R12); `422` and BFF `400` stay the banner
  (C4).
- Strings `en` + `uk`: new keys and reused ones.
- Manual checks deferred to US-05-07-ops (R14).

## Story changes

Edits to story.md, applied after confirmation:

- AC-2 changed to: Given an invalid value, the current percentage, or a Note that is over 500
  characters after trimming or holds a control character other than tab, LF and CR, then Save
  Progress is disabled (`aria-disabled`); for the current percentage a muted line says why; for
  the Note an error under it says why, and over 500 the counter shows it too. _(PRG-AC-05, 08;
  §6 row 06; D-05-05; design README → Update Progress dialog)_
- AC-3 changed to: Given the shared vectors of the percentage and the Note (US-05-02-api), then
  the dialog's Zod schema and the BFF request schema accept and refuse exactly those values,
  boundaries and Unicode included, and an accepted Note is sent as its `stored` value (trimmed;
  blank = no Note). _(PRG-AC-02, 05; ADR-004; D-05-05)_
