---
artifact_type: epic_review
epic: EPIC-07
version: 1
status: APPROVED
verdict: PASS
reviewed_commit: a8599fa8954f
base_commit: eec815b7adfd
updated_at: 2026-12-25T11:42:18Z
produced_by: epic-reviewer
inputs:
  - { path: docs/stories/epic-07/backlog.md, version: 2 }
  - { path: docs/stories/epic-07/decisions.md, version: 7 }
  - { path: docs/epics/EPIC-07_Alignment_Dashboard.md, commit: ef81d66c1dff }
---

# EPIC-07 Alignment Dashboard: Epic review

## Verdict

PASS. Every check that ran passes on `a8599fa8954f`, all 12 stories are `DONE`, 53 of the 54 epic ACs are delivered and AD-AC-09 is deferred to EPIC-08 by decision, and the merge preview is clean. Six non-blocking findings.

## Checks

Run from the repository root at `a8599fa8954f`.

| Command                                          | Exit    | Result                                                                                                                                                       |
| ------------------------------------------------ | ------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `git status --porcelain`                         | 0       | Not empty: only `docs/workflow/history.jsonl` and `docs/workflow/workflow-state.yaml`, the harness's own state. No code or story file                        |
| `pnpm db:up`                                     | 0       | postgres and mailpit healthy                                                                                                                                 |
| `pnpm --filter @archipelago/api prisma:generate` | 0       | generated                                                                                                                                                    |
| `pnpm --filter @archipelago/web prisma:generate` | 0       | generated                                                                                                                                                    |
| `pnpm format:check`                              | 0       | all files formatted                                                                                                                                          |
| `pnpm turbo run lint typecheck test build`       | 0       | 12 of 12 tasks, all from the cache; 3 web lint warnings, 0 errors                                                                                            |
| `pnpm turbo run test --force`                    | 0       | uncached: api 3781, web 14316 passed                                                                                                                         |
| `pnpm --filter @archipelago/api test:int`        | 0       | 101 files, 1072 passed                                                                                                                                       |
| `pnpm --filter @archipelago/api test:e2e`        | 0       | 59 files, 1404 passed, the OpenAPI and client drift test included                                                                                            |
| `pnpm --filter @archipelago/web test:int`        | 0       | 22 files, 379 passed                                                                                                                                         |
| `pnpm test:scripts`                              | 0       | 54 passed                                                                                                                                                    |
| `pnpm --filter @archipelago/web test:browser`    | not run | It is not in this stage's list and needs `pnpm dev`. Last run: the REVIEW of US-07-08-web, 219 passed in three engines; no app file changed after that story |
| `git fetch origin`                               | 0       | —                                                                                                                                                            |
| `git merge-tree --write-tree origin/dev HEAD`    | 0       | Clean, tree `ed62052bb8f3`. The same tree against local `dev` (`8872a2109a5a`)                                                                               |

The epic adds no migration and no dependency. A fresh-database run was not made: this stage never runs `pnpm db:reset`.

## Epic AC delivery

"Story" is the Coverage column of the backlog; every story named there is `DONE`, none is `DROPPED`.

