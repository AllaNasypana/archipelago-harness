---
artifact_type: specification_review
story: US-04-04-api
layer: api
version: 1
status: APPROVED
updated_at: 2026-12-08T21:20:35Z
produced_by: spec-reviewer
inputs:
  - { path: docs/stories/epic-04/US-04-04-api/story.md, version: 5 }
  - { path: docs/stories/epic-04/US-04-04-api/context.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-04-api/clarification.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-04-api/spec.md, version: 1 }
verdict: PASS
---

# US-04-04-api — Specification review

## Verdict

PASS — every story AC, clarification decision (D-04-21…23, C1–C3) and Spec-checklist item is in
the spec. The ACs can be tested, the refusal order matches D-04-23, and the design fits the
contracts that exist today (`WeekCalendar`, `WeekLock`, `GoalReferences.lockForNew` /
`lockForExisting`). The three findings are all non-blocking.

## Findings

| #   | Severity     | Area        | Spec location        | Finding                                                                                                                                                                                                                                                                                      | Fix                                                                                                                                                                                                                                                 |
| --- | ------------ | ----------- | -------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| F1  | non-blocking | Contract    | Shared vectors       | The web form will mirror the `date` format (`YYYY-MM-DD`, a real date). The spec names no vector set for it. The calendar-date format set already exists as `deadlineVectors` (D-03-16, format only, the same `IsCalendarDate` rule).                                                        | Add one line: the `date` field reuses `deadlineVectors` (the format rule of `IsCalendarDate`), and the DTO test iterates it. If the web does not mirror the date format, say that instead. Do not add a new set.                                    |
| F2  | non-blocking | Testability | Design — Gate; Tests | Create calls the gate only with `goalState: 'new'`, a non-null `date` and one week. Three branches would ship without a test: `'existing'` → `lockForExisting`, `date: null` (no future check), and several `weekDates`. Edit and Delete rely on them (D-04-12 item 3).                      | The gate's unit test (with fakes) should cover each branch: `existing` calls `lockForExisting`, `null` skips `today`, and two dates give one `assertOpen` with both Mondays. Alternatively, state that Edit and Delete add and test those branches. |
| F3  | non-blocking | Testability | AC-2                 | AC-2 bundles four independent outcomes: a second entry for the same Goal and day, today in a timezone ahead of UTC, a date before Goal creation, and a date before the first timezone entry. Each one needs its own test and fixture (a non-UTC timezone entry, a date before `2000-01-03`). | Keep the wording if you like. The plan's matrix must give each outcome its own row and test.                                                                                                                                                        |

## Checked

- **Coverage:** OK. Story AC-1 → spec AC-1/2. Story AC-2 → spec AC-3. Story AC-3 → spec AC-4/5/6. Story AC-4 → spec AC-6/7. C1 → Response DTO, C2 → Persistence, C3 → Out of scope. Every Spec-checklist item is present. The checklist's "grants for the app role" is answered with "no grant statement". Verified: grants live only in `infra/docker/initdb/01-schemas-and-roles.sh`, and no migration grants.
- **Testability:** each refusal has its own AC (AC-3…7), and AC-7's pause inside `write` makes the finalize-waits case observable. See F2 and F3.
- **Context:** every Sources quote is met or named Out of scope. BR-010/011/014 → AC-6. BR-018 → AC-2. ADR-016 §3 → AC-1, with the repeat going to US-04-16-api. ADR-011 tests → the foreign-Goal `403` (no Contribution is loaded or listed by ID yet). I opened four sources and their quotes match. BR-014 (incl. D23, D24): the BRD has no other binding line next to it. ADR-016 §3: the lines the packet omits ("first request wins", browser key lifetime, deleted-then-repeat) concern the repeat (US-04-16-api) or the web. D-04-20 to D-04-23 in `decisions.md` match the spec. EPIC-04 CON-AC-17 and CON-AC-41 match the packet. No context gap.
- **Faithfulness:** OK. Every field, code and refusal traces to a rule ID or decision. The `duration_minutes` CHECK is supported by BR-012 and epic §11. `projectId` comes from `GoalRef` (C1).
- **Boundaries:** OK. `contributions` → `identity`, `workspaces`, `weeks` and `goals` contracts only, one way, as in the module map. No Goal table is read (epic §11). The cross-module composite FK carries a schema-only back-relation (pattern 06). One UoW. Week lock before Project/Goal before own row (ADR-014, pattern 01). No Prisma types in DTOs. `contracts/` stays empty. There are no side effects.
- **Security:** OK. `SessionGuard`. The Workspace comes from the principal. `404`/`403` come from `lockForNew` with the helper `warn` (IDs only). `409 week_finalized` before `403` reveals only the caller's own week (D-04-23). Neither the note nor the body is logged (ADR-007). `requestId` is never returned.
- **Contract:** `durationMinutes` and `note` have sets (note with `stored`, D-04-22). For the date format, see F1.
- **Conventions:** OK. ADR-005, 006, 008, 011, 012, 014, 016 and 017 are applied. Raw-SQL date I/O and `P2010` follow pattern 06. Validation pipe options follow pattern 07. No new convention.
- **Size and quality:** OK. One endpoint, one table, one gate. The only code is the gate's public signature (allowed, since the story makes the signature the spec's job). No rule text is copied.
- **Risk:** OK. `high` in spec and story, as D-04-12 item 1 requires.
