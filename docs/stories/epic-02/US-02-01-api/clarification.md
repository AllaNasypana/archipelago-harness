---
artifact_type: clarification
story: US-02-01-api
layer: api
version: 2
status: APPROVED
interview: done
updated_at: 2026-11-26T13:35:00Z
produced_by: story-clarifier
inputs:
  - { path: docs/stories/epic-02/US-02-01-api/story.md, version: 3 }
feedback:
  - { from: SPEC_REVIEW, key: clarification_gap, issue: "F1: Description control characters — U+0000 passes the DTO and fails the insert with 500; U+0085 not trimmed" }
---

# US-02-01-api — Clarification

## Questions

### Q1 [data] — Priority on the wire and in the database (blocking)

- **Status:** answered
- **Question:** Is Priority `"P1" | "P2" | "P3"` on the wire, or an integer 1–3? Is it stored as `smallint` 1–3 (with a `CHECK`) or as a PostgreSQL enum?
- **Why it matters:** Epic §2 defers the mapping to implementation contracts. It fixes the DTO, the OpenAPI enum, the validation code, the column type, the US-02-02-api priority sort and the Goal priority of EPIC-03.
- **Recommended:** String enum `"P1" | "P2" | "P3"` on the wire (`IsIn`, code `is_in`); stored as `smallint NOT NULL CHECK (priority BETWEEN 1 AND 3)`, mapped in the adapter ("integer persistence", epic §2). Ascending order = P1→P3.
- **Answer:** "String wire, smallint DB (Recommended)"
- **Decision:** D-02-06 — `"P1"|"P2"|"P3"` on the API, `smallint` 1–3 with `CHECK` in the DB, mapped in the adapter.

### Q2 [validation] — Description normalization (blocking)

- **Status:** answered
- **Answer:** "Trim ends, empty→NULL (Recommended)"
- **Decision:** D-02-07 — trim ends only; empty/whitespace-only/`null`/absent → `NULL`; ≤1,000 UTF-16 units on the trimmed text.
- **Question:** Is Description trimmed/normalized? Are `""`, whitespace-only and `null` the same as absent? Stored as `NULL` or `""`? Line breaks allowed? Is 1,000 counted on raw or trimmed text?
- **Why it matters:** PRJ-BR-010 says only "optional, maximum 1,000". The shared Description vectors (ADR-004) and the web form mirror the choice.
- **Recommended:** Trim the ends only (no NFC, no inner collapse; line breaks kept). Empty after trim → stored `NULL`; `null` and absent accepted. ≤1,000 UTF-16 units on the trimmed text. Response `description: string | null`.

### Q3 [validation] — Control characters in Name

- **Status:** answered
- **Answer:** "Reject (Recommended)"
- **Decision:** D-02-08 — `\p{Cc}` left after normalization → `400 validation_failed`, `control_characters` on `name`; in the shared reject vectors.
- **Question:** After ADR-015 normalization (`\s` → space), may a Name still contain other `\p{Cc}` characters (NUL, DEL, U+0085)?
- **Why it matters:** ADR-015 is silent; Full Name rejects `\p{Cc}` (`control_characters`). Such a name would be stored and shown.
- **Recommended:** Reject `\p{Cc}` on the stored Name with `control_characters`; add these cases to the shared reject vectors.

### Q4 [validation] — Shape of the stored-name vector set

