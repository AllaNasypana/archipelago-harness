---
artifact_type: review
story: US-08-09-web
layer: web
version: 2
status: APPROVED
updated_at: 2026-12-27T23:25:59Z
produced_by: story-reviewer
inputs:
  - { path: docs/stories/epic-08/US-08-09-web/story.md, version: 2 }
  - { path: docs/stories/epic-08/US-08-09-web/context.md, version: 1 }
  - { path: docs/stories/epic-08/US-08-09-web/spec.md, version: 2 }
  - { path: docs/stories/epic-08/US-08-09-web/plan.md, version: 1 }
  - { path: docs/stories/epic-08/US-08-09-web/tests.md, version: 1 }
  - { path: docs/stories/epic-08/US-08-09-web/implementation.md, version: 2 }
  - { path: docs/stories/epic-08/US-08-09-api/spec.md, version: 3 }
verdict: PASS
---

# US-08-09-web — Review

## Verdict

PASS — all checks pass and F1, the blocking finding of version 1, is resolved; no permanent test guards its fix (F3, non-blocking).

## Checks

| Command | Exit | Result |
| --- | --- | --- |
| `pnpm db:up` | 0 | services up |
| `prisma:generate` (api, web) | 0, 0 | clients generated |
| `pnpm format:check` | 0 | all files match |
| `pnpm turbo run lint typecheck test build` | 0 | 12/12 tasks, 11 from the cache; web 812 files, 14994 tests; api 180 files, 4005 tests; lint 0 errors, 3 warnings, none in a file of the diff |
| `pnpm --filter @archipelago/web test:int` | 0 | 23 files, 383 tests |
| `caffeinate -d -u pnpm --filter @archipelago/web test:browser` | 0 | 480 passed, 8.5 min, Chromium, Firefox, WebKit; on the dev server already running from `apps/web`; the six marks in `sign-up-failure.browser-spec.ts` are its expected failures |
| `node scripts/pattern-check.mjs 3393836`, `--gate` | 0, 0 | nothing found |

## AC coverage

`FW` = `finalize-week.spec.tsx`, `FD` = `finalized-week.spec.tsx`.

| AC | Test | Passing |
| --- | --- | --- |
| AC-1 | `finalize-state.spec.ts`; FW `Finalize row…` (3 groups); `reflection-week.browser-spec.ts` for the current week | yes |
| AC-2 | FW `Finalize dialog`; `reflection-finalize.browser-spec.ts` keyboard path | yes |
| AC-3 | FW `Finalizing a week`, `…an ended session`, `Leaving the page…`; `route.spec.ts`, `finalize-week.spec.ts`, `post-finalize-week.spec.ts`, `get-week-review.spec.ts`; browser whole flow | yes |
| AC-4 | FD `Finalized banner`, `A finalized week`; `week-review-gate.spec.tsx`; browser whole flow | yes |
| AC-5 | FW `A failed finalization`; request, route and adapter specs; browser failed call | yes |
| AC-6 | FD `A finalized week that cannot be read again` | yes; the interleaving of F1 has no permanent case (F3) |
| AC-7 | FD `Text kept…`; `your-reflection-saving.spec.tsx`, `your-reflection-conflict.spec.tsx` | yes |
| NFR-005, NFR-006 | `reflection-finalize.browser-spec.ts`; `no-horizontal-scroll.browser-spec.ts` (320 px, `en`, `uk`) | yes |

**Test repairs.** 15 of 17 hashes equal `tests.md`. The two that differ, `finalize-week-harness.tsx` and `reflection-finalize.browser-spec.ts`, are listed in `implementation.md`. Both files are new and not in Git, so there is no earlier text to diff: I read them whole against the recorded repairs. The three repairs are technical (a query, a teardown, a key press); no expectation in them departs from the spec.

**Concurrency, read in the code.** Two presses: a synchronous lock, one `POST`. A change after the opening: the versions are those of the opening, and the api compares them under the week lock. A lost answer: the outcome is judged on the re-read; a repeat is harmless (ADR-016 §4). Offline: mutations are never paused (`QUERY_DEFAULTS`), so nothing is sent later. Page left: the outcome touches nothing but the two list queries.

## Findings

`use-finalize-week.ts` is the only source file changed since version 1, so the rest of that review stands. F1 and F3 were run in a scratch copy outside the repository; F2 comes from reading the code. The mockup parts the context names match the diff.

| # | Severity | Part | File:line | Finding | Fix |
| --- | --- | --- | --- | --- | --- |
| F1 | blocking, **resolved** | Correctness (AC-6) | `hooks/use-finalize-week.ts`, `judge` | A window focus between the call and the end of the page re-read could clear the unread mark; a failed answers read then left the held text shown as final | Fixed as asked: `confirm()` runs for every finalized outcome just before `readAgain()`. Temporary cases pass: focus read answered before the judgement (after `204`, and after a failed call found finalized) and still in flight at it. With the old condition the `204` and the in-flight case fail |
| F2 | non-blocking | Correctness | `hooks/use-week-answers.ts`, `queryFn`; `hooks/use-your-reflection.ts`, `release` | When the stored answers differ from the held ones, the held text can be drawn for a moment before the new one: after Try again (`isUnread` is cleared before the query holds the result) and at the release (an effect hands the read to the autosave). It corrects itself | Accept, or let the mark travel with the outcome and compare it in render |
| F3 | non-blocking | Test design (AC-6) | `RV/finalized-week.spec.tsx` | With the old condition of F1 back, every existing `reflections` spec still passes, so the suite would not catch its return. Not `test_gap`: AC-6 has cases that assert it, and the one for a failed call found finalized fails when the line is deleted | Add beside `never shows answers not read again as final (AC-6)`: `204`, window focus with a good `GET`, then a failed `GET` in the re-read; expect the load error and no held text |

