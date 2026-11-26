---
artifact_type: review
story: US-02-02-api
layer: api
version: 1
status: APPROVED
updated_at: 2026-11-26T19:26:07Z
produced_by: story-reviewer
inputs:
  - { path: docs/stories/epic-02/US-02-02-api/story.md, version: 2 }
  - { path: docs/stories/epic-02/US-02-02-api/context.md, version: 1 }
  - { path: docs/stories/epic-02/US-02-02-api/spec.md, version: 2 }
  - { path: docs/stories/epic-02/US-02-02-api/plan.md, version: 2 }
  - { path: docs/stories/epic-02/US-02-02-api/tests.md, version: 1 }
  - { path: docs/stories/epic-02/US-02-02-api/implementation.md, version: 1 }
verdict: PASS
---

# US-02-02-api — Review

## Verdict

PASS. Every check passes, each of AC-1 to AC-7 has a passing test, and the diff follows the spec and plan. There are no blocking findings.

## Checks

Environment: local Docker PostgreSQL (`postgres:18.6-alpine`, which provides `uk-x-icu`); base commit `28af2fe`.

| Command                                          | Exit | Result                                                                                        |
| ------------------------------------------------ | ---- | --------------------------------------------------------------------------------------------- |
| `pnpm db:up`                                     | 0    | up                                                                                            |
| `pnpm --filter @archipelago/api prisma:generate` | 0    | generated                                                                                     |
| `pnpm --filter @archipelago/web prisma:generate` | 0    | generated                                                                                     |
| `pnpm format:check`                              | 0    | all files use Prettier style                                                                  |
| `pnpm turbo run lint typecheck test build`       | 0    | 12/12 tasks; api 75 files / 1399 tests passed, web 186 / 2833; api lint 0 warnings            |
| `pnpm --filter @archipelago/api test:int`        | 0    | 31 files / 328 tests passed (the ICU-order cases prove the `uk-x-icu` collation exists)       |
| `pnpm --filter @archipelago/api test:e2e`        | 0    | 21 files / 373 tests passed, including `projects-list.e2e-spec.ts` and the OpenAPI drift test |

Test repairs: all 9 SHA-256 hashes in `tests.md` match the files. There are no repairs.

## AC coverage

| AC   | Test                                                                                                                                                                                            | Passing |
| ---- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------- |
| AC-1 | int "only Active by default, D-02-10 shape"; e2e "only Active by default"; unit `list-projects.spec.ts` (args, one UoW)                                                                         | yes     |
| AC-2 | int archived / all with `status` per item; e2e filters and the `is_in` 400 vectors (`foo`, `Active`, empty, repeated); DTO spec `status`                                                        | yes     |
| AC-3 | int ICU row for each `status`, with ids in reverse order and shuffled inserts; P1→P3; byte-identical names split by `id`; e2e order                                                             | yes     |
| AC-4 | int other Workspace empty, rows kept apart, a cursor cannot cross Workspaces; e2e `200 {items:[],nextCursor:null}`                                                                              | yes     |
| AC-5 | unit at `limit` / `limit + 1`; int walks at limits 1, 2 and 5, the three ICU boundaries, an exactly-full last page and a cursor reused under another `status`; e2e follows the cursor to `null` | yes     |
| AC-6 | unit `cursor.spec.ts`, `project-cursor.spec.ts`, DTO spec (`limit` vectors, `invalid_cursor`, `whitelist_validation`); e2e 400 bodies                                                           | yes     |
| AC-7 | e2e: no cookie, invalid token and past the absolute deadline each answer `401` with its code                                                                                                    | yes     |

Contract: `openapi.json` adds `listProjects` and `ProjectPageResponseDto`, where `items` and `nextCursor` are both required and `nextCursor` is nullable. `src/generated` matches the JSON exactly; the drift test passes. There are no shared vectors (R14).

## Findings

