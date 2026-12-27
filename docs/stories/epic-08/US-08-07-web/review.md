---
artifact_type: review
story: US-08-07-web
layer: web
version: 3
status: APPROVED
updated_at: 2026-12-27T21:31:18Z
produced_by: story-reviewer
inputs:
  - { path: docs/stories/epic-08/US-08-07-web/story.md, version: 2 }
  - { path: docs/stories/epic-08/US-08-07-web/context.md, version: 1 }
  - { path: docs/stories/epic-08/US-08-07-web/spec.md, version: 3 }
  - { path: docs/stories/epic-08/US-08-07-web/plan.md, version: 2 }
  - { path: docs/stories/epic-08/US-08-07-web/tests.md, version: 2 }
  - { path: docs/stories/epic-08/US-08-07-web/implementation.md, version: 3 }
  - { path: docs/stories/epic-08/US-08-06-web/spec.md, version: 2 }
verdict: PASS
---

# US-08-07-web — Review

## Verdict

PASS — every check passes, every AC is covered, and the owner's comment of `HUMAN_ACCEPTANCE` (banner text, copying) is carried out.

## Checks

| Command | Exit | Result |
|---|---|---|
| `pnpm db:up` | 0 | PostgreSQL and Mailpit healthy |
| `pnpm --filter @archipelago/api prisma:generate` | 0 | client generated |
| `pnpm --filter @archipelago/web prisma:generate` | 0 | client generated |
| `pnpm format:check` | 0 | all files formatted |
| `pnpm turbo run lint typecheck test build` | 0 | 12 of 12 tasks, 11 from the cache (web `build` ran); web 806 test files passed, api 180. 3 lint warnings, none in a file of the diff |
| `pnpm --filter @archipelago/web test:int` | 0 | 23 files, 383 tests passed |
| `caffeinate -d -u pnpm --filter @archipelago/web test:browser` | 0 | 447 passed in Chromium, Firefox and WebKit; the app on port 3000 was already running from this repository's `apps/web` |
| `node scripts/pattern-check.mjs e78087a`, and `--gate` | 0 | nothing found |

Test files: all seven have the SHA-256 of `tests.md` v2. The repairs listed in `implementation.md` were compared with
the hashes of `tests.md` v1 in review version 2: moves only. `git diff` shows no other test file changed.

## AC coverage

`STORE`, `CONFLICT`, `SAVING`, `KB`, `NH` as in `tests.md`.

| AC | Test | Passing |
|---|---|---|
| AC-1 | STORE "save states: the conflict", "matches no save sent with an older base version", "keeps the base version when the read fails"; CONFLICT "Your Reflection conflict"; SAVING "never overwrites answers changed elsewhere" | yes |
| AC-1, text can be copied | KB "lets the text of a read-only field be copied in a conflict", three browsers | yes |
| AC-2 | STORE "save states: Load"; CONFLICT "Load the latest answers" (5) | yes |
| AC-3 | STORE "locks on a finalized week and sends nothing more"; SAVING "makes the fields read-only under a banner in %s, without Retry"; `week-review-gate.spec.tsx` | yes |
| AC-4 | STORE "accepts a failed read…", "refuses %s after the page was left"; CONFLICT "failed Load" (500, network, offline, page left, `session_expired` ×3) | yes |
| AC-5 | STORE "the review says finalized" (3); CONFLICT "conflict and finalization" (5) | yes |
| NFR-005 | KB "loads the latest answers with the keyboard after a conflict", three browsers | yes |
| NFR-006 | NH "in a draft conflict has no horizontal scroll at 320 px" (`en`, `uk`) and the existing "in any state", three browsers | yes |

## Findings

| # | Severity | Part | File:line | Finding | Fix |
|---|---|---|---|---|---|
| F1–F3 | resolved (were blocking) | Readability | see `implementation.md` → Feedback addressed | The false comment, the repeated route pattern and the copied `focusWindow` of version 1 | made |

No new finding. The owner's comment: `conflict.description` in `en.json` and `uk.json` equals the owner's two texts
word for word. The copy case selects, copies and pastes with real keys and compares the whole text, unique per run.

Concurrency, answered in the code: a second press of Load is ignored while it reads (`useRetryButton`);
a page re-read during a Load replaces its request, and the Load takes the newer result (query-core
`query.ts`, silent cancel); a Load that ends after the lock or after the page was left is refused by the
store (`takeLatest`); a save after Load carries the loaded `version`, so a further change elsewhere is a
new conflict (ADR-012). Nothing is sent again on its own (ADR-016 §6). No answer text in a log, an error
or a URL (NFR-004).

