---
artifact_type: specification_review
story: US-05-13-api
layer: api
version: 3
status: APPROVED
updated_at: 2026-12-14T15:12:04Z
produced_by: spec-reviewer
inputs:
  - { path: docs/stories/epic-05/US-05-13-api/story.md, version: 1 }
  - { path: docs/stories/epic-05/US-05-13-api/context.md, version: 1 }
  - { path: docs/stories/epic-05/US-05-13-api/clarification.md, version: 1 }
  - { path: docs/stories/epic-05/US-05-13-api/spec.md, version: 3 }
verdict: PASS
---

# US-05-13-api — Spec review

## Verdict

PASS. Spec v3 makes the three changes the owner asked for at HUMAN_PLAN_APPROVAL, and nothing
next to them broke. F7 still waits for the owner, and F10 is a new note. Neither is blocking.

## Owner remarks (HUMAN_PLAN_APPROVAL, plan v1)

- **Remark 1: resolved.** AC-6, Design → Existing tests and Tests → AC-6 now name the same four
  edits. In the code, only `register-account.int-spec.ts:302` and
  `continue-with-google.int-spec.ts:975` cast a literal `as WorkspaceRepository`. Every other
  fake uses `as unknown as`, and the only class that `extends` the port is
  `PrismaWorkspaceRepository`. A scratch `tsc --strict` run with the same literal and a port
  that has `revisionOf` gives TS2352, so the spec's claim holds.
- **Remark 2: resolved.** Tests → AC-7 asserts only `deadlock_timeout` < the `lock_timeout` it
  sets. Any role can run `SHOW deadlock_timeout`.
- **Remark 3: resolved.** Tests → AC-5 finds the folder by the suffix `_add_workspaces_revision`
  and requires exactly one match. The name matches Persistence → Migration 1, and no existing
  migration ends with that suffix.
- **F7 (v2, non-blocking):** still open, by design (Open points 5).

## Findings

| #   | Severity     | Area     | Spec location               | Finding                                                                                                                                                                                                                                                                                          | Fix                                                                                  |
| --- | ------------ | -------- | --------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------ |
| F7  | non-blocking | Contract | Response DTO; Open points 5 | `revision` is a `bigint` sent as a decimal string, a second numeric representation next to ADR-012's `integer` `version`.                                                                                                                                                                        | Owner decides: (a) keep the string; (b) `integer DEFAULT 0` sent as a JSON `number`. |
| F10 | non-blocking | Context  | Persistence → Why; ctx R6   | The spec cites "D-04-12 item 3", which `context.md` does not quote. The source (epic-04 `decisions.md` l. 199–201) says: weeks ascending (ADR-014), then the Goal check, then the write. The quoted ADR-014 order already covers this, and the bump runs after it. The first review missed this. | Optional: quote D-04-12 item 3 if CONTEXT runs again.                                |

## Checked

- **Coverage:** OK. Story AC-1 → spec AC-1 and AC-7, AC-2 → AC-2, AC-3 → AC-3 and AC-4, AC-4 →
  AC-5 and AC-6. Every item of the clarification's Spec checklist is addressed.
- **Testability:** OK. Every AC has a file and a test level. The zero-row, rollback, move,
  refused-change and deadlock cases each have their own test. AC-5 and AC-7 no longer depend on
  a fixed timestamp or a server setting.
- **Context:** OK, apart from F10. These quotes match their sources, with nothing next to them
  that adds a rule: D-05-20 (`decisions.md` l. 334–346), ADR-011 Resolution (l. 40–44) and
  ADR-014 lock order (l. 86–87).
- **Faithfulness:** OK. The spec adds no product behavior. TRUNCATE, account deletion and the
  web poll are out of scope, each with a reason.
- **Boundaries:** OK. `workspaces` owns the column, port, adapter, use case and controller.
  `IdentityModule` imports only Config, Database, Email and Outbox, so the new edge makes no
  cycle. No Prisma type is in the DTO, and only schema `app` is touched.
- **Security:** OK. The endpoint uses `SessionGuard` and resolves the Workspace only through
  `CallerWorkspace.of`. It accepts no ID, sends `no-store` and logs nothing. The `401` codes
  follow pattern 08.
- **Contract:** OK, apart from F7. The endpoint takes no input, so it needs no vectors. OpenAPI
  and `src/generated` are regenerated (pattern 07).
- **Design (web) / Ops:** n/a.
- **Conventions:** OK. The spec invents no new convention. The items to promote are listed in
  Open points 2.
- **Size and quality:** OK. The story is one module and two migrations, plus four named edits to
  existing tests.
- **Risk:** `high` matches `story_rules.risk`: an existing table is altered and eight existing
  tables get triggers.
- **AC-3 claim re-verified:** a repeated Contribution create writes no row.
  `CreateContribution` calls `findByRequestId` (l. 38) before `gate.run` (l. 53).