| #   | Severity     | Part        | File:line                                               | Finding                                                                                                                                                                                                                                                                                                                                                            | Fix                                                                                                                    |
| --- | ------------ | ----------- | ------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------- |
| 1   | non-blocking | Correctness | `projects/application/project-cursor.ts:12`             | The spec maps the cursor priority with `priorityToColumn`/`priorityFromColumn`, but the code uses `PRIORITIES.indexOf(...) + 1` and `PRIORITIES[n - 1]`. The deviation is justified (application must not import `infrastructure/`) but is not listed in `implementation.md` → Deviations, and the P1 = 1 mapping now exists in two places                         | When a later story next touches it, move the number↔enum mapping into `domain/priority.ts` and use it from both layers |
| 2   | non-blocking | Contract    | `projects/presentation/projects.controller.ts:48`       | ADR-008 OpenAPI asks for error responses "with the codes it can return". The `400` has no description naming `validation_failed` and its `fieldErrors` keys. This matches the `create` precedent                                                                                                                                                                   | Optional: add a `description` listing `status`/`limit`/`cursor` codes                                                  |
| 3   | info         | Security    | `project-cursor.ts:7`, `identity/domain/full-name.ts:3` | Checked the round-trip invariant: stored names reject every `\p{Cc}` (`NoControlCharacters`), and the cursor rejects the same set, so every issued `nextCursor` parses back. SQL uses bound parameters only, filters by `workspace_id` with the keyset in parentheses, has no `OFFSET`, and applies `COLLATE "uk-x-icu"` to `ORDER BY` and to each name comparison | none                                                                                                                   |

Boundaries: the dependency direction holds (presentation → application → domain; infrastructure implements the port). No Prisma types appear in DTOs, only the `app` schema is touched, and the read goes through a short `UnitOfWork.run` (pattern §1) with `CallerWorkspace.of` (pattern §8). `common/cursor.ts` and `common/page.ts` hold no Project knowledge; ADR-013 places them in `common/`. The story adds no log line.

## Promote

- **P1** — new topic `apps/api/docs/patterns/10-lists.md` "Lists and pagination" (ADR-013, ADR-018; settled in US-02-02-api):
  - A list endpoint returns `Page<T>` (`src/common/page.ts`) and gets its OpenAPI schema from `class XPageResponseDto extends pageOf(XResponseDto, 'XPageResponseDto')`; query `limit` (1–100, default per epic or 100) and `cursor`. Defaults are applied in the controller.
  - The cursor is `encodeCursor`/`decodeCursor` (`src/common/cursor.ts`, canonical unpadded base64url of a JSON array) over a module-owned tuple parser that checks the whole shape. The `@Is<X>Cursor()` validator registered as `invalidCursor` makes any malformed value `400 invalid_cursor` before SQL runs.
  - The use case reads `limit + 1` rows; `nextCursor` is the last kept item's tuple, or `null` when no row follows. The repository uses a keyset `WHERE` on the full sort tuple, ending in `id`, and never `OFFSET`.
  - Name order goes through `$queryRaw` with `Prisma.sql` fragments. The keyset is written in the expanded `OR` form, with `name COLLATE "uk-x-icu"` on each comparison and in `ORDER BY`, so no row comparison is used.
  - Index row: `| 10 | [Lists and pagination](patterns/10-lists.md) | ` + "`{ items, nextCursor }` via `pageOf`, cursor codec in `src/common/`, keyset on `limit + 1`, `uk-x-icu` names" + ` | adds a list endpoint |`. In §4, remove the "Pagination" and "Name ordering" rows of the not-implemented table and add ADR-013 (§10) and ADR-018 (§10) to the "Decided" line.
- **P2** — `apps/api/docs/patterns/07-http-errors.md`, after the length-bound bullet: "A query DTO converts explicitly (`enableImplicitConversion: false`). An integer parameter uses `@Transform` that turns only `/^\d+$/` strings into a `Number`, so `2.5`, `0x10`, `1e1` and the empty string fail `is_int`. A repeated key arrives as an array and fails the same rule. Unknown keys answer `whitelist_validation` (US-02-02-api)."

## For the human

- What to look at: `PrismaProjectRepository.list` (the SQL), `project-cursor.ts` (the shape check), and `common/page.ts` (the `pageOf` mixin, which renames the class through `Object.defineProperty`).
- ADR edit to make together with P1 (spec Open points): ADR-018 "Equality is not ordering" says `id` decides the order of names that differ only in case or apostrophe. Because `uk-x-icu` is deterministic, the collation decides it; `id` matters only for byte-identical names.
- Residual risk: there is no index, as ADR-018 Index allows. The cursor is not bound to a filter (C2); the web must restart from page 1 when the filter changes.
- Follow-up: Finding 1 (one priority mapping) when US-02-03/04 touches the priority code.
