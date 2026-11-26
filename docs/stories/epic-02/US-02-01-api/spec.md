---
artifact_type: specification
story: US-02-01-api
layer: api
version: 2
status: APPROVED
updated_at: 2026-11-26T13:06:49Z
produced_by: spec-writer
inputs:
  - { path: docs/stories/epic-02/US-02-01-api/story.md, version: 3 }
  - { path: docs/stories/epic-02/US-02-01-api/context.md, version: 2 }
  - { path: docs/stories/epic-02/US-02-01-api/clarification.md, version: 2 }
feedback:
  - { at: 2026-11-26T13:03:04Z, from: SPEC_REVIEW, key: clarification_gap }
risk: high
---

# US-02-01-api — Create a Project

## Summary

A signed-in user creates an Active Project in their own Workspace (resolved from the session via a new `workspaces` contract method) with `POST /api/v1/projects`. Adds `app.projects`, `normalizeName` / `nameKey` and the vector sets `storedNameVectors` / `descriptionVectors`.

## Acceptance criteria

- **AC-1** Given a valid session, when the body has a valid `name`, `priority` `"P1"|"P2"|"P3"` and an optional `description`, then one row is created in the caller's Workspace, resolved from the principal, and the answer is `201` `{ id, name, description, priority, status: "active", version: 1, createdAt }`. _(PRJ-AC-001, PRJ-AC-007, PRJ-AC-036, PRJ-BR-001, ADR-011, ADR-012, D-02-06, D-02-10)_
- **AC-2** Given a `name` with surrounding or repeated inner whitespace (tab, line break, NBSP included) or a decomposed form, then it is stored per ADR-015 (NFC, each `\s` run → one space, trimmed) and the 2–100 UTF-16 bound is checked on that form. Outside it, or a missing or non-string `name` → `400 validation_failed` on `name`; a stored form still holding `\p{Cc}` → `400` `control_characters` on `name`. Nothing is created. _(PRJ-AC-002, PRJ-BR-008, BR-007 D29, ADR-015, D-02-08, UF-01 step 4, PRJ-AC-040)_
- **AC-3** A `description` is trimmed at the ends only (inner text, tabs, line breaks kept). `""`, whitespace-only, `null` or absent → stored and returned as `null`. Non-string → `400` `is_string`; over 1,000 UTF-16 units after trim → `400` `max_length`, both on `description`. Missing or unknown `priority` → `400` `is_in` on `priority`. Nothing is created. _(PRJ-AC-004, PRJ-AC-005, PRJ-BR-010, PRJ-BR-011, Glossary Priority, D-02-07, UF-01 step 4, PRJ-AC-040)_
- **AC-4** Given a Project in the caller's Workspace with the same `nameKey` (differs only by case, whitespace, Unicode composition or apostrophe `'` `’` `ʼ`), then the create gets `409 project_name_taken` with `fieldErrors.name: ["project_name_taken"]` and no row. Two concurrent creates of one Name → one `201`, one `409`. The same Name in another Workspace → `201`. _(PRJ-AC-003, PRJ-AC-038, PRJ-BR-009, NFR-003, ADR-015, ADR-012 Uniqueness, ADR-016 §2, UF-01 step 4)_
- **AC-5** No valid session → `401` `session_invalid` / `session_expired` (pattern §8); nothing is created. _(PRJ-AC-035, NFR-002)_
- **AC-6** A body with `workspaceId` or any other unknown property → `400` `whitelist_validation` on that property; nothing is created. _(ADR-011 Resolution, epic §8 client Workspace IDs, R2)_
- **AC-7** A trimmed `description` still holding a `\p{Cc}` character other than tab (U+0009), LF (U+000A) or CR (U+000D) — e.g. U+0000, U+007F, U+0085 — → `400 validation_failed` `control_characters` on `description`. Nothing is stripped or created; never a `500`. _(story AC-3, D-02-12, PRJ-AC-040)_

## Out of scope

- FR-012 / PRJ-AC-007 redirect to `/projects/[id]`, inline error, kept values → US-02-01-web (this story returns the `id`).
- Archived-name reservation (D10, PRJ-BR-009) → US-02-05-api; the index already covers every row.
- ADR-011 load-then-check helper and `403` → US-02-03-api (D-02-11); create loads nothing by ID (R7).
- NFR-003 stale writes → Edit story; create takes no `version` (R6). D30 target-state repeats → Archive/Restore; a repeated create is `409` (R5).
- Epic §3 lifecycle: only Active is written; nothing deletes. Goal data (D-02-01, R9). List and ordering (ADR-013, ADR-018).

## Design — api

### Endpoint

`POST /api/v1/projects`: `SessionGuard`, `@ApiBearerAuth()`, `201` `ProjectResponseDto`; tag `projects`, `operationId: createProject`; `400` / `401` / `409` use `ApiErrorBody` (`401` description as in `account.controller.ts`). No `Location` header. Regenerate `openapi.json` and `src/generated` (pattern §7, epic §12 DoD, ADR-008 OpenAPI). Fixed here per epic §13 item 3.

### Request DTO `CreateProjectRequestDto`

| Field | Type | Transform (before validation) | Rules → codes |
| --- | --- | --- | --- |
| `name` | string, required | `normalizeName` if a string, else unchanged | `IsString` `is_string`; `\p{Cc}` → `control_characters`; `MinUtf16Length(2)`, `MaxUtf16Length(100)` |
| `description` | string \| null, optional | string → `trim()`, then `""` → `null` | `IsOptional`; `IsString` `is_string`; `\p{Cc}` except `\t\n\r` → `control_characters`; `MaxUtf16Length(1000)` `max_length` |
| `priority` | `"P1"\|"P2"\|"P3"`, required | none | `IsIn(["P1","P2","P3"])` `is_in` |

Pipe options unchanged (§7). Swagger: `name` min 2 / max 100; `description` nullable, max 1000; `priority` enum.

### Response DTO `ProjectResponseDto` (D-02-10, reused by every Project endpoint)

`id` uuid · `name` stored form · `description` string|null · `priority` `"P1"|"P2"|"P3"` · `status` `"active"|"archived"` (`archived_at IS NULL` → active) · `version` integer · `createdAt` date-time (ADR-006). Not included: `name_key`, `workspaceId`, `updatedAt`.

### Errors (ADR-008)

| Status | Code | When |
| --- | --- | --- |
| 400 | `validation_failed` + `fieldErrors` | AC-2, AC-3, AC-6, AC-7 |
| 400 | `validation_failed`, no `fieldErrors` | body is not a JSON object |
| 401 | `session_invalid` / `session_expired` | AC-5, before any read or write |
| 409 | `project_name_taken`, `fieldErrors.name` | AC-4; `ProjectNameTakenError` mapped in `presentation/` |
| 500 | `internal_error` | user has no membership (R8, invariant breach) |

### Authorization

Any authenticated user; the create lands only in their own Workspace: `@CurrentPrincipal().userId` → `workspaces` contract (ADR-011). Nothing is loaded by ID, so no `403` / `404`.

### Domain rules and ownership

- `normalizeName(value: string): string`: NFC, `/\s+/g` → one space, trim. Pure, `src/common/` (ADR-015).
- `nameKey(stored: string): string`: `toLowerCase()`, then U+2019, U+02BC, U+2018, U+0060 → U+0027. `src/common/` (ADR-015); `goals` reuses it.
- `Priority` P1/P2/P3 ↔ 1/2/3: a `projects` domain type; the int mapping only in the Prisma adapter, as a pure exported function (D-02-06).
- Workspace of a user (`workspaces`, ADR-011, D-02-11): new contract `of(userId, tx): Promise<{ workspaceId }>` on a new `WorkspaceRepository` method reading `memberships`; exported from `contracts/index.ts` and `WorkspacesModule`. No row → throws → `500`.
- Create use case (`projects/application`): one `UnitOfWork.run` → resolve Workspace → `nameKey` → insert → read model. No pre-check (ADR-015). The DTO delivers the name normalized.
- No workflow: `projects` → `workspaces` is the module-map dependency. `ProjectsModule` imports `IdentityModule`, `WorkspacesModule`, `DatabaseModule`; registered in `AppModule`.

### Persistence: `app.projects` (new, `@@map` / `@map`, pattern §6)

- `id uuid` PK default `uuidv7()` (ADR-005).
- `workspace_id uuid NOT NULL` FK → `workspaces`, `ON DELETE RESTRICT`; back-relation schema-only (ADR-011, §6).
- `name`, `name_key`: `text NOT NULL` (ADR-015). `description text NULL` (D-02-07).
- `priority smallint NOT NULL CHECK (priority BETWEEN 1 AND 3)` (D-02-06).
- `version integer NOT NULL DEFAULT 1` (ADR-012). `archived_at timestamptz(3) NULL` (C1).
- `created_at`, `updated_at`: `timestamptz(3) NOT NULL DEFAULT now()` (C1, ADR-006).
- Unique index `(workspace_id, name_key)` with an explicit `map:` name, covering every row (D10); it serves Workspace-scoped reads, no other index.
- One new migration; the `CHECK` is hand-added to the generated SQL. New table, no backfill.
- P2002 on exactly that index → `ProjectNameTakenError`, detected like `isEmailNormalizedConflict` (copied, not imported); anything else rethrown.

### Side effects

None: no outbox event, email or new log call. Name and description are never logged (AGENTS.md §7, R12).

### Shared vectors (ADR-004, D-02-09)

New files `validation-vectors/stored-name.ts` (header: BR-007 D29, ADR-015, D-02-08) and `description.ts` (PRJ-BR-010, D-02-07, D-02-12), re-exported from `index.ts`. New set type: accept `{ value, note, stored: string | null }` (D-02-09 makes `stored` optional; these sets fill it on every accept entry), reject `{ value, note }`. The existing `VectorSet` and its sets are unchanged. Notation: JS string literals; `a×n` is `"a".repeat(n)`; `U+XXXX` is that code point.

`storedNameVectors`:

- accept: `"Al"`→`"Al"` and `"😀"`→`"😀"` (2 units); `"  Health  "`→`"Health"`; `"Health  Plan"`, `"Health\tPlan"`, `"Health\nPlan"`, `"Health"+U+00A0+"Plan"`→`"Health Plan"`; U+FEFF+`"Al"`→`"Al"`; `"Cafe"`+U+0301→`"Café"` (NFC); `"И"`+U+0306+`"ога"`→`"Йога"`; `"Здоров’я"`→same (apostrophe, case kept); `a×100`→same; `" "+a×100+" "`→`a×100`; `a×50+"  "+a×49`→100 units; `"e"`+U+0301+`a×99`→100 units (101 raw).
- reject: `""`, `"   "`, `"\t\n"` (empty); `"A"`, `" A\t"`, `"e"`+U+0301 (1 unit after normalization); `a×101`, `"😀"×50+"a"` (101 units); `"Al"`+U+0000, U+007F or U+0085 (Cc; NEL is not `\s`).

`descriptionVectors`:

- accept: `""`, `"   "`, `" \n "`→`null`; `" Notes "`→`"Notes"`; `"  a  b  "`→`"a  b"`; `"Line one\nLine two"`→same; `"a\tb"`, `"a\r\nb"`→same (allowed Cc); `"\t a \r\n"`→`"a"`; `"Cafe"`+U+0301→same (no NFC); `a×1000`→same; `" "+a×1000+"\n"`→`a×1000`.
- reject: `a×1001`, `"😀"×500+"a"` (1,001 units); `"a"`+U+0000+`"b"`, `"a"`+U+0001, `"a"`+U+007F, `"a"`+U+0085+`"b"` (Cc); U+0085 and `" "`+U+0085+`" "` (NEL survives `trim()`, so not `null`).

Key equality (case, apostrophes, `" health "`) is tested in the api only.

### Tests (pattern §3)

- Unit: `normalizeName`, `nameKey`; priority mapping; the DTO against both vector sets (each accept entry yields its `stored`) and the `priority` cases; the use case with fakes.
- Integration: adapter unique-violation mapping, priority mapping and `CHECK`; Workspace lookup; concurrent creates (AC-4).
- e2e: AC-1…AC-7 over HTTP (AC-7 with U+0000: `400`, not `500`), incl. a second Workspace; OpenAPI drift check.
- `cleanIdentity()` deletes the tracked Workspaces' `app.projects` rows before the Workspaces (FK `RESTRICT`).

## Open points

- The plan places the `\p{Cc}` validators: Name reuses `NoControlCharacters` from the identity contracts or moves it to `src/common/` (Goal names need it, D-02-08); Description needs a variant allowing `\t\n\r` (D-02-12).
- The plan names the `workspaces` contract class and method.
- At HUMAN_ACCEPTANCE, promote: `stored` into ADR-004 (D-02-09); ADR-015 in api-patterns §4, and ADR-011 there for the resolution part now or after the helper (US-02-03-api, D-02-11) — the human decides; `projects` "delivered" in the module map.

## Feedback addressed

| Finding | Change |
| --- | --- |
| F1 (blocking) | D-02-12 applied: AC-7; `description` rule `\p{Cc}` except `\t\n\r` after trim; Cc / NEL reject and `\t`, `\r\n` accept cases in `descriptionVectors`; Out of scope bullet removed; e2e U+0000 → `400` |
| F2 | AC-3 and the DTO table name `is_string` for a non-string `description` |
| F3 | `stored` optional per D-02-09, filled on every accept entry here; `VectorSet` unchanged |
| F4 | ADR-011 promotion timing left to HUMAN_ACCEPTANCE (Open points) |
