---
artifact_type: test_report
story: US-05-04-web
layer: web
version: 2
status: APPROVED
updated_at: 2026-12-12T16:29:18Z
produced_by: test-writer
inputs:
  - { path: docs/stories/epic-05/US-05-04-web/story.md, version: 2 }
  - { path: docs/stories/epic-05/US-05-04-web/spec.md, version: 2 }
  - { path: docs/stories/epic-05/US-05-04-web/plan.md, version: 1 }
  - { path: docs/stories/epic-05/US-05-04-api/spec.md, version: 3 }
feedback:
  - { at: 2026-12-12T16:27:58Z, from: IMPLEMENTATION, key: test_gap }
---

# US-05-04-web — Tests

Paths under `apps/web/`. `U` = unit, `C` = component, `R` = route, `I` = route integration,
`update` = existing file changed.

## Tests

| AC | Test file | Test name (summary) | Level |
|---|---|---|---|
| 1 | `src/features/i18n/utils/format-date.spec.ts` | `formatDateTime`: Kyiv / New York, en / uk literals, zone not browser, plain spaces | U update |
| 1 | `src/features/i18n/utils/format-number.spec.ts` | `formatSignedPercent`: 7, -5 (U+002D), 0, ±100, ±1, en and uk | U update |
| 1, 6 | `src/features/i18n/utils/history-strings.spec.ts` | `history.*` keys and literal copy, en and uk; `common.finalized` | U |
| 3 | `src/features/i18n/utils/contribution-messages.spec.ts` | `finalized` moves to `common.finalized`, gone from `contributions.list` | U update |
| 2 | `src/hooks/use-paged-list.spec.tsx` | last page's `totalCount` after Load more; `null` absent / loading / none / error | U update |
| 2 | `src/lib/utils/focus-row-link.spec.ts` | row header when no link; link first; missing row | U update |
| 3 | `src/components/ui/lock-badge/index.spec.tsx` | children in `badge-neutral whitespace-nowrap`, `aria-hidden` lock icon | C |
| 3 | `src/components/ui/finalized-badge/index.spec.tsx` | "Finalized" / "Фіналізовано" in the lock badge | C |
| 1, 2, 4, 5 | `src/features/goals/utils/goal-progress-events-query.spec.ts` | key (Goal id, no cursor), options, `nextCursor`, read error kinds | U |
| 2, 4, 5 | `src/features/goals/requests/get-goal-progress-events-page.spec.ts` | encoded id, `?cursor=`, page + `totalCount`, 12 bad shapes, `session_ended`, `failed` | U |
| 1-5 | `src/features/goals/hooks/use-goal-progress-history.spec.tsx` | loading, "Showing 10 of 14", 14 of 14, 3 of 3, 12 of 13, none, error + retry, Load more failure, 3 session codes, uk count | U |
| 1-4, 6 | `src/features/goals/components/goal-details-gate/goal-progress-history.spec.tsx` | AC-1 card, table, rows; AC-2 count, Load more pending / failed / focus on row-11 header; AC-3 badge; AC-4 skeleton, empty, error, retry; AC-5 ended session; AC-6 uk | C |
| 1, 3, 6 | `src/features/goals/components/goal-details-gate/goal-progress-history-table.spec.tsx` | columns and `hidden` classes, `<time>`, Event zone, progress, change, "Change:", Note, dash, badge | C |
| 4 | `src/features/goals/components/goal-details-gate/goal-progress-history-skeleton.spec.tsx` | `aria-hidden` table, 3 rows, polite sr-only status en / uk | C |
| 1, 4, 6 | `src/features/goals/components/goal-details-gate/goal-details.spec.tsx` | card order, own BFF read, same card for 5 lifecycle states, uk; file-level `fetch` stub (setup); banner `status` checks scoped outside the history card | C update |
| 1 | `src/features/goals/components/goal-details-fallback/index.spec.tsx` | "draws four cards" (4 `.card`, 4 `.card.section-card`) | C update |
| 2, 5 | `src/lib/api/list-goal-progress-events.spec.ts` | URL, encoded id, `limit=10[&cursor]`, bearer, `weekStart` dropped, shapes, failures, no logging | U |
| 2, 5 | `src/app/api/goals/[id]/progress-events/route.spec.ts` | forwarding, ignored `limit`, cursor `400` without NestJS, `no-store`, no cookie, session codes, 403 / 404 / 5xx | R |
| 5 | `src/app/api/goals/[id]/progress-events/route.int-spec.ts` | 200 trimmed page, 401 `{ code }` keeps `bff.session` row, `session_missing`, empty cursor | I |
| 1, 3 | `src/features/contributions/components/contribution-list/index.spec.tsx` | typing only: `totalCount: null` in the `UseContributionList` mock (new `PagedList` field) | U update |
| 6 | manual | below | manual |

