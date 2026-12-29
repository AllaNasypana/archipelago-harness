---
artifact_type: review
story: US-08-10-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-28T10:24:00Z
produced_by: story-reviewer
verdict: PASS
inputs:
  - { path: docs/stories/epic-08/US-08-10-web/story.md, version: 2 }
  - { path: docs/stories/epic-08/US-08-10-web/context.md, version: 2 }
  - { path: docs/stories/epic-08/US-08-10-web/spec.md, version: 2 }
  - { path: docs/stories/epic-08/US-08-10-web/plan.md, version: 1 }
  - { path: docs/stories/epic-08/US-08-10-web/tests.md, version: 1 }
  - { path: docs/stories/epic-08/US-08-10-web/implementation.md, version: 1 }
  - { path: docs/stories/epic-08/US-08-09-web/spec.md, version: 2 }
---

# US-08-10-web — Review

## Verdict

PASS — every check passes, each AC has a passing test, and no blocking finding.

## Checks

| Command | Exit | Result |
| --- | --- | --- |
| `pnpm db:up`; both `prisma:generate` | 0 | database up, clients generated |
| `pnpm format:check` | 0 | clean |
| `pnpm turbo run lint typecheck test build` | 0 | 12 tasks (11 from the cache); web 815 files, 15069 tests; api 180 files, 4005 tests; 3 lint warnings, none in a file of the diff |
| `pnpm --filter @archipelago/web test:int` | 0 | 23 files, 383 tests |
| `caffeinate -d -u pnpm --filter @archipelago/web test:browser` | 0 | 495 passed in Chromium, Firefox, WebKit, on the `next dev` already running from this `apps/web`; covers the command of `plan.md` → Checks |
| `node scripts/pattern-check.mjs 6bff9c1`, and `--gate` | 0 | nothing found |

Test hashes: eight of nine files equal `tests.md`. `finalize-week-harness.tsx` differs by the recorded
teardown loop only: with that block put back, its hash is the one of `tests.md`. Technical, no expectation changed.

## AC coverage

Component specs in `reflection-view/`: O = `finalize-outcome.spec.tsx`, R = `finalize-recovery.spec.tsx`,
W = `finalize-week.spec.tsx`; units: U = `finalize-outcome.spec.ts`, S = `finalize-state.spec.ts`,
P = `post-finalize-week.spec.ts`; browser: B = `reflection-finalize`, H = `no-horizontal-scroll`.

| AC | Test | Passing |
| --- | --- | --- |
| AC-1 | U; P; O "A refused finalization"; B keyboard, real change under the dialog; H | yes |
| AC-2 | U; S; P; O "A failed finalization of a pending week"; B failed call; H | yes |
| AC-3 | S; O "Retry Finalization"; B failed call, loss of connection; H busy | yes |
| AC-4 | O "found finalized by a retry"; R "waiting… meets a finalized week", "changes under a banner"; W "found finalized after the call" | yes |
| AC-5 | U; S; R "Offline after a failed call", "A review not read"; B loss of connection; H | yes |
| AC-6 | U; S; O "A retry on offer"; R the two edits while offline | yes |
| AC-7 | R "A pending week whose answers are not read"; H | yes |

## Findings

| # | Severity | Part | File:line | Finding | Fix |
| --- | --- | --- | --- | --- | --- |
| F1 | non-blocking | Readability | `hooks/use-finalize-week.ts`, `finalize-week.tsx` | `isRetrying` is returned beside `rowState`, whose value `retrying` says the same; the row reads both | optional: derive it from `rowState` in the two callers |
| F2 | non-blocking | Readability | `hooks/use-finalize-week.ts` | one hook now holds the dialog, the attempt, its judgement and the focus, with eight refs. Each has a stated reason and one use, and the pure rules are in `utils/`, so it can be followed | optional: split off the judgement if a later story adds to it |
| F3 | non-blocking | Correctness | `hooks/use-finalize-week.ts` `settle`, `hooks/use-answers-autosave.ts` | from reading, not observed: when the judging read of a finalized week ends, the skeleton goes at once, but the autosave takes the read in a passive effect after that render. If the stored answers differ, the text held may be drawn for one render (AC-4). It corrects itself, nothing is lost, and the delivered success path has the same lag | keep the skeleton until the autosave holds the version read; for a later story or a fix of both paths |

Investigated without a finding: two presses (synchronous lock, one `POST`); a retry sends the first
confirmation, so a change not yet read is refused by the api; a retry after a late commit succeeds without
effect (ADR-016 §4); an answers read begun before the new review does not count (`markUnread` first); a second
review during a judgement starts no second one; a page left during a call neither refreshes nor moves the
focus; no version, answer or error is logged or put in a URL; the BFF route and `lib/api` are unchanged.
The `destructive` banner on the page, which §9 names for dialogs only, is what the design README (EPIC-08 →
Finalization conflict and server error) and the approved spec ask for; P2 aligns the wording.

## Promote

- `P1` — `docs/architecture/module-map.md`, web features: replace the row `reflections` with

