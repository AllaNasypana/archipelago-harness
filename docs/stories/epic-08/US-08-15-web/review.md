---
artifact_type: review
story: US-08-15-web
layer: web
version: 2
status: APPROVED
updated_at: 2026-12-28T21:40:50Z
produced_by: story-reviewer
inputs:
  - { path: docs/stories/epic-08/US-08-15-web/story.md, version: 2 }
  - { path: docs/stories/epic-08/US-08-15-web/context.md, version: 1 }
  - { path: docs/stories/epic-08/US-08-15-web/spec.md, version: 3 }
  - { path: docs/stories/epic-08/US-08-15-web/plan.md, version: 2 }
  - { path: docs/stories/epic-08/US-08-15-web/tests.md, version: 2 }
  - { path: docs/stories/epic-08/US-08-15-web/implementation.md, version: 2 }
  - { path: docs/stories/epic-08/US-08-14-web/spec.md, version: 2 }
verdict: PASS
---

# US-08-15-web — Review

## Verdict

PASS — every check passes, every AC (AC-7, the names of the rows on one line, included) has a passing test, the diff follows the spec and the plan, and nothing blocks.

## Checks

| Command | Exit | Result |
| --- | --- | --- |
| `pnpm db:up` | 0 | PostgreSQL and Mailpit healthy |
| `prisma:generate` (api, web) | 0 | both clients generated |
| `pnpm format:check` | 0 | all files formatted |
| `pnpm turbo run lint typecheck test build` | 0 | 12 of 12 tasks, 11 from the cache; web 817 files / 15130 tests, api 180 / 4007; lint 0 errors, 3 warnings, none in a file of the diff |
| `pnpm --filter @archipelago/web test:int` | 0 | 23 files, 383 tests |
| `caffeinate -d -u pnpm --filter @archipelago/web test:browser` | 0 | whole suite, three engines: 615 passed (the `pnpm dev` already running from `apps/web`) |
| `node scripts/pattern-check.mjs 524c81d` and `--gate` | 0 | nothing found |

## AC coverage

`W` = `e2e/weekly-attention.browser-spec.ts`.

| AC | Test | Passing |
| --- | --- | --- |
| 1 | `week-chart.spec.ts` "keeps %d Goals" (1, 11), colours; `theme.spec.ts` tokens; `goal-table.spec.ts`; `W` "gives each series its colour in every view" | yes |
| 2 | `week-chart.spec.ts` "of %d Goals, %d of them planned", "does not count a planned Goal without time"; `weekly-attention-section.spec.tsx` twelve Goals; `week-review-gate.spec.tsx` "without a plan" | yes |
| 3 | `week-chart.spec.ts` 12/11, 12/12, 14/12, the restart and the grey; `week-review-gate.spec.tsx` "also with the Original chosen"; `W` thirteen Goals | yes |
| 4 | `week-chart.spec.ts` name, Project, label; `weekly-attention-section.spec.tsx` "a repeated name"; `W` chip width at 320 and 1280, Project colour | yes |
| 5 | `weekly-attention-section.spec.tsx` filter of twelve; `week-review-gate.spec.tsx` re-read cases; `W` 320 px in `en` and `uk`, keyboard, colours under the filter | yes |
| 6 | `W` tall card at 320 x 640; no room at 420 and 360 | yes |
| 7 | `W` "keeps each name of a row on one line at every width" (320 to 1280, both views, `en` and `uk`), "keeps a usual name whole from 1024 px"; `weekly-attention-section.spec.tsx` "keeps the full name and Project in each row header, with no title" | yes |

Test hashes: all six equal `tests.md`; the one recorded repair (F1) is part of that hash.

## Findings

