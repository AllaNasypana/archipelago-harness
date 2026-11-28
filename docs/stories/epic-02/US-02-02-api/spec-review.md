---
artifact_type: specification_review
story: US-02-02-api
layer: api
version: 2
status: APPROVED
updated_at: 2026-11-26T19:12:59Z
produced_by: spec-reviewer
inputs:
  - { path: docs/stories/epic-02/US-02-02-api/story.md, version: 2 }
  - { path: docs/stories/epic-02/US-02-02-api/context.md, version: 1 }
  - { path: docs/stories/epic-02/US-02-02-api/clarification.md, version: 1 }
  - { path: docs/stories/epic-02/US-02-02-api/spec.md, version: 2 }
verdict: PASS
---

# US-02-02-api — Spec review

## Verdict

PASS — spec v2 resolves the only blocking finding of v1 and covers every story AC, every clarification decision and the Spec checklist; two non-blocking findings remain for PLANNING.

## Previous findings (v1)

| #   | Severity     | Status   | Where fixed                                                                                                      |
| --- | ------------ | -------- | ---------------------------------------------------------------------------------------------------------------- |
| F1  | blocking     | resolved | Persistence last bullet (deterministic collation reason); Test plan AC-3 (explicit `id`s in reverse order); AC-3 |
| F2  | non-blocking | resolved | Open points (ADR-018 "Equality is not ordering" wording for the owner)                                           |
| F3  | non-blocking | resolved | AC-6 and Errors: code list per `limit` vector, `whitelist_validation` (but see F6)                               |
| F4  | non-blocking | resolved | Response DTO keeps the OpenAPI shape; the factory is left to the plan                                            |

## Findings

| #   | Severity     | Area        | Spec location                                     | Finding                                                                                                                                                                                                                                                                                                                                                                                         | Fix                                                                                                                                                          |
| --- | ------------ | ----------- | ------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| F5  | non-blocking | Testability | Persistence last bullet; Open points "ties by id" | The third keyset branch (`priority = $p AND name = $n AND id > $i`) and the `id` key of AC-3 are left to "reading the SQL". The reason holds for real data (byte-identical names share a `name_key`), but the spec already inserts fixtures with explicit `nameKey`s, so two byte-identical names with distinct `nameKey`s and `limit` 1 would exercise that branch and the `id` order cheaply. | The plan may add that integration case (one page boundary inside an equal `(priority, name)` pair); otherwise keep the stated reason. Not required for PASS. |
| F6  | non-blocking | Testability | AC-6; Test plan AC-6 "exact code lists"           | `["is_int","min","max"]` fixes an order that `class-validator` does not promise (constraint key order follows decorator metadata); existing DTO tests assert codes with `toContain` (`register.request.dto.spec.ts`).                                                                                                                                                                           | Tests compare the code list as a set (same members, any order), or the plan pins the observed order once.                                                    |

## Checked

- Coverage — OK: story AC-1…AC-5 → spec AC-1…AC-7 (story AC-5's `400`/`401` split into AC-6/AC-7); Q1/D-02-15, C1, C2, C3 and every Spec-checklist item present; the "ties by id" deviation is stated with its reason (F5).
- Testability — F5, F6; every error and edge case (`status` `""`/`Active`/repeated, `limit` vectors, cursor vectors, unknown key, other Workspace, full last page, cursor under another filter) has its own AC and test row.
- Context — OK: every Sources quote met or Out of scope (FR-013 Goals Count and PRJ-AC-009 → D-02-01 / web; ADR-018 Index → Out of scope). Verified against source: ADR-013 Decision (Request, Response, Order, Cursor, Unpaged lists), ADR-018 Decision (Where, Query, Index, Equality), D-02-15, EPIC-02 PRJ-BR-003/004, PRJ-AC-010/011 — quotes match. The adjacent "Web" bullets of ADR-013 and ADR-018 bind the web story only; D-02-15 is recorded at CLARIFICATION, after the packet, and the spec follows it.
- Faithfulness — OK: nothing added beyond story, rule IDs and decisions; the cursor's `\p{Cc}` check matches stored names (D-02-12 Name rule: `NoControlCharacters` after `normalizeName`), so no legitimate cursor is refused.
- Boundaries — OK: `projects` only; `CallerWorkspace` and `SessionGuard` via `contracts/`; `$queryRaw` with bound parameters in `infrastructure/`; `common/cursor.ts` technical only (ADR-013 Consequences, R11); `ProjectView` → `ProjectResponseDto`, no Prisma types; `app` schema; no migration (ADR-018 Query).
- Security — OK: `SessionGuard` → `401`; Workspace only from the principal (ADR-011); `workspace_id` always filtered, no `403`; full cursor shape check before PostgreSQL (C1); nothing logged (R16).
- Contract — OK: no rule mirrored by the web, no Shared vectors (R14); `ProjectPageResponseDto` with `nextCursor` `nullable: true` fits the OpenAPI 3.0.0 document; regeneration and drift test planned.
- Design (web), Ops — n/a.
- Conventions — OK: ADR-005/008/011/012/013/018 applied; `invalid_cursor` and the query DTO follow pattern §7 (`invalidCursor` → snake case); nothing new.
- Size and quality — OK: one endpoint, one use case, one repository method; no code beyond signatures.
- Risk — OK: `normal` in story and spec.
