---
artifact_type: test_report
story: US-03-04-web
layer: web
version: 4
status: APPROVED
updated_at: 2026-12-03T16:40:30Z
produced_by: test-writer
inputs:
  - { path: docs/stories/epic-03/US-03-04-web/story.md, version: 2 }
  - { path: docs/stories/epic-03/US-03-04-web/spec.md, version: 3 }
  - { path: docs/stories/epic-03/US-03-04-web/plan.md, version: 2 }
  - { path: docs/stories/epic-03/US-03-04-api/spec.md, version: 1 }
feedback:
  - { at: 2026-12-03T16:10:10Z, from: IMPLEMENTATION, key: test_gap }
  - { at: 2026-12-03T16:10:59Z, from: TEST_FIRST, key: REWORK }
  - { at: 2026-12-03T16:39:01Z, from: REVIEW, key: specification_gap }
---

# US-03-04-web — Tests

Paths under `apps/web/src/`. Where plan and spec differ the plan wins (F10): no `goals.list.loadError.text`, the error block reuses `goals.details.loadError.text`.

## Tests

| AC | Test file | Test name (summary) | Level |
| --- | --- | --- | --- |
| 1,5,6 | `lib/api/list-goals.spec.ts` | token failure no fetch; GET no query + bearer; API order, extra fields dropped; empty page; cursor alone in query, URL-encoded; no-store + 5000 ms timeout per page; page-2 failure / session code; malformed items and bodies (13 vectors); repeated cursor; 401 both codes; 400/403/404/429/500; fetch rejects; TimeoutError; no console | unit (node) |
| 4,5,6 | `features/goals/utils/require-goals.spec.ts` | data; `[]` not null; 3 session codes redirect; 500/403/400 → `null`; one read per render | unit (node) |
| 1-4 | `features/goals/components/goal-table.spec.tsx` | six `th scope=col` en/uk; API order; Name/View links per locale; badges, percent per locale (`formatPercent`); archived Project badge + "(archived)" en/uk; hide classes (xl/lg/sm), Actions header always, View `hidden sm:inline-flex`; muted line `xl:hidden`, parts `lg:hidden`/`sm:hidden`, text; bar before value in one flex row; wrap-anywhere; shared `data-table-*` classes; row actions in one `data-table-actions` wrapper per row, no copied `flex justify-end gap-1` (R1); table named by page title; `th scope=row`, 5 `td`; no display utility on table elements; Tab order Name → View; no clickable row | component |
| 1,4,5,6 | `features/goals/components/goal-list-gate.spec.tsx` | table with Goals in order; empty block; error block; redirect propagates | component (mocked read) |
| 1,4,5,6 | `features/goals/components/goal-list-create-action.spec.tsx` | link per locale; `[]` → null; `null` read → link; `w-full sm:w-auto`; redirect propagates | component |
| 4 | `features/goals/components/goal-list-empty.spec.tsx` | title, text, Create Goal link en/uk; no table | component |
| 5 | `features/goals/components/goal-list-error.spec.tsx` | title, text, Try again en/uk; retry called once, no toast; pending → busy disabled | component |
| 5 | `features/goals/components/goal-table-fallback.spec.tsx` | status + `aria-busy`; 3 `data-table-skeleton-row`; mirrored hide classes; widths; named by title, six headers en/uk; no links | component |
| 3 | `components/ui/progress-bar.spec.tsx` (modified) | `size="sm"` adds `progress-bar-sm`, default does not; `className` merged | component |
| 1,5 | `app/[locale]/(protected)/goals/page.spec.tsx` | header en/uk; action in Suspense `fallback={null}`; gate in Suspense with `GoalTableFallback`; no h1; tab titles; unknown locale; `goals.list` en/uk key parity incl. required keys | component |
| F1, R1 | `features/projects/components/project-table.spec.tsx` (modified) | shared classes on card/table/head/row/muted line/`data-table-tags`; copied utilities absent; 3 `data-table-actions` wrappers in `td`, without `flex justify-end gap-1` (R1) | component |
| F1 | `features/projects/components/project-table-fallback.spec.tsx` (modified) | shared classes on frame, head, skeleton rows | component |
| 2,3 | manual (US-03-13-ops, D-03-02) | 320 px layout and Tab pass in Chrome, Safari, Firefox; jsdom cannot measure layout | manual: `not met` here; steps and evidence belong to US-03-13-ops |

AC-6 is covered at unit level only (`list-goals`, `require-goals`, gate, create action); no int-spec (no route handler, ADR-001).

## Stubs

