---
artifact_type: review
story: US-04-09-web
layer: web
version: 3
status: APPROVED
updated_at: 2026-12-10T11:15:53Z
produced_by: story-reviewer
inputs:
  - { path: docs/stories/epic-04/US-04-09-web/story.md, version: 2 }
  - { path: docs/stories/epic-04/US-04-09-web/context.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-09-web/spec.md, version: 2 }
  - { path: docs/stories/epic-04/US-04-09-web/plan.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-09-web/tests.md, version: 2 }
  - { path: docs/stories/epic-04/US-04-09-web/implementation.md, version: 3 }
  - { path: docs/stories/epic-04/US-04-05-api/spec.md, version: 1 }
verdict: PASS
---

# US-04-09-web — Review

## Verdict

PASS. Every check passes and every AC has a passing test. The human's choices F5 (b) and F7 (b) are applied through TEST_FIRST and IMPLEMENTATION. The only open item is the manual checks (F6), which the human makes before accepting.

## Checks

Base `a2e100d`, run from the repo root.

| Command | Exit | Result |
| --- | --- | --- |
| `pnpm db:up` | 0 | postgres, mailpit up |
| `pnpm --filter @archipelago/api prisma:generate` | 0 | generated |
| `pnpm --filter @archipelago/web prisma:generate` | 0 | generated |
| `pnpm format:check` | 0 | all files formatted |
| `pnpm turbo run lint typecheck test build` | 0 | 12/12 tasks (web build re-run, cache miss); api 122 files / 2762 tests; web 476 files / 8386 tests passed |
| lint warnings | — | 3, none in the story's files (`priority-field.tsx`, `edit-goal.spec.tsx`, `edit-project.spec.tsx`) |
| `pnpm --filter @archipelago/web test:int` | 0 | 17 files, 302 passed |
| `node scripts/pattern-check.mjs a2e100d` | 0 | nothing found (40 files) |
| Test-file SHA-256 vs `tests.md` | — | 34/34 rows match. There are no test repairs, and `implementation.md` lists none. `contribution-list-invalid-range.spec.tsx` was deleted, and its cases now sit under `kind="invalidRange"` in `contribution-list-filtered-empty.spec.tsx` (tests.md, F5) |
| Leftovers | — | no reference to `isKnownOption`, `ContributionListInvalidRange` or `contribution-list-invalid-range` in `apps/web/src` |

## AC coverage

| AC | Test | Passing |
| --- | --- | --- |
| AC-1 | `use-contribution-filters.spec` (one push, `scroll: false`, pending until settle), `contribution-filter-bar.spec` (options, tab order, busy, focus kept), `to-filter-options.spec`, `use-contribution-list.spec` (page 1, dimmed), `contribution-list.spec`, `page.spec` | yes |
| AC-2 | `contribution-filters.spec` (`shownDates`, C1, lone date), filter-bar (default week, C4, `align="end"`), `date-picker.spec`, `use-date-picker.spec`, `require-today.spec` | yes |
| AC-3 | `is-date-range-ordered.spec` (every `dateRangeVectors` case), `use-contribution-filters.spec` (draft and the events that drop it, nothing brings it back, C2), filter-bar (both `aria-invalid`, one `role="alert"`) | yes |
| AC-4 | `use-contribution-list.spec` (no request, `isRangeInvalid`), `contribution-list.spec`, `contribution-list-filtered-empty.spec` (`kind="invalidRange"`: en/uk copy, Clear) | yes |
| AC-5 | `contribution-list-query.spec` (key, `{}`, no cursor, `enabled`), `use-contribution-list.spec` (Back/Forward), schema spec | yes |
| AC-6a | `clear-filters-link.spec`, `use-filter-focus.spec`, filter-bar, list and block specs (Clear marks `from`) | yes |
| AC-6b | `contribution-list.spec` (filtered block, also with no Goal, C6; built block without a filter), `contribution-list-filtered-empty.spec` (`kind="filtered"`) | yes |
| AC-6c | `contribution-filter-gate.spec`, `contribution-clear-focus.spec`, `use-page-title-focus.spec` | yes |
| AC-7a–c | `use-contribution-list.spec` (unknown UUID sent), filter-bar (Unknown in en/uk, Goal of another Project listed), `select.spec` | yes |
| AC-7d | `contribution-filters.spec`, hook and bar specs | yes |
| AC-7e | `contribution-filters-schema.spec` (`deadlineVectors`, UUID, repeated key), list-hook and route specs | yes |
| AC-7f | `route.spec` + `route.int-spec` (forwarded, dropped, reversed → `400 date_range_order`, no NestJS call), `list-contributions.spec` | yes |
| AC-7g | manual M1: not made, no evidence. The automated part is the class contract in `contribution-filter-grid.spec` | manual pending |

## Findings

The earlier findings, from v2:

