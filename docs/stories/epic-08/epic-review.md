---
artifact_type: epic_review
epic: EPIC-08
version: 2
status: APPROVED
verdict: PASS
reviewed_commit: 876c35e1f75c
base_commit: 44865077954f
updated_at: 2026-12-29T22:46:30Z
produced_by: epic-reviewer
inputs:
  - { path: docs/stories/epic-08/backlog.md, version: 3 }
  - { path: docs/stories/epic-08/decisions.md, version: 18 }
  - { path: docs/epics/EPIC-08_Weekly_Reflection.md, commit: 90cd1b947495 }
---

# EPIC-08 Weekly Reflection: Epic review

## Verdict

PASS. All 29 stories are `DONE`, all 58 epic ACs are delivered, and the merge preview of `876c35e1f75c` is clean. No blocking finding. F2 and F3 are resolved; six non-blocking findings stay, and F1 needs an owner's action after the merge.

Delta review: since the full review of `d9abe29df737`, one commit, `876c35e1`, changed one file, `docs/stories/epic-08/decisions.md` (D-08-23 and D-08-24 added). The suite was not run again. AC delivery and the parts not named in "Other parts checked" as checked again are carried over from `d9abe29df737`.

## Checks

Run from the repository root at `876c35e1f75c`, except the rows marked as carried over.

| Command | Exit | Result |
| --- | --- | --- |
| `git status --porcelain` | 0 | Not empty: `docs/workflow/history.jsonl` and `docs/workflow/workflow-state.yaml`, the harness's own state, and this review, untracked |
| `pnpm db:up` | 0 | postgres and mailpit healthy (carried over from `d9abe29df737`) |
| `pnpm --filter @archipelago/api prisma:generate` | 0 | generated (carried over from `d9abe29df737`) |
| `pnpm --filter @archipelago/web prisma:generate` | 0 | generated (carried over from `d9abe29df737`) |
| `pnpm format:check` | 0 | all files formatted |
| `pnpm turbo run lint typecheck test build` | 0 | 12 of 12 tasks, all from the cache; 3 web lint warnings, 0 errors, none in a file this epic added (carried over from `d9abe29df737`) |
| `pnpm turbo run test --force` | 0 | uncached: api 4007, web 15130 passed (carried over from `d9abe29df737`) |
| `pnpm --filter @archipelago/api test:int` | 0 | 110 files, 1144 passed (carried over from `d9abe29df737`) |
| `pnpm --filter @archipelago/api test:e2e` | 0 | 67 files, 1586 passed (carried over from `d9abe29df737`) |
| `pnpm --filter @archipelago/web test:int` | 0 | 23 files, 383 passed (carried over from `d9abe29df737`) |
| `pnpm test:scripts` | 0 | 54 passed (carried over from `d9abe29df737`) |
| `pnpm --filter @archipelago/web test:browser` | not run | Not in this stage's list; needs `pnpm dev`. Last full run: the REVIEW of US-08-15-web, 615 passed in three engines. The two later commits change no app file (carried over from `d9abe29df737`) |
| `git fetch origin` | 0 | - |
| `git merge-tree --write-tree origin/dev HEAD` | 0 | Clean, tree `17567e2c1364`; the same tree against local `dev` (`1673e850`) |

The epic adds two migrations, `add_reflection_answers` and `add_reflection_goals`. Each creates one new table and changes no existing one. The integration and e2e runs used the migrated test database. A fresh-database run was not made: this stage never runs `pnpm db:reset`.

## Epic AC delivery

"Story" is the Coverage column of the backlog. Every story named there is `DONE`, none is `DROPPED`, no AC is deferred.

