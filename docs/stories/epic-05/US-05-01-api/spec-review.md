---
artifact_type: specification_review
story: US-05-01-api
layer: api
version: 2
status: APPROVED
updated_at: 2026-12-12T11:23:48Z
produced_by: spec-reviewer
inputs:
  - { path: docs/stories/epic-05/US-05-01-api/story.md, version: 2 }
  - { path: docs/stories/epic-05/US-05-01-api/context.md, version: 2 }
  - { path: docs/stories/epic-05/US-05-01-api/clarification.md, version: 1 }
  - { path: docs/stories/epic-05/US-05-01-api/spec.md, version: 2 }
verdict: PASS
---

# US-05-01-api — Specification review

## Verdict

PASS. Spec v2 fixes both blocking findings of v1. Its vectors match `todayOf with two entries`
and D-03-33, and no new blocking issue was found.

## Previous findings

| # | Status | Note |
| --- | --- | --- |
| F1 | resolved | AC-4 limits the guarantee to instants before the new entry's own Monday 00:00. It lists the east pair and the west gap and boundary vectors. I checked each against Temporal offsets (Kyiv UTC+2 and New York UTC-5 in November 2026) and against the `week.spec.ts` east/west `todayOf` cases. |
| F2 | resolved | AC-5 names the inverted `lock_timeout` check. It follows the pattern of `prisma-week-repository.int-spec.ts:106`, and the existing `week-status.spec.ts` fake still has a `lockShared` that rejects. |
| F3 | resolved | The query count stays at unit level, and the spec gives the reason under Tests. |
| F4 | resolved | Noted for EPIC-09 under Open points. |
| F5 | resolved | Each spec AC cites its story AC. |

## Findings

| # | Severity | Area | Spec location | Finding | Fix |
| --- | --- | --- | --- | --- | --- |
| F6 | non-blocking | Testability | AC-5 last clause; Tests, integration row | No test row names the clause "setting `finalized_at` changes no answer of `weeksOfInstants`". The int row only implies it: `weeksOfInstants` returns the expected Monday while a finalized row exists. This holds by construction, because `weeksOfInstants` reads only `listOf`. | Planning: make the int test assert the same `WeekRef` before and after `finalizeWeek`, or assert the expected vector with the finalized row present. |
| F7 | non-blocking | Testability | Domain rule, Equivalence | "`weekOfInstant(h, now).weekStart` equals `mondayOf(todayOf(h, now))` for every instant" can only be tested on a finite set. | Planning: run the equivalence over the `WEEK_VECTORS` and the AC-4 east/west instants. A property test is not needed. |

## Checked

- **Coverage:** OK. Story AC-1 maps to spec AC-1 and AC-2, AC-2 to AC-3, AC-3 to AC-4 and AC-4 to AC-5. D-05-07 and C1 are in the spec, and so is every Spec-checklist item, including the query count at unit level (F3).
- **Testability:** F6, F7. Errors, the empty list, duplicates, input order, the ±1 ms boundaries and the gap each have a stated case. The "clock not read" check follows the existing `week-calendar.spec.ts:355` pattern.
- **Context:** OK. Every Sources quote is met or named Out of scope (ADR-020 formatting, ADR-006 Clock). I opened BR-017 and BR-018 (BRD), D-05-07 (epic-05 decisions), D-03-33 (epic-03 decisions) and PRG-AC-29, PRG-AC-30 and §2.3 rule 6 (epic). The quotes match their sources, and nothing next to them binds the story beyond the packet.
- **Faithfulness:** OK. The owner rule (D-03-33), the zone returned in the gap (D-05-07) and the throw with no fallback (C1, not D-04-17) are faithful. The story's "never moves an earlier instant" is narrowed to D-03-33's start, as the decision requires.
- **Boundaries:** OK. Only `weeks` changes. `Temporal` stays in `domain/week.ts`, the contract carries `Date` in and `WeekRef` out (ADR-017, ADR-006), and there is no Prisma type, schema change or side effect. The claims about the code hold: `WeekRef` and `WeekStatus` are exported, `todayOf` holds the owner search to extract, and `finalizedOf` takes no lock and creates no row.
- **Security:** OK. `workspaceId` comes from the caller (ADR-011). There is no endpoint, and the error message is constant with no zone named.
- **Contract:** OK. No rule is mirrored, so no Shared vectors are needed.
- **Conventions:** OK. No new project-wide convention.
- **Size and quality:** OK. It is one contract method, one domain function and a small refactor. `finalizedOf` is reused instead of adding a second read.
- **Risk:** OK. `normal` matches the story.
