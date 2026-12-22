---
artifact_type: clarification
story: US-06-29-api
layer: api
version: 1
status: APPROVED
interview: done
updated_at: 2026-12-22T15:12:37Z
produced_by: story-clarifier
inputs:
  - { path: docs/stories/epic-06/US-06-29-api/story.md, version: 2 }
---

# US-06-29-api — Clarification

## Questions

### Q1 [acceptance] — A number for the margin of the 5-Goal case

- **Status:** answered
- **Question:** AC-1 asks for no timeout in 4 runs, and the Notes say the margin must hold under
  load, without a number. Should the spec fix one?
- **Why it matters:** CI runs on another machine (context R10). A case that passes 4 local runs just
  under its limit would meet AC-1 and could still fail on `dev`.
- **Recommended:** Yes: in every recorded run the 5-Goal case takes at most half of its limit. It
  uses the times AC-1 already records and leaves the fix to `PLANNING`.
- **Answer:** "yes, at most half of its limit"
- **Decision:** AC-1 also requires that in every recorded run the 5-Goal case takes at most half of
  the time limit in force for it.

## Decisions

- C1 (Q1): in each of the recorded uncached full runs the case "every list of 5 Goals" takes at most
  half of its time limit (the Vitest default or an explicit one, whichever `PLANNING` chooses).

## Assumptions

- None.

## Out of scope

- Lists of more than 5 Goals (D-06-37); the web test of epic review F10 (story Notes).

## Needs an ADR

- None.

## Spec checklist

- Files: only `apps/api/src/modules/focus/domain/expected-attention.spec.ts`; no production code,
  endpoint, OpenAPI or client change (context R1).
- The property kept for every ordered list of 1 to 5 Goals over the nine priority pairs: whole
  percents, each at least 1, `floor(exact) <= value <= ceil(exact)`, sum exactly 100; no list
  sampled, merged or left out (AC-2; context R2, R3).
- The time limit in force for the 5-Goal case and the C1 margin: at most half of it in every
  recorded run.
- Verification of AC-1: at least 4 recorded runs of `pnpm turbo run test --force --continue` from
  the repository root, with the case's time and limit per run, and how the time is captured in the
  full run (context R5, R7); a web failure is reported, not fixed (R6).
- The red run: the timeout in an uncached full run, no stub (context R8).
- AC-3: a temporary local break of the calculation, the assertion failure recorded, the break
  reverted and never committed (context R9).
- Commit trailers `Story: US-06-05-api`, `Defect: escaped`.

## Story changes

Edits to story.md, applied after confirmation:

- AC-1, the sentence "The time of the case "every list of 5 Goals" and its limit are recorded for
  each run." changed to: "The time of the case "every list of 5 Goals" and its limit are recorded
  for each run, and in every run that time is at most half of the limit."
