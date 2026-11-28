---
artifact_type: specification_review
story: US-02-05-api
layer: api
version: 1
status: APPROVED
updated_at: 2026-11-27T19:43:34Z
produced_by: spec-reviewer
inputs:
  - { path: docs/stories/epic-02/US-02-05-api/story.md, version: 2 }
  - { path: docs/stories/epic-02/US-02-05-api/context.md, version: 1 }
  - { path: docs/stories/epic-02/US-02-05-api/clarification.md, version: 1 }
  - { path: docs/stories/epic-02/US-02-05-api/spec.md, version: 1 }
verdict: PASS
---

# US-02-05-api — Specification review

## Verdict

PASS. The spec covers every story AC, all three clarification decisions (C1–C3) and every
Spec-checklist item. Each AC can be tested. The design follows ADR-011/012/016 and the existing
`UpdateProject` pattern. There are no blocking findings.

## Findings

| #   | Severity     | Area             | Spec location              | Finding                                                                                                                                                                                                                                                 | Fix                                                                                                                                  |
| --- | ------------ | ---------------- | -------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| F1  | non-blocking | Size and quality | Design → Endpoints table   | The Auth column says `SessionGuard (JSON)` for archive and `SessionGuard` for restore. The routes are protected the same way, and "(JSON)" means nothing here.                                                                                          | Use the same `SessionGuard` cell in both rows.                                                                                       |
| F2  | non-blocking | Faithfulness     | AC-1, AC-2 traces          | AC-1 cites PRJ-AC-025/028/034 and AC-2 cites PRJ-AC-032. Their proofs about Goals, Contributions and history are deferred (D-02-02, D-02-04, Out of scope). This story proves only that no other row changes. The trace could be read as full delivery. | Optional: mark those IDs "own-record part only (D-02-02/04)". The plan's AC → test matrix must not claim the deferred parts.         |
| F3  | non-blocking | Testability      | AC-1 / AC-2 "no other row" | The spec does not name which rows "no row other than this Project's changes" covers. Today only `app.projects` holds Workspace data next to identity/workspaces rows.                                                                                   | The plan names the snapshot: other Projects of the same and of another Workspace (`projectRowsOf`), plus the target row on a repeat. |
| F4  | non-blocking | Contract         | Open points → test support | `compileProjectsTestModule` wires use cases by hand, so it takes no `clock` option yet. `e2e-app.ts` already accepts `clock` (`overrideProvider(Clock)`), so e2e needs no change.                                                                       | The plan adds an optional `clock: FakeClock` parameter to `compileProjectsTestModule`. It does not add a module override.            |

## Checked

- **Coverage:** OK. Story AC-1…AC-5 map to spec AC-1…AC-5. C1 is in Endpoints/Request DTO, C2 in AC-1/Domain rules/Persistence and C3 in AC-3/Domain rules. Every checklist item is present, including malformed ID `400` and PATCH after Restore (R7).
- **Testability:** OK, with F3. Error cases are their own AC (AC-5), the repeat is AC-3, and the C3 race is part of AC-3 at unit level.
- **Context:** OK. Every quote under Sources is met or is named Out of scope: FR-015 UI parts → US-02-05-web, PRJ-BR-014/017/019 and epic §13.7 → later epics, and PRJ-BR-015 is already delivered. I checked these against their sources: ADR-016 §4 (`ADR-016-idempotent-mutations.md` §4), ADR-012 state transitions, BRD BR-009 and epic PRJ-BR-009 / PRJ-AC-022 / PRJ-AC-030 / PRJ-AC-033. Each quote matches its source. The rules next to them that the packet leaves out (PRJ-BR-016, PRJ-AC-023/024/029/037) are UI-only or already delivered by US-02-04-api / D-02-02. No context gap.
- **Faithfulness:** OK, with F2. Nothing is added beyond the story, C1–C3 and the quoted ADRs. Treating a repeat as `200` follows NFR-003 D30 and is consistent with PRJ-AC-022/030 (context R2). No `409` follows from R1 and ADR-016 §4 (two states).
- **Boundaries:** OK. All changes stay in `projects`. The only cross-module use is `workspaces/contracts`. DTOs carry no Prisma types. No outbox, no other module, `app` schema only, no migration (R12).
- **Security:** OK. `SessionGuard` covers both routes, and authorization runs in the UoW in the order 401 → 400 → 404/403. The helper writes the one `warn` with `userId`, `resourceType` and `resourceId` (D-02-16). There is no personal data in logs.
- **Contract:** OK. Two new operations (`archiveProject`, `restoreProject`), `200 ProjectResponseDto`, documented `400/401/403/404`, client regenerated, and the drift test is named. There is no request field, so no shared vectors (correct).
- **Design (web):** n/a (api).
- **Ops (ops):** n/a (api).
- **Conventions:** OK. `Clock` follows ADR-006, conditional writes follow ADR-012/016 and patterns §1, and errors follow ADR-008. Nothing is invented.
- **Size and quality:** OK, with F1. The story is small: two routes, two use cases and two port methods. The spec copies no rule text and contains no code beyond port/Prisma fragments.
- **Risk:** OK. `normal` in the spec, story and invocation.