- **F5 resolved.** `ContributionListFilteredEmpty({ locale, kind })` renders both blocks; `contribution-list.tsx` passes `kind`; the invalid-range component is deleted.
- **F7 resolved.** `isKnownOption` is deleted together with its spec block.

v2 had no blocking findings. This round's diff (`contribution-list-filtered-empty.tsx`, `contribution-list.tsx`, `to-filter-options.ts`) adds none.

| # | Severity | Part | File:line | Finding | Fix |
| --- | --- | --- | --- | --- | --- |
| F6 | non-blocking | Correctness (manual) | `tests.md` M1, M2 | The 320 px pass and the keyboard pass were not made (there is no browser here). Automated tests cover the same ACs. | See "For the human" → Before accepting |

## Promote

The same as v2. The module-map row still holds after F5: the three states are blocks, not component names.

- **P1** `apps/web/docs/patterns/04-url-filters.md`, Clear filters bullet. Replace its last sentence with: "The mechanism is shared: `ClearFiltersLink` (`components/ui`, `focusControl` = the bar's first `data-filter`), `markFilterFocus`/`takeFilterFocus` (`lib/utils/pending-filter-focus.ts`), `useFilterFocus(href)` (`src/hooks`, a pill target through `[aria-current]`) and `usePageTitleFocus(href, key?)` (`src/hooks`) for a page with no bar. The mark is taken once, only for the cleared `href`, so Back moves no focus. (US-00-24-web, US-04-09-web, D-03-48, D-04-15)"
- **P2** `apps/web/docs/patterns/04-url-filters.md`, a new bullet after "Params are always parsed…": "A filter value that the bar rejects (From later than To) is not a filter. It is a local draft `{ search, field, value }`, valid only while `search` is the current URL search, and cleared during render when the search changes. A URL with such a pair sends no request (`enabled: false`), and the BFF `GET` refuses it with `400` before NestJS. (US-04-09-web, D-04-02)"
- **P3** `apps/web/docs/patterns/10a-form-primitives.md`, DatePicker bullet. After "(US-04-21-web)" add: "A value after `max` is the mirror case: it stays shown, filled and dimmed; the calendar opens on `max`, and Next and the Selects reach forward to the value's month. `align="end"` opens the calendar at the field's right edge. (US-04-09-web)". Select bullet, after the placeholder clause: "a non-empty `value` with no option shows `placeholder`, muted, never a blank trigger (US-04-09-web)".
- **Module map**, `docs/architecture/module-map.md`, the web `contributions` row. Replace "key `['contributions','list',{}]`" and "filters, range and total line, Edit, Delete, Restore: later EPIC-04 stories" so the row reads:
  `| contributions | Contributions List page (TanStack useInfiniteQuery through usePagedList over BFF GET /api/contributions: URL filters from/to/projectId/goalId parsed by contributionFiltersSchema into the key ['contributions','list',<filters>] ({} = current week), a reversed pair never requested and refused by the BFF with 400 date_range_order, 25 rows with Load More, list in the (list) group layout, Loading, Error with Try again, "No contributions this week", "No contributions match these filters" and "Choose a valid date range" states, Finalized badge and no actions on a finalized week's row, columns by width down to 320 px); filter bar in the (list) page slot (ContributionFilterGate: requireTodayWeek + requireAllProjects + requireGoals view all from goals; From/To DatePickers up to the api's today, defaulting to the api's week; Project and Goal Selects, Clear filters focusing From); Add Contribution (… unchanged …); range and total line, Edit, Delete, Restore: later EPIC-04 stories | delivered | EPIC-04 |`

## For the human

**Before accepting** (stage-contract → Manual checks):

1. **M1, AC-7g.** Open `/en/contributions` and `/uk/contributions` at 320 px and check each state:
   - default;
   - filtered;
   - range error (From after To);
   - Only To (`?to=<today>`);
   - empty filtered;
   - invalid range (`?from=2026-11-25&to=2026-11-20`);
   - each calendar open.

   In every state there must be no horizontal page scroll, every filter must be full width, and the To calendar must open at its right edge. Take one screenshot per state.

2. **M2, AC-1–4.** In Chrome, Safari and Firefox, use only the keyboard to go through:
   - From, To and both calendars;
   - Project and Goal;
   - Clear in the bar;
   - Clear in the filtered and the invalid-range blocks.

   After Clear the focus must be on From, and Back must move no focus. Record the keyboard pass.

What to look at:

- This round's diff is small: `contribution-list-filtered-empty.tsx` now takes `kind`, `contribution-list.tsx` passes it, and `isKnownOption` is gone from `to-filter-options.ts`.
- The shared moves and the `DatePicker` and `Select` extensions are unchanged since v2, and the specs of the Goals and the forms pass.
- Residual risk: the server gate re-reads today, Projects and Goals on every filter push (accepted in spec → Route).
