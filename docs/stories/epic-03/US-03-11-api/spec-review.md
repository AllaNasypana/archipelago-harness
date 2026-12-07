---
artifact_type: specification_review
story: US-03-11-api
layer: api
version: 1
status: APPROVED
updated_at: 2026-12-04T10:32:52Z
produced_by: spec-reviewer
inputs:
  - { path: docs/stories/epic-03/US-03-11-api/story.md, version: 2 }
  - { path: docs/stories/epic-03/US-03-11-api/context.md, version: 1 }
  - { path: docs/stories/epic-03/US-03-11-api/clarification.md, version: 1 }
  - { path: docs/stories/epic-03/US-03-11-api/spec.md, version: 1 }
verdict: PASS
---

# US-03-11-api — Spec review

## Verdict

PASS. Every story AC, clarification decision (D-03-32, D-03-33, C1–C3) and Spec-checklist item is covered by a testable AC. The vectors are arithmetically correct, and nothing contradicts ADR-014, ADR-017 or BR-018. The findings below are all non-blocking.

## Findings

| #   | Severity     | Area        | Spec location             | Finding                                                                                                                                                                                                                                                                                              | Fix                                                                                                                                                                                                              |
| --- | ------------ | ----------- | ------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| F1  | non-blocking | Testability | Test vectors, West        | At `2026-11-02T05:00:00Z` entry A (Kyiv, 07:00) and entry B (New York, 00:00) both give `2026-11-02`, so the output of `today` cannot show that "B does" own it. The West set never proves that B wins. The 02:00Z and 04:59:59.999Z vectors still catch a start computed in UTC or in the old zone. | The plan adds a West instant where the two zones give different dates, e.g. `2026-11-02T22:30:00Z` → `2026-11-02` (A would give `2026-11-03`). Or it asserts the selected entry directly in a domain test.       |
| F2  | non-blocking | Testability | Test vectors, East        | East has one instant, after B starts. It has no instant just before B's start where A still owns it.                                                                                                                                                                                                 | The plan adds `2026-11-01T21:59:59.999Z` → `2026-11-01` (A) next to `22:00:00Z` → `2026-11-02` (B).                                                                                                              |
| F3  | non-blocking | Coverage    | AC list                   | The spec renumbers story AC-1..5 into AC-1..8 without saying which is which: story 1→1–3, 2→4, 3→5–7, 4 and 5→8.                                                                                                                                                                                     | The plan's AC → test matrix names the story AC next to each spec AC, so that REVIEW can trace them.                                                                                                              |
| F4  | non-blocking | Risk        | Open points, Deploy order | A Workspace that old code registers after the migration has no entry, and under C1 its "today" returns `500` permanently. No way to repair it is named.                                                                                                                                              | Tell the human at HUMAN_PLAN_APPROVAL. Migration and code ship in one deploy (already stated). If a gap is possible, the runbook names the repair: re-run the backfill `INSERT` for Workspaces that have no row. |
| F5  | non-blocking | Boundaries  | Dependency and lint       | C3 says "one oxlint block", but the spec has a root rule plus two overrides. A relative-path pattern can also match `../../../common`.                                                                                                                                                               | The plan picks the exact `no-restricted-imports` patterns. The `tests.md` proof also shows that an allowed `src/common` import still passes.                                                                     |
| F6  | non-blocking | Testability | Test vectors              | No vector has a zone where Monday 00:00 does not exist. ADR-017 Daylight saving names this case, but its Tests list does not require it.                                                                                                                                                             | Optional: one domain vector for a zone whose DST change falls at midnight. It shows the start of an entry is the start of the day.                                                                               |

## Checked

- **Coverage:** OK. Story AC-1→spec AC-1–3, AC-2→4, AC-3→5–7, AC-4 and AC-5→8. Q1–Q5 and every Spec-checklist line are present. The module-map and api-patterns updates are under Open points. See F3.
- **Testability:** OK. Error and edge cases have their own ACs (AC-3 rollback, AC-7 no entry, AC-4 bad zone). I re-derived every vector (dates, weekdays, Kyiv 03-29 and 10-25, New York 11-01, both two-entry starts) and all are correct. See F1, F2 and F6.
- **Context:** OK. I opened ADR-014 → Timezone per week and Contract, ADR-017 → Decision and Consequences, BRD BR-018, and decisions D-03-32 and D-03-33. The packet's quotes match their sources, and nothing next to them binds the story.
- **Faithfulness:** OK. The `CHECK isodow = 1` rests on ADR-014 "local Monday". The unique `(workspace_id, effective_from_week)` rests on ADR-014 "replacing an entry already scheduled" and ADR-011. Returning `500` through a plain `Error` matches the module map's `projects` invariant breach.
- **Boundaries:** OK. `weeks` imports only `common` and `infrastructure`. `contracts/` re-exports the `WeekCalendar` application service, as `projects` does. The workflow passes one `tx`. The FK `RESTRICT` and the schema-only back-relation follow pattern 06, and the `date` column is raw SQL only. The `pg_temp` test of the whole migration has a precedent on PostgreSQL 18.6 (`users-time-zone-migration.int-spec.ts`). `users.created_at` is `timestamptz`, so `AT TIME ZONE` yields local time as intended. See F5.
- **Security:** OK. There is no endpoint, and the caller passes the `workspaceId` it resolved itself (R2). The spec adds no log call, and the error message is constant, without an ID or a zone.
- **Contract:** N/A. There is no endpoint and no mirrored validation rule, so no shared vectors are needed.
- **Conventions:** OK. The spec uses ADR-005, 006, 011, 014 and 017 and invents no convention. The SQL backfill is the recorded exception D-03-32.
- **Size and quality:** OK. One module slice plus one workflow call, the exception the story already justifies. The spec has no copied rule text and no code beyond signatures and the backfill statement.
- **Risk:** OK. `high`: the migration moves existing data, the registration workflow changes, and a dependency is added.
