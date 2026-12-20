---
artifact_type: review
story: US-06-11-web
layer: web
version: 2
status: APPROVED
updated_at: 2026-12-20T11:07:06Z
produced_by: story-reviewer
inputs:
  - { path: docs/stories/epic-06/US-06-11-web/story.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-11-web/context.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-11-web/spec.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-11-web/plan.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-11-web/tests.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-11-web/implementation.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-11-api/spec.md, version: 2 }
verdict: PASS
---

# US-06-11-web — Review

## Verdict

PASS — every check passes, every AC has a passing test, and F2 (round 1) is resolved by `wt/total-header-cell.tsx`; the remaining findings are non-blocking.

## Previous findings

| # | Status | Evidence |
| --- | --- | --- |
| F2 | resolved | `TotalHeaderCell` is the one home of the Total row header set, used by `plan-table.tsx` and `comparison-table.tsx` (paddings in the table's JSX, §9 data table); the Comparison Total's Planned line adds `font-normal` (`plannedLine(total, 'font-normal')`), as `PlanTable` and the mockup; `pattern-check` no longer prints the line; no test file changed |

## Checks

Base `747590d`; diff in `apps/web` only (round 2 adds `wt/total-header-cell.tsx`, changes `plan-table.tsx`, `comparison-table.tsx`).

| Command | Exit | Result |
| --- | --- | --- |
| `pnpm db:up` | 0 | postgres, mailpit healthy |
| `pnpm --filter @archipelago/api prisma:generate` | 0 | generated |
| `pnpm --filter @archipelago/web prisma:generate` | 0 | generated |
| `pnpm format:check` | 0 | all files use Prettier style |
| `pnpm turbo run lint typecheck test build` | 0 | 12/12 tasks (web lint/test/typecheck replayed from the implementor's cache, web build re-run); web 692 files / 12885 tests, api 166 / 3718; web lint 3 warnings, all outside the diff (`priority-field`, `edit-goal.spec`, `edit-project.spec`) |
| `pnpm --filter @archipelago/web test:int` | 0 | 22 files, 379 tests |
| `node scripts/pattern-check.mjs 747590d` | 1 | 2 §9 lines, both covered by an exception (F1); no comment-width or lint line |
| `node scripts/pattern-check.mjs --gate` (plan → Checks) | 0 | 0 lines to fix |
| SHA-256 of the 17 files in `tests.md` → Test file hashes | — | all 17 match; `implementation.md` → Test repairs: none |

## AC coverage

| AC | Test | Passing |
| --- | --- | --- |
| AC-1 rows, Unplanned row, Total (C1), past/finalized (R11) | `wt/comparison-table.spec.tsx`, `planned-total-of.spec.ts`, `wt/index.spec.tsx` (table, past, finalized), `get-week-attention.spec.ts`, `plan-goal-state.spec.ts` | yes |
| AC-2 pills, page state | `wt/week-comparison.spec.tsx`, `use-compared-version.spec.tsx`, `pill-button/index.spec.tsx`, `wt/index.spec.tsx` (pills); keyboard pass deferred | yes |
| AC-3 one decimal, "<0.1%", no adjustment | `format-number.spec.ts` (`formatShare` en/uk), `wt/comparison-table.spec.tsx` | yes |
| AC-4 rounding Tooltip | `wt/rounding-info.spec.tsx`, `use-tap-tooltip.spec.tsx`; touch deferred | yes |
| AC-5 No Actual Data | `wt/no-actual-data.spec.tsx`, `wt/index.spec.tsx` (with pills, precedence) | yes |
| AC-6 no plan, Load error, History unchanged | `wt/no-plan-block.spec.tsx`, `plan-tab-href.spec.ts`, `require-week-attention.spec.ts`, `wt/index.spec.tsx` | yes |
| AC-7 below `sm` | `wt/comparison-table.spec.tsx` (classes); 320 px scroll deferred | yes |
| Strings en/uk | `comparison-strings.spec.ts`, `messages.spec.ts` parity | yes |

## Findings

| # | Severity | Part | File:line | Finding | Fix |
| --- | --- | --- | --- | --- | --- |
| F1 | non-blocking (exception) | Patterns §9 | `wt/comparison-table.tsx:68`; `wt/plan-goal-cell.tsx:19` | `pattern-check` prints the name-cell set `px-4 py-3 text-left font-normal` as repeated | Covered: §9a "name cell is `<th scope="row">` with `text-left font-normal`" and §9 data table "paddings … stay in the table's JSX" (as US-06-03-web F2); `plan-goal-cell.tsx:19` is the line moved out of `PlanTable`. No change |
| F2 | resolved | Patterns §9 | `wt/total-header-cell.tsx:8` | Round 1: Total row header copied between the two tables; see Previous findings | Done |
| F3 | non-blocking | Correctness | `src/styles/pill-variants.ts:5` | The base adds `cursor-pointer`, so `PillLink`'s rendered class string is no longer byte-for-byte the old one (plan #9, #10); recorded under `implementation.md` → Deviations. A link already shows the pointer, so no visible change; the `PillLink` spec stays green | Keep, or move `cursor-pointer` into `PillButton` only. Owner's choice |
| F4 | non-blocking | Readability | `wt/actual-cell.tsx:8`; `wt/comparison-table.tsx:95` | `share ?? 0` and `goal.actual ?? 0` handle a `null` the table never receives (the table renders only when `trackedMinutes > 0`, where the guard rejects `null`) | Optional: a narrowed version type for the table would drop both fallbacks; not worth a loop |
| F5 | non-blocking | Design | `wt/comparison-table.tsx:78-101` | The outside-Goal list and the "All recorded time…" line sit in the right-aligned Actual cell; the mockup (`weekly-focus.js` `comparisonSection`) puts them under the Unplanned label in the row header. Recorded under `implementation.md` → Deviations (the tests name the row by its header text). Keeping the row header short is a fair a11y reason, but the Actual column is the narrowest at 320 px | Owner's choice: keep (the 320 px pass checks the wrap), or follow the mockup, which needs the gate/table tests to name the row another way (a `test_gap` round) |

Checked without finding: adapter is `server-only`, never throws or logs, `no-store`, timeout, `401` codes and `fields: ['week']` per US-06-11-api Errors; the web computes no share, only the stored Planned sum (C1, BR-024, BR-026, epic §8); no route handler, no client data (ADR-019); no `Intl` outside `features/i18n` (ADR-020), `formatShare` returns plain spaces (pattern 10); types in `types.ts` / adapter, hooks without JSX, one hook per component (§8); `ProgressBar` `className` is placement only (§9); info button `Button ghost icon` with `aria-label` and `aria-hidden` icon (§9a); table named by the `h2`, `th scope` cols and rows (NFR-005); Next.js APIs used are `next/link` and Server/Client interleaving, both cited in the plan and present in `node_modules/next/dist/docs`.

## Promote

- **P1** — `apps/web/docs/patterns/10-localization.md`, the ADR-020 bullet, after "`formatInteger(locale, value)` from `@/features/i18n`;": "a share of recorded time with `formatShare(locale, 0-100)` (one decimal, plain spaces; a value above 0 and below 0.05 reads "<0.1%" / "<0,1%"; never adjusted to reach 100.0%, BR-026) (US-06-11-web);". No index entry (topic exists).
- **P2** — `apps/web/docs/patterns/09-styles.md`, the `PillLink` bullet, append: "A pill that is page state, not a URL filter, is `PillButton` (`components/ui/pill-button/`: `<button type="button" aria-pressed>`) in a `role="group"` with a name; both take their look from `pillVariants` (`src/styles/pill-variants.ts`), never a copy. (US-06-11-web)". No index entry.
- **Module map**, `docs/architecture/module-map.md`, web row `focus` (status `delivered`, EPIC-06): insert before "; later Weekly Focus parts":
  "; the Comparison tab reads `GET /analytics/weeks/{week}/attention` in the gate (`requireWeekAttention`, `lib/api/get-week-attention.ts`, `server-only`; only on Comparison, Load error on failure, session codes redirect) and renders both versions on the server; `WeekComparison` switches Current / Original by toggle pills (page state, reset per week, none when the versions are equal); one table per version: each Focus Goal's stored Planned and the api's unrounded Actual through `formatShare` with its time, the Unplanned Attention row always present with the outside Goals, a Total of the stored Planned sum and "100.0%" with the rounding Tooltip (`RoundingInfo`, `useTapTooltip`: hover, focus, tap); No Actual Data at 0 tracked minutes (Go to Contributions on the current week only); without a plan the no-plan block shared with History (`NoPlanBlock`); the web computes no share (US-06-11-web, BR-024, BR-025, BR-026, D-06-23)"

## For the human

- Deferred to the epic's verification pass: 2 check(s), `tests.md` → Deferred manual checks (AC-7 at 320 px; AC-2/AC-4 keyboard and touch).
- Look at `hooks/use-tap-tooltip.ts`: it relies on Radix 1.4.3 `TooltipTrigger` internals (`pointerdown` closes, `click` skipped on `preventDefault`); a Radix upgrade should re-run `rounding-info.spec.tsx` and the touch row of the pass.
- F3 and F5 are choices: `cursor-pointer` shared by both pills or only on `PillButton`; the outside-Goal list in the Actual cell (as built) or under the Unplanned label (mockup). The 320 px pass should look at a long outside-Goal name in that cell.
- The `analytics` web row of the module map stays `planned` (EPIC-07 Dashboard); the Comparison tab is part of the `focus` web feature.
