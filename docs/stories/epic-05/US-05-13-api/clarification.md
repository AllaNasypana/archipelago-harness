---
artifact_type: clarification
story: US-05-13-api
layer: api
version: 1
status: APPROVED
interview: done
updated_at: 2026-12-14T14:35:47Z
produced_by: story-clarifier
inputs:
  - { path: docs/stories/epic-05/US-05-13-api/story.md, version: 1 }
---

# US-05-13-api — Clarification

## Questions

None. `context.md` → **Questions for the human** is "None", and the story and the packet leave no
product gap: D-05-20 fixes what the revision is, where it lives, what bumps it and how it is read.
The points still open are engineering choices the story Notes assign to SPECIFICATION (Spec
checklist below).

## Decisions

- None at this stage. D-05-20, D-05-18 (2), D-05-09, D-05-10 and D-05-11 bind the story as quoted
  in `context.md`.

## Assumptions

- None.

## Out of scope

- Account deletion past the revision triggers: EPIC-09 (D-05-20 Hands off; `context.md` R11).
- The web poll of the revision and its interval: US-05-16-web (D-05-18 (2), D-05-21, D-05-24).
- Writing `docs/adr/`: the ADR-011 amendment, the module map `workspaces` row and the api pattern
  line are promoted at this story's HUMAN_ACCEPTANCE (D-05-20 Owned by).

## Needs an ADR

- None. D-05-20 is the owner's approval of the trigger's write into `app.workspaces` from other
  modules' tables (AGENTS.md §3.12).

## Spec checklist

- The column on `app.workspaces`: type and how it changes (a counter or a timestamp; ADR-006 if a
  timestamp), and the kept default so `createPersonal` and the raw inserts of `context.md`
  (Existing code) still work (R10).
- The migration: nullable add, backfill, `NOT NULL` (pattern 06); one named trigger function and
  one trigger on each of the eight tables with `workspace_id`, `memberships` included (R9: not
  `app.workspaces` itself).
- Row- or statement-level triggers, with the effect on commits that write zero rows: a
  target-state repeat, a `requestId` repeat, the week-row `ON CONFLICT DO NOTHING` (R7).
- Lock cost and deadlock freedom: when in the transaction the Workspace row is written, against
  ADR-014's lock order and D-04-12, given that `assertOpen` may insert a week row first (R6).
- The read: contract method, port and adapter in `workspaces`, a `presentation/` endpoint with
  its route name and response shape, `SessionGuard`, `Cache-Control: no-store`, `401` codes
  (R3, R4; ADR-008); OpenAPI and the generated client committed (pattern 07).
- AC-2's catalog test: every `app` table with a `workspace_id` column has the trigger.
- AC-4: the Progress Event triggers of D-05-09 and D-05-11 unchanged (R8), and how
  `cleanIdentity()` meets the new triggers while it deletes rows of a Workspace that still exists.
- Test levels per R12: triggers, rollback, isolation between Workspaces and the catalog check as
  integration tests; endpoint statuses as e2e; the use case as a unit test.

## Story changes

None.
