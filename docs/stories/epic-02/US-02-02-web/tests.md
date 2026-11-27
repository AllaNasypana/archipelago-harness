---
artifact_type: test_report
story: US-02-02-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-11-27T10:10:00Z
produced_by: test-writer
inputs:
  - { path: docs/stories/epic-02/US-02-02-web/story.md, version: 2 }
  - { path: docs/stories/epic-02/US-02-02-web/spec.md, version: 4 }
  - { path: docs/stories/epic-02/US-02-02-web/plan.md, version: 1 }
  - { path: docs/stories/epic-02/US-02-02-api/spec.md, version: 2 }
---

# US-02-02-web — Tests

Paths under `apps/web/src/`. Vitest + Testing Library; network boundary (`fetch`, `requireProjects`, `useSearchParams`, `useRetryProjectLoad`) mocked, never the unit under test.

## Tests

| AC | Test file | Test name (summary) | Level |
| -- | --------- | ------------------- | ----- |
| AC-1, 2, 5b, 5c, 6 | lib/api/list-projects.spec.ts | status sent, no limit/cursor on page 1, bearer; items picked and ordered; encoded cursor followed to null; `no-store` + 5000 ms timeout per page; page 2 fails / session on page 2; malformed body/item/cursor; repeated cursor; 401 codes; 400/403/404/429/500/network/timeout → unexpected; no logs | unit |
| AC-2 | lib/utils/search-params-record.spec.ts | none, one, empty, repeated key → array | unit |
| AC-2 | features/projects/schemas/project-list-filter-schema.spec.ts | 3 values; missing, `""`, `Archived`, unknown, padded, array, number → `active`; unknown keys ignored | unit |
| AC-2 | features/projects/utils/project-list-href.spec.ts | 3 statuses x en/uk | unit |
| AC-2, 3 | features/projects/hooks/use-project-status-filter.spec.tsx | status per query (incl. repeated → Active); pills order/selected; hrefs en/uk | hook |
| AC-2, 3 | features/projects/components/project-status-filter.spec.tsx | named nav, en/uk labels, hrefs, exactly one `aria-current="page"` | component |
| AC-1, 2, 3, 4, 5b, 5c | features/projects/components/project-list-gate.spec.tsx | status parsed and passed; table props and badge flag per view; `[]` → empty per view; `null` → error; redirect propagates | component |
| AC-1, 4, 5b, 5c | features/projects/components/project-list-create-action.spec.tsx | href en/uk; shown non-empty, empty Archived, on `null`; hidden empty Active/All; same status parse; redirect propagates | component |
| AC-4 | features/projects/components/project-list-empty.spec.tsx | Active/All with Create (en/uk); Archived without action | component |
| AC-1, 3, 7 | features/projects/components/project-table.spec.tsx | headers `scope="col"` en/uk; API order; Name/View links and names; P badge; Goals `0`; no Edit; Archived badge only with flag | component |
| AC-5a | features/projects/components/project-table-fallback.spec.tsx | busy frame, sr-only status en/uk, header + 3 skeleton rows, no links | component |
| AC-5a | features/projects/components/project-status-filter-fallback.spec.tsx | 3 skeleton pills, `aria-hidden`, no text/links | component |
| AC-5a, 7 | app/[locale]/(protected)/projects/page.spec.tsx | header (no back link) and filter outside the gate's Suspense; Create in `actions` Suspense (null fallback); fallbacks; same unawaited `searchParams`; resolves with a never-settling `searchParams`; tab title en/uk; unknown locale → notFound | component |
| AC-5b, 5c | features/projects/utils/require-projects.spec.ts | data; `[]`; `session_*` redirect; other codes → `null`; one adapter call for two callers (React `cache` stood in by a memoizer); a second status re-reads | unit |
| AC-5b | features/projects/components/project-list-error.spec.tsx | title/text/Try again en/uk; no h1/table; click → retry; pending disabled | component |
| AC-1, 7 | features/projects/components/project-page-header.spec.tsx (extended) | no back link when omitted; `actions` after the title block | component |
| AC-7 | features/i18n/utils/messages.spec.ts (extended) | 19 `projects.list.*` keys non-empty in en and uk | unit |
| AC-7 | manual | 360 px, no horizontal scroll: Active, All, Empty, Error, en + uk; evidence: screenshots | manual, `not met` |
| AC-6 | manual | owner at acceptance: create → sidebar link includes it; record Back from Details; no fix claimed | manual, `not met` |

Not unit-testable here: that a link visit reads fresh (AC-6) and that fallbacks paint on a filter click (AC-5a runtime) are the manual/`pnpm build` checks of the plan.

## Stubs

Each throws `not implemented`; IMPLEMENTATION replaces them (paths under `apps/web/src/`):