| Epic AC | Story | Status |
| --- | --- | --- |
| WR-AC-01 | US-08-01-web | delivered |
| WR-AC-02 | US-00-41-api, US-08-01-api, US-08-01-web, US-08-02-web | delivered |
| WR-AC-03 | US-08-08-api, US-08-09-web | delivered |
| WR-AC-04 | US-08-01-api, US-08-01-web, US-08-02-web | delivered |
| WR-AC-05 | US-08-01-api | delivered |
| WR-AC-06 | US-08-11-web, US-08-12-web, US-08-01-ops | delivered; Dashboard and Weekly Focus links also seen in real Safari (RF-13) |
| WR-AC-07 | US-08-02-api, US-08-02-web | delivered |
| WR-AC-08 | US-08-02-api, US-08-02-web | delivered |
| WR-AC-09 | US-08-02-api, US-08-02-web | delivered |
| WR-AC-10 | US-08-02-api, US-08-02-web | delivered |
| WR-AC-11 | US-08-03-api, US-08-03-web, US-08-14-web | delivered |
| WR-AC-12 | US-08-03-api, US-08-03-web, US-08-14-web | delivered |
| WR-AC-13 | US-08-03-api, US-08-03-web, US-08-14-web | delivered |
| WR-AC-14 | US-08-03-api, US-08-03-web, US-08-14-web | delivered |
| WR-AC-15 | US-08-03-api, US-08-03-web, US-08-14-api, US-08-14-web | delivered; the Goal set of D77 since US-08-14-api. Not shown in a week with no recorded time (D77) |
| WR-AC-16 | US-08-03-api, US-08-03-web, US-08-14-api, US-08-14-web | delivered; not shown in a week with no recorded time (D77) |
| WR-AC-17 | US-08-02-api, US-08-02-web | delivered |
| WR-AC-18 | US-08-10-api | delivered; proven in the api |
| WR-AC-19 | US-08-06-api, US-08-06-web | delivered |
| WR-AC-20 | US-08-06-api, US-08-06-web, US-08-08-api | delivered |
| WR-AC-21 | US-08-06-api, US-08-06-web | delivered |
| WR-AC-22 | US-08-06-api, US-08-06-web | delivered |
| WR-AC-23 | US-08-06-api, US-08-06-web | delivered |
| WR-AC-24 | US-08-06-web | delivered |
| WR-AC-25 | US-08-06-web | delivered |
| WR-AC-26 | US-08-09-web | delivered |
| WR-AC-27 | US-08-09-web | delivered |
| WR-AC-28 | US-08-09-web | delivered |
| WR-AC-29 | US-08-08-api, US-08-09-api | delivered |
| WR-AC-30 | US-08-08-api, US-08-10-web | delivered |
| WR-AC-31 | US-08-09-api, US-08-10-web | delivered |
| WR-AC-32 | US-08-08-api, US-08-10-web | delivered |
| WR-AC-33 | US-08-08-api, US-08-10-web | delivered |
| WR-AC-34 | US-08-06-api, US-08-07-web, US-08-10-api, US-08-11-api, US-08-09-web | delivered |
| WR-AC-35 | US-08-08-api, US-08-11-api, US-08-09-web | delivered |
| WR-AC-36 | US-08-01-web, US-08-08-api, US-08-09-web | delivered |
| WR-AC-37 | US-08-08-api, US-08-09-web | delivered |
| WR-AC-38 | US-08-08-api, US-08-09-web | delivered |
| WR-AC-39 | US-08-11-api, US-08-01-ops | delivered; proven on a really finalized week, in the api and in RF-16 |
| WR-AC-40 | US-08-11-api, US-08-01-ops | delivered; proven on a really finalized week, in the api and in RF-16 |
| WR-AC-41 | US-08-03-api, US-08-03-web, US-08-14-api, US-08-14-web | delivered |
| WR-AC-42 | US-08-03-api, US-08-03-web, US-08-14-web | delivered |
| WR-AC-43 | US-08-06-api, US-08-07-web, US-08-09-api | delivered |
| WR-AC-44 | US-08-09-api, US-08-10-web | delivered |
| WR-AC-45 | US-08-09-api, US-08-10-web | delivered |
| WR-AC-46 | US-08-01-api, US-08-01-web | delivered |
| WR-AC-47 | US-08-02-api, US-08-02-web | delivered |
| WR-AC-48 | US-08-01-api, US-08-02-api, US-08-02-web, US-08-06-api, US-08-08-api, US-08-12-api, US-08-12-web | delivered |
| WR-AC-49 | US-08-01-api, US-08-01-web | delivered |
| WR-AC-50 | US-08-09-web | delivered |
| WR-AC-51 | US-08-02-web | delivered |
| WR-AC-52 | US-08-03-api, US-08-03-web | delivered; the second timezone entry is written by the tests until EPIC-09 |
| WR-AC-53 | US-08-10-api, US-08-09-web, US-08-14-api | delivered; names and states are kept at finalization (D-08-02, D-08-18) |
| WR-AC-54 | US-08-04-api, US-08-04-web, US-08-14-web | delivered |
| WR-AC-55 | US-08-04-api, US-08-04-web | delivered |
| WR-AC-56 | US-08-04-api, US-08-05-web | delivered |
| WR-AC-57 | US-08-04-web, US-08-05-web, US-08-15-web | delivered; up to 11 Goals, the plan never in Other goals (D77) |
| WR-AC-58 | US-08-14-api, US-08-14-web | delivered; not shown in a week with no recorded time (D77) |