The exceptions to §9a (focus to the section heading) and §10a (Load is no `useMutation`) are stated in
`spec.md` and hold.

## Promote

No pattern: `focusTarget` of `useRetryButton` is already in web-patterns §9a.

`P1` — `docs/architecture/module-map.md`, web features, replace the `reflections` row with:

| `reflections` | Weekly Reflection `/reflection` (US-08-01-web, US-08-02-web, US-08-03-web, US-08-04-web, US-08-05-web, US-08-06-web, US-08-07-web): without `?week=` the overview of the past weeks as the api lists them, 25 a page, read with `usePagedList` under the key `['reflections', 'list']` through `GET /api/reflections/weeks` (`lib/api/list-past-weeks.ts`; only `cursor` is forwarded); each week links to `/reflection?week=<Monday>` (`reflectionWeekHref`), its badge follows the api's `status` and its time of finalization is shown in the week's own timezone; with no past week, the empty state with the api's `firstWeekEnd`; with `?week=<Monday>` the page of that week: `WeekReviewGate` reads `GET /reflections/weeks/{week}` once (`requireWeekReview`, `lib/api/get-week-review.ts`, `server-only`) and draws its dates, status, Summary Cards and Attention Comparison with the shared parts of `components/ui`, the Current / Original choice as page state; between the cards and the comparison, outside that choice, Weekly Attention By day, only for a week with time: the api's `weeklyAttention` in its order as a Recharts stacked bar per day, each day a button whose name has its times; eight Goals with their own `--chart-n` colour, the further ones as Other goals; a Goal name that repeats in the week is shown with its Project; its second view By goal is a table of the same minutes, and a chip per series (the legend) switches it off in both views of this section only: view and filter are page state, kept over a page re-read by Goal ID, back to By day with every series after a reload (US-08-05-web); last, outside that choice, Goal Progress: the Start, End and Change of the api's `progress` in its order, for both plan versions, with or without a plan; a missing or malformed part fails the whole read; a value that is no date (no api call) or that the api refuses is replaced by the overview; a failed read, also a re-read of a shown week, is the Load error; under it or the sections above, only for a pending week, Your Reflection: the three answers, read and saved in the browser through `GET` and `PUT /api/reflections/weeks/[week]/answers` (`lib/api/get-week-answers.ts`, `save-week-answers.ts`; body schema through `server.ts`); they save themselves after 1 s without typing, on blur and on leaving, one save at a time with the `version` last read or confirmed; each opening of the page reads anew, after the saves still running (`lib/utils/running-saves.ts`, at most 5 s), and starts without earlier text; text still to be saved holds the page re-read and outlives a failed one; after `stale_write` only a read equal to a save of this page gives its `version`, so answers changed elsewhere are never overwritten; any other answers start the draft conflict: a banner over the kept, read-only text, which nothing sends any more and which does not hold the page re-read, until Load the latest answers reads the answers anew and takes them as the base of the next save, or the review says finalized (US-08-07-web); `week_finalized` makes the fields read-only (US-08-06-web); it does not import `analytics`; the web computes no week, share, deviation or change, and adds only the minutes of a day and of Other goals; the answers of a finalized week and the finalization are later stories | delivered | EPIC-08, ADR-012, ADR-013, ADR-014, ADR-016, ADR-019, BR-024, BR-025, BR-026, BR-030, BR-031, D59, D60, D62, D-08-10, D-08-11, D-08-12, D76, D-08-13, D-08-14, D-08-19 |

## For the human

- In the diff, look first at `utils/answers-autosave.ts` (how the conflict starts, `takeLatest`,
  `markFinalized`), then `hooks/use-your-reflection.ts` (`loadLatest`).
- The new banner text is live in both languages. The mockup `docs/design/mockups/epic-08-weekly-reflection/reflection.js`
  (lines 682–683) still has the old one: replace it at acceptance (`spec.md` → Open points), or the two disagree.
- The copy check may use the clipboard of the Mac: text copied by hand while `test:browser` runs can be lost or fail it.
- The switch from the conflict to the finalized banner has no browser check: the web cannot finalize a
  week yet. Component tests cover it; US-08-09-web can add the browser check.
- US-08-09-web must keep Finalize Week disabled in the new `conflict` state too (epic §6).
- Some cases of the conflict spec print `act(...)` warnings, as those of the saving spec do; they pass.
- No deferred manual checks.
