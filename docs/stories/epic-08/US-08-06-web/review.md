---
artifact_type: review
story: US-08-06-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-27T19:33:58Z
produced_by: story-reviewer
inputs:
  - { path: docs/stories/epic-08/US-08-06-web/story.md, version: 2 }
  - { path: docs/stories/epic-08/US-08-06-web/context.md, version: 1 }
  - { path: docs/stories/epic-08/US-08-06-web/spec.md, version: 2 }
  - { path: docs/stories/epic-08/US-08-06-web/plan.md, version: 1 }
  - { path: docs/stories/epic-08/US-08-06-web/tests.md, version: 2 }
  - { path: docs/stories/epic-08/US-08-06-web/implementation.md, version: 2 }
  - { path: docs/stories/epic-08/US-08-06-api/spec.md, version: 2 }
verdict: PASS
---

# US-08-06-web - Review

## Verdict

PASS - every check passes, every AC has a passing test, and no blocking finding was found.

## Checks

| Command | Exit | Result |
| --- | --- | --- |
| `pnpm db:up` | 0 | PostgreSQL and Mailpit healthy |
| `prisma:generate` (api, web) | 0 | generated |
| `pnpm format:check` | 0 | all files formatted |
| `pnpm turbo run lint typecheck test build` | 0 | 12 of 12 tasks, all replayed from the cache; web 805 files, 14842 tests; api 180 files, 4005 tests; 3 lint warnings, none in a file of the diff |
| `node scripts/pattern-check.mjs 4afe1fd`, `--gate` | 0 | nothing found |
| `pnpm --filter @archipelago/web test:int` | 0 | 23 files, 383 tests |
| `caffeinate -d -u pnpm --filter @archipelago/web test:browser` | 0 | 435 passed in Chromium, Firefox and WebKit, against the `pnpm dev` already running from this repository's `apps/web` |

Test files: all 17 SHA-256 values equal `tests.md`; no test repair was made or needed.

## AC coverage

`RV` = `src/features/reflections/components/reflection-view/`.

| AC | Test | Passing |
| --- | --- | --- |
| AC-1 | `RV/week-review-gate.spec.tsx` (section, `en` / `uk`, with and without a plan); `RV/your-reflection.spec.tsx` (count, limit, entry); `answer-text.spec.ts`; `save-answers-body-schema.spec.ts` (shared vectors); browser: cut in the middle | yes |
| AC-2 | `RV/your-reflection-saving.spec.tsx` (timer, blur, kept as typed, one at a time); `answers-autosave.spec.ts`; `save-week-answers.spec.ts`; `route.spec.ts` | yes |
| AC-3 | `RV/your-reflection-saving.spec.tsx` (failure, lost answer, conflict, focus of Retry); `answers-autosave.spec.ts` (read after `stale_write`); browser: keyboard | yes |
| AC-4 | `RV/your-reflection.spec.tsx` (opened again, two locales, load error); `running-saves.spec.ts`; `get-week-answers.spec.ts`; browser: link, Back, reload | yes |
| AC-5 | `RV/your-reflection.spec.tsx` (re-reads); `RV/your-reflection-saving.spec.tsx` (hold); `RV/week-review-gate.spec.tsx` (failed review); browser: caret | yes |
| AC-6 | `RV/your-reflection-saving.spec.tsx` (leaving); `use-log-out.spec.tsx`; `running-saves.spec.ts`; browser: every exit | yes |
| AC-7 | `RV/your-reflection-saving.spec.tsx` (locked); `RV/week-review-gate.spec.tsx` (finalized) | yes |
| NFR-005, NFR-006 | browser: keyboard path; 320 px in seven states, `en` and `uk` | yes |

## Findings

| # | Severity | Part | File:line | Finding | Fix |
| --- | --- | --- | --- | --- | --- |
| F1 | non-blocking | Readability | `RV/your-reflection.spec.tsx`, `RV/your-reflection-saving.spec.tsx`, top | Both files hold the same setup (`serve`, `open`, the `window.location` stub, `beforeEach`, `afterEach`). Many specs of the app stub the location themselves, so it follows present practice | Optional: move it to `src/test/your-reflection-harness.tsx` when US-08-07-web adds its cases |
| F2 | non-blocking | Readability | `RV/your-reflection.spec.tsx`, imports | `@testing-library/react` is imported in two statements | Join them at the next change of the file |
| F3 | non-blocking | Test design | `project-fields/index.spec.tsx:84` | "right-aligns the counter" now asserts only the class names `numeric` and `field-counter`; the alignment itself is in the CSS, which jsdom does not read | Optional: rename the test after what it asserts |

What was traced in the code, with no finding:

- **Concurrency.** One request at a time per opening. A save and its follow-up are one tracked promise, so
  Log out sees no gap between them. A stale `version` is refused by the api; the new one is taken only when the
  read equals a save sent with the present base version. That read does not wait for the running saves, so it
  cannot wait for itself. A repeated Retry does nothing.
- **Another week or language.** The gate's `Suspense` is keyed by the week and each opening has its own query,
  so text of one week cannot be saved to another.