| # | Severity | Part | File:line | Finding | Fix |
| --- | --- | --- | --- | --- | --- |
| F1 | non-blocking | Test repairs | `e2e/weekly-attention.browser-spec.ts`, `expectTotalInView` | The repair is technical and stays accepted: in WebKit the outer strip of the total answers `elementFromPoint` with what lies behind it, although the total is drawn whole. With the list stopped in the middle that can also be a list line (probed for version 1), so the helper holds only where it is used: before a scroll and at its end | None now. A later case that stops in the middle of the list needs samples left of that strip |
| F2 | non-blocking | Test design | `weekly-attention-section.spec.tsx:742`; `e2e/weekly-attention.browser-spec.ts:1018` (`PROGRESS`) | "names each of more than eight Goals, with no Other goals" and the browser data have ten Goals. With the cut now after 11, they no longer show that Goal progress is free of this cut. Not blocking: the behaviour is right (`toProgressRows` maps every Goal and never meets `toWeekSeries`), it is US-08-14-web's and out of scope here, and the plan kept the case | Twelve Goals in the component case, and "more than eleven" in its title; one level is enough |

## Promote

- `P1` — `docs/architecture/module-map.md`, web features, replace the row `reflections` with:

| `reflections` | Weekly Reflection `/reflection` (US-08-01-web, US-08-02-web, US-08-03-web, US-08-04-web, US-08-05-web, US-08-06-web, US-08-07-web, US-08-09-web, US-08-10-web, US-08-14-web, US-08-15-web): without `?week=` the overview of the past weeks as the api lists them, 25 a page, read with `usePagedList` under the key `['reflections', 'list']` through `GET /api/reflections/weeks` (`lib/api/list-past-weeks.ts`; only `cursor` is forwarded); each week links to `/reflection?week=<Monday>` (`reflectionWeekHref`), its badge follows the api's `status` and its time of finalization is shown in the week's own timezone; with no past week, the empty state with the api's `firstWeekEnd`; with `?week=<Monday>` the page of that week: `WeekReviewGate` reads `GET /reflections/weeks/{week}` once (`requireWeekReview`, `lib/api/get-week-review.ts`, `server-only`) and draws its dates, status, Summary Cards and Attention Comparison with the shared parts of `components/ui`, the Current / Original choice as page state; between the cards and the comparison, outside that choice, Weekly Attention By day, only for a week with time: the api's `weeklyAttention` in its order as a Recharts stacked bar per day, each day a button whose name has its times; up to 11 Goals with time are each named, from 12 on ten and Other goals, which never holds a Goal of the Current Plan (more than ten planned Goals are all named, also while Original is chosen); eleven `--chart-n` colours by place, repeated from the twelfth named Goal, the grey only for Other goals; a Goal name that repeats in the week is shown with its Project, in a chip under the name, each cut to one line; in the rows of By goal and Goal progress a name is cut to one line too, with the full text for assistive technology (US-08-15-web); its second view By goal is a table of the same minutes, and a chip per series (the legend) switches it off in By day and By goal only: view and filter are page state, kept over a page re-read by Goal ID, back to By day with every series after a reload (US-08-05-web); its third view Goal progress draws the Start, End and Change of the api's `progress` in its order, a row per Goal with no Other goals, the same for both plan versions and without a plan; the filter does not act on it, and a week without time shows no progress (US-08-14-web); a missing or malformed part fails the whole read; a value that is no date (no api call) or that the api refuses is replaced by the overview; a failed read, also a re-read of a shown week, is the Load error; under it or the sections above, Your Reflection: on a pending week the three answers as fields, read and saved in the browser through `GET` and `PUT /api/reflections/weeks/[week]/answers` (`lib/api/get-week-answers.ts`, `save-week-answers.ts`; body schema through `server.ts`); they save themselves after 1 s without typing, on blur and on leaving, one save at a time with the `version` last read or confirmed; each opening of the page reads anew, after the saves still running (`lib/utils/running-saves.ts`, at most 5 s), and starts without earlier text; text still to be saved holds the page re-read and outlives a failed one; after `stale_write` only a read equal to a save of this page gives its `version`, so answers changed elsewhere are never overwritten; any other answers start the draft conflict: a banner over the kept, read-only text, which nothing sends any more and which does not hold the page re-read, until Load the latest answers reads the answers anew and takes them as the base of the next save, or the review says finalized (US-08-07-web); `week_finalized` makes the fields read-only (US-08-06-web); under it, on a pending week, Finalize Week with its confirmation: it sends the `reviewVersion` and the answers `version` held when the dialog opened, once, through `POST /api/reflections/weeks/[week]/finalize` (`lib/api/finalize-week.ts`), then re-reads the page and the answers, and only what they show decides the outcome; a refused or failed call closes the dialog, moves the focus to the page title (D-08-20) and is reported by a banner between the page header and the review: changed data asks for a new confirmation, any other failure on an unchanged week offers Retry Finalization, which sends the first confirmation once more without a dialog; a week that could not be read, offline or by an error, is never called pending, and the next read that succeeds decides; nothing is sent again by itself, and the outcome is dropped when the page is left (US-08-10-web); a finalized week is the same page with a banner (time in the week's own timezone) and the stored answers as text, while text that was not saved stays until the page is left; answers not read again after the finalization are never shown as final (US-08-09-web); it does not import `analytics`; the web computes no week, share, deviation or change, and adds only the minutes of a day and of Other goals | delivered | EPIC-08, ADR-012, ADR-013, ADR-014, ADR-016, ADR-019, BR-024, BR-025, BR-026, BR-030, BR-031, D59, D60, D62, D-08-10, D-08-11, D-08-12, D76, D77, D-08-13, D-08-14, D-08-19, BR-029, D-08-05, D-08-17, D-08-20, D-08-22 |

