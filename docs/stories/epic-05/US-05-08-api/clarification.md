---
artifact_type: clarification
story: US-05-08-api
layer: api
version: 1
status: APPROVED
interview: done
updated_at: 2026-12-12T13:16:45Z
produced_by: story-clarifier
inputs:
  - { path: docs/stories/epic-05/US-05-08-api/story.md, version: 2 }
---

# US-05-08-api — Clarification

## Questions

### Q1 [dependencies] — Account deletion (EPIC-09) against an absolute trigger

- **Status:** answered
- **Answer:** "Absolute now, hand off (Recommended)"
- **Decision:** D-05-10 — the trigger has no bypass for `apps/api/src`; the EPIC-09
  account-deletion story chooses how it removes Events and amends D-05-09 then.
- **Question:** FR-046 deletes all of an account's Progress Events, and BR-029 and epic §2.3 rule 2
  name account deletion as the only exception to immutability; the module map plans an
  `account-deletion` workflow in `apps/api/src` (EPIC-09). D-05-09 and story AC-4 say the way
  around the trigger exists "only in test support, never in `apps/api/src`". How does the future
  account deletion remove Events?
- **Why it matters:** an unconditional trigger plus AC-4's "never in `src`" makes FR-046
  unimplementable without amending D-05-09; a bypass condition decided now changes the trigger
  body and its tests.
- **Recommended:** A — keep the trigger absolute in this story and record in `decisions.md` a
  hand-off to EPIC-09: its account-deletion story chooses the mechanism and amends D-05-09 and
  this story's "never in `src`" then. Nothing deletes an account before EPIC-09, and a bypass
  with no caller is untested speculative code. Option B: decide the bypass condition now.

### Q2 [rules] — Is `TRUNCATE` refused too

- **Status:** answered
- **Answer:** "Так, відмовляти (Recommended)"
- **Decision:** D-05-11 — a statement-level `BEFORE TRUNCATE` trigger refuses `TRUNCATE` of the
  table; `TRUNCATE` is not a cleanup candidate.
- **Question:** Must `TRUNCATE app.goal_progress_events` be refused too? The owner named only
  `UPDATE` and `DELETE` (story Notes); row triggers do not fire on `TRUNCATE`.
- **Why it matters:** refusing it needs a second, statement-level `BEFORE TRUNCATE` trigger and a
  test; it also removes `TRUNCATE` as a cleanup candidate (it already clears every Workspace's
  Events, against AC-4).
- **Recommended:** Yes — a `BEFORE TRUNCATE … FOR EACH STATEMENT` trigger on the same function.
  BR-017 "cannot be deleted" and PRG-AC-16 cover a whole-table delete just as a row delete;
  nothing in `src` or `test` truncates the table.

### Q3 [errors] — Frame of the trigger's error

- **Status:** answered
- **Answer:** "Так, підтверджую (Recommended)"
- **Decision:** C1 — a fixed `SQLSTATE` the tests assert and a constant message naming the table
  and the operation, with no row values; SPECIFICATION picks both.
- **Question:** The story leaves the error code and message to SPECIFICATION. Confirm the frame:
  a fixed `SQLSTATE` (`ERRCODE`) the tests assert, and a constant message naming the table and
  the operation, with no row values.
- **Why it matters:** the int tests assert the error; a message with row values could echo the
  Note into an error object (ADR-007).
- **Recommended:** confirm the frame; SPECIFICATION picks the `SQLSTATE` and the exact message.

## Decisions

- D-05-10 (Q1): the trigger is absolute, with no bypass for `apps/api/src`; the EPIC-09
  account-deletion story chooses how it removes Events and amends D-05-09 then — recorded in the
  epic's decisions.md.
- D-05-11 (Q2): `TRUNCATE` of the table is refused by a statement-level `BEFORE TRUNCATE`
  trigger; no cleanup truncates it — recorded in the epic's decisions.md.
- C1 (Q3): the refusal carries a fixed `SQLSTATE` and a constant message naming the table and the
  operation, with no row values; SPECIFICATION picks the code and the text.

## Assumptions

- None.

## Out of scope

- Any way past the triggers for `apps/api/src`, account deletion included (D-05-10; EPIC-09).
- A separate migration-owner role that would stop the runtime role from disabling the triggers
  (needs an ADR, root AGENTS.md §3.12): the triggers guard against faulty code, not a hostile
  app role.
- A mapped HTTP error for a refusal: no route updates or deletes Events; a refusal reaching a
  route is `500 internal_error` (ADR-008).

## Needs an ADR

- None.

## Spec checklist

- Migration: one new hand-written migration; the trigger function and both triggers (`BEFORE
  UPDATE OR DELETE … FOR EACH ROW`, `BEFORE TRUNCATE … FOR EACH STATEMENT`), their names, no
  `schema.prisma` change, no drift after `prisma migrate dev`.
- Error: the `SQLSTATE` and the exact constant message (C1); no row values (ADR-007, NFR-004).
- Semantics stated: a same-value `UPDATE` is refused; an `ON UPDATE CASCADE` from a Goal or
  Workspace ID change is refused (IDs never change, ADR-005); `INSERT` is untouched.
- Test cleanup: the mechanism for `cleanIdentity()` chosen from the story's candidates without
  `TRUNCATE` (D-05-11) — one pooled client, one transaction, only the test's Workspaces' Events,
  the triggers back on even when the cleanup fails; nothing of it in `apps/api/src`.
- Tests at integration level: refusal of `UPDATE`, `DELETE`, `TRUNCATE` with the row unchanged;
  cleanup removes the test's Events and leaves another Workspace's; the US-05-02-api unit,
  integration and e2e tests pass unchanged.
- Security review points for SPEC_REVIEW: who can disable the triggers, the window while they are
  off, and that the bypass is unreachable from `src`.
- Promotion candidates: cleanup of an append-only table (api pattern §3), a hand-written trigger
  in a Prisma migration (§6).

## Story changes

Edits to story.md, applied after confirmation:

- `epic_refs` gains D-05-10 and D-05-11.
- AC-5 added: Given recorded Progress Events, when `TRUNCATE app.goal_progress_events` runs in
  `app`, then the database refuses it with an error and every row remains. _(BR-017; PRG-AC-16;
  D-05-11)_
- AC-4 changed: its last clause becomes "the way around the refusal exists only in test support,
  never in `apps/api/src`, and does not use `TRUNCATE`. _(D-05-09, D-05-10, D-05-11; pattern
  §3)_".
- Notes: "one new migration with a hand-written `BEFORE UPDATE OR DELETE` row trigger" gains "and
  a statement-level `BEFORE TRUNCATE` trigger"; "Error code and message: SPECIFICATION" gains
  "(a fixed `SQLSTATE`, a constant message with no row values)".
- Notes, candidates table: the `TRUNCATE` row's fact becomes "refused by the `BEFORE TRUNCATE`
  trigger (D-05-11): not a candidate".
- Notes: the sentence "Whether `TRUNCATE` must also be refused is a question for SPECIFICATION
  (the owner named only `UPDATE` and `DELETE`)." is replaced by "`TRUNCATE` is refused too
  (D-05-11). Account deletion (FR-046, EPIC-09) chooses its own way past the triggers and amends
  D-05-09 then (D-05-10)."