- **Security.** `PUT` runs in `withSameOrigin` and rebuilds the body from the schema; the `GET` ends no session
  and is `no-store`; no answer text is in a log, an error or a URL; no token reaches the client.
- **Deviations.** The three in `implementation.md` are justified: types in `types.ts` is what §8 asks for.

## Promote

**P1** - `apps/web/docs/patterns/11-bff-session.md`, a new bullet after "Logout is `POST /api/auth/sign-out`"
(no new index row):

```markdown
- Log out waits for running background saves: a save that may outlive its page is registered with
  `trackSave(promise)` (`lib/utils/running-saves.ts`), its follow-up inside the same promise. `useLogOut`
  awaits `savesEnded()` (none left, 5 s or `pagehide`; never rejects), then sends the sign-out with
  `keepalive`. Such a save does not redirect on `session_*` while `isSigningOut()`. (US-08-06-web)
```

**P2** - `apps/web/docs/patterns/09a-interactive-elements.md`, the bullet "Try again of a load Error block": add
before "(US-07-01-web, US-08-01-web)" (no new index row):

```markdown
  A spec that names another target for that focus passes `focusTarget` (a ref), as Retry of a save does
  with its section heading. (US-08-06-web)
```

**P3** - `docs/architecture/module-map.md`, the web row `reflections`, replaced by:

```markdown
| `reflections` | Weekly Reflection `/reflection` (US-08-01-web, US-08-02-web, US-08-03-web, US-08-04-web, US-08-05-web, US-08-06-web): without `?week=` the overview of the past weeks as the api lists them, 25 a page, read with `usePagedList` under the key `['reflections', 'list']` through `GET /api/reflections/weeks` (`lib/api/list-past-weeks.ts`; only `cursor` is forwarded); each week links to `/reflection?week=<Monday>` (`reflectionWeekHref`), its badge follows the api's `status` and its time of finalization is shown in the week's own timezone; with no past week, the empty state with the api's `firstWeekEnd`; with `?week=<Monday>` the page of that week: `WeekReviewGate` reads `GET /reflections/weeks/{week}` once (`requireWeekReview`, `lib/api/get-week-review.ts`, `server-only`) and draws its dates, status, Summary Cards and Attention Comparison with the shared parts of `components/ui`, the Current / Original choice as page state; between the cards and the comparison, outside that choice, Weekly Attention By day, only for a week with time: the api's `weeklyAttention` in its order as a Recharts stacked bar per day, each day a button whose name has its times; eight Goals with their own `--chart-n` colour, the further ones as Other goals; a Goal name that repeats in the week is shown with its Project; its second view By goal is a table of the same minutes, and a chip per series (the legend) switches it off in both views of this section only: view and filter are page state, kept over a page re-read by Goal ID, back to By day with every series after a reload (US-08-05-web); last, outside that choice, Goal Progress: the Start, End and Change of the api's `progress` in its order, for both plan versions, with or without a plan; a missing or malformed part fails the whole read; a value that is no date (no api call) or that the api refuses is replaced by the overview; a failed read, also a re-read of a shown week, is the Load error; under it or the sections above, only for a pending week, Your Reflection: the three answers, read and saved in the browser through `GET` and `PUT /api/reflections/weeks/[week]/answers` (`lib/api/get-week-answers.ts`, `save-week-answers.ts`; body schema through `server.ts`); they save themselves after 1 s without typing, on blur and on leaving, one save at a time with the `version` last read or confirmed; each opening of the page reads anew, after the saves still running (`lib/utils/running-saves.ts`, at most 5 s), and starts without earlier text; unsaved text holds the page re-read and outlives a failed one; after `stale_write` only a read equal to a save of this page gives its `version`, so answers changed elsewhere are never overwritten; `week_finalized` makes the fields read-only (US-08-06-web); it does not import `analytics`; the web computes no week, share, deviation or change, and adds only the minutes of a day and of Other goals; the version conflict banner, the answers of a finalized week and the finalization are later stories | delivered | EPIC-08, ADR-012, ADR-013, ADR-014, ADR-016, ADR-019, BR-024, BR-025, BR-026, BR-030, BR-031, D59, D60, D62, D-08-10, D-08-11, D-08-12, D76, D-08-13, D-08-14, D-08-19 |
```

## For the human

- **Look at** `utils/answers-autosave.ts` (all save states) and `use-log-out.ts` (the wait before sign-out).
- **Text that can be lost, as AC-6 states:** text typed while a save runs, when the tab is closed before that save
  ends; at Log out, what is not saved within 5 s. Log out shows nothing new during that wait.
- **After a real conflict** Save Failed stays and Retry keeps failing until US-08-07-web adds its banner. Leaving the
  page then drops the unsaved text without a question.
- **Sent again without an action:** text refused after a lost answer, once the read proves that the server holds an
  earlier save of this page (C4). The refusal had applied nothing.
- **Focus:** when Retry goes, the section heading takes the focus, an exception to web-patterns §9a (C7).
- **Not checked here:** real Safari (US-08-01-ops); the review of the `uk` texts (EPIC-11).
