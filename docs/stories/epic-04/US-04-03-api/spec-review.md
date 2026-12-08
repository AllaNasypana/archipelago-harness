---
artifact_type: specification_review
story: US-04-03-api
layer: api
version: 1
status: APPROVED
updated_at: 2026-12-08T20:45:30Z
produced_by: spec-reviewer
inputs:
  - { path: docs/stories/epic-04/US-04-03-api/story.md, version: 2 }
  - { path: docs/stories/epic-04/US-04-03-api/context.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-03-api/clarification.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-03-api/spec.md, version: 1 }
verdict: PASS
---

# US-04-03-api — Specification review

## Verdict

PASS — every story AC, clarification decision (C1–C4, D-04-20, A1) and Spec-checklist item is
covered by testable ACs and a design that stays inside the `goals`/`weeks` boundaries; only
non-blocking clarity points remain.

## Findings

| #   | Severity     | Area         | Spec location              | Finding                                                                                                                                                                                                                                                                               | Fix                                                                                                                                                                                |
| --- | ------------ | ------------ | -------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| F1  | non-blocking | Contract     | Domain; Errors             | D-04-20 says the contract "throws domain errors with codes that every caller maps the same way" (and ADR-008: domain errors carry a `code`); the spec makes the errors plain classes and leaves the codes to each caller, so three callers (US-04-04/07/08) each restate the mapping. | Either give the four errors their D-04-20 `code`, or state that the callers' mapping table is copied verbatim from the Errors table; the plan picks one and the callers follow it. |
| F2  | non-blocking | Faithfulness | Open points (first bullet) | "US-04-07-api decides whether to pass an unchanged date" leaves room to skip revalidation, but epic §3 Edit — revalidate on Save and story AC-4 require the date to be revalidated on every Edit.                                                                                     | Reword: Edit always passes the saved date (changed or not); `date: null` is Delete only.                                                                                           |
| F3  | non-blocking | Testability  | Tests — Race               | C3 names the helper `test/support/goal-status-race.ts`; the spec names the existing test `goal-status.race.int-spec.ts`. Both exist, but the plan needs one model.                                                                                                                    | Name both: the new race file reuses the `goal-status-race.ts` helper, modelled on `goal-status.race.int-spec.ts`.                                                                  |

## Checked

- Coverage: OK — story AC-1..AC-5 → spec AC-1..AC-5; C1 → AC-6 + Weeks; C2 → AC-2/AC-3 + Domain; C3 → Tests Race; C4 → result line; D-04-20 → AC-1/AC-4 order + Errors table; A1 → Domain start state; R5 (Completed + archived → archived reason) in AC-1.
- Testability: OK — each refusal has its own error and AC; boundaries (transition at day start/end, at `created_at`, DST 23/25 h, missing 00:00, bad date, `date: null`) listed for unit tests; F3.
- Context: OK — quotes verified against source: BR-014 (+D23, D24), CON-AC-13..16, CON-AC-26/27, Q-04-2, D-04-20; nothing adjacent binds the story beyond the packet (BR-015 finalization is the callers', Out of scope). FR-022 and epic §4 message text → callers (Out of scope).
- Faithfulness: OK — half-open window and instant comparison follow C2/R10; Project past never read (D23); F2.
- Boundaries: OK — `GoalReferences` in `application/`, exported via `goals/contracts/index.ts` like `ProjectReferences`; `goals` → `projects`, `weeks`, `workspaces` already exist, `contributions` → `goals` per module map; no Prisma types cross; timezone arithmetic stays in `weeks/domain` (ADR-017); raw SQL in the adapter (pattern 06); `app` schema only; no migration.
- Security: OK — `assertWorkspaceResource` load-then-check before any Goal/Project lock (ADR-011, pattern 08); `404 goal_not_found` / `403 forbidden`; no new logging.
- Concurrency: OK — Project `FOR SHARE` (`lockOfChild`) then Goal `FOR SHARE`, same order as Archive/Complete/Reopen Goal (Project share, then Goal `UPDATE`), so no cycle; Goal re-read under lock sees a transition committed while waiting (READ COMMITTED, pattern 01); callers lock weeks first (ADR-014 lock order).
- Contract: OK — no mirrored validation rule, no Shared vectors needed; F1.
- Conventions: OK — no new project-wide convention; method pair mirrors `lockForNewChild` / `lockOfChild`.
- Size and quality: OK — one contract + one `weeks` operation, two repository reads, one pure domain function; signatures only.
- Risk: OK — `normal`, as the story.
