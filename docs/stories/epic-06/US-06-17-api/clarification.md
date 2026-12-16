---
artifact_type: clarification
story: US-06-17-api
layer: api
version: 1
status: APPROVED
interview: done
updated_at: 2026-12-16T09:55:28Z
produced_by: story-clarifier
inputs:
  - { path: docs/stories/epic-06/US-06-17-api/story.md, version: 2 }
---

# US-06-17-api — Clarification

## Questions

### Q1 [acceptance] — Array items already refused through a deeper path

- **Status:** answered
- **Question:** `[[1]]` is refused today with `goals.0.0: ['nested_validation']`. AC-1 says an
  array item is refused with `fieldErrors` naming that item (`goals.0`); AC-3 says a request
  refused today keeps its answer. Which wins for `[[1]]`, `[[null]]`, `[[{}]]`?
- **Why it matters:** Decides whether every array item is refused at `goals.<i>` or only the ones
  that pass today, and which cases the DTO specs assert.
- **Recommended:** AC-1 wins: every array item is refused at `goals.<i>` alone, whatever it holds;
  AC-3 covers requests whose items are not arrays. One rule is simpler to state and test.
- **Answer:** "AC-1 wins (Recommended)"
- **Decision:** Every array item of `goals` is refused at `goals.<i>` alone, whatever it holds;
  AC-3 covers only requests whose `goals` items are not arrays.

### Q2 [errors] — Key and code for an array item

- **Status:** answered
- **Question:** Which `fieldErrors` key and code does an array item get?
- **Why it matters:** D-06-10 leaves codes to the spec; the web maps codes.
- **Recommended:** `goals.<i>: ['nested_validation']`, the code a `null`, number or string item
  already gets, and nothing on `goals` itself.
- **Answer:** "nested_validation (Recommended)"
- **Decision:** An array item gets exactly `goals.<i>: ['nested_validation']` and adds nothing on
  `goals`.

### Q3 [scope] — HTTP cases besides the DTO specs

- **Status:** answered
- **Question:** Besides the two DTO specs (D-06-22), add one HTTP case per endpoint (`POST` and
  `PUT` with `[[g]]` → `400`, nothing stored / plan unchanged)?
- **Why it matters:** "Nothing is stored" and "the plan is unchanged" (AC-1, AC-2) can only be
  observed over HTTP with a database.
- **Recommended:** Yes, one row in each existing 400 table of `focus-plans.e2e-spec.ts` and
  `focus-plan-save.e2e-spec.ts`.
- **Answer:** "Yes, one per endpoint (Recommended)"
- **Decision:** One `[[g]]` e2e row per endpoint, asserting `400` and unchanged stored rows.

## Decisions

- C1 (Q1): every array item of `goals` is refused at `goals.<i>` alone, whatever it holds
  (`[[g]]`, `[[]]`, `[[1]]`, `[[null]]`, `[[{}]]`); the deeper paths (`goals.0.0`) go away.
- C2 (Q2): the refusal is exactly `goals.<i>: ['nested_validation']`, with nothing added on `goals`.
- C3 (Q3): besides the two DTO specs (D-06-22), one `[[g]]` row in the 400 table of each of
  `focus-plans.e2e-spec.ts` and `focus-plan-save.e2e-spec.ts`, asserting nothing is stored / the
  plan is unchanged.

## Assumptions

None.

## Out of scope

- Other non-object items (`null`, a number, a string, `true`): already refused (context.md R2).
- `weeklyPlanVectors`: the cases do not join the shared set (context.md R5).

## Needs an ADR

- None.

## Spec checklist

- The rule on `WeeklyPlanGoalsRequestDto.goals`, shared by the confirm and the save.
- Exact `fieldErrors` for `[[g]]`, `[[]]`, `[g, [g]]`, `[[g, g]]`, `[[1]]`, `[[null]]`, `[[{}]]`
  on both DTOs.
- Existing expectations unchanged, among them the exact-key `null`-item test (context.md R4).
- The e2e row per endpoint, with the stored rows asserted.
- OpenAPI and the generated client unchanged.

## Story changes

Edits to story.md, applied after confirmation:

- AC-1: `fieldErrors` becomes exactly `goals.<i>: ['nested_validation']` for that item, whatever
  the array holds.
- AC-3 changed to: Given a request whose `goals` items are not arrays, valid today or refused today
  for another rule, then the answer is unchanged (the rest of AC-3 stays).
- Notes: the points left to SPECIFICATION are replaced by the answers (C1–C3, context.md R2, R5).
