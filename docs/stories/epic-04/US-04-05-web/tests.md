---
artifact_type: test_report
story: US-04-05-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-09T21:30:00Z
produced_by: test-writer
inputs:
  - { path: docs/stories/epic-04/US-04-05-web/story.md, version: 2 }
  - { path: docs/stories/epic-04/US-04-05-web/spec.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-05-web/plan.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-05-api/spec.md, version: 1 }
---

# US-04-05-web — Tests

Paths under `apps/web/`. `S` = `src/features/contributions`, `A` = `src/app/[locale]/(protected)/contributions`. The Goals and Projects parser specs are unchanged (plan: "Reuse, unchanged"); no existing test is `update`d.

## Tests

| AC      | Test file                                              | Test name (summary)                                                                                      | Level     |
| ------- | ------------------------------------------------------ | -------------------------------------------------------------------------------------------------------- | --------- |
| AC-1    | `src/features/i18n/utils/format-duration.spec.ts`      | 150/45/180/0/60/61 in en and uk; 60030 via `formatInteger`; negative, fractional, NaN → `RangeError`     | unit      |
| AC-1–5  | `src/features/i18n/utils/contribution-messages.spec.ts`| en/uk parity of `contributions.list`, required keys, duration templates, badge, empty, failure texts     | unit      |
| AC-1, 6 | `S/components/contribution-table-frame.spec.tsx`       | named by page title, six `scope=col` headers, hide classes per column, `busy` → `aria-busy`              | component |
| AC-1, 5, 6 | `S/components/contribution-table.spec.tsx`          | headers en/uk, API order, row header + Goal href (en/uk), date/duration formats, "—" `aria-hidden`, authored text, long name, note clamp, "date · duration" line, Project/Note lines, hide classes, badge only when finalized (icon `aria-hidden`), empty Actions | component |
| AC-3, 6 | `S/components/contribution-table-fallback.spec.tsx`    | `role=status` sr-only "Loading…", busy frame, 3 skeleton rows, hide classes mirror columns, bar widths, headers en/uk | component |
| AC-3    | `S/components/contribution-list-error.spec.tsx`        | title/text/Try again en/uk, `onRetry` once, busy while pending                                            | component |
| AC-3    | `S/components/contribution-list-empty.spec.tsx`        | title and mockup text en/uk, no button/link/table                                                         | component |
| AC-1–3  | `S/components/contribution-list.spec.tsx`              | skeleton, rows+order, Load more after table, pending, failure line + Try again en/uk, error, empty, `rootRef` wrap, no filter control | component |
| AC-2–4  | `S/hooks/use-contribution-list.spec.tsx`               | key `['contributions','list',{}]`, 25-row paging with cursor, pending, focus rules (4 cases), failure keeps rows, Try again same cursor, no auto retry or focus refetch, first-read error + retry, `session_invalid/expired/missing` → `/api/session/clear`, stays `loading`, next-page redirect keeps control `pending` | hook      |
| AC-2–4  | `S/requests/get-contribution-list-page.spec.ts`        | URL with/without cursor, 200 mapping, 8 bad bodies → `failed`, 401 → `session_ended` via handler, other 401/400/500/throw → `failed` | unit      |
| AC-2, 3 | `S/utils/contribution-list-query.spec.ts`              | key shape, `getNextPageParam`, outcome → `ContributionListReadError(kind)`                                | unit      |
| AC-1, 3 | `A/(list)/layout.spec.tsx`                             | header en/uk, header → page → `Suspense`+fallback+list, `notFound`                                        | component |
| AC-1    | `A/(list)/page.spec.tsx`                               | tab title en/uk, renders `null`, `notFound`                                                               | component |
| AC-1    | `A/layout.spec.tsx`                                    | children in `.page-column`                                                                                | component |
| AC-7    | `src/lib/utils/parse-list-cursor.spec.ts`              | none, 2000-char and Unicode kept, empty/repeated → `invalid_cursor`, other keys ignored                   | unit      |
| AC-7    | `src/lib/api/list-contributions.spec.ts`               | URL/limit/cursor, Bearer only + no-store + signal, trim to R9, 7 bad bodies, 400 cursor, other 400, 401 codes, 500/403/reject/timeout, token failure, no log | unit      |
| AC-4, 7 | `src/app/api/contributions/route.spec.ts`              | `limit=25`, cursor, `from/to/goalId/projectId/limit` ignored, refused cursor with no call, 200 shape + `no-store`, 400 cursor, `session_*` 401 with no cookie/row change, 500 cases, no log | route     |
| AC-4, 7 | `src/app/api/contributions/route.int-spec.ts`          | seeded session → 200 with its token; NestJS 401 (2 codes) → row and cookie untouched; no cookie → `session_missing` | integration (DB) |
| AC-6    | manual                                                 | see Manual check                                                                                          | manual    |

Existing, unchanged and still green: `parse-goal-list-query.spec.ts`, `parse-project-list-query.spec.ts`, `messages.spec.ts`, `intl-scan.spec.ts`, `server-only.spec.ts`, `server-entries.spec.ts`.

## Manual check

| AC   | Steps                                                                                                                                                                       | Evidence                                              | Status  |
| ---- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------- | ------- |
| AC-6 | Open `/en/contributions` and `/uk/contributions` at 320, 360, 640, 1024, 1440 px. Check no horizontal page scroll; columns per Spec → Row layout; a long unbroken Goal name wraps. | 320 px screenshots of a Default row and a Finalized row | not met |

