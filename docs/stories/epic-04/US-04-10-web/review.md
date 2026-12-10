---
artifact_type: review
story: US-04-10-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-10T14:12:02Z
produced_by: story-reviewer
inputs:
  - { path: docs/stories/epic-04/US-04-10-web/story.md, version: 3 }
  - { path: docs/stories/epic-04/US-04-10-web/context.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-10-web/spec.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-10-web/plan.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-10-web/tests.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-10-web/implementation.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-06-api/spec.md, version: 1 }
verdict: PASS
---

# US-04-10-web — Review

## Verdict

PASS. Every check passes, all seven spec ACs have passing tests, the diff follows the spec and
plan, and there are no blocking findings. The two manual checks (M1, M2) still need the human
(see For the human).

## Checks

| Command | Exit | Result |
| --- | --- | --- |
| `pnpm db:up` | 0 | up |
| `pnpm --filter @archipelago/api prisma:generate` | 0 | generated |
| `pnpm --filter @archipelago/web prisma:generate` | 0 | generated |
| `pnpm format:check` | 0 | All matched files use Prettier code style |
| `pnpm turbo run lint typecheck test build` | 0 | 12/12 tasks; api 2762 tests, web 500 files, 8762 tests passed. Lint: 3 warnings, none in a file of the diff (`priority-field.tsx`, `edit-goal.spec.tsx`, `edit-project.spec.tsx`) |
| `pnpm --filter @archipelago/web test:int` | 0 | 17 files, 303 tests passed |
| `node scripts/pattern-check.mjs e493a51` | 0 | nothing found, 0 lines |
| plan: `rg "Intl\.\|toLocale" features/contributions` | — | no hit in non-spec files |
| plan: `rg "border-warning bg-warning-soft" src` | — | `DayTotalWarning`, `Banner` and the pre-existing `error-toast.tsx`. The plan expected two hits (F2) |
| `git status --porcelain` after the checks | — | unchanged from the start; the build and generate steps changed no file |

## AC coverage

| AC | Test | Passing |
| --- | --- | --- |
| AC-1 warning in status, no submit, follows typing | `contribution-form.spec` "shows the en/uk warning…", "follows Hours and Minutes…" (also asserts `from=to=today` only); `use-day-total-warning.spec` en/uk; `day-total-warning.spec`; `contribution-day-total-query.spec` key/enabled/request | yes |
| AC-2 1440 none / 1441 shown, removal | `exceeded-day-total.spec`; `use-day-total-warning.spec` "shows at 1441 and goes at 1440"; form "nothing at 1440…, 1441…", "removes the warning when another Date…" | yes |
| AC-3 empty or invalid Duration → none | `exceeded-day-total.spec` (AC-3); hook "is null for %s whatever the total"; form `it.each` empty / `60` / `24 h 01` / non-digit, no Duration error before submit | yes |
| AC-4 Save unchanged | form "saves with the warning shown…" (body 61 min, today; closes), "Enter in Hours still moves to Minutes"; the existing US-04-04-web suites still pass through `postCalls` | yes |
| AC-5 unreadable total → none, no redirect | query spec "answers failed and never throws"; hook (AC-5); form `it.each` 500 / network / 400 / malformed / 401 ×3: no alert, no `location.replace`, dialog open, Save posts | yes |
| AC-6 loading Date → none, never the old total | hook "null while loading", "null for a new Date until its own total…", "cached Date at once"; form "no warning while a newly chosen Date is loading…" | yes |
| AC-7 warning, then `saveFailed` banner | form "shows the warning first and then the save-failed banner…" (DOM order status → alert → Add) | yes |

Test repairs: the SHA-256 of all 9 test files matches `tests.md`, and `implementation.md` lists
no repairs. The changes to existing specs come from TEST_FIRST. They are mechanical (`routeBff`,
`postCalls`, `sentBody`, because the dialog now also makes a `GET` request). The status codes,
bodies, `requestId` assertions and outcomes stay the same.

## Findings

| # | Severity | Part | File:line | Finding | Fix |
| --- | --- | --- | --- | --- | --- |
| F1 | non-blocking | Correctness | `tests.md` M1, M2 | The manual checks for 320 px wrapping (NFR-006) and the screen-reader announcement (NFR-005) have no evidence. Automated tests cover the same ACs (role, DOM placement). | The human makes them at acceptance (For the human → Before accepting). |
| F2 | non-blocking | Correctness | `plan.md` Checks | The plan expected `border-warning bg-warning-soft` in `Banner` and `DayTotalWarning` only. `components/ui/error-toast.tsx:21` predates this story and also has it. All three are single uses of a token pair inside different class sets, so pattern 09 is not broken. | None needed. Noted so the plan's claim is not read as verified. |

Reviewed with nothing to report:

- **Boundaries.** No BFF, `lib/api` or request change. The read reuses
  `requests/get-contribution-total.ts`.
- **Security.** No token or session data on the client. `redirectIfEnded = () => false` turns a
  `401` into `failed`, as D-04-28 Q1 and the spec require. Save keeps `useSessionEndedRedirect`.
