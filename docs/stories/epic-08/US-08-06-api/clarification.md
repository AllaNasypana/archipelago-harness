---
artifact_type: clarification
story: US-08-06-api
layer: api
version: 1
status: APPROVED
interview: done
updated_at: 2026-12-26T09:58:19Z
produced_by: story-clarifier
inputs:
  - { path: docs/stories/epic-08/US-08-06-api/story.md, version: 2 }
---

# US-08-06-api — Clarification

## Questions

### Q1 [validation] — Stored as sent or trimmed; control characters (blocking)

- **Status:** answered
- **Question:** Are the answers stored exactly as sent, or trimmed with a blank one stored as
  `null`, as a Description and a Note are (D-02-07, D-02-12, D-04-22)? Are control characters other
  than tab and line breaks refused, as there?
- **Why it matters:** it fixes the vectors, the columns, the response type and what the web shows
  after a reload. No decision covers these fields. Without the control-character rule a NUL is a
  `500` at the insert.
- **Recommended:** stored exactly as sent, never trimmed: autosave runs while the user types, and a
  trim would drop a space or a new line they have just entered. A blank answer is the empty string,
  never `null`; an answer of spaces only is kept as it is. Control characters other than tab, LF and
  CR are refused with `control_characters`.
- **Answer:** "As sent, no trim (Recommended)" — option picked: stored exactly as typed; a blank answer is the
  empty string, never null; spaces-only is kept; control characters other than tab, LF and CR are
  refused with control_characters.
- **Decision:** C1 — each answer is stored exactly as sent, never trimmed or converted; a blank answer is the
  empty string, never `null`; an answer of spaces only is kept. A control character other than tab,
  LF and CR is refused with `400 validation_failed`, code `control_characters`.

### Q2 [validation] — How a CR+LF line break counts (blocking)

- **Status:** answered
- **Question:** Does a Windows line break (CR + LF) count as one character or two?
- **Why it matters:** AC-3 wants one rule for the api and the web, fixed by the vectors; BR-031 says
  only "incl. newlines".
- **Recommended:** two: the length is that of the string as sent and nothing is converted. The value
  of a browser text field holds LF only, so the user's counter and the api agree, and one line break
  there is one character.
- **Answer:** "Two, nothing converted (Recommended)" — option picked: the length is string.length of the value
  as sent; a raw CR+LF is two.
- **Decision:** C2 — the length of an answer is that of the string as sent, in UTF-16 units (R1); CR + LF counts
  as two and is stored as two. The vectors hold this.

### Q3 [response] — Where the answers are read (blocking)

- **Status:** answered
- **Question:** Are the answers a part of the review read `GET /reflections/weeks/{week}` or a read
  of their own (D-08-11 leaves it open)? What does the read give before the first save?
- **Why it matters:** AC-1 says "a read of the week". The choice decides what a reload after a
  conflict reads, and where US-08-09-api finds what a confirmation covers (D-08-05).
- **Recommended:** a read of its own, `GET /reflections/weeks/{week}/answers`, with the three answers
  and `version`: a reload of the latest answers does not calculate the review again, and a refreshed
  review does not touch the text being written. Before the first save it answers `200` with three
  empty answers and `version: 0`, the value the first save sends. The other way: the answers inside
  the review, one response for the whole page.
- **Answer:** "Own read, version 0 (Recommended)" — option picked: GET /reflections/weeks/{week}/answers returns
  the three answers and version; before the first save it answers 200 with three empty answers and
  version 0.
- **Decision:** D-08-14 — the answers are a read of their own, `GET /reflections/weeks/{week}/answers`, with the
  three answers and `version`; with no draft it answers `200`, three empty strings and `version: 0`.
  The review read `GET /reflections/weeks/{week}` does not carry them.

### Q4 [response] — One save endpoint, whole draft (blocking)

- **Status:** answered
- **Question:** Is there one save endpoint for the first and the later saves, and does a save always
  carry all three answers?
- **Why it matters:** Weekly Plans have two: `POST` with `version: 0` and `PUT` with `version` ≥ 1.
  Pattern 01 words the first create as `version` exactly 0, so one endpoint departs from its letter.
- **Recommended:** one `PUT /reflections/weeks/{week}/answers` with `version` ≥ 0 and all three
  answers required, `200` with the stored answers and the new `version`. `0` inserts, any other value
  updates; both keep the `409 stale_write` of pattern 01. Autosave then has one call, and a draft
  with one `version` is always written whole.
- **Answer:** "One PUT, all three (Recommended)" — option picked: PUT /reflections/weeks/{week}/answers with
  version >= 0 and all three answers required; 200 with the stored answers and the new version;
  version 0 inserts, any other updates; both keep 409 stale_write.
- **Decision:** C3 — one save endpoint, `PUT /reflections/weeks/{week}/answers`: `version` ≥ 0 and all three
  answers required; `200` with the stored answers and the new `version`. `version: 0` inserts, any
  other value updates; a mismatch either way is `409 stale_write`.

### Q5 [concurrency] — Does an unchanged save raise version (non-blocking)

- **Status:** answered
- **Question:** Does a save that changes nothing raise `version`?
- **Why it matters:** each new `version` makes other tabs stale and a confirmation outdated (D32),
  and each write raises the Workspace revision, so open pages read their data again (D-05-20).
- **Recommended:** yes, every accepted save does, as AC-1 says; a first save of three blank answers
  also creates the draft. The plan's "unchanged save writes nothing" is a rule of `focus` (D-06-16).
