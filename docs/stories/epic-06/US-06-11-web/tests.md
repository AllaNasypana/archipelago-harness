---
artifact_type: test_report
story: US-06-11-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-20T10:54:08Z
produced_by: test-writer
inputs:
  - { path: docs/stories/epic-06/US-06-11-web/story.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-11-web/spec.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-11-web/plan.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-11-api/spec.md, version: 2 }
---

# US-06-11-web — Test report

Paths under `apps/web/src/`; `wt/` = `features/focus/components/week-tab-gate/`. Strings in tests are
the literals of spec → Strings (the keys do not exist yet). `pill-link/index.spec.tsx`,
`wt/plan-table.spec.tsx`, `format-date.spec.ts` are existing, unchanged and green (rows with no new red).

## Tests

| AC | Test file | Test name (summary) | Level |
| --- | --- | --- | --- |
| 1, 3, 5, 6 | `lib/api/get-week-attention.spec.ts` | path, Bearer, no-store, 5000 ms, encoded week; mapped fields only; null versions and shares; unrounded share; 401 codes, 400 week, 5xx; 16 bad bodies; never throws or logs; `toWeekAttention` | unit |
| 6 | `features/focus/utils/require-week-attention.spec.ts` | data; redirect on both session codes; `null` on 500/400 | unit |
| 1 | `features/focus/utils/planned-total-of.spec.ts` | 60+40; stored sum below 100; empty | unit |
| 6 | `features/focus/utils/plan-tab-href.spec.ts` | Plan href en/uk on current, future; `null` on past, finalized | unit |
| 1 | `features/focus/utils/plan-goal-state.spec.ts` | `update`: 4 cases with an attention Goal (same state order) | unit |
| 3 | `features/i18n/utils/format-number.spec.ts` | `update`: `formatShare` en/uk 33.3, 0, 0.049, 0.001, 0.05, 0.1, 99.96, 100, 12.34; no U+00A0 / U+202F | unit |
| 1–6 | `features/i18n/messages/comparison-strings.spec.ts` | 15 `focus.comparison` keys, en and uk | unit |
| 2 | `features/focus/hooks/use-compared-version.spec.tsx` | false at mount; select(true/false); repeat | hook |
| 4 | `features/focus/hooks/use-tap-tooltip.spec.tsx` | tap opens; mouse press on open closes once; keyboard click toggles; stale press not reused; pointerdown not prevented | hook |
| 2 | `components/ui/pill-button/index.spec.tsx` | `button type="button"`, `aria-pressed`, onClick, fill and weight | component |
| 1, 3, 7 | `wt/comparison-table.spec.tsx` | columns and description en/uk; Goal rows in order (link, badge, Project, Planned, Actual, time); Unplanned row last, "—" + sr-only, outside links with share · time in order, all-planned line; Total sum, "100.0%", time, button; stored sum 55%; three "33.3%"; "<0.1%", "0.0%"; AC-7 classes | component |
| 4 | `wt/rounding-info.spec.tsx` | focus (en/uk), hover, `aria-describedby`, click open and close, Escape, Tab away after focus and after click | component |
| 2 | `wt/week-comparison.spec.tsx` | group name and pills en/uk; Original press, focus stays, repeat, back; no push/replace, URL same; no pills without Original; new key → Current | component |
| 5 | `wt/no-actual-data.spec.tsx` | texts en/uk; link on current only; no table, no "%" | component |
| 6 | `wt/no-plan-block.spec.tsx` | `update` (moved from `history-empty.spec.tsx`, expectations unchanged, `tab="history"`); new: `tab="comparison"` icon, text, link, past text | component |
| 1–7 | `wt/index.spec.tsx` | `update`: setup only (mock + no-plan default read); new: reads once per tab, redirect, table, pills, past/finalized (R11), No Actual Data with pills, no plan (current, future, beyond, past, finalized), precedence, Load error | component |
| 7, 2, 4 | US-06-16-ops | 320 px; keyboard and touch (see Deferred manual checks) | manual, deferred |

## Stubs

Throw `not implemented` (functions, hooks) or return `null` (components); IMPLEMENTATION fills them.

- `lib/api/get-week-attention.ts` (types, `toWeekAttention`, `getWeekAttention`; starts with `import 'server-only'`)
- `features/focus/utils/require-week-attention.ts`, `planned-total-of.ts`, `plan-tab-href.ts`
- `features/focus/hooks/use-compared-version.ts`, `use-tap-tooltip.ts`
- `features/focus/types.ts`: adds `ComparedVersion`, `UseComparedVersion`, `UseTapTooltip` (final)
- `features/i18n/utils/format-number.ts` `formatShare` and its export in `features/i18n/index.ts`
- `components/ui/pill-button/index.tsx`; `wt/comparison-table.tsx`, `rounding-info.tsx`, `no-actual-data.tsx`, `no-plan-block.tsx`, `week-comparison.tsx`
- Fixture `test/fixtures/week-attention.ts` (final, hashed). Not created: `comparison-body`, `actual-cell`, `plan-goal-cell`, `pill-variants`, `use-tap-tooltip` wiring, en/uk keys.
- `history-empty.spec.tsx` deleted (moved to `no-plan-block.spec.tsx`); `history-empty.tsx` is left for IMPLEMENTATION to delete.

## Red run

`pnpm --filter @archipelago/web prisma:generate`, then `pnpm exec vitest run <16 files>` and the full
`vitest run`: 163 failed, 12722 passed; no file outside the story fails.