## Findings

None is blocking. "Resolved" and "open" are the state at `876c35e1f75c`; the diff touches only F2 and F3.

| # | State | Severity | Part | Where | Finding | Fix (a story to add, or the human action) |
| --- | --- | --- | --- | --- | --- | --- |
| F1 | open | non-blocking (older than this epic) | Security | `features/auth/components/`: `register-form`, `sign-in-form`, `reset-password` | The three password forms are `<form noValidate onSubmit>` with no `method`. A submit before the page is hydrated is then a native GET with the password in the URL, so it can reach the browser history and a server or proxy log (AGENTS.md §7). The browser helper works around it (`e2e/sign-up.ts:48`), and `5fbfdf15` was written because of it. Read from the code, not reproduced. This epic did not change the markup | Owner: a small web story before the first release. The merge does not make it worse |
| F2 | resolved | non-blocking | Carry-over | `backlog.md` → Handed off ("none"); reviews of US-00-41-api and US-08-10-api | Two duties of EPIC-09 stand only in frozen story reviews. (1) The story that writes a second timezone entry decides what `move-test-account-back` does with it. (2) Account deletion removes `reflection_goals` before `goals` and `workspaces` (foreign keys `RESTRICT`); EPIC-09 states only the general order, children before parents | Done: D-08-23 records both, with "Hands off to: EPIC-09", which the `backlog-sync` of EPIC-09 reads |
| F3 | resolved | non-blocking | Commits | `5fbfdf15` | A `fix(web)` commit outside a story that changes `e2e/sign-up.ts` and its spec. It has the trailers `Story: US-00-40-web`, `Defect: escaped`. Its diff was read here: it only hides the form-encoded password in failure output, and later full browser runs passed with it | Done: D-08-24 records the confirmation as given by the owner at the epic acceptance |
| F4 | open | non-blocking | Fit | `reflections/application/review-fingerprint.ts`, `week-review.ts`; web `week-content.tsx` | The confirmed version covers `progress` also in a week with no recorded time, where the page shows no progress since D77. If a Goal that only has a Progress Event in such a week is renamed, completed or archived after the user read the page, Finalize is refused although nothing visible changed. D-08-17 says that a change the review does not show does not refuse it. Confirming again works; no data is at risk. Read from the code, not reproduced | Owner: accept, or leave these Goals out of the comparison in a later api story |
| F5 | open | non-blocking | Promotion | `apps/api/docs/api-patterns.md` §4; `ADR-014` → Finalization | Every item of the ADR-014 row is now "done", but the row stays in the table "implemented in part" and names nothing still to come. The ADR also says that the workflow "stores the finalized Reflection", which D-08-16 and D-08-18 have since narrowed | Owner: move ADR-014 to the decided list or name what is left; a dated note in the ADR |
| F6 | open | non-blocking | Decisions | `EPIC-08` §8 WR-04, §9 and §13; `docs/design/README.md` → EPIC-08; mockup `reflection.js:682` | Texts left behind: WR-04 still says "union of plan Goals" (D77 changed it); §9 and §13 count 57 ACs, there are 58; the mockup keeps the old text of the draft conflict, which US-08-07-web asked to replace at acceptance; the README lost the blank line before "Product rule decided at the review" | Owner: one `docs` commit |
| F7 | open | non-blocking | Duplication | `e2e/no-horizontal-scroll.browser-spec.ts:30`, `e2e/weekly-attention.browser-spec.ts:397`; `openPastWeek` in `reflection-answers` and `reflection-finalize` | `expectNoHorizontalScroll` is written twice, word for word; `openPastWeek` nearly so. Test helpers only | Move them to a shared `e2e/` file with the next story that touches these specs |
| F8 | open | non-blocking | Deferred | `US-08-01-ops/implementation.md` → Not run, Notes for review | One part of RF-17 was not run in real Safari: that a long unbroken answer wraps in a finalized week at 320 px. `final-answer.tsx` has `wrap-anywhere`. For RF-10 the words VoiceOver spoke were not reported | Owner: accept, or check on another finalized week |