| Epic AC  | Story                              | Status                                                                               |
| -------- | ---------------------------------- | ------------------------------------------------------------------------------------ |
| AD-AC-01 | US-07-01-web                       | delivered (sign-in redirect by EPIC-01, the page by this epic)                       |
| AD-AC-02 | US-07-01-api, US-07-01-web         | delivered                                                                            |
| AD-AC-03 | US-07-01-web                       | delivered                                                                            |
| AD-AC-04 | US-07-01-web, 03-web, 05-web       | delivered                                                                            |
| AD-AC-05 | US-07-01-api, US-07-01-web         | delivered                                                                            |
| AD-AC-06 | US-07-08-web                       | delivered                                                                            |
| AD-AC-07 | US-07-03-web                       | delivered                                                                            |
| AD-AC-08 | US-07-02-web, 05-web, 07-web       | delivered                                                                            |
| AD-AC-09 | EPIC-08                            | deferred to EPIC-08 (D-07-02, epic §11)                                              |
| AD-AC-10 | US-07-01-api, US-07-01-web         | delivered                                                                            |
| AD-AC-11 | US-07-01-api                       | delivered                                                                            |
| AD-AC-12 | US-07-01-api, US-07-02-web         | delivered                                                                            |
| AD-AC-13 | US-07-01-api                       | delivered                                                                            |
| AD-AC-14 | US-07-01-web, 02-web               | delivered                                                                            |
| AD-AC-15 | US-07-01-api, US-07-02-web         | delivered                                                                            |
| AD-AC-16 | US-07-01-web, 05-web               | delivered                                                                            |
| AD-AC-17 | US-07-01-api, US-07-02-web         | delivered                                                                            |
| AD-AC-18 | US-07-02-api                       | delivered                                                                            |
| AD-AC-19 | US-07-02-web                       | delivered                                                                            |
| AD-AC-20 | US-07-02-web                       | delivered                                                                            |
| AD-AC-21 | US-07-02-web, 03-web               | delivered                                                                            |
| AD-AC-22 | US-07-02-api, US-07-02-web, 03-web | delivered                                                                            |
| AD-AC-23 | US-07-01-api, US-07-02-web         | delivered                                                                            |
| AD-AC-24 | US-07-01-api, US-07-02-web         | delivered                                                                            |
| AD-AC-25 | US-07-06-web                       | delivered                                                                            |
| AD-AC-26 | US-07-01-api, US-07-01-web         | delivered                                                                            |
| AD-AC-27 | US-07-06-web                       | delivered                                                                            |
| AD-AC-28 | US-07-06-web                       | delivered                                                                            |
| AD-AC-29 | US-07-05-web, 06-web               | delivered                                                                            |
| AD-AC-30 | US-07-01-api, US-07-01-web, 02-web | delivered                                                                            |
| AD-AC-31 | US-07-07-web                       | delivered                                                                            |
| AD-AC-32 | US-07-01-api, US-07-07-web         | delivered; Finalized on seeded weeks only, EPIC-08 proves it on a real one (D-07-02) |
| AD-AC-33 | US-07-01-api, US-07-08-web         | delivered                                                                            |
| AD-AC-34 | US-07-07-web                       | delivered; seeded weeks only, EPIC-08 proves it on a real one (D-07-02)              |
| AD-AC-35 | US-07-03-api, US-07-05-web         | delivered                                                                            |
| AD-AC-36 | US-07-03-api, US-07-05-web         | delivered                                                                            |
| AD-AC-37 | US-07-03-api, US-07-05-web         | delivered                                                                            |
| AD-AC-38 | US-07-03-api, US-07-05-web         | delivered                                                                            |
| AD-AC-39 | US-07-03-api, US-07-05-web         | delivered                                                                            |
| AD-AC-40 | US-07-03-api                       | delivered                                                                            |
| AD-AC-41 | US-07-03-api, US-07-05-web         | delivered                                                                            |
| AD-AC-42 | US-07-03-api, US-07-08-web         | delivered                                                                            |
| AD-AC-43 | US-07-01-api, US-07-02-web         | delivered                                                                            |
| AD-AC-44 | US-07-02-web                       | delivered                                                                            |
| AD-AC-45 | US-07-03-api, US-07-05-web         | delivered                                                                            |
| AD-AC-46 | US-07-03-api                       | delivered                                                                            |
| AD-AC-47 | US-07-08-web                       | delivered                                                                            |
| AD-AC-48 | US-07-03-api, US-07-02-web         | delivered                                                                            |
| AD-AC-49 | US-07-01-api                       | delivered                                                                            |
| AD-AC-50 | US-07-01-api                       | delivered                                                                            |
| AD-AC-51 | US-07-04-web, 06-web               | delivered                                                                            |
| AD-AC-52 | US-07-06-web                       | delivered                                                                            |
| AD-AC-53 | US-07-01-api, US-07-07-web         | delivered, except the Review Week part: EPIC-08                                      |
| AD-AC-54 | US-07-02-api, US-07-03-web, 07-web | delivered                                                                            |

## Findings

None is blocking.

| #   | Severity     | Part      | Where                                                                                                                                                              | Finding                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             | Fix (a story to add, or the human action)                                                                                                         |
| --- | ------------ | --------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| F1  | non-blocking | Commits   | `ef81d66`                                                                                                                                                          | A `docs(epic-07)` commit that also changes app files: one Ukrainian text in `messages/uk.json` and the two specs that hold it. It had no story `REVIEW`. Its app diff was read here: the wording is finding F1 of the US-07-06-web review, message, specs and mockup agree, and the tests pass                                                                                                                                                                                                                                                      | Human: confirm that it rides with the merge                                                                                                       |
| F2  | non-blocking | Promotion | `docs/adr/ADR-019-list-reads.md` → Decision; `apps/web/docs/patterns/06-suspense.md` → Transitions                                                                 | The ADR still says that the `<Suspense>` fallback replaces a gate list during a filter change. The pattern, corrected by US-07-01-web, says that content already on screen stays unless the `<Suspense>` is keyed. The rule of the ADR, where a list is read, is not affected                                                                                                                                                                                                                                                                       | Owner: a one-line note in ADR-019 that points to pattern 06                                                                                       |
| F3  | non-blocking | Decisions | `backlog.md` → Open questions, Amendment (v2)                                                                                                                      | D-07-10 is still called `OPEN` there. `decisions.md` v7 has it `DECIDED`, and US-07-08-web was built to it                                                                                                                                                                                                                                                                                                                                                                                                                                          | None needed: `decisions.md` is the record. Correct it if the backlog is amended again                                                             |
| F4  | non-blocking | Decisions | BRD FR-039 and D56; epic §6 AD-10, AD-AC-47                                                                                                                        | They still say "in the same browser session" and "the values were recalculated". D-07-05 and D-07-09 narrow both: a save of this tab, and only when the shown data differ. The backlog left the wording to the owner                                                                                                                                                                                                                                                                                                                                | Owner: align the texts, or leave the decisions as the reading                                                                                     |
| F5  | non-blocking | Checks    | `apps/web/e2e/sign-up.ts`                                                                                                                                          | The browser helper `signUp` failed now and then in the reviews of US-07-01-web (WebKit), US-07-05-web and US-07-08-web (Chromium). The cause is not established. CI does not run these checks, but any web `REVIEW` can hit it                                                                                                                                                                                                                                                                                                                      | Owner: a small maintenance story, best before the first EPIC-08 web story                                                                         |
| F6  | non-blocking | Fit       | `features/analytics/utils/dashboard-read-store.ts`, `lib/utils/dashboard-save-store.ts`; `features/auth/utils/redirect-if-session-ended.ts`, `use-sign-in-form.ts` | Both stores live as long as the tab. Log out and an ended session found by a BFF call load a new page, which clears them. An ended session found by a server gate uses `redirect()`, and sign-in uses `router.replace`, so the stores may survive there. If they do, and one user saved and did not return to the Dashboard before a second user signed in in the same tab, that user's first open can show a false Updated line (AD-AC-47). Read from the code, not reproduced. No value of the first user can appear: snapshots are only compared | Owner: check it with the next change of the notice (EPIC-08 touches finalization); clear both stores when the account changes, if it is confirmed |