| `reflections` | Weekly Reflection `/reflection` (US-08-01-web, US-08-02-web, US-08-03-web, US-08-04-web, US-08-05-web, US-08-06-web, US-08-07-web, US-08-09-web, US-08-10-web): without `?week=` the overview of the past weeks as the api lists them, 25 a page, read with `usePagedList` under the key `['reflections', 'list']` through `GET /api/reflections/weeks` (`lib/api/list-past-weeks.ts`; only `cursor` is forwarded); each week links to `/reflection?week=<Monday>` (`reflectionWeekHref`), its badge follows the api's `status` and its time of finalization is shown in the week's own timezone; with no past week, the empty state with the api's `firstWeekEnd`; with `?week=<Monday>` the page of that week: `WeekReviewGate` reads `GET /reflections/weeks/{week}` once (`requireWeekReview`, `lib/api/get-week-review.ts`, `server-only`) and draws its dates, status, Summary Cards and Attention Comparison with the shared parts of `components/ui`, the Current / Original choice as page state; between the cards and the comparison, outside that choice, Weekly Attention By day, only for a week with time: the api's `weeklyAttention` in its order as a Recharts stacked bar per day, each day a button whose name has its times; eight Goals with their own `--chart-n` colour, the further ones as Other goals; a Goal name that repeats in the week is shown with its Project; its second view By goal is a table of the same minutes, and a chip per series (the legend) switches it off in both views of this section only: view and filter are page state, kept over a page re-read by Goal ID, back to By day with every series after a reload (US-08-05-web); last, outside that choice, Goal Progress: the Start, End and Change of the api's `progress` in its order, for both plan versions, with or without a plan; a missing or malformed part fails the whole read; a value that is no date (no api call) or that the api refuses is replaced by the overview; a failed read, also a re-read of a shown week, is the Load error; under it or the sections above, Your Reflection: on a pending week the three answers as fields, read and saved in the browser through `GET` and `PUT /api/reflections/weeks/[week]/answers` (`lib/api/get-week-answers.ts`, `save-week-answers.ts`; body schema through `server.ts`); they save themselves after 1 s without typing, on blur and on leaving, one save at a time with the `version` last read or confirmed; each opening of the page reads anew, after the saves still running (`lib/utils/running-saves.ts`, at most 5 s), and starts without earlier text; text still to be saved holds the page re-read and outlives a failed one; after `stale_write` only a read equal to a save of this page gives its `version`, so answers changed elsewhere are never overwritten; any other answers start the draft conflict: a banner over the kept, read-only text, which nothing sends any more and which does not hold the page re-read, until Load the latest answers reads the answers anew and takes them as the base of the next save, or the review says finalized (US-08-07-web); `week_finalized` makes the fields read-only (US-08-06-web); under it, on a pending week, Finalize Week with its confirmation: it sends the `reviewVersion` and the answers `version` held when the dialog opened, once, through `POST /api/reflections/weeks/[week]/finalize` (`lib/api/finalize-week.ts`), then re-reads the page and the answers, and only what they show decides the outcome; a refused or failed call closes the dialog, moves the focus to the page title (D-08-20) and is reported by a banner between the page header and the review: changed data asks for a new confirmation, any other failure on an unchanged week offers Retry Finalization, which sends the first confirmation once more without a dialog; a week that could not be read, offline or by an error, is never called pending, and the next read that succeeds decides; nothing is sent again by itself, and the outcome is dropped when the page is left (US-08-10-web); a finalized week is the same page with a banner (time in the week's own timezone) and the stored answers as text, while text that was not saved stays until the page is left; answers not read again after the finalization are never shown as final (US-08-09-web); it does not import `analytics`; the web computes no week, share, deviation or change, and adds only the minutes of a day and of Other goals | delivered | EPIC-08, ADR-012, ADR-013, ADR-014, ADR-016, ADR-019, BR-024, BR-025, BR-026, BR-030, BR-031, D59, D60, D62, D-08-10, D-08-11, D-08-12, D76, D-08-13, D-08-14, D-08-19, BR-029, D-08-05, D-08-17, D-08-20 |

- `P2` — `apps/web/docs/patterns/09-styles.md`, the `Banner` bullet: replace "for a failure shown inside a dialog;" with
  "for a failure shown inside a dialog, or on the page where design README says so (US-08-10-web);".
  No new index line.

## For the human

- Look at: the banner under the title after a refusal and a failure, and Retry Finalization in the row.
- Built as the approved spec says, open since then: an answer edited while "could not check" is shown leaves a
  pending week with Finalize Week and no banner; if its save failed offline, the offline banner stays after the
  reconnect until that save is retried (`spec.md` → Open points, first).
- Also as specified (`plan.md` → Impact, F6): saved answers that could not be read again after a refusal give
  way to the load error with Try again, though the page still holds them; unsaved text always stays.
- The dialog closes after the re-read, not before it as the words of the story's AC-1 have it (R4).
- No deferred manual checks. Real Safari is US-08-01-ops; the Ukrainian texts are reviewed in EPIC-11.