Matrix rows with no edit: `intl-scan.spec.ts`, `contribution-row-restriction.spec.tsx`,
`contribution-range-total-gate/*.spec.tsx` (stay green; none run red).

### Manual check (not met)

| AC | Steps | Evidence | Result |
|---|---|---|---|
| 6 | Goal Details of a Goal with 14 Events at 320 px (Chrome, Firefox, Safari): no horizontal page scroll; Change under Progress, Note under the date. Tab to Load more, press Enter: focus ring on the row header of row 11. Repeat in `uk`. | One line per browser: scroll yes/no, ring yes/no; a 320 px screenshot (D-05-06) | not met |

## Feedback addressed

| Finding (IMPLEMENTATION `test_gap`) | Change in `goal-details.spec.tsx` |
|---|---|
| 1. Active, "shows no banner, tab, …" | new helper `pageStatuses(locale)`: every `status` outside the region "Progress History" / "Історія прогресу"; asserts length 0 |
| 2. archived Goal, info banner (en, uk) | `pageStatuses(locale)` has length 1 and that one is visible |
| 3. archived Project, warning banner (en, uk) | `pageStatuses(locale)` has length 0 |

Expectations kept: no banner status for an Active Goal or an archived Project, exactly one info
banner for an archived Goal. Scoping (not waiting for the fetch) keeps the check independent of
the card's state: its skeleton and count are both `status` (AC-2, AC-4). The helper also requires
the card to be present. No other test changed.

## Stubs

Throw `not implemented` (or are types, constants, strings) so the tests compile. IMPLEMENTATION
fills or replaces each; `src/` paths.

- `features/i18n/utils/format-date.ts` (`formatDateTime`), `format-number.ts`
  (`formatSignedPercent`); `features/i18n/index.ts` exports both.
- `components/ui/lock-badge/index.tsx`, `components/ui/finalized-badge/index.tsx`.
- `features/goals/utils/goal-progress-events-query.ts`,
  `requests/get-goal-progress-events-page.ts`, `hooks/use-goal-progress-history.ts`.
- `features/goals/components/goal-details-gate/goal-progress-history.tsx`,
  `goal-progress-history-table.tsx`, `goal-progress-history-skeleton.tsx` (not yet in
  `goal-details.tsx` or the fallback, so existing specs stay green).
- `lib/api/list-goal-progress-events.ts` (also its types), `app/api/goals/[id]/progress-events/route.ts`.
- Not throwing: `features/goals/types.ts` (4 types), `constants.ts` (query key, title id),
  `types/paged-list.ts` (`totalCount` on `PagedListPage` and `PagedList`), and
  `hooks/use-paged-list.ts` returning `totalCount: null` (IMPLEMENTATION derives it).
- Not done, so the strings tests fail: `en.json` / `uk.json` (`common.finalized`,
  `goals.details.history.*`, removal of `contributions.list.finalized`).
- Lint: the stubs' unused `_` parameters warn until they are filled; no spec warns.

## Red run

Round 1 (before implementation): `pnpm exec vitest run` in `apps/web`: 9996 tests, 9823 pass, 173 fail, every failure in the files
above. `--config vitest.config.integration.ts` on the route int-spec: 5 of 5 fail.

- Stub call (`not implemented`): all of `format-date` (7), `format-number` (8), lock / finalized
  badge (4), query (7), request (22), hook (15), table (19), skeleton (3), card (26), adapter (29),
  route (15) and route int (5). Adapter and request tests show it as "promise rejected instead of
  resolving".
- `use-paged-list`: "is the total of the last loaded page" expected null → 4.
- `focus-row-link`: "focuses the row header of body row 2" body → the `th`.
- `contribution-messages`: `common.finalized` undefined → 'Finalized' / 'Фіналізовано'.
- `history-strings` (5): `history` keys `[]`, copy `title` undefined, `common.finalized` undefined.
- `goal-details-fallback`: 3 `.card` → expected 4.
- `goal-details`: 8 fail with no region "Progress History" / "Історія прогресу" (and no "Showing 1 of 1").

## Green on entry