## Stubs

Each throws `not implemented` (or is a type). IMPLEMENTATION replaces them; they carry unused-parameter lint warnings that vanish with the real bodies.

- `src/features/i18n/utils/format-duration.ts`
- `src/lib/utils/parse-list-cursor.ts`
- `src/lib/api/list-contributions.ts` (types `ContributionRow`, `ContributionPage` are final)
- `S/types.ts` (final types, no stub)
- `S/requests/get-contribution-list-page.ts`, `S/utils/contribution-list-query.ts` (`ContributionListReadError` is final), `S/hooks/use-contribution-list.ts`
- `S/components/{contribution-table-frame,contribution-table,contribution-table-fallback,contribution-list-error,contribution-list-empty,contribution-list}.tsx`
- `S/index.ts` (final)
- `src/app/api/contributions/route.ts`, `A/layout.tsx`, `A/(list)/layout.tsx`, `A/(list)/page.tsx` (stub layouts use plain prop types because `LayoutProps<'/[locale]/contributions'>` exists only after route typegen; the plan's `LayoutProps` is for the real files)

`S/constants.ts` is not stubbed (tests use the literal key). `S/.gitkeep` is left for IMPLEMENTATION to delete (plan #21).

## Red run

- `pnpm --filter @archipelago/web test` (full): exit 1, 162 failed in the 17 new spec files only; 426 other files, 7545 tests pass. Typecheck of the stubs and specs is clean apart from `.next` typegen noise.
- `pnpm --filter @archipelago/web test:int -- src/app/api/contributions`: exit 1, 4 failed, all at the route stub.
- Failure reasons: every behavior test ends at a stub call (`not implemented`) or, for pure data, at its assertion: messages (`contributions.list` keys missing → `[]` vs required keys; duration templates undefined), `format-duration` RangeError cases (stub throws `Error`), `notFound` cases (stub throws `Error`).
- No test stops in setup, import or arrange.

## Green on entry

None (first entry).

## Test file hashes

| Test file | SHA-256 |
| --------- | ------- |
| `src/app/[locale]/(protected)/contributions/(list)/layout.spec.tsx` | `216aa626f57a47ab8c6c878d48871a89205ef780febcf293ff80dac0af068369` |
| `src/app/[locale]/(protected)/contributions/(list)/page.spec.tsx` | `bb3d5228816a17f98752fca71c7afc0bae2a4739a93c0cb5740c6fd912bcd800` |
| `src/app/[locale]/(protected)/contributions/layout.spec.tsx` | `e6f6b196b074c5354e391d1d164658f28c97b53c67d904dbda639e7f12b70a98` |
| `src/app/api/contributions/route.int-spec.ts` | `97ed9b30c758f6d37d205bea05b5058e52465055a78147b822bffd005f6a9f17` |
| `src/app/api/contributions/route.spec.ts` | `e0049669cce1d8224d40863902e1f7ae9ddbdf4d16ff48d87fccafc698a4504d` |
| `src/features/contributions/components/contribution-list-empty.spec.tsx` | `cf76ca9f4abd137576d923194291ea8f6f16ab5c18e4bbbe52fae3623b90a4b5` |
| `src/features/contributions/components/contribution-list-error.spec.tsx` | `c89e36b5181dbee7ff573f0c56e4ec06f0a7c8d6cd2a0a6fa6035448f67619ff` |
| `src/features/contributions/components/contribution-list.spec.tsx` | `2bd94df9fecb87d88532905b6c7ea194f1268527f02f71c9b397ac797c551fdd` |
| `src/features/contributions/components/contribution-table-fallback.spec.tsx` | `bbdfadb6eba32fcf234576b8fc71600d3606928196994881e102adaee1440918` |
| `src/features/contributions/components/contribution-table-frame.spec.tsx` | `540d6f71b6510f836064f9fe5ccca1519f2dbbf6630b62bbecaac471e4170576` |
| `src/features/contributions/components/contribution-table.spec.tsx` | `892c10e3c66bb0eae7c3b806ad4d85d0ad683d13e90582ce50c1bf8274b06fbe` |
| `src/features/contributions/hooks/use-contribution-list.spec.tsx` | `fc98b289c7ed3acb99a98e9232f5125eb6b5423c1675807810f4652d7e12a22d` |
| `src/features/contributions/requests/get-contribution-list-page.spec.ts` | `9b527280377eb93a9da7921cc9feea7e38dae79c4c3baea9c1ac71c2a3cc0c50` |
| `src/features/contributions/utils/contribution-list-query.spec.ts` | `711a806b4e6172b8dee3c078a01b824663cd9ec6d98a31f1ae73df328bf4597c` |
| `src/features/i18n/utils/contribution-messages.spec.ts` | `27c5dcd852e7ba5918ea46d6abaf4de9d86656529aa54c7ddf813e58f93a1734` |
| `src/features/i18n/utils/format-duration.spec.ts` | `73335a424f69668ffd62a3a9a11e0a4359900512ce463ae51559aa096d4681d5` |
| `src/lib/api/list-contributions.spec.ts` | `4e16604e8a8e9f34ad4c99149b6a622203646cd46d3e6a2dcbd7e37d7e7e1fb6` |
| `src/lib/utils/parse-list-cursor.spec.ts` | `8e895a5931c58778869d09af22ccae938967f05c8eecaf52925f02ba727d5aa8` |