## Promote

P1 — `docs/architecture/module-map.md`, web features: replace the row `reflections` with

| `reflections` | Weekly Reflection `/reflection` (US-08-01-web, US-08-02-web, US-08-03-web, US-08-04-web, US-08-05-web, US-08-06-web, US-08-07-web, US-08-09-web): without `?week=` the overview of the past weeks as the api lists them, 25 a page, read with `usePagedList` under the key `['reflections', 'list']` through `GET /api/reflections/weeks` (`lib/api/list-past-weeks.ts`; only `cursor` is forwarded); each week links to `/reflection?week=<Monday>` (`reflectionWeekHref`), its badge follows the api's `status` and its time of finalization is shown in the week's own timezone; with no past week, the empty state with the api's `firstWeekEnd`; with `?week=<Monday>` the page of that week: `WeekReviewGate` reads `GET /reflections/weeks/{week}` once (`requireWeekReview`, `lib/api/get-week-review.ts`, `server-only`) and draws its dates, status, Summary Cards and Attention Comparison with the shared parts of `components/ui`, the Current / Original choice as page state; between the cards and the comparison, outside that choice, Weekly Attention By day, only for a week with time: the api's `weeklyAttention` in its order as a Recharts stacked bar per day, each day a button whose name has its times; eight Goals with their own `--chart-n` colour, the further ones as Other goals; a Goal name that repeats in the week is shown with its Project; its second view By goal is a table of the same minutes, and a chip per series (the legend) switches it off in both views of this section only: view and filter are page state, kept over a page re-read by Goal ID, back to By day with every series after a reload (US-08-05-web); last, outside that choice, Goal Progress: the Start, End and Change of the api's `progress` in its order, for both plan versions, with or without a plan; a missing or malformed part fails the whole read; a value that is no date (no api call) or that the api refuses is replaced by the overview; a failed read, also a re-read of a shown week, is the Load error; under it or the sections above, Your Reflection: on a pending week the three answers as fields, read and saved in the browser through `GET` and `PUT /api/reflections/weeks/[week]/answers` (`lib/api/get-week-answers.ts`, `save-week-answers.ts`; body schema through `server.ts`); they save themselves after 1 s without typing, on blur and on leaving, one save at a time with the `version` last read or confirmed; each opening of the page reads anew, after the saves still running (`lib/utils/running-saves.ts`, at most 5 s), and starts without earlier text; text still to be saved holds the page re-read and outlives a failed one; after `stale_write` only a read equal to a save of this page gives its `version`, so answers changed elsewhere are never overwritten; any other answers start the draft conflict: a banner over the kept, read-only text, which nothing sends any more and which does not hold the page re-read, until Load the latest answers reads the answers anew and takes them as the base of the next save, or the review says finalized (US-08-07-web); `week_finalized` makes the fields read-only (US-08-06-web); under it, on a pending week, Finalize Week with its confirmation: it sends the `reviewVersion` and the answers `version` held when the dialog opened, once, through `POST /api/reflections/weeks/[week]/finalize` (`lib/api/finalize-week.ts`), then re-reads the page and the answers, and only what they show decides the outcome; a failure stays in the dialog; a finalized week is the same page with a banner (time in the week's own timezone) and the stored answers as text, while text that was not saved stays until the page is left; answers not read again after the finalization are never shown as final (US-08-09-web); it does not import `analytics`; the web computes no week, share, deviation or change, and adds only the minutes of a day and of Other goals; the page states after a refused or failed finalization are US-08-10-web | delivered | EPIC-08, ADR-012, ADR-013, ADR-014, ADR-016, ADR-019, BR-024, BR-025, BR-026, BR-030, BR-031, D59, D60, D62, D-08-10, D-08-11, D-08-12, D76, D-08-13, D-08-14, D-08-19, BR-029, D-08-05, D-08-17 |

No pattern to promote.

## For the human

- Look at `use-finalize-week.ts` (`confirm`, `judge`, `end`) and at `hold` / `confirm` / `release` in `use-your-reflection.ts`: the order of call, page re-read, answers read and outcome is there.
- **Option+Tab in WebKit** leaves the focus trap from the last button of a dialog: Radix ignores a Tab with Alt. It is in the shared `ConfirmDialog`, so it concerns every confirmation, not only this one (NFR-005). The browser check therefore wraps with a plain Tab. Check it in the Safari pass (US-08-01-ops) and decide there whether it needs a story.
- **F3 is your choice:** accept without the regression case, or reject with "fix F3" (one test, no code change).
- Kept as specified: text of a failed save stays editable with Retry when the review turns finalized; Retry then locks it.
- Until US-08-10-web a refused or failed finalization is reported only in the dialog, with one text for every cause.
- Not checked: real Safari, screen reader output. No manual check is deferred by `tests.md`.