- `P2` — `docs/design/README.md`, EPIC-08, the paragraph "The chart colours are tokens in `theme.css`" (spec → Open points): replace "the eight Goal colours, in this order, are" with "the eleven Goal colours, in this order, are", and "`#6a4ce2`, `#ec4647`; the" with "`#6a4ce2`, `#ec4647`, `#5c3b1e`, `#123f8c`, `#8a1250` (repeated from the twelfth named Goal; Other goals is `#868e96`); the".

- `P3` — `docs/design/README.md`, EPIC-08, "Weekly Attention, corrections of 2026-12-28", insert after the item "In a chip the name of a Goal stays on one line…":

  - In the rows of By goal and Goal progress a name is on one line too, cut with an ellipsis: in By goal as
    "Goal (Project)" for a repeated name, in Goal progress with the Project under it, cut in the same way.
    From 1024 px the name in Goal progress has at least 240 px. In the card of a day a name still wraps.

No pattern topic changes: the cut is the owner's exception to §9 (`wrap-anywhere`) for these row headers only, named in `implementation.md`.

## For the human

- **Look at:** `goal-grid.tsx` and `progress-table.tsx` (your comment, AC-7); `utils/week-chart.ts` (the cut and the colour); `week-day.tsx` (sticky day and total); `week-filter.tsx` (the chip).
- **Seen in my own screenshots** (`uk`, 320, 768, 1024 px; By goal in Chromium, Goal progress in WebKit): every name is one line, no percent is covered.
- **Where usual names are cut** (measured, accepted with the spec): room for the name in By goal is 62 px at 768, 94 at 800, 190 at 640 and 318 at 1024 px; in Goal progress 188 px at 320, 136 from 640 to 1023 and 240 from 1024 px. "Prepare the spring conference!" needs 196 px. At 768 px By goal shows about seven letters ("Prepare …"), and two Goals with the same beginning look alike there; colour and chips tell them apart.
- **A cut name has no tooltip.** On the screen only the card of a day shows it whole, for a Goal with time on that day; a screen reader reads it whole everywhere.
- **Accepted with the spec (F4 there):** in a very low viewport (320 x 360) the total covers part of the day and the Goals are not readable in the card.
- **F2, your choice:** raise the Goal progress case to twelve Goals now (a rejection naming F2) or leave it for the next story that touches it.
- **Epic text:** EPIC-08 §5.3 "Names" speaks of the legend only; add the rows there if it should state your decision.
- **Next:** real Safari is US-08-01-ops. No manual check is deferred by this story.