Round 2 (re-entry): the 5 cases of findings 1-3 pass, because the production code already shows
the right banners; only the query was wrong. Full run `pnpm exec vitest run` in `apps/web`: 571
files, 9996 tests, all pass. Lint on the file: clean; `pattern-check --width`: nothing.

Round 1: none, except two cases added next to a red one, which pass because the
stub already behaves so (each stays as a regression guard):

- `use-paged-list` "is null for a list whose pages carry no total" and "is null while loading,
  on none and on error": the stub returns `totalCount: null`.
- `focus-row-link` "prefers the first link of the row" and "does nothing for a missing row of a
  table with no link": the current function already does both.

## Test file hashes

| Test file | SHA-256 |
|---|---|
| `src/app/api/goals/[id]/progress-events/route.int-spec.ts` | 43976ede8066218c6f9d45a8f8ded1ce49bad2b96760d94346ac29909850fc6b |
| `src/app/api/goals/[id]/progress-events/route.spec.ts` | 07e62f4a538f4efe80d6f86ef1e19f24937e20553413d4b7ebdd30fecccb0453 |
| `src/components/ui/finalized-badge/index.spec.tsx` | 35d1793a3fdbedaa38d0137fa98b9506b23008047236a96ace62435481d08283 |
| `src/components/ui/lock-badge/index.spec.tsx` | f453aa46d86fcd90703910f4d04536a25e6ebe0e20aadab15d35a8cc80d9d11a |
| `src/features/contributions/components/contribution-list/index.spec.tsx` | 4939af2573aa7246b7ad2eca7ba32138a8809fc72e00b9960783d3d4c13faf4d |
| `src/features/goals/components/goal-details-fallback/index.spec.tsx` | f170367ad2775f904ea237a4ecbeac9fd278c977a41f6fe6960c13070529269c |
| `src/features/goals/components/goal-details-gate/goal-details.spec.tsx` | f3df139492b450cd3a9e74276889b9e84029ae876fc53872e6ea59ee21f3157d |
| `src/features/goals/components/goal-details-gate/goal-progress-history-skeleton.spec.tsx` | 41aa44f296fb62741e685fb8e4118585e4f8b2f396e98b2495600319965b1c08 |
| `src/features/goals/components/goal-details-gate/goal-progress-history-table.spec.tsx` | 62f9201ab61f99eab55c3f0537da76c4e22a338f62b18c9ced9a21255eb14435 |
| `src/features/goals/components/goal-details-gate/goal-progress-history.spec.tsx` | 9ca28bc89ad97f8a204ad62fb14308b9d24ff3a483d580e51254f37a83cc0da3 |
| `src/features/goals/hooks/use-goal-progress-history.spec.tsx` | d8930fbc117038b20d1a61e0ac5a4dd6f34868bf0629fa891d73e9b9006d7d9d |
| `src/features/goals/requests/get-goal-progress-events-page.spec.ts` | 895a897d84ef50cdf78f7fb5bc7629f406ac82e1323069d5cbf3567c99d981a6 |
| `src/features/goals/utils/goal-progress-events-query.spec.ts` | 0d31a7aa9168dde9beb4d762f3aecc33d3b80cfafd92c429482c5d09c9860f5d |
| `src/features/i18n/utils/contribution-messages.spec.ts` | e3d5aa2ad2660eab8685bb101c7d8474fb52bf4a4f8c75fdcecd472373a1bc89 |
| `src/features/i18n/utils/format-date.spec.ts` | 117912cfdbc3bb474090f4fa0550679e6d460d2e846028a2b55746bd4f853234 |
| `src/features/i18n/utils/format-number.spec.ts` | 0ef43fc2467389dbb2a04daf3f10ff490e782a43851ab92b210c55a645529bb3 |
| `src/features/i18n/utils/history-strings.spec.ts` | 82f75810ac736524173d3158eba253c300dee49b36b2a2468b243e74bdfea359 |
| `src/hooks/use-paged-list.spec.tsx` | e512febcffa11f3eddb3f3770f7e3008e0cf5c96b87be027508816bdb92c7af1 |
| `src/lib/api/list-goal-progress-events.spec.ts` | 4ef85f30293c395cb4138d628f587fefb62061256fe462839e027f5cc14861e9 |
| `src/lib/utils/focus-row-link.spec.ts` | f7098f5fd0aa26adfac1df107c8bf0e8ae625c38c1ce87f91835a35d4c1c459f |
