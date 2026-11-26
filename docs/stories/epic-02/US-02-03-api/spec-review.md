---
artifact_type: specification_review
story: US-02-03-api
layer: api
version: 1
status: APPROVED
updated_at: 2026-11-26T19:58:37Z
produced_by: spec-reviewer
inputs:
  - { path: docs/stories/epic-02/US-02-03-api/story.md, version: 2 }
  - { path: docs/stories/epic-02/US-02-03-api/context.md, version: 1 }
  - { path: docs/stories/epic-02/US-02-03-api/clarification.md, version: 1 }
  - { path: docs/stories/epic-02/US-02-03-api/spec.md, version: 1 }
verdict: PASS
---

# US-02-03-api — Spec review

## Verdict

PASS. The spec covers every story AC and every clarification decision. It follows ADR-011,
D-02-16 and the api boundaries, and has no blocking gaps.

## Findings

| #   | Severity     | Area        | Spec location             | Finding                                                                                                                                                                                                                                                                                    | Fix                                                                                                                                                                                              |
| --- | ------------ | ----------- | ------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| F1  | non-blocking | Testability | AC-5                      | AC-5 says "`session_invalid`, or `session_expired` past a lifetime limit" but does not say which of the two this story's e2e must exercise. The expired path is existing `SessionGuard` behaviour (pattern 08).                                                                            | Plan: assert no or invalid session → `401 session_invalid` for a valid and a non-UUID ID. Rely on the existing guard tests for `session_expired`, or name an expired-session e2e row explicitly. |
| F2  | non-blocking | Testability | AC-1, Persistence int row | The uppercase-ID claim depends on Prisma 7 + `@prisma/adapter-pg` passing an uppercase string to a `@db.Uuid` column unchanged. The spec reasons from PostgreSQL alone.                                                                                                                    | Keep the int row "uppercase ID" (already listed). If Prisma rejects it, go back to CLARIFICATION (C1 decided that uppercase is accepted). Do not lowercase the value silently in the DTO.        |
| F3  | non-blocking | Boundaries  | Shared helper → Logger    | A plain function in `workspaces/application/` logs through a module-level `new Logger('WorkspaceResourceAccess')`. The cited precedent (`user-registered.handler.ts`) is a class field. Nest's `Logger` instance delegates to the app logger at call time, so `JsonLogger` output is kept. | No change needed. The plan should keep the logger at module scope, not create one per call, so the unit-test spy on `Logger.prototype.warn` stays valid.                                         |

## Checked

- **Coverage:** OK. Story AC-1…AC-5 → spec AC-1…AC-6 (story AC-4 is split into AC-4 and AC-5).
  Q1–Q4 / D-02-16 / C1 / C2 and every Spec-checklist item are present: endpoint, DTO, use case,
  helper with unit cases, mapping, log assertions, no Delete, OpenAPI, promotion.
- **Testability:** OK; F1, F2. Each error path has its own AC: 404 (AC-2), 403 (AC-3), 400
  (AC-4), 401 (AC-5), no Delete (AC-6). The bodies are asserted exactly.
- **Context:** OK. Every Sources quote is met or listed Out of scope. Opened and verified:
  ADR-011 Decision and Consequences (single resource, Logging, Tests, helper), D-02-16 in
  `decisions.md`, and EPIC-02 PRJ-AC-013/014/035/036/039. The quotes match. Nothing next to them
  binds the story beyond the packet: PRJ-AC-037/038 are write rules for US-02-04/05-api, and
  ADR-011 "Ownership column" is already met by the US-02-01-api schema. D-02-16 postdates
  `context.md` v1 and is recorded in the clarification; this is not a gap.
- **Faithfulness:** OK. Nothing is added beyond the story, the rule IDs or the decisions. The 404
  → 403 order, the codes and the warn fields match ADR-011 and D-02-16.
- **Boundaries:** OK; F3. The helper is in `workspaces/application/` and re-exported from
  `workspaces/contracts/`, as `CallerWorkspace` is. `projects/presentation` maps the errors with
  `ApiErrorException`. The filter is unchanged. The port returns the owner `workspaceId` beside
  `ProjectView`, not inside it. There are no Prisma types in DTOs, no `common/` business logic and
  no new module dependency (`projects` → `workspaces` already exists per the module map).
- **Security:** OK. `SessionGuard` runs before the pipe. The Workspace comes only from
  `CallerWorkspace.of`. A 403 body is `{ code }` only. The capture test asserts that neither
  Workspace ID, the name or the description appears (ADR-007). 404 is not logged.
- **Contract:** OK. No web form mirrors a path ID, so no ADR-004 vector set is needed.
  `getProject` and its error responses with `ApiErrorBody` are listed. The openapi drift check is
  extended.
- **Conventions:** OK. No new convention is introduced. The `resourceType`/`resourceId` allowlist
  fields are added per ADR-007 and promoted at acceptance (R12).
- **Size and quality:** OK. One endpoint, one use case, one helper, one repository method. There
  is no speculative layer and no copied rule text.
- **Risk:** OK. `risk: high` in the spec matches the story.