- **Status:** answered
- **Answer:** "Add optional `stored` (Recommended)"
- **Decision:** D-02-09 — accept entries may carry `stored`; sets `storedNameVectors` and `descriptionVectors`.
- **Question:** May accept vectors of the stored-name set carry the expected stored form (beyond ADR-004's `{ value, note }`)?
- **Why it matters:** Without it, api and web can accept the same input but store different strings (e.g. decomposed vs NFC).
- **Recommended:** Optional `stored` field on accept entries of the stored-name set only. Sets named `storedNameVectors` (BR-007 D29 / ADR-015) and `descriptionVectors` (PRJ-BR-010).

### Q5 [data] — Archive-state column

- **Status:** answered
- **Answer:** "archived_at timestamptz (Recommended)"
- **Decision:** C1 — `archived_at timestamptz(3) NULL` (NULL = Active); `created_at` / `updated_at` `timestamptz(3) NOT NULL DEFAULT now()`.
- **Question:** Archive state as `archived_at timestamptz NULL` or a boolean?
- **Why it matters:** The column is created now so Edit/Archive add none.
- **Recommended:** `archived_at timestamptz(3) NULL` (ADR-006), plus `created_at` / `updated_at` defaulting to `now()`.

### Q6 [response] — Status and response body

- **Status:** answered
- **Answer:** "201 + Project (Recommended)"
- **Decision:** D-02-10 — `201` with the Project shape; same shape for every Project endpoint.
- **Question:** Success status and response fields?
- **Why it matters:** OpenAPI and the generated client used by US-02-01-web; FR-012 needs `id`.
- **Recommended:** `201` with `{ id, name, description: string | null, priority, status: 'active' | 'archived', version, createdAt }`; no `Location`, no `name_key`. 409 body `{ code: 'project_name_taken', fieldErrors: { name: ['project_name_taken'] } }`.

### Q7 [scope] — ADR-011 helper placement

- **Status:** answered
- **Answer:** "Defer to US-02-03-api (Recommended)"
- **Decision:** D-02-11 — only the `workspaces` contract method here; the helper comes with US-02-03-api.
- **Question:** ADR-011 says the first EPIC-02 api story adds the contract method and the load-then-check helper. Create loads nothing by ID — does the helper wait for US-02-03-api?
- **Why it matters:** A helper without a use case is speculative (AGENTS.md §5).
- **Recommended:** Yes; this story adds only the `workspaces` contract method.

### Q8 [validation] — Control characters in Description (blocking, from SPEC_REVIEW F1)

- **Status:** answered
- **Answer:** "Reject except \t \n \r (Recommended)"
- **Decision:** D-02-12 — `\p{Cc}` other than `\t`, `\n`, `\r` in the trimmed Description → `400 validation_failed`, `control_characters` on `description`; in `descriptionVectors`.
- **Question:** Which control characters may a Description contain: reject `\p{Cc}` except tab, line feed and carriage return; reject only NUL; or strip them?
- **Why it matters:** D-02-07 is silent. U+0000 passes the DTO and PostgreSQL rejects it in `text`, so the answer is a `500`. The shared `descriptionVectors` and the web form mirror the choice.
- **Recommended:** Reject `\p{Cc}` other than `\t`, `\n`, `\r` after trimming, with `400 validation_failed`, code `control_characters` on `description` (same code as Name, D-02-08). Add the cases to the `descriptionVectors` reject entries.

## Decisions

- D-02-06 (Q1): Priority is `"P1"|"P2"|"P3"` on the wire, `smallint` 1–3 (`CHECK`) in the DB; adapter maps; P1 = 1 sorts first.
- D-02-07 (Q2): Description trimmed at the ends only; empty → `NULL`; ≤1,000 on trimmed text; `description: string | null`.
- D-02-08 (Q3): `\p{Cc}` in the stored Name → `400 control_characters`; applies to every stored name (Goals too).
- D-02-09 (Q4): vector accept entries may carry optional `stored`; sets `storedNameVectors` (ADR-015) and `descriptionVectors` (PRJ-BR-010); promote to ADR-004 at acceptance.
- C1 (Q5): `app.projects.archived_at timestamptz(3) NULL` (NULL = Active), plus `created_at` / `updated_at` defaulting to `now()` (ADR-006).
- D-02-10 (Q6): `201` with `{ id, name, description, priority, status, version, createdAt }`; no `Location`, no `name_key`; reused by every Project endpoint.
- D-02-12 (Q8): Description `\p{Cc}` other than tab, LF, CR → `400 control_characters` on `description`; nothing stripped.
- D-02-11 (Q7): this story adds only the `workspaces` contract method; the load-then-check helper ships with US-02-03-api.

## Assumptions

- None. Repository answers R1–R12 in `context.md` stand (not vetoed).

## Out of scope

- Archived-name reservation test (US-02-05-api, D10).
- ADR-011 load-then-check helper and `403` (US-02-03-api, D-02-11).
- Goal data in the response (D-02-01).

## Needs an ADR

- None. D-02-09 extends the ADR-004 vector shape within its terms; promote the `stored` field into ADR-004 at HUMAN_ACCEPTANCE.

## Spec checklist

- Endpoint `POST /api/v1/projects`, `SessionGuard`, Workspace from `@CurrentPrincipal()` via the new `workspaces` contract method in the caller's transaction (ADR-011); no client Workspace ID (R2).
- Request DTO: `name` (normalize → `\p{Cc}` check → 2–100 UTF-16), `description` (trim → empty = `NULL` → `\p{Cc}` except `\t\n\r` rejected → ≤1,000), `priority` `IsIn(["P1","P2","P3"])`, required; explicit validator options; field codes.
- Response `201` Project shape (D-02-10); errors `400 validation_failed`, `401`, `409 project_name_taken` with `fieldErrors.name`; OpenAPI `ApiError` refs; regenerate `openapi.json` and client.
- `normalizeName` / `nameKey` in `src/common/` (ADR-015); unique-violation mapping on `(workspace_id, name_key)`, no pre-check; concurrent-create test.
- Prisma migration for `app.projects`: `id uuid uuidv7()`, `workspace_id` FK, `name`, `name_key`, unique `(workspace_id, name_key)`, `description NULL`, `priority smallint CHECK 1–3`, `version int DEFAULT 1`, `archived_at`, `created_at`, `updated_at` (ADR-005/006/012, C1, D-02-06).
- Test fixtures: delete projects before workspaces in `cleanIdentity()` (FK `RESTRICT`).
- Shared vectors `storedNameVectors` and `descriptionVectors` with `stored` (D-02-09), re-exported from `@archipelago/shared/validation-vectors`.
- Unit tests for the name/description rules and the priority mapping; integration/e2e for Workspace scoping, uniqueness across Workspaces, concurrency, 401.

## Story changes

Applied (story.md v2, then v3 for Q8):

- AC-1: Priority `"P1"|"P2"|"P3"`; `201` with the D-02-10 Project shape (D-02-06, D-02-10).
- AC-2: stored Name with `\p{Cc}` → `400 control_characters` on `name` (D-02-08).
- AC-3: Description trimmed, empty → `null`, 1,000 on trimmed text (D-02-07); `\p{Cc}` other than tab/LF/CR → `400 control_characters` on `description` (D-02-12).
- Notes: Priority decided (D-02-06); vector sets with `stored` (D-02-09); helper moves to US-02-03-api (D-02-11); columns per C1.