## Other parts checked

- **Deferred.** No `tests.md` of the 28 api and web stories has a deferred manual check, and no plan marks one. The manual pass US-08-01-ops has no `not met`.
- **Carry-over** (checked again). Every item of the backlog's Carried over table is mapped to a `DONE` story. The one decision that hands work off, D-08-23, names EPIC-09.
- **Decisions** (checked again). D-08-01 to D-08-24 are `DECIDED`; none needs an ADR.
- **Fit: contract.** The five Reflection operations and `reviewable` of the planning state exist in `openapi.json` with the methods, fields and error codes that the web `lib/api` files use, and their paths are typed against the generated client.
- **Fit: links.** The sidebar, the Dashboard and Weekly Focus lead to `/reflection`, which has its route; both features use the one `reflectionWeekHref`. An invalid week is redirected to the overview.
- **Fit: finalization.** The workflow locks the week, compares, keeps the names and states, then marks it, in one Unit of Work. The Goals it keeps cover every Goal the review shows after D77, those only in the Original Plan included. `move-test-account-back` handles both new tables.
- **Fit: texts.** `en` and `uk` have the same 81 Reflection texts.
- **Duplication.** Searched by the names declared in the files the epic added. Outside tests nothing is copied: names that occur twice (`WeekLoadError`, `WeekFinalization`, `toWeek`) are different things. `useTooltipPress` and `weekSchema` were moved to a shared home.
- **Commits** (checked again). 33 commits: 29 story commits, one per `DONE` story; three `docs` commits (`8f97259b`, `90cd1b94`, `876c35e1`) that touch only `docs/`; and `5fbfdf15` (F3).
- **Promotion** (the diff adds nothing to promote). Every Promote item is in its place, or replaced there by a later story's version. Each added pattern rule is one that other features or modules need; nothing to cut.
- **Security.** Every new api endpoint is behind `SessionGuard` and takes its Workspace from the caller. The page is under the proxy matcher and not public. The new `PUT` and `POST` handlers use `withSameOrigin`. No log call was added to `reflections` or `week-finalization`, so answers are not logged there. No grant and no `bff` schema changed.

## For the human

- **Recorded since the last review:** F2 in D-08-23 and F3 in D-08-24. Check that D-08-24 quotes you correctly.
- **Decide soon:** F1 (a password can reach a URL).
- **The push carries more than this epic.** Local `dev` is ahead of `origin/dev` by two documentation commits, `db474c55` and `1673e850`. They go out with the merge.
- **Other databases need the two migrations** (`prisma migrate`) before this version runs on them. A week finalized by SQL or before US-08-10-api or US-08-14-api can answer `500` on its review (D-08-18). That concerns local data only.
- **Browser checks can be unstable** at the default number of workers (US-08-11-web F2). One failure of `reflection-week.browser-spec.ts:45` was never explained (US-08-13-web). The later full runs passed.
- **Your open choices from the story reviews:** an unpaired surrogate in an answer is stored as U+FFFD (US-08-06-api F1); one `PUT` with `version` 0 or more as a general pattern (US-08-06-api F2); the link of the past-week banner is about 20 px high (US-08-12-web F1); the subtitle of a pending week without time still speaks of progress (US-08-14-web).
- **For EPIC-11:** the Ukrainian texts of Reflection.
