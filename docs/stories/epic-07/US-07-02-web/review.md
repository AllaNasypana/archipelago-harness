---
artifact_type: review
story: US-07-02-web
layer: web
version: 5
status: APPROVED
updated_at: 2026-12-23T16:34:53Z
produced_by: story-reviewer
verdict: PASS
inputs:
  - { path: docs/stories/epic-07/US-07-02-web/story.md, version: 2 }
  - { path: docs/stories/epic-07/US-07-02-web/context.md, version: 1 }
  - { path: docs/stories/epic-07/US-07-02-web/spec.md, version: 2 }
  - { path: docs/stories/epic-07/US-07-02-web/plan.md, version: 1 }
  - { path: docs/stories/epic-07/US-07-02-web/tests.md, version: 3 }
  - { path: docs/stories/epic-07/US-07-02-web/implementation.md, version: 5 }
  - { path: docs/stories/epic-07/US-07-01-api/spec.md, version: 2 }
---

# US-07-02-web — Review

## Verdict

PASS — all checks pass, every AC has a passing test, and the owner's four points are in place.

Since version 4 only `dashboard-gate/index.tsx`, `comparison-table.tsx` and their two specs changed (by file time).

| Owner's point (2026-12-23T16:26:47Z) | State | Evidence |
| --- | --- | --- |
| Second column head without the version number | done | `comparison-table.tsx` reads the existing `focus.plan.form.planned`; the header test expects "Planned" / "Заплановано"; the pills keep their numbers |
| Total row `align-middle` | done | `<tr className="bg-muted align-middle">`, read in the code; styling only, no test |
| A new week returns to Current (F5 of the spec review, option a) | done | `DashboardSections` has `key={week.weekStart}`, as Weekly Focus does; the case "returns to Current when a re-read brings a new week (AC-3)" was red before the code by `tests.md` and passes now; "keeps Original over a re-read…" still passes |
| The three Ukrainian texts approved | unchanged | `app-shell-messages.spec.ts` passes |

The first and third points depart from `spec.md` v2 (Table; Route; Open points) by the owner's decision, and
`tests.md` and `implementation.md` record that, so they are no finding. The three checks of the number in the head
left `dashboard-sections.spec.tsx` for the same reason; rows, Planned values, badge and cards still prove the switch.

The blocking findings of version 3 (F5, F6) stay resolved. The layout measurements of version 4 (13 widths from 320 to 1100 px,
`en` and `uk`) were not repeated: the paddings did not change, and the head only got shorter.

## Checks

| Command | Exit | Result |
| --- | --- | --- |
| `pnpm db:up`; `prisma:generate` for api and web | 0 | healthy; generated |
| `pnpm format:check` | 0 | clean |
| `pnpm turbo run lint typecheck test build` | 0 | 12 of 12 tasks, all replayed from the cache; web 757 files, 14024 tests; api 169 files, 3781 tests; 3 lint warnings, none in a file of the diff |
| `pnpm --filter @archipelago/web test:int` | 0 | 22 files, 379 tests |
| `pnpm --filter @archipelago/web test:browser` | 0 | 78 passed in Chromium, Firefox and WebKit, against the running `pnpm dev` of this repository |
| `node scripts/pattern-check.mjs 22fe9b2` | 1 | 5 §9 lines: the paddings and alignment of the Goal column head (three tables) and of the row header (`plan-goal-cell`, `unplanned-header-cell`). Covered by the 09-styles exception "Column widths, paddings and hide classes stay in the table's JSX"; `implementation.md` names each file |
| `node scripts/pattern-check.mjs --gate` | 0 | nothing found |

Test hashes: 25 of 25 match `tests.md` v3. The two recorded repairs (the import path in `plan-allocation.spec.ts`,
the scroll before the click in the 320 px spec) are technical; no expectation changed.

## AC coverage

| AC | Test | Passing |
| --- | --- | --- |
| AC-1 | `comparison-table.spec.tsx` rows; `format-number`, `deviation-tone`, `theme`, `get-dashboard` specs; browser: the table inside its card at 320 and 768 px, keyboard path | Yes |
| AC-2 | `comparison-table.spec.tsx` Unplanned Attention and Total; `rounding-info/` specs; browser: rounding text inside 320 px | Yes |
| AC-3 | `dashboard-sections.spec.tsx`; `period-boundary` spec; browser: re-read, period change | Yes |
| AC-4 | `comparison-table.spec.tsx` without tracked time; `dashboard-sections.spec.tsx`; browser: 320 px, plan without time | Yes |
| AC-5 | `dashboard-gate/index.spec.tsx` without a plan; `pill-button` spec; browser: 320 px | Yes |
| AC-6 | `plan-link-gate` and page specs; browser: keyboard path | Yes |
| AC-7 | `dashboard-fallback`, `dashboard-gate/index`, `dashboard-load-error` specs; browser: 320 px, loading | Yes |

