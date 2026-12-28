---
artifact_type: review
story: US-08-14-web
layer: web
version: 2
status: APPROVED
updated_at: 2026-12-28T19:19:10Z
produced_by: story-reviewer
inputs:
  - { path: docs/stories/epic-08/US-08-14-web/story.md, version: 2 }
  - { path: docs/stories/epic-08/US-08-14-web/context.md, version: 1 }
  - { path: docs/stories/epic-08/US-08-14-web/spec.md, version: 2 }
  - { path: docs/stories/epic-08/US-08-14-web/plan.md, version: 1 }
  - { path: docs/stories/epic-08/US-08-14-web/tests.md, version: 2 }
  - { path: docs/stories/epic-08/US-08-14-web/implementation.md, version: 3 }
  - { path: docs/stories/epic-08/US-08-14-api/spec.md, version: 2 }
verdict: PASS
---

# US-08-14-web — Review

## Verdict

PASS — every check passes, every AC has a passing test, and F1 of version 1 is resolved: the percents are
centred on the scale in WebKit too.

## Checks

| Command | Exit | Result |
| --- | --- | --- |
| `pnpm db:up` | 0 | PostgreSQL and Mailpit healthy |
| `prisma:generate` (api, web) | 0 | generated |
| `pnpm format:check` | 0 | clean |
| `pnpm turbo run lint typecheck test build` | 0 | 12 of 12 tasks, all from cache; web lint 0 errors, 3 warnings, none in a file of the diff |
| `pnpm --filter @archipelago/web test:int` | 0 | 23 files, 383 passed |
| `caffeinate -d -u pnpm --filter @archipelago/web test:browser` | 0 | 582 passed in Chromium, Firefox and WebKit, against the running `apps/web` of this repository |
| `node scripts/pattern-check.mjs cd085e0`, and with `--gate` | 0 | nothing found |
| SHA-256 of the 11 files of `tests.md` | — | all equal; no test repair |

Since version 1 only `RV/progress-percent.tsx` changed (F1; checked by modification time). The source diff was read again and every check run again. The test files have the hashes of version 1 and were not all re-read.

Also measured, with a temporary Playwright script outside the repository, at 320, 768 and 1280 px: the vertical
distance from the middle of each of 10 percents to the middle of its End dot and of the scale. 0 px in Chromium,
Firefox and WebKit.

## AC coverage

| AC | Test | Passing |
| --- | --- | --- |
| AC-1 | `progress-rows.spec.ts`; `weekly-attention-section.spec.tsx` "is the third view"; `week-review-gate.spec.tsx` "has the rows of the review"; browser "draws each row on its scale" | yes; the height of the percents is not asserted (F2) |
| AC-2 | same unit and component cases; browser "draws each row", "keeps the column headers" | yes |
| AC-3 | `weekly-attention-section.spec.tsx` "shows every Goal with", "names each of more than eight Goals"; gate "keeps the view and its rows when the Original is chosen" | yes |
| AC-4 | gate "has no Goal Progress section", "has no progress in a week with"; `no-horizontal-scroll` weeks without time | yes |
| AC-5 | browser "ground of its own", "percents apart", "places name, track and Change", "no horizontal scroll", "chooses the views by keyboard" | yes |
| AC-6 | unit "a repeated name"; component "gives the Project", "writes a Completed and an archived Goal" | yes |
| AC-7 | gate "keeps the view over a re-read", "opens By day with every Goal on"; browser "keeps Goal progress out of the URL" | yes |

## Findings

| # | Severity | Part | File:line | Finding | Fix |
| --- | --- | --- | --- | --- | --- |
| F1 | resolved (was blocking) | Correctness | `RV/progress-percent.tsx:18` | In WebKit every percent stood 4 px above the scale | done: the box has `h-6`, the height of the SVG in `progress-track.tsx`; measured above |
| F2 | non-blocking | Test design | `e2e/weekly-attention.browser-spec.ts` | No check compares the height of a percent with its dot, so F1 could come back unseen. Spec → Tests does not ask for it | owner's choice: an assertion in "draws each row on its scale" (vertical middles within 1 px), written by TEST_FIRST |

`RV` = `apps/web/src/features/reflections/components/reflection-view`. Nothing to note on boundaries, security,
contract, data access or scope: no request, route or write is added, and all values come from the review
already read.

## Promote

P1 — `docs/architecture/module-map.md`, web row `reflections`, replaced by:

| `reflections` | Weekly Reflection `/reflection` (US-08-01-web, US-08-02-web, US-08-03-web, US-08-04-web, US-08-05-web, US-08-06-web, US-08-07-web, US-08-09-web, US-08-10-web, US-08-14-web): without `?week=` the overview of the past weeks as the api lists them, 25 a page, read with `usePagedList` under the key `['reflections', 'list']` through `GET /api/reflections/weeks` (`lib/api/list-past-weeks.ts`; only `cursor` is forwarded); each week links to `/reflection?week=<Monday>` (`reflectionWeekHref`), its badge follows the api's `status` and its time of finalization is shown in the week's own timezone; with no past week, the empty state with the api's `firstWeekEnd`; with `?week=<Monday>` the page of that week: `WeekReviewGate` reads `GET /reflections/weeks/{week}` once (`requireWeekReview`, `lib/api/get-week-review.ts`, `server-only`) and draws its dates, status, Summary Cards and Attention Comparison with the shared parts of `components/ui`, the Current / Original choice as page state; between the cards and the comparison, outside that choice, Weekly Attention By day, only for a week with time: the api's `weeklyAttention` in its order as a Recharts stacked bar per day, each day a button whose name has its times; eight Goals with their own `--chart-n` colour, the further ones as Other goals; a Goal name that repeats in the week is shown with its Project; its second view By goal is a table of the same minutes, and a chip per series (the legend) switches it off in By day and By goal only: view and filter are page state, kept over a page re-read by Goal ID, back to By day with every series after a reload (US-08-05-web); its third view Goal progress draws the Start, End and Change of the api's `progress` in its order, a row per Goal with no Other goals, the same for both plan versions and without a plan; the filter does not act on it, and a week without time shows no progress (US-08-14-web); a missing or malformed part fails the whole read; a value that is no date (no api call) or that the api refuses is replaced by the overview; a failed read, also a re-read of a shown week, is the Load error; under it or the sections above, Your Reflection: on a pending week the three answers as fields, read and saved in the browser through `GET` and `PUT /api/reflections/weeks/[week]/answers` (`lib/api/get-week-answers.ts`, `save-week-answers.ts`; body schema through `server.ts`); they save themselves after 1 s without typing, on blur and on leaving, one save at a time with the `version` last read or confirmed; each opening of the page reads anew, after the saves still running (`lib/utils/running-saves.ts`, at most 5 s), and starts without earlier text; text still to be saved holds the page re-read and outlives a failed one; after `stale_write` only a read equal to a save of this page gives its `version`, so answers changed elsewhere are never overwritten; any other answers start the draft conflict: a banner over the kept, read-only text, which nothing sends any more and which does not hold the page re-read, until Load the latest answers reads the answers anew and takes them as the base of the next save, or the review says finalized (US-08-07-web); `week_finalized` makes the fields read-only (US-08-06-web); under it, on a pending week, Finalize Week with its confirmation: it sends the `reviewVersion` and the answers `version` held when the dialog opened, once, through `POST /api/reflections/weeks/[week]/finalize` (`lib/api/finalize-week.ts`), then re-reads the page and the answers, and only what they show decides the outcome; a refused or failed call closes the dialog, moves the focus to the page title (D-08-20) and is reported by a banner between the page header and the review: changed data asks for a new confirmation, any other failure on an unchanged week offers Retry Finalization, which sends the first confirmation once more without a dialog; a week that could not be read, offline or by an error, is never called pending, and the next read that succeeds decides; nothing is sent again by itself, and the outcome is dropped when the page is left (US-08-10-web); a finalized week is the same page with a banner (time in the week's own timezone) and the stored answers as text, while text that was not saved stays until the page is left; answers not read again after the finalization are never shown as final (US-08-09-web); it does not import `analytics`; the web computes no week, share, deviation or change, and adds only the minutes of a day and of Other goals | delivered | EPIC-08, ADR-012, ADR-013, ADR-014, ADR-016, ADR-019, BR-024, BR-025, BR-026, BR-030, BR-031, D59, D60, D62, D-08-10, D-08-11, D-08-12, D76, D77, D-08-13, D-08-14, D-08-19, BR-029, D-08-05, D-08-17, D-08-20, D-08-22 |

P2 — `apps/web/docs/patterns/09-styles.md`, "A table of tiles inside a section card", replaced by:

> - A table inside a section card (Weekly Attention By goal and Goal progress) takes `.data-table` only, without `.data-table-card`, `.data-table-head` and `.data-table-row`: a frame, row rules or a row hover would compete with the colours of its cells. (US-08-05-web, US-08-14-web)

P3 — `docs/design/README.md`, Foundations → Tables: "Weekly Attention By goal below 640 px (EPIC-08)" becomes
"Weekly Attention By goal and Goal progress below 640 px (EPIC-08)", and "The two exceptions" becomes "The
exceptions". EPIC-08: delete the bullet "**Goal Progress** (a table until 2026-12-28; …)" (spec → Open points), and in
"Weekly Attention, corrections of 2026-12-28" write "the Change in whole pp" for "the Change in pp", which that
bullet stated.

## For the human

- Look at Goal progress in the browser. Two dots 1 pp apart overlap at 320 px, End on top, as the
  spec allows; their percents stay readable.
- The 48 px room of a percent is written twice, `ROOM` in `progress-percent.tsx` and `px-12` in
  `progress-track.tsx`, and so is its height, `h-6`; the doc comments in `progress-percent.tsx` say so.
- The subtitle of a pending week without time still speaks of the progress of the goals (spec → Open
  points, owner's choice).
- No manual check is deferred.
