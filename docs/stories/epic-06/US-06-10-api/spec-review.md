---
artifact_type: specification_review
story: US-06-10-api
layer: api
version: 2
status: APPROVED
updated_at: 2026-12-16T08:21:17Z
produced_by: spec-reviewer
inputs:
  - { path: docs/stories/epic-06/US-06-10-api/story.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-10-api/context.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-10-api/clarification.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-10-api/spec.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-07-api/spec.md, version: 3 }
verdict: PASS
---

# US-06-10-api — Specification review

## Verdict

PASS. Spec v2 fixes both blocking findings of v1 and the non-blocking F3. The fixes break nothing
next to them, and no new blocking issue was found.

## Previous findings

| # | Was | Status | Evidence in spec v2 |
| --- | --- | --- | --- |
| F1 | blocking | resolved | AC-2 now names the fields a later save never changes in an older item (`number`, `confirmedAt`, `original`, the `goalId` → `plannedAttention` set, the three totals). It also names what may change (`current`, the Goal order, the live fields). The int test `list-weekly-plan-versions` asserts exactly that set across v2 → v3, and v3 drops a Goal and changes the order. The e2e test covers "a Goal removed in v2 is last in v1". This matches `positionsAfter` (`plan-change.ts`, its spec cases) and D-06-11. |
| F2 | blocking | resolved | The one-statement read is now a design rule in Persistence → `findVersions`, with a REVIEW check that one `$queryRaw` also yields `p.version` (A1). AC-5 keeps only the observable live Goal state. The repository int test no longer cites AC-5. |
| F3 | non-blocking | resolved | WF-AC-35 appears only as "WF-AC-35 read side" for "no priority" in AC-2's body. It is gone from the trace. Out of scope still gives the full proof to US-06-12-api (C2). |

## Findings

| # | Severity | Area | Spec location | Finding | Fix |
| --- | --- | --- | --- | --- | --- |
| — | — | — | — | No new findings. | — |

## Checked

- Coverage: OK. Story AC-1 to AC-3, Q1 to Q5, C1, C2, A1 (now in Design → Persistence), A2 and all seven Spec-checklist items are in the spec.
- Testability: OK. AC-2's invariant set and the order it may change are each asserted (int, e2e). AC-5 is observable. The error and edge cases (no plan, another Workspace, past and future Monday, `400`, `401`, single version, order-only save, dropped Goal) each have a test.
- Context: OK. D-06-11 was re-verified against `decisions.md` l.161–169: the quote is exact, and its hand-off ("how History shows it is settled by US-06-10-api") is met by AC-2 together with context R2. The v1 verification of BR-020 D40/D41, epic §4.3, WF-AC-13/14/18/19/35, README History, ADR-011 and ADR-013 still holds, because that text is unchanged.
- Faithfulness: OK. Nothing added beyond D-06-11, D-06-16, D-06-20, A1 and A2. The dropped-Goal order follows `positionsAfter` (US-06-07-api C3).
- Boundaries: OK, unchanged from v1. Only `focus` code changes. It uses the `goals`, `weeks` and `workspaces` contracts, returns no Prisma type and writes nothing.
- Security: OK. `SessionGuard`, the Workspace comes from the principal (ADR-011, pattern 08), and the response is `no-store`. Another Workspace gets an empty result. No logging is added.
- Contract: OK. No rule is mirrored by a web form, so no vectors are needed (ADR-004). OpenAPI and the client are regenerated and checked by `openapi.e2e-spec.ts`.
- Conventions: OK. D-06-20 envelope, pattern §10, ADR-006, ADR-012 Read, ADR-020.
- Size and quality: OK. One endpoint, no migration, no speculative options.
- Risk: OK. `normal` matches D-06-01 item 3.
