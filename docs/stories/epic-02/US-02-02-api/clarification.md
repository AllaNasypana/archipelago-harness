---
artifact_type: clarification
story: US-02-02-api
layer: api
version: 1
status: APPROVED
interview: done
updated_at: 2026-11-26T19:08:00Z
produced_by: story-clarifier
inputs:
  - { path: docs/stories/epic-02/US-02-02-api/story.md, version: 2 }
---

# US-02-02-api — Clarification

## Questions

### Q1 [validation] — Filter parameter name, values and unknown value

- **Status:** answered
- **Question:** What are the filter parameter's name and values, and what does an unknown value do? Epic §8 and §13.3 leave the names open; ADR-013 hands filters to the epic.
- **Why it matters:** The OpenAPI contract, the generated client and the BFF call of US-02-02-web. The item already has `status: "active"|"archived"` (D-02-10); the Goals list (FR-017) will use `view` for archived and `status` for Active/Completed, so `status` here could collide with the Goals naming later.
- **Recommended:** `status=active|archived|all`, absent = `active` (PRJ-BR-004, D14), matching the item's `status` values; an unknown value is `400 validation_failed` with `fieldErrors.status: ["is_in"]` (D-02-06 code). The web keeps its own "unknown → Active" rule for the URL (US-02-02-web AC-2). Alternative: `view=active|archived|all`, aligned with FR-017.
- **Answer:** "status, 400 (Recommended)"
- **Decision:** `status=active|archived|all`, absent = `active`; unknown value → `400 validation_failed`, `fieldErrors.status: ["is_in"]` (D-02-15).

### Q2 [errors] — Undecodable cursor

- **Status:** answered
- **Question:** What counts as an "undecodable" cursor, and which code goes in `fieldErrors.cursor`?
- **Why it matters:** A cursor that decodes and parses but holds a non-UUID `id`, a priority outside 1–3, a non-string name or a NUL character reaches PostgreSQL as a cast or text error → `500 internal_error` (the D-02-12 precedent). AC-5's `400` vs a `500`; the codec's tests.
- **Recommended:** The codec validates the decoded tuple's whole shape (exactly `[priority 1|2|3, name string without \p{Cc}, id UUID]`); anything else — bad base64url, bad JSON, wrong shape — and an empty `cursor=` is `400 validation_failed` with `fieldErrors.cursor: ["invalid_cursor"]`.
- **Answer:** "Повна перевірка (Recommended)"
- **Decision:** The codec accepts only base64url JSON of exactly `[priority 1|2|3, name string without \p{Cc}, id UUID]`; anything else, incl. an empty `cursor=`, is `400 validation_failed`, `fieldErrors.cursor: ["invalid_cursor"]`; no malformed value reaches PostgreSQL.

### Q3 [data] — Cursor reused under another filter

- **Status:** answered
- **Question:** A cursor issued under one filter sent with another: reject or continue? ADR-013 says a cursor is "valid only with the same filters and sort" but defines no check.
- **Why it matters:** Whether the cursor must encode the filter.
- **Recommended:** The cursor holds only the sort tuple; with another filter it returns that filter's rows after the tuple. No leak is possible (the query is Workspace-filtered), and the web restarts from the first page on a filter change (ADR-013 Web).
- **Answer:** "Продовжувати (Recommended)"
- **Decision:** The cursor holds only the sort tuple; sent with another filter it returns that filter's rows after the tuple; no filter check.

### Q4 [validation] — Out-of-range limit

- **Status:** answered
- **Question:** `limit` outside 1–100 or not an integer (`0`, `101`, `2.5`, `abc`): reject or clamp?
- **Why it matters:** The query DTO and its tests.
- **Recommended:** Reject: `400 validation_failed` with `fieldErrors.limit` (`is_int`, `min`, `max`), as every other bound; no silent clamp.
- **Answer:** "Відхиляти (Recommended)"
- **Decision:** `limit` must be an integer 1–100 (default 100); anything else is `400 validation_failed`, `fieldErrors.limit` (`is_int`, `min`, `max`); no clamp.

## Decisions

- D-02-15 (Q1): filter `status=active|archived|all`, absent = active, unknown → 400 `is_in` — recorded in the epic's decisions.md.
- C1 (Q2): full cursor shape check → `400 invalid_cursor`.
- C2 (Q3): the cursor carries no filter; no cross-filter check.
- C3 (Q4): out-of-range or non-integer `limit` → `400`, no clamp.

## Assumptions

## Out of scope

- Goals Count and any Goal data on items (D-02-01: EPIC-03).
- `totalCount` (ADR-013; the epic shows no count).
- The web filter UI and its "unknown filter → Active" URL rule (US-02-02-web).

## Needs an ADR

- None.

## Spec checklist

- Endpoint `GET /api/v1/projects`, same controller as Create; `SessionGuard` → `401` `session_expired` / `session_invalid` (R15).
- Query DTO: `status` `active|archived|all` (default `active`, unknown → `is_in`, D-02-15); `limit` 1–100 default 100 with explicit transform (`is_int`, `min`, `max`, R13, C3); `cursor` string; unknown query keys → `400` (`forbidNonWhitelisted`).
- Response: ADR-013 `Page<ProjectResponseDto>` = `{ items, nextCursor }` in OpenAPI; item = D-02-10 shape incl. `status` and `version`; no `totalCount`, no Goal data.
- Order `(priority asc, name COLLATE "uk-x-icu" asc, id asc)`, keyset `WHERE` after the cursor tuple, never `OFFSET`; `limit + 1` read; `nextCursor` null exactly when no row follows (R6, R8, ADR-018).
- Cursor codec in `src/common/` (R11): encode the last item's tuple with the stored name; decode with the full shape check (C1); no filter inside (C2).
- Workspace scoping: `UnitOfWork.run` + `CallerWorkspace`; filter by `workspace_id`; another Workspace → `items: []`, never `403` (R9, R10).
- Tests: unit (codec accept/reject vectors incl. empty, bad base64url, bad JSON, wrong arity, priority 0/4, non-UUID id, NUL in name; DTO bounds); integration (filters, ICU order incl. Ukrainian names, ties by id, pages across `limit` and `limit + 1`, full last page `nextCursor: null`, other Workspace empty, cursor under another filter); e2e (`401`, `400` on `status`, `limit`, `cursor`, unknown key).
- OpenAPI regenerated and the generated client consistent.
- Promote at acceptance (R17): ADR-013 Page/codec/keyset and ADR-018 collated query as a pattern topic.

## Story changes

- AC-2 changed to: Given the filter `status=archived` or `status=all`, then only Archived Projects, or all of them, are returned, and each item's `status` states whether it is Archived; an unknown `status` value is `400 validation_failed` on `status`. _(PRJ-AC-011, D-02-15)_
- AC-5 changed to: Given more Projects than `limit`, then the next page is reached with the returned `nextCursor`, and `nextCursor` is `null` on the last page; a cursor that is not a valid encoded sort position is `400 validation_failed` on `cursor` (`invalid_cursor`); a `limit` outside 1–100 or not an integer is `400 validation_failed` on `limit`; without a valid session the answer is `401`. _(ADR-013, PRJ-AC-035)_
- Notes: delete the bullet "\"Name A–Z\" needs the name-ordering ADR … `BLOCKED` at SPECIFICATION until it is accepted." and add "Name order follows ADR-018 (`COLLATE \"uk-x-icu\"`, Accepted)."
- Notes: "Each item carries …" → "Each item has the D-02-10 Project shape (incl. `status` and `version`). No Goals Count (D-02-01) and no `totalCount` (ADR-013)."
- `epic_refs` add `D-02-15`.