- `get-week-attention.spec.ts` 39, `require-week-attention.spec.ts` 5, `planned-total-of` 3, `plan-tab-href` 4, `use-compared-version` 3, `use-tap-tooltip` 6, `format-number` 10 (the new `formatShare` ones): the stub call throws `not implemented`.
- `comparison-strings.spec.ts` 15: `undefined` → the en/uk text.
- `pill-button` 3, `comparison-table` 21, `rounding-info` 8, `week-comparison` 8, `no-actual-data` 5, `no-plan-block` 10: the `null` stub renders nothing; each stops at its role or text query (e.g. button "A", table "Planned vs Actual", icon `svg.lucide-chart-no-axes-column`).
- `index.spec.tsx` 23 new: `requireWeekAttention` never called (called once → 0 calls), no table, no pills, no no-plan or No Actual Data block, no `load-error`, redirect not thrown. The 95 others pass (existing and unchanged expectations).
- `plan-goal-state.spec.ts` 4 new cases pass at runtime (only a parameter type widens); red is the typecheck: `pnpm exec tsc --noEmit` → `plan-goal-state.spec.ts(34,26): TS2345 'AttentionGoal' is not assignable to 'PlanGoal'`.
- Logic proof: with a throwaway implementation of the hooks, `RoundingInfo`, `PillButton`, `WeekComparison` (en only, since removed) the hook, tooltip, pill and comparison specs passed in en; only the uk cases failed. This checks the tests are satisfiable with the plan's Decisions (Radix 700 ms hover delay handled by a 3000 ms `findByRole`).

## Green on entry

Not a re-entry. Four new gate cases are guards that hold before the change because the gate does not read yet, and must stay green: "reads none on the plan tab", "reads none on the history tab", "reads none and shows the Load error when the week view failed", "keeps the History no-plan block as it is".

## Deferred manual checks

| AC | Steps | Expected | Evidence to capture |
| --- | --- | --- | --- |
| 7 | Open `/en/weekly-focus?tab=comparison` on the current week with a confirmed plan of three Goals with long names (no spaces, 60+ chars) and two outside Goals with time; resize the window to 320 px; check Current, then press "Original v1" (needs two versions) | The page has no horizontal scroll (`document.documentElement.scrollWidth` ≤ 320); Planned shows as "Planned: N%" under each Goal name and under the Total; the bar is hidden; long names wrap | Screenshot of Current and of Original at 320 px; the `scrollWidth` value |
| 2, 4 | On the same page with a keyboard only: Tab to "Current v2", "Original v1", each outside-Goal link and "About rounding"; press Space on "Original v1"; focus "About rounding", press Esc; on a touch device tap "About rounding" twice | Each control shows a visible focus ring; Space switches the table and keeps the focus on the pill; the focus opens the Tooltip and Esc closes it with the focus kept; the first tap opens it, the second closes it | Short screen recording or screenshots of the ring on each control and of the open Tooltip |

## Test file hashes

| Test file | SHA-256 |
| --- | --- |
| `lib/api/get-week-attention.spec.ts` | 6dafb0565b89addd5cd11ecfb6186d8368691372837a07ab34a19f953baa5842 |
| `features/focus/utils/require-week-attention.spec.ts` | 8b5ff2c42d35fae1eefe1984ad2c067f0b484f37918138cb30b8fb992a93efd4 |
| `features/focus/utils/planned-total-of.spec.ts` | 0cd26f2f5ece0f1c0c66a0b9544df3b2ad96e31692aa35d412d3761da5623e16 |
| `features/focus/utils/plan-tab-href.spec.ts` | 0e16b288d4e950606fd2cb823fc44cd773ce9e31dbfbbd23b5cd39c0837ce01d |
| `features/focus/utils/plan-goal-state.spec.ts` | ff5bade420090014b73d3c9e2411757cc914b84885febf9f00a3a4bd473d5bcc |
| `features/i18n/utils/format-number.spec.ts` | 623fb6bba0048e225c04e39c2368baa611fd83b61c13853a4f421a235c864b74 |
| `features/i18n/messages/comparison-strings.spec.ts` | 19d90e344e06ac5b7e555aaa0f18b569caa6fbe000b94ccec8728aa1f82f9182 |
| `features/focus/hooks/use-compared-version.spec.tsx` | 45f2165b6fed6102e97c293d8cb0306de3b4ad2e889e037fbcb4ec9111768f8f |
| `features/focus/hooks/use-tap-tooltip.spec.tsx` | f319606e1fc6d844ffaa981251ab9fe398a9dcf8af8235746adb73d90c89b08d |
| `components/ui/pill-button/index.spec.tsx` | 4f76de07bb2c5499dd514fde251035d22b31cfec799052bb55e068a1596a3d26 |
| `features/focus/components/week-tab-gate/comparison-table.spec.tsx` | ad92a21c274bf9e3e8c48d7f7c6d555835a8780588450b1cd6b93b5373e89ba2 |
| `features/focus/components/week-tab-gate/rounding-info.spec.tsx` | 881851232bf97e629a3c02c0494939831e87dec5db6d97331037ae9e88393f55 |
| `features/focus/components/week-tab-gate/week-comparison.spec.tsx` | 35c2def452976b6dfc8feef9a722f121820b4565e85597d288c5b55da01c0b43 |
| `features/focus/components/week-tab-gate/no-actual-data.spec.tsx` | c8fef9668d2dbc574100bf25c0a94e15559647edb30ce618b045ba87e10c2f43 |
| `features/focus/components/week-tab-gate/no-plan-block.spec.tsx` | a2f381070624fe5bcb08d9f5c4fe3d2e53992c088f2a38319a01c46344f16a8c |
| `features/focus/components/week-tab-gate/index.spec.tsx` | e5f58592b364e97651a3a2824c17f46efab15c605b86cd57ec10eb807064c9c5 |
| `test/fixtures/week-attention.ts` | 1beca0e56d2c9a76cb56e67d3310d9d1f6004152e03291eeceb181f1ed7b89c8 |