## Findings

Paths are under `apps/web/src/`. None is blocking.

| # | Severity | Part | File:line | Finding | Fix |
| --- | --- | --- | --- | --- | --- |
| F2 | non-blocking | Test design | `components/ui/rounding-info/use-tap-tooltip.ts` `onFocus` | The one-frame delay is a justified deviation, but no jsdom case checks it. By `implementation.md` the committed keyboard browser check guards it only in WebKit, where it passes | A case in `use-tap-tooltip.spec.tsx`: closed right after the focus, open after the frame, not opened when the focus has left |
| F3 | non-blocking | Correctness | same file, `openBeforePress` | A press that ends without a click (dragged off, or a touch scroll) leaves the ref set. The next keyboard focus then skips the delay, so below the fold the text can close at once again. The stale ref is older than this story; its effect on focus is new | Clear the ref also when a press ends without a click |
| F4 | non-blocking | Readability | `dashboard-gate/comparison-table.tsx`, `analytics/utils/deviation-tone.ts` | `text-muted-foreground group-hover:text-foreground` is written four times. No breach: spec → Table prescribes the pair there and spec → Design allows no shared class | Leave, or one constant in the feature |

## Promote

- `P1` — `apps/web/docs/patterns/10-localization.md`, the bullet on date, number and plural formatting,
  after the `formatShare` item; no new index line. Insert:
  "a signed difference of two percentages with `formatPercentagePoints(locale, value)` (one decimal,
  "+15.0 pp" / "+15,0 в. п.", U+2212 as the minus, plain spaces; a value that rounds to zero has no
  sign) (US-07-02-web);"
- `P2` — `docs/architecture/module-map.md`, web features, replace the `analytics` row:

| `analytics` | Alignment Dashboard `/dashboard` (US-07-01-web, US-07-02-web): `?period=current\|previous` (current without it) in one Zod schema, an invalid value replaced by the bare URL with no api call; `requireDashboard` (`React.cache`, `server-only`) reads `GET /analytics/dashboard` (`lib/api/get-dashboard.ts`) once for all gates of a render, `null` = Load error; every part that waits for that read sits in `PeriodBoundary`, a `<Suspense>` keyed by the period; Current week badge, the api's date range, period pills and the Summary Cards ("—" with the reason without a plan or without time); the Attention Comparison under them: Planned, Actual and the api's Δ per Focus Goal, the Unplanned Attention row and the Total, Needs Review by the Planned sum only (D-07-08); both versions are rendered on the server and `DashboardSections` holds the Current / Original choice (page state, Current after a period change, kept over a page re-read of the same week) for every section that follows the version; without a plan two disabled pills and a text; `PlanLinkGate` in the header links to that week's plan through `weeklyFocusHref` of `focus` (Edit Plan, View Plan for a past week); the web computes no week, share or deviation, only the Planned sum; the segment layout holds the page column and the Unverified banner of `auth`; later Dashboard sections follow | delivered | EPIC-07, ADR-014, ADR-019, BR-025, BR-026, D71, D-07-06, D-07-07, D-07-08 |

## For the human

- **Look at:** the Total row, now centred vertically, and the head "Planned"; the Dashboard at 768 px in Ukrainian (a tablet in portrait), where Δ was cut off, and at 320–390 px.
- **Your padding classes got an addition:** from 768 to 1023 px all four Dashboard columns use the narrow padding again
  (`md:px-2 lg:px-4` after the classes you gave), because Δ was cut off there in Ukrainian.
- **Weekly Focus changes a little too,** because it shares the row header cells: narrower cell padding below 640 px
  in Plan, Comparison and the opened version of Version History, and a narrower Goal column padding from 768 to 1023 px.
  Spec → Components did not foresee this; `implementation.md` → Deviations records it. From 1024 px it is as before.
- **Your comment against the spec:** the times in Actual may now wrap below `sm`, where spec → Table says numbers
  do not wrap; recorded in the same place.
- **F2, F3** are left open by the implementor; both concern the About rounding button only.
- The focus change of About rounding, its text wrapping (`max-w-56`) and the darker time on a hovered row also reach
  Weekly Focus → Comparison; the last two are in the spec.
- **Residual risk:** the card check runs on 90-minute data; longer values were only measured by hand.
- **Case (b) of your decision stays:** after a return from Weekly Focus the page can still show Original chosen in the same week.
- **`spec.md` still says** "Planned (v‹n›)" and that the choice is kept into a new week; your decision overrides both, recorded in
  `tests.md` and `implementation.md`. Weekly Focus → Comparison keeps "Planned (v2)" in its head.
- Deferred to the epic's verification pass: 1 check, `tests.md` → Deferred manual checks.