- **Patterns.**
  - 01: no memo.
  - 08: render-only component with `<Component>Props`, pure utils, one hook, the form calls one
    hook.
  - 09: one-use class set in the JSX, `--warning` / `--warning-soft` tokens only.
  - 10: `en` + `uk` key, `formatCalendarDate`, `formatDuration`, `formatMessage`.
  - 10a: no field or schema change.
  - 12: `fetch` stubbed per URL, role queries.
- **Framework.** No Next.js API, file convention or config flag is used.
- **Readability.** Small, well-named units. `DAY_MINUTES` now has one home, shared with
  `toDurationMinutes`.

## Promote

- **P1** — `apps/web/docs/patterns/07-bff-errors.md`, appended to the bullet "A BFF `GET` read
  (a TanStack list page) answers `session_*`…":
  "Exception: a background hint read inside an open form dialog (the day's total of Add
  Contribution) never redirects. Its `redirectIfEnded` answers `false`, a `session_*` answer is an
  unreadable read (no hint), and the dialog's own Save handles the ended session, so typed values
  are never dropped without the FR-050 question. (D-04-28, US-04-10-web)"
  No new index entry.
  _Human's call:_ US-04-18-web is in the same feature. Promote this only if other form dialogs
  are expected to make hint reads; otherwise drop P1.
- **Module map**: `docs/architecture/module-map.md`, web table, row `contributions`. Full row:

| `contributions` | Contributions List page (TanStack `useInfiniteQuery` through `usePagedList` over BFF GET /api/contributions: URL filters from/to/projectId/goalId parsed by contributionFiltersSchema into the key ['contributions','list',<filters>] ({} = current week), a reversed pair never requested and refused by the BFF with 400 date_range_order, 25 rows with Load More, list in the (list) group layout, Loading, Error with Try again, "No contributions this week", "No contributions match these filters" and "Choose a valid date range" states, Finalized badge and no actions on a finalized week's row, columns by width down to 320 px); filter bar in the (list) page slot (ContributionFilterGate: requireTodayWeek + requireAllProjects + requireGoals view all from goals; From/To DatePickers up to the api's today, defaulting to the api's week; Project and Goal Selects, Clear filters focusing From); Add Contribution (`AddContribution` owner of a `FormDialog` in the `(list)` layout, gates for the header action, the empty block with Add or the no-Goal block, and the dialog over `requireContributionForm` = `requireToday` + `requireGoals` from `goals`; BFF `POST /api/contributions` with a `requestId` per opening, refusals as `fieldErrors` under Date or Goal, other failures in the dialog, invalidates `['contributions']`; answers the saved id/date/goalId/projectId plus the api's weekStart/weekEnd from lib/api/get-week-of.ts, without the week when that read fails); day-total warning in the Add dialog (`DayTotalWarning`, an always-mounted polite role="status" above the actions; the Date's total from BFF GET /api/contributions/total with from = to = Date, key ['contributions','day-total',<date>], no redirect and no warning on a failed or session-ended read; shown when total + a valid Duration > 1440; never blocks Save; CON-AC-09, D-04-28); saved-outside status line (ContributionSavedRegion, an always-mounted role="status" under the filters; AddContribution provides SavedContributionContext and the form reports the saved entry stamped with the page URL; "outside the dates/filters shown", "Show that week" focusing From, Close; cleared on any URL change or hide; CON-AC-11, D-04-09); range and total line (`ContributionRangeTotalGate` in the `(list)` layout over `requireTodayWeek`: "This week · <range>", "Up to <date>", "From <date>" or the URL range via `formatCalendarRange`; total from BFF GET /api/contributions/total, key ['contributions','total',<filters>], `keepPreviousData` dimmed with `aria-busy`, range alone when `count` is 0, muted "Total unavailable" on a failed read, no line for a reversed pair); Edit, Delete, Restore: later EPIC-04 stories | delivered | EPIC-04 |

## For the human

**Before accepting** (the manual checks in `tests.md`, not made yet):

1. **M1, 320 px.** Run `pnpm dev` and sign in. Pick a Date that already has about 23 h of
   Contributions, open Add Contribution at a 320 px viewport, and enter 1 h 1 min. Check that the
   warning wraps inside the dialog's scroll area and that the page does not scroll sideways
   (NFR-006). Evidence: a screenshot.
2. **M2, screen reader.** In the same dialog, with a named screen reader, type Hours and Minutes
   until the warning appears. Check that it is announced politely once and does not interrupt
   typing (NFR-005). Evidence: the reader's name and what it announced.

What to look at:

- `hooks/use-day-total-warning.ts` and `utils/contribution-day-total-query.ts`: this read
  deliberately does not redirect, which departs from the pattern-07 GET rule (D-04-28 Q1). See P1.
- `src/test/contribution-form-harness.tsx`: `routeBff` and `postCalls` are now how every
  contributions-form spec stubs `fetch`.

Residual risks and follow-ups:

- **Over-count after a save (spec Open point 1).** If a save times out on the client but commits
  on the server, the re-read total already includes the entry, and the warning can add the
  entered minutes a second time. This was accepted.
- **Edit dialog (US-04-18-web).** It can reuse `DayTotalWarning`, `exceededDayTotal` and the query
  options, and will need `excludeId`.
- **Goal Details (US-04-12-web).** It inherits the warning through `ContributionForm`.
