# 10. Lists and pagination

Settled in US-02-02-api ([ADR-013](../../../../docs/adr/ADR-013-pagination.md), [ADR-018](../../../../docs/adr/ADR-018-name-ordering.md)). Code: `src/common/{page.ts,cursor.ts}`, `src/modules/projects/{application/list-projects.ts,application/project-cursor.ts,infrastructure/prisma-project-repository.ts}`.

- A list endpoint returns `Page<T>` (`src/common/page.ts`) and gets its OpenAPI schema from `class XPageResponseDto extends pageOf(XResponseDto, 'XPageResponseDto')`; query `limit` (1–100, default per epic or 100) and `cursor`. Defaults are applied in the controller.
- The cursor is `encodeCursor`/`decodeCursor` (`src/common/cursor.ts`, canonical unpadded base64url of a JSON array) over a module-owned tuple parser that checks the whole shape. The `@Is<X>Cursor()` validator registered as `invalidCursor` makes any malformed value `400 validation_failed` with `fieldErrors.cursor: ['invalid_cursor']` before SQL runs.
- The use case reads `limit + 1` rows; `nextCursor` is the last kept item's tuple, or `null` when no row follows. The repository uses a keyset `WHERE` on the full sort tuple, ending in `id`, and never `OFFSET`.
- Name order goes through `$queryRaw` with `Prisma.sql` fragments. The keyset is written in the expanded `OR` form, with `name COLLATE "uk-x-icu"` on each comparison and in `ORDER BY`, so no row comparison is used.
- An aggregate read model keyed by a parent ID and bounded by the parent's rows (e.g. `GET /goals/counts` → `{ items: [{ projectId, goalCount }] }`) is not a list endpoint under ADR-013: it returns `{ items }` without `limit`, `cursor` or `nextCursor` (US-03-09-api).