- **Answer:** "Yes, every accepted save (Recommended)" — option picked: every accepted save writes and raises
  version; a first save of three blank answers also creates the draft; no comparison in the api.
- **Decision:** C4 — every accepted save writes and raises `version` by one, also when the answers equal the
  stored ones; a first save of three blank answers creates the draft with `version: 1`.

### Q6 [data] — The row after finalization (non-blocking)

- **Status:** answered
- **Question:** Does the stored row stay the week's answers after the finalization, or does
  US-08-08-api copy it into a separate finalized Reflection?
- **Why it matters:** the name and the columns of the table, and what US-08-08-api adds to it.
- **Recommended:** it stays: one row per Workspace and week, made read-only by the finalized week
  through `assertOpen`, with no copy. The state of the week is held by `weeks` only. ADR-014's
  "stores the finalized Reflection" is then met by keeping this row through the `reflections`
  contract; US-08-08-api settles how.
- **Answer:** "The row stays (Recommended)" — option picked: one row per Workspace and week; the finalized week
  makes it read-only through the week lock, no copy; the state of the week is held by weeks only.
- **Decision:** D-08-15 — the row of this story stays the answers of the week after the finalization: one row
  per Workspace and week, no copy, read-only through the finalized week (`assertOpen`). US-08-08-api
  adds no second table of answers.

## Decisions

- C1 (Q1): answers are stored as sent, blank is the empty string, control characters other than tab,
  LF and CR are refused with `control_characters`.
- C2 (Q2): the length is that of the string as sent; CR + LF counts as two.
- D-08-14 (Q3): the answers are read by `GET /reflections/weeks/{week}/answers`; no draft gives `200`
  with three empty answers and `version: 0`. Recorded in the epic's decisions.md.
- C3 (Q4): one `PUT /reflections/weeks/{week}/answers` for the first and the later saves, `version`
  ≥ 0, all three answers required, `200` with the stored answers and the new `version`.
- C4 (Q5): every accepted save raises `version`, an unchanged one too.
- D-08-15 (Q6): the row stays the week's answers after the finalization, with no copy. Recorded in
  the epic's decisions.md.

## Assumptions

- None.

## Out of scope

- Finalizing a week and what the finalization does with the answers (US-08-08-api); the test seeds a
  finalized week.
- What a confirmation covers and its invalidation by a new draft `version` (US-08-09-api, D-08-05).
- A time of the last save in the response (R9: no source asks for one).
- Trimming, converting line breaks or comparing a save with the stored answers (C1, C2, C4).

## Needs an ADR

- None.

## Spec checklist

- Endpoints: `GET` and `PUT /reflections/weeks/{week}/answers` (D-08-14, C3), `SessionGuard`, the
  caller's Workspace only; no `403` or `404` (R5); OpenAPI and the generated client.
- DTO: the names of the three answer fields; each a required string, 0…2,000 UTF-16 units as sent
  (C2, R1), control characters other than tab, LF and CR refused (C1); `version` an integer ≥ 0.
- Responses: the read and the save give the three answers as strings and `version`; the read
  without a draft gives three empty strings and `version: 0`; the read of a finalized week (R8).
- Errors and their order (R2): `400 validation_failed` (`max_length`, `control_characters`, the
  week codes of D60 and D-08-12), `409 week_finalized`, `409 stale_write`; nothing is stored on any
  of them, and no week row is created for a week that is not reviewable.
- Concurrency: the first save against the unique `(workspace_id, week_start)`, a later one by the
  conditional update on `version`, the week lock in the same transaction (R3, pattern 01); a
  repeated save answers `409 stale_write` (R4); every accepted save raises `version` (C4). State
  that one endpoint with `version` ≥ 0 departs from the letter of pattern 01 (C3), for promotion.
- Prisma and migration: the table (ADR-005 id, `workspace_id`, `week_start`, three text columns
  not null, `version`), its CHECKs, the unique key, the revision trigger (D-05-20); the row stays
  after the finalization (D-08-15).
- Shared vectors (ADR-004): a new set for the 2,000 bound with `stored` equal to the value: the
  boundary, LF, CR + LF as two, an emoji as two, spaces only, the empty string, a control character.
- Logs: the captured-output test of AC-5 (R6, ADR-007).
- The places a new table changes: the local move command and its test (R7), `cleanIdentity()`,
  `addWeekData`.

## Story changes

Edits to story.md, applied after the confirmation ("yes, confirm and continue"):

- AC-1 changed to: Given a pending past week, when the three answers are saved, blank ones included,
  then the draft is stored exactly as sent with a new `version`, and the read of the week's answers
  gives the latest answers and that `version`; given no save yet, then that read gives three empty
  answers and `version` 0. _(WR-AC-19, 20, 22, 23; D-08-14)_
- AC-3 changed to: Given an answer longer than 2,000 characters as sent, a CR + LF counting as two,
  or one holding a control character other than tab and line breaks, then it is refused with
  `400 validation_failed`; the shared vectors hold the boundary, line breaks and Unicode.
  _(WR-AC-21; ADR-004)_
- Notes, last bullet changed to: A finalized week is seeded by the test until US-08-08-api. One
  `PUT` saves all three answers; the first save of a week sends `version` 0 (ADR-012, api pattern
  01). An answer is never trimmed or converted, and every accepted save raises `version`. The row
  stays the week's answers after the finalization (D-08-15).
- `epic_refs`: add D-08-14, D-08-15.