None. Production files from the first IMPLEMENTATION exist; this round adds no stub.

## Red run

`cd apps/web && pnpm exec vitest run <the 12 files>` → exit 1, 12 files failed, 117 tests failed; the 47 that pass are existing tests of the two modified Projects specs and `progress-bar.spec.tsx`.

- `list-goals.spec.ts` (35), `require-goals.spec.ts` (9), `goal-table*.spec.tsx` (31 + 8), `goal-list-*.spec.tsx` (6 + 6 + 3 + 5): `Error: not implemented` from the stub (or a redirect/null expectation not met).
- `progress-bar.spec.tsx` (2): `progress-bar-sm` class missing.
- `project-table.spec.tsx` (2), `project-table-fallback.spec.tsx` (1): `data-table-*` classes missing.
- `goals/page.spec.tsx` (9): stub throws; key-parity test: `goals.list` keys absent from `en.json`.
- `pnpm exec tsc --noEmit`: only the expected `size` prop errors in `progress-bar.spec.tsx`.

Re-entry run (spec v3, R1): `vitest run goal-table.spec.tsx project-table.spec.tsx` → exit 1, 2 failed, 64 passed. The two new R1 tests fail: `goal-table.tsx` and `project-table.tsx` still use `<span className="flex justify-end gap-1">` (no `data-table-actions`). The 64 pass because the code already satisfies every earlier test.

## Green on entry

- `goal-table.spec.tsx` > "formats the percentage per locale through formatPercent (AC-1, ADR-020)": passes because `GoalTable` already renders `formatPercent('uk', …)`. Fixed precondition: the line asserting `formatPercent('uk', 72) !== formatPercent('en', 72)` is removed; in this Node (ICU 78.3) both are `72%` (same as `i18n/utils/format-number.spec.ts`), so it could never hold for 0-100. The test still asserts the cell and the muted line show `formatPercent('uk', 72)` under the `uk` locale. Limit: with identical en/uk output it cannot tell `formatPercent` from a hard-coded `%`; review confirms the call in `goal-table.tsx` (ADR-020).

All other test files unchanged.

## Feedback addressed

- REVIEW R1 (`specification_gap`, spec v3, plan v2): added one test in `goal-table.spec.tsx` and one in `project-table.spec.tsx` asserting the row-actions wrapper has `data-table-actions` and not `flex`/`justify-end`/`gap-1`. Other test files unchanged.

## Test file hashes

| Test file | SHA-256 |
| --- | --- |
| `lib/api/list-goals.spec.ts` | 9b64b35cb6402a3304eed374619fdb9925948204540612de2ce217b055315a63 |
| `features/goals/utils/require-goals.spec.ts` | cbd67e716ef451a48c0b2fb3c1746454f0bd9cc8c8c98ab3c848612bdf6d84eb |
| `features/goals/components/goal-table.spec.tsx` | 2a5d9db84f980049331e5adc98a8bf765e1c7bc67ae96c27a1afc4dcb6138412 |
| `features/goals/components/goal-table-fallback.spec.tsx` | a6394817d6e016cfca34045e051faedf956580982e29f62a3c489709572695dd |
| `features/goals/components/goal-list-gate.spec.tsx` | 8853066741310ce1bf550e4d59d909bba58958fcb92e8fe52aea001c53d8fe7f |
| `features/goals/components/goal-list-create-action.spec.tsx` | 923e98b69eab9a829e4a99262fc2ee96c7bf2c2c376df82ce3acaccfb2778e1f |
| `features/goals/components/goal-list-empty.spec.tsx` | 3ee8c9bfd19a2cc437c83b12e4e0df45cbcb4d3597b00fc37f2a04b1b332e0b9 |
| `features/goals/components/goal-list-error.spec.tsx` | 4aa3e2ce62b5dc156ec31d1ad7f810b0649b98f10fb351ce870c4f8dff5b37d4 |
| `components/ui/progress-bar.spec.tsx` | fb7897ddaaed0bdf238a682846a014c7c6029ff2de5f94dc1a738b2f714e0d76 |
| `app/[locale]/(protected)/goals/page.spec.tsx` | 22ac938335b6c19edf43c8d7f920c55a818aa8f145f42e3da22e046a2fc3420f |
| `features/projects/components/project-table.spec.tsx` | 6c8262e129c33d35c6e64782f2cd25b643e03a5e2ff44d8ed50ee9714fd6ac7a |
| `features/projects/components/project-table-fallback.spec.tsx` | bbdaccb3ee4054056aec4f4e6164636ee1bd08da24812f16a47ca380973a5738 |
