---
artifact_type: specification_review
story: US-04-01-api
layer: api
version: 2
status: APPROVED
updated_at: 2026-12-08T10:45:47Z
produced_by: spec-reviewer
inputs:
  - { path: docs/stories/epic-04/US-04-01-api/story.md, version: 2 }
  - { path: docs/stories/epic-04/US-04-01-api/context.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-01-api/clarification.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-01-api/spec.md, version: 2 }
verdict: PASS
---

# US-04-01-api — Spec review

## Verdict

PASS — spec v2 covers both race orders that ADR-014 requires ("neither side can slip") and resolves every finding of v1; one small non-blocking finding remains.

## Previous findings (v1)

| #   | Status   | Where resolved                                                                                                                                                                                    |
| --- | -------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| F1  | resolved | New AC-5 (the finalizer goes first: the call stays pending, then throws after commit), its int test (`pg_locks.granted = false` while the call is unsettled), and the lock note under Application |
| F2  | resolved | Open point on merging the services dropped; the two-service design stands                                                                                                                         |
| F3  | resolved | Tests → Unit says the zone vectors prove offset/DST independence (R1); ADR-017 → Tests met by `week.spec.ts`                                                                                      |
| F4  | resolved | Errors table: `RangeError` → `500` through the global filter if unhandled                                                                                                                         |
| F5  | resolved | Persistence lists the `Workspace` back-relation `weeks WeekRecord[]`                                                                                                                              |
| F6  | resolved | Contract table names `assertOpen`; AC-4 reads "an `assertOpen`"                                                                                                                                   |

## Findings

| #   | Severity     | Area             | Spec location | Finding                                                                                              | Fix                                                                                                              |
| --- | ------------ | ---------------- | ------------- | ---------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------- |
| F7  | non-blocking | Size and quality | Domain table  | `timeZoneOfWeek` is the only domain item with no file, while the others name `week.ts` / `errors.ts` | The planner places it in `domain/week.ts`, next to `todayOf`. That keeps one folder level per layer (pattern 06) |

## Checked

- **Coverage:** OK. Story AC-1 to AC-5 → spec AC-1, AC-2, AC-3, AC-4 + AC-5, AC-6. D-04-17, C1, C2 and C3 appear in AC-1, AC-7, the Contract, the Errors table and the Application section. Every Spec-checklist item is present: contract, domain, errors, model and migration with the Monday CHECK, lock order, `cleanIdentity`, unit and int tests, and promotions.
- **Testability:** OK. Each AC can be observed on its own. The error and invariant paths have their own AC (AC-3, AC-7). Both race orders are covered: AC-4 (mutation first) and AC-5 (finalizer first, pending proven through `pg_locks`).
- **Context:** OK. Every quote under Sources is met or named Out of scope. BR-013 and D-04-14 → US-04-02, US-04-04 and EPIC-09. FR-046 deletion → its own story. "Mark finalized" → EPIC-08. ADR-011 Tests → AC-6 (R8). ADR-014 Web has no part in this story. Sources opened: ADR-014 (Status Accepted; Timezone per week; Finalized state and the lock), BRD BR-018 with D22 and the D22 decision, and decisions.md D-04-17. Each quote matches its source. No rule next to them binds the story beyond the packet.
- **Faithfulness:** OK. The week-based timezone rule follows ADR-014 and the earlier-week rule follows D-04-17. Neither conflicts with the instant rule of D-03-33, and `todayOf` is unchanged. Nothing is invented. The lowest-finalized-week payload follows C2.
- **Boundaries:** OK. Exports go only through `contracts/`, and the plain domain error is re-exported there. Both calls take the caller's `tx` (pattern 01), and `workspaceId` comes from the caller. `weeks` imports no module. `temporal-polyfill` stays in `week.ts`. The `date` column is raw SQL only (pattern 06). The FK to `app.workspaces` is `RESTRICT`, and only the `app` schema is touched. The code checked matches the Existing code table (`weeks.module.ts`, `week-calendar.ts`, `contracts/index.ts`, `cleanIdentity`).
- **Security:** OK. There is no endpoint. `workspace_id` is in every query and in the unique key (AC-6), and nothing is logged.
- **Contract:** OK. There is no DTO, so no shared vectors are needed. `WeekRef` crosses the boundary as strings only (ADR-017).
- **Conventions:** OK. The spec applies ADR-005, 006, 008, 011, 014 and 017 and pattern 01 (READ COMMITTED, no retry). The lock-order rule comes from ADR-014 and is promoted at acceptance. No new convention.
- **Size and quality:** F7. Still one small single-module story. The SQL in the Infrastructure row is the statement pair that C3 settled, so it is not speculative code.
- **Risk:** OK. `normal` in both the story and the spec: a new table owned by the module, with no change to auth or the security boundary.