- lib/api/list-projects.ts, lib/utils/search-params-record.ts
- features/projects/schemas/project-list-filter-schema.ts, utils/project-list-href.ts, utils/require-projects.ts, hooks/use-project-status-filter.ts
- features/projects/components/: project-status-filter, project-status-filter-fallback, project-table, project-table-fallback, project-list-empty, project-list-error, project-list-gate, project-list-create-action (`.tsx`)
- app/[locale]/(protected)/projects/page.tsx
- features/projects/index.ts: five export lines appended (gate, create action, filter, both fallbacks); the plan's row 19 keeps them.

Stubs use local string-union types because `PROJECT_STATUS_FILTERS` / `ProjectStatusFilter` (plan rows 1-2) are not added. `project-page-header.tsx` is not stubbed: its new spec cases fail on the missing optional props. `tsc` reports two errors, both in `project-page-header.spec.tsx` (optional `backHref`/`backLabel`, `actions`), until row 10 lands.

## Red run

`pnpm --filter @archipelago/web exec vitest run` (whole web suite), exit 1: 175 failed, 2953 passed; 17 failed files, all new or extended specs; no existing spec fails. `eslint` 0 errors; `prettier --check` clean on the new files (the `[locale]` page files cannot be matched by the Prettier glob; not run on them).

- Every `list-projects`, `search-params-record`, schema, href, `require-projects`, hook, filter, fallbacks, table, empty, error, gate, create-action and page test: `not implemented` thrown by the stub (behavior missing).
- `require-projects` redirect and gate/create-action redirect tests: expected `NEXT_REDIRECT`, got `not implemented`.
- `messages.spec.ts` 19 new cases: `projects.list.*` is `undefined` in en and uk.
- `project-page-header.spec.tsx` 2 new cases: `<Link>` gets `href` undefined (back link is not optional yet); `actions` not rendered.
- Passing on entry in extended files: the pre-existing cases only.

## Green on entry

None (not a re-entry).

## Test file hashes

| Test file | SHA-256 |
| --------- | ------- |
| lib/api/list-projects.spec.ts | 0e299586185c757720cf40e90aeea9d775f08ebbc3ea8fdad376546e2f251d60 |
| lib/utils/search-params-record.spec.ts | 81f35f04954b350b57c7a39444f9af1cdaac0e6d48fc12fb7995fee239c59719 |
| features/projects/schemas/project-list-filter-schema.spec.ts | 8a5879d7a9b3af11a58dda4611ef30b34e204bf616cf50971e89c8b93e79e70a |
| features/projects/utils/project-list-href.spec.ts | 31d98b87fdaafd1d00643bc46f133a7ceefa1c3a40e34abac392c376bb81f384 |
| features/projects/utils/require-projects.spec.ts | 12648727d48102513a7f21bd46fdecc84b0e47a41202c1ad9db23b2aa1e66083 |
| features/projects/hooks/use-project-status-filter.spec.tsx | b665f8072e9db79a8f94dcaf80ce8a74f950fdfa423ada5e3f29321c3a09f688 |
| features/projects/components/project-status-filter.spec.tsx | 8a4169b2119a9cc18921eb543e920e959e982f174045752cf5124955a3ee106a |
| features/projects/components/project-status-filter-fallback.spec.tsx | 5d01df5ad3ab959a4c83f48667e5fb27d6575f0bcdb26422615ed953fddae52d |
| features/projects/components/project-table.spec.tsx | 82b0aeeabf5a3952d6d556084485016b4a9e198c6f71e93a877a80c6996681e4 |
| features/projects/components/project-table-fallback.spec.tsx | 5fef71a0b147b90616a99e391645ecfd5f7c096223a292337b5b1ebb86898063 |
| features/projects/components/project-list-empty.spec.tsx | c9160d14a6c8d710f8570bf46af35430e89bc8b875022903979fe85ae321f1f7 |
| features/projects/components/project-list-error.spec.tsx | 69d87dccac8f6168865923a4393a91702f4a09df2ee7edd316773ecb4c51c229 |
| features/projects/components/project-list-gate.spec.tsx | 5aaca5114e4527dc7d087316751a770aa6e97346ca2aad7422ebaa7b56f7b9dd |
| features/projects/components/project-list-create-action.spec.tsx | d48d0e038d4a82802d818bdd8a0352087739f683590965ccde3a69b8dbb66c2a |
| features/projects/components/project-page-header.spec.tsx | 477939748afaef3ae9d58958a08f777b4bfa5d757d0b8a7d462d64d7678341a3 |
| features/i18n/utils/messages.spec.ts | f7b3022a5716d71b90c196dc1a6e8dae7ea573efb2170ef05ac21d93bd5fbe88 |
| app/[locale]/(protected)/projects/page.spec.tsx | bda6466ebb252ec9c80ec5d2ad94b7632363234e781ee8f8dda7be0877c570df |
