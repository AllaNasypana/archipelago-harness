---
artifact_type: clarification
story: US-05-12-ops
layer: ops
version: 1
status: APPROVED
interview: done
updated_at: 2026-12-13T21:24:54Z
produced_by: story-clarifier
inputs:
  - { path: docs/stories/epic-05/US-05-12-ops/story.md, version: 2 }
---

# US-05-12-ops — Clarification

## Questions

### Q1 [verification] — Re-run PR-23 at 320 px

- **Status:** answered
- **Question:** Should PR-23 (320 px, `en` and `uk`) be re-run?
- **Why it matters:** story AC-2 re-runs PR-23 only "if the disabled look changes the slider's
  size". The slider's box is unchanged, but `0dcdc5a` wrapped the % field in a new
  `w-full min-w-0 xs:max-w-28` div in every state of the dialog. The `infra/AGENTS.md` re-run rule
  covers "every row a fix changed since the last pass", and no automated test sees the layout at
  320 px. The answer decides whether the pass has a 320 px part and whether AC-2's condition
  stays.
- **Recommended:** yes, in `en` and `uk`, for the default state, `abc`, at 70, stale and locked.
  The line records horizontal scroll yes / no, the field's width beside the `%` and the hint, and
  whether every control is reached by Tab.
- **Answer:** "No, keep earlier result" (option picked; the option read: "PR-23 keeps its
  US-05-10-ops result (build c0bbf48); the slider's size did not change, so AC-2's condition is
  not met. The new field wrapper stays unverified at 320 px.")
- **Decision:** PR-23 is not re-run. It keeps its US-05-10-ops result (build `c0bbf48`) and is
  named among the kept rows; the pass has no 320 px part.

### Q2 [verification] — Default Safari smoke run after the §4 edit

- **Status:** answered
- **Question:** AC-3 rewrites runbook §4 for default Safari (D-05-15), which changes PR-9's
  Safari-default expected text to say that plain Tab stops at the Note. Should that smoke run be
  repeated, or keep its US-05-10-ops result?
- **Why it matters:** the runbook re-runs "a run whose expected text changed", but D-05-15 is not
  a fix and US-05-10-ops item 5 already observed exactly this behaviour. The answer decides
  whether the Safari-default column runs anything in this pass.
- **Recommended:** keep it. The run's result is US-05-10-ops item 5, named in the kept results;
  Safari-default runs nothing in this pass.
- **Answer:** "Repeat the smoke run" (option picked; the option read: "Run PR-9 again in default
  Safari on the current build and record what plain Tab and Option+Tab reach, because the row's
  expected text changed.")
- **Decision:** PR-9 is run again in default Safari (the Tab switch off) on the pass's build,
  against the §4 text AC-3 writes: the line records what plain Tab reaches and what Option+Tab
  reaches. This replaces R7's "Safari-default is `n/a`" for PR-9 only.

## Decisions

- C1 (Q1): PR-23 is not re-run; it keeps its US-05-10-ops result (build `c0bbf48`). The owner
  accepts that the new % field wrapper of `0dcdc5a` is not seen at 320 px in this pass.
- C2 (Q2): the Safari-default run of PR-9 is repeated on the pass's build and recorded in words
  (plain Tab, then Option+Tab). PR-17, PR-19 and PR-24 (5), (6) stay `n/a` in Safari-default (R7).

## Assumptions

- A1 (Q2): only PR-9 is repeated in default Safari. PR-8's Safari-default result (the ring on the
  slider when the dialog opens, US-05-10-ops item 5) is kept unless the §4 edit changes PR-8's
  expected text too; then that run is repeated with PR-9.
- A2 (Q2): a default-Safari observation that differs from the D-05-15 text (plain Tab reaches the
  field and the Note, then stops; Option+Tab reaches every stop with the ring) is recorded
  `not met` and handled by AC-4; it is not settled in this story.

## Out of scope

- Any 320 px check (PR-23), in `en` or `uk` (C1).
- The enabled slider's rows and every other row of the Progress group: they keep their earlier
  results (R6).
- App code, and any fix of a defect found (AC-4).
- Screenshots (R8).

## Needs an ADR

- None.

## Spec checklist

- Files: `docs/runbooks/keyboard-verification.md` and the story's `implementation.md`, nothing
  else.
- Runbook edits, each with its place: header rule list and story sentence (D-05-14, D-05-15,
  US-05-12-ops); §1 "Scope of the US-05-12-ops pass"; §4 default Safari (D-05-15: what plain Tab
  reaches in Update Progress, which rows prove the slider's ring); the PR preamble's disabled look
  (D-05-14); PR-17, PR-19, PR-24 (5), (6) restated (R1 to R4); PR-9's Safari-default expected
  text; the "Re-run (US-05-12-ops)" table with its `n/a` reasons; the §6 paragraph.
- The map from every US-05-11-web deferred check to its row (R1), and US-05-09-web AC-3 as
  superseded (R5).
- Columns: Chrome, Firefox, Safari-on for PR-17, PR-19, PR-24 (5), (6); Safari-default for PR-9
  only (C2, A1).
- Build `0dcdc5a` or later, browser versions, data (G-Progress at 70, tab B, save-back, Archive
  then Restore; R9, R13).
- The recorded pass: results by exception, in words, under "Re-run (US-05-12-ops)"; the rows that
  keep earlier results, PR-23 among them (C1), with the pass and build each comes from (R6).
- When D-4 and D-5 close (R11); a defect found: `not met`, layer, pass-local ID with a prefix no
  group uses (R10, R12); F-6 (D-03-47).
- Rollback: revert the runbook edit; verification: how the review checks the rows against the
  US-05-11-web spec.

## Story changes

Edits to story.md, applied after the owner's "yes" (story.md v2):

- AC-2 changed to: Given those rows, then the owner runs them in Chrome, Firefox and Safari with
  the Tab switch on, and repeats PR-9 in default Safari (plain Tab, then Option+Tab) against the
  §4 text of AC-3; PR-23 is not re-run; `implementation.md` records the results by exception, in
  words, under a "Re-run (US-05-12-ops)" heading, and names the rows that keep their earlier
  results, PR-23 among them. _(NFR-005, NFR-006; `infra/AGENTS.md` → Recorded pass)_
