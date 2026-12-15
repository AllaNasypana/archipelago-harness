---
id: US-05-06-web
epic: EPIC-05
layer: web
title: Check the new progress and Note in Update Progress
risk: normal
depends_on: US-05-02-web
brd_refs: [FR-026, BR-016, BR-017, NFR-005]
epic_refs: [PRG-AC-02, PRG-AC-05, PRG-AC-08, PRG-AC-09, D-05-05]
version: 2
---

# US-05-06-web — Check the new progress and Note in Update Progress

**As** a signed-in user **I want** the dialog to tell me at once when my value cannot be saved
**so that** I fix it before saving.

- **AC-1** Given a value in the numeric field that is not a whole number from 0 to 100 (`105`,
  `-1`, `7.5`, `abc`, empty), then one message, "Enter a whole number from 0 to 100.", appears
  under it while typing, and the slider keeps the last valid value, never beyond 0–100.
  _(PRG-AC-02, 09; §3.2; §6 row 03; §6 correction "slider stays within 0–100")_
- **AC-2** Given an invalid value, the current percentage, or a Note that is over 500 characters
  after trimming or holds a control character other than tab, LF and CR, then Save Progress is
  disabled (`aria-disabled`); for the current percentage a muted line says why; for the Note an
  error under it says why, and over 500 the counter shows it too. _(PRG-AC-05, 08; §6 row 06;
  D-05-05; design README → Update Progress dialog)_
- **AC-3** Given the shared vectors of the percentage and the Note (US-05-02-api), then the
  dialog's Zod schema and the BFF request schema accept and refuse exactly those values,
  boundaries and Unicode included, and an accepted Note is sent as its `stored` value (trimmed;
  blank = no Note). _(PRG-AC-02, 05; ADR-004; D-05-05)_
- **AC-4** Given the api still answers `400 validation_failed`, then its field errors appear under
  their fields and the values stay. _(PRG-AC-38; web pattern 07)_

UI: `docs/design/mockups/epic-05-progress/02-update-progress.html` — states Validation (out of
range, not a whole number, empty, note over 500), Same value. Corrections: design README → EPIC-05
→ Update Progress dialog (the error while typing, `aria-disabled`). Strings: `en` + `uk`.

Notes: feature `goals`, on the dialog of US-05-02-web; mirrors BR-016, BR-017 (Note rules: D-05-05)
and does not restate them. The vectors come from US-05-02-api, earlier in the order.
