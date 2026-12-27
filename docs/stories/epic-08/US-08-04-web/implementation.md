---
artifact_type: implementation_report
story: US-08-04-web
layer: web
version: 4
status: APPROVED
updated_at: 2026-12-27T15:45:58Z
produced_by: next-implementor
inputs:
  - { path: docs/stories/epic-08/US-08-04-web/story.md, version: 2 }
  - { path: docs/stories/epic-08/US-08-04-web/spec.md, version: 4 }
  - { path: docs/stories/epic-08/US-08-04-web/plan.md, version: 2 }
  - { path: docs/stories/epic-08/US-08-04-web/tests.md, version: 4 }
  - { path: docs/stories/epic-08/US-08-04-api/spec.md, version: 1 }
---

# US-08-04-web — Implementation

The story is implemented and all its tests and the package checks pass. This version adds the bar
width of AC-1 (spec v4, plan row 14): 24 px below a 960 px viewport, 40 px from it on, centred on the
day. It is one class list on the segment's `rect`; `barSize` stays 24.

## Changes

`R/` = `apps/web/src/features/reflections/`, `V/` = `R/components/reflection-view/`, `A/` = `apps/web/src/`.

| File | Change | AC |
| --- | --- | --- |
| `apps/web/package.json`, `pnpm-lock.yaml` | `recharts` 3.11.3, `react-is` 19.3.0, exact | 1 |
| `A/lib/api/get-week-review.ts` | maps `weeklyAttention`; a bad item or day fails the read | 1, 5 |
| `R/utils/week-chart.ts` | axis, series, labels, view with every text formatted | 1-3 |
| `R/constants.ts` | heading id, `SERIES_COLORS` | 1, 3 |
| `A/styles/theme.css` | 14 chart tokens with `--color-*` | 3 |
| `A/hooks/use-tooltip-press.ts` | press handling moved out of `useTapTooltip` | 2 |
| `A/components/ui/rounding-info/use-tap-tooltip.ts` | uses the shared hook; its spec unchanged | 2 |
| `R/hooks/use-open-day.ts` | the one open day | 2 |
| `V/` `series-dot`, `week-legend`, `week-day`, `week-chart-segment`, `week-chart-drawing`, `week-chart` (new `.tsx`) | legend, day control and card, drawing | 1-4 |
| `V/week-chart-segment.tsx` | 40 px and an 8 px shift left from a 960 px viewport | 1 |
| `V/weekly-attention-section.tsx` | the section | 1, 3 |
| `V/week-content.tsx`, `V/week-sections.tsx` | place between the cards and the comparison | 1 |
| `R/components/week-review-fallback/index.tsx` | three section skeletons | 1 |

Message keys in `en` / `uk` and the `WeekChart*` types were already final from `TEST_FIRST`; all its
stubs are gone.

## Deviations from the plan

None.

## Green run

All run for this version, after the last edit.

| Command | Result |
| --- | --- |
| `pnpm turbo run lint typecheck test --filter=@archipelago/web` | exit 0: lint and typecheck 0 errors (3 warnings in files the story does not touch); 794 files, 14561 tests passed, 0 failed |
| `pnpm --filter @archipelago/web test:int` | exit 0, 23 files, 383 passed |
| `pnpm format:check` | exit 0 |
| `node scripts/pattern-check.mjs` and `--gate` | exit 0, nothing found |
| `pnpm turbo run build --filter=@archipelago/web` | exit 0 |
| `caffeinate -d -u pnpm --filter @archipelago/web test:browser weekly-attention reflection-week no-horizontal-scroll` (against the running `pnpm dev`) | 249 passed, 0 failed (Chromium, Firefox, WebKit), the six red bar-width cases of `tests.md` v4 included |

The test files match `tests.md` → Test file hashes (11 of 11).

## Test repairs

None.

## Notes for review

- `pnpm-lock.yaml`: besides the new packages, the existing `zustand@5.1.0` entry now resolves its
  optional peers `immer` and `use-sync-external-store`, which Recharts brings in.
- Plan F5 and F6 stand: a card taller than the free space cannot be scrolled from the keyboard, and
  Radix describes the open day with its card.
- Against mockup 02 (By day), intended differences: bars 24 px below 960 px and 40 px from it on (owner,
  at acceptance; not the mockup's 28 px), a 48 px axis, the card above the day with `text-sm` (plan
  row 13; the mockup has `text-xs` beside the day), no pills or chips. The widths are checked by the
  browser spec; no screenshot comparison was made again for this version.
- At acceptance: the `reflections` row of the module map (spec, Open points) and the bar widths in
  `docs/design/README.md` → EPIC-08, Weekly Attention (plan F9).