## Other parts checked

- **Deferred.** Four `tests.md` files have a deferred row, and all have a result in `US-07-01-ops/implementation.md`: US-07-01-web AC-6, US-07-02-web AC-7 and US-07-03-web AC-6 in DB-9 (met, `en` and `uk`), US-07-07-web AC-1 in DB-22 (met, `en` and `uk`).
- **Carry-over.** All five EPIC-01 items are mapped to `DONE` stories. D-07-02 names EPIC-08, whose spec already lists Review Week and the Finalized state as completed there.
- **Decisions.** D-07-01 to D-07-10 are `DECIDED`; no ADR is needed.
- **Fit.** The path, the `period` values, the response fields and the 401 answer that `lib/api/get-dashboard.ts` relies on exist in `openapi.json`, and its types come from the generated client. Every link target of the Dashboard (Weekly Focus, Goals, Projects, Contributions, the create pages) has a route. All five mutations that save time, a plan or progress call `reportDashboardSave`. The loading, error and kept states go through one shared read. `summary-gate` and `summary-fallback`, replaced by later stories, left no file or reference.
- **Duplication.** Searched by the exported names of the files the epic added: none is defined twice within an app, except `ComparisonTable` in `focus` and `analytics`, two different tables that share their cells from `components/ui`. Two copies are known from the story reviews and were accepted there: the grouped `SELECT` of `minutesByGoal` and `allTimeMinutesByGoal` (US-07-02-api F2), and the `call` helper with the Project and Goal calls in `e2e/dashboard-data.ts` and `e2e/archived-contribution.ts` (US-07-01-web F3).
- **Commits.** 12 story commits, one per `DONE` story, and `ef81d66` (F1).
- **Promotion.** Every Promote item is in its place: `07-http-errors`, `06-suspense`, `09-styles`, `10-localization`, `13-browser-navigation` with its index line, `api-patterns.md` §4 and the module map. Each added rule is one that other features need; nothing to cut or merge.
- **Security.** `GET /analytics/dashboard` is behind `SessionGuard` and takes its Workspace from the caller. The page is under the proxy matcher, and an ended session is redirected by the shared read. The web adapters are `server-only` and log nothing. No BFF route, grant or schema changed.

## For the human

- **Confirm:** F1, the one non-story commit with app files.
- **The push carries more than this epic.** Local `dev` is ahead of `origin/dev` by 13 commits of harness maintenance, product documents and mockups. They go out with the merge.
- **Not seen in real Safari on a past week:** both version pills and the long names at 320 px. You accepted this on 2026-12-25; it can still be run on account S from 2026-12-28 to 2027-01-03.
- **Decide for a later story:** in Safari no focus was visible after Enter on several links, after Back and after a reload (US-07-01-ops, DB-1, 4 to 7, 14, 21, OB-9).
- **Open from the story reviews:** a save that settles between a link click and the Dashboard's first frame can miss the Updated line and the new values until the next re-read (US-07-08-web); a press on About rounding that ends without a click can make its text close at once on the next keyboard focus (US-07-02-web F3).
- **Kept Safari results:** W-22, W-24, W-28 and W-29 come from a build before this epic changed shared parts of them (your decision C2 in US-07-01-ops).
- **Weekly Focus** keeps the old week on screen until the new one is ready, while the Dashboard shows a skeleton. US-07-01-web left open whether Weekly Focus should follow.
- **For EPIC-08:** prove the Finalized state on a really finalized week; decide whether a change only in finalization shows the Updated line (now it does not); `WeekAttention.of` takes a resolved `WeekRef`, not a `weekStart`.
- **For EPIC-11:** the all-time minutes per Goal read the Workspace's whole Contribution history on each Dashboard read with a plan. The plan of US-07-02-api measured about 6 ms at 5,200 rows; this review did not repeat it. An index on `(workspace_id, goal_id)` can be added without a code change.
