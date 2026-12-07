---
artifact_type: epic_review
epic: EPIC-03
version: 1
status: DRAFT
verdict: CHANGES_REQUIRED
reviewed_commit: 03e7e57b7fca
base_commit: 28de411febd9
updated_at: 2026-12-07T15:48:32Z
produced_by: epic-reviewer
inputs:
  - { path: docs/stories/epic-03/backlog.md, version: 8 }
  - { path: docs/stories/epic-03/decisions.md, version: 41 }
  - { path: docs/epics/EPIC-03_Goals_Management.md, commit: 4acc679544fe }
---

# EPIC-03 Goals Management — Epic review

## Verdict

CHANGES_REQUIRED (`backlog_gap`). All checks pass, every epic AC is accounted for and the merge
into `dev` is clean. Two items are still open: the non-native `Select` story that D-03-40 requires
was never added to the backlog (F1), and the design README and mockup promotions of D-03-36,
D-03-37/40 and D-03-39/44 were never applied (F2).

## Checks

Branch `epic/03-goals-management` at `03e7e57b7fca`, repo root, 2026-12-07.

| Command                                          | Exit | Result                                                                                                                                                                                                                  |
| ------------------------------------------------ | ---- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `git status --porcelain`                         | —    | 2 modified files, both harness state: `docs/workflow/workflow-state.yaml` and `history.jsonl`. The orchestrator wrote them when it moved into `EPIC_REVIEW`. No app or doc change, so the tree is not treated as dirty. |
| `pnpm db:up`                                     | 0    | PostgreSQL and Mailpit healthy                                                                                                                                                                                          |
| `pnpm --filter @archipelago/api prisma:generate` | 0    |                                                                                                                                                                                                                         |
| `pnpm --filter @archipelago/web prisma:generate` | 0    |                                                                                                                                                                                                                         |
| `pnpm format:check`                              | 0    | All matched files use Prettier code style                                                                                                                                                                               |
| `pnpm turbo run lint typecheck test build`       | 0    | 12/12 tasks. api: lint 0 warnings; unit 102 files, 2088 tests passed. web: lint 0 errors, 3 warnings (see below); unit 409 files, 7037 tests passed. Typecheck and build green                                          |
| `pnpm --filter @archipelago/api test:int`        | 0    | 56 files, 534 tests passed                                                                                                                                                                                              |
| `pnpm --filter @archipelago/api test:e2e`        | 0    | 34 files, 671 tests passed                                                                                                                                                                                              |
| `pnpm --filter @archipelago/web test:int`        | 0    | 15 files, 287 tests passed                                                                                                                                                                                              |
| `git fetch origin`                               | 0    |                                                                                                                                                                                                                         |
| `git merge-tree --write-tree dev HEAD`           | 0    | Clean. The tree `b51a96a8…` equals HEAD's tree, because local `dev` `28de411febd9` is an ancestor of HEAD                                                                                                               |
| `git merge-tree --write-tree origin/dev HEAD`    | 0    | Clean, same tree. `origin/dev` `732da7283b90` is 8 commits behind local `dev` (unpushed docs and harness commits that go out with the merge)                                                                            |
| `pnpm db:reset` (fresh database)                 | —    | **Not run.** It is `down -v`, a destructive database command this stage may not run. Migrations were still applied in order: the `test:int` global setup ran `prisma migrate deploy` on `archipelago_test`              |

- **Web lint warnings:** `components/ui/priority-field.tsx` (`aria-invalid` on a radio) predates
  the epic: the file was moved from `features/projects` by US-03-01-web. The other two warnings
  are unused `_goal` and `_project` parameters in `edit-goal.spec.tsx` and `edit-project.spec.tsx`.
  No finding.
- **Migrations:** the epic adds `20261202215027_add_goals`, `20261203210000_add_goal_transitions`
  and `20261204105503_add_weeks_workspace_time_zones`, in timestamp order after EPIC-02's
  `20261126132636_add_projects`.

## Epic AC delivery

Every story in the backlog is `DONE`: 34 stories, with one `feat(<layer>): … (<StoryId>)` commit
each. None is `DROPPED`.

| Epic AC    | Story                                                  | Status                                                                      |
| ---------- | ------------------------------------------------------ | --------------------------------------------------------------------------- |
| GOAL-AC-01 | US-03-01-api, US-03-01-web                             | delivered                                                                   |
| GOAL-AC-02 | US-03-01-api, US-03-06-api, US-03-01-web, US-03-06-web | delivered                                                                   |
| GOAL-AC-03 | US-03-01-api, US-03-06-api, US-03-01-web               | delivered                                                                   |
| GOAL-AC-04 | US-03-01-api, US-03-06-api, US-03-01-web               | delivered (D-03-06 decided)                                                 |
| GOAL-AC-05 | US-03-01-api, US-03-01-web                             | delivered                                                                   |
| GOAL-AC-06 | US-03-01-api, US-03-01-web                             | delivered (`deadlineVectors`, D-03-16)                                      |
| GOAL-AC-07 | US-03-01-api, US-03-01-web                             | delivered                                                                   |
| GOAL-AC-08 | US-03-01-web                                           | delivered                                                                   |
| GOAL-AC-09 | US-03-01-api, US-03-06-api                             | delivered                                                                   |
| GOAL-AC-10 | US-03-01-web, US-03-03-web, US-03-10-web, US-03-14-web | delivered (locked Project, D-03-36)                                         |
| GOAL-AC-11 | US-03-01-api, US-03-01-web, US-03-06-web               | delivered (ADR-004 vectors)                                                 |
| GOAL-AC-12 | US-03-04-api, US-03-04-web, US-03-16-web               | delivered; Goal row at 320 px not checked in a browser (F8)                 |
| GOAL-AC-13 | US-03-04-api, US-03-04-web, US-03-16-web               | delivered                                                                   |
| GOAL-AC-14 | US-03-04-api, US-03-05-web, US-03-16-web               | delivered                                                                   |
| GOAL-AC-15 | US-03-04-api, US-03-05-web                             | delivered                                                                   |
| GOAL-AC-16 | US-03-05-web, US-00-21-web                             | delivered                                                                   |
| GOAL-AC-17 | US-03-05-web                                           | delivered                                                                   |
| GOAL-AC-18 | US-03-04-api, US-03-05-web                             | delivered (D-03-20)                                                         |
| GOAL-AC-19 | US-03-04-web, US-03-05-web, US-03-16-web               | delivered (TanStack key holds the normalized filters)                       |
| GOAL-AC-20 | US-03-06-api, US-03-06-web                             | delivered                                                                   |
| GOAL-AC-21 | US-03-06-api, US-03-06-web                             | delivered                                                                   |
| GOAL-AC-22 | US-03-02-api, US-03-02-web, US-03-08-api               | delivered; the on-update proof goes to EPIC-05 (D-03-05)                    |
| GOAL-AC-23 | US-03-08-api, US-03-08-web                             | delivered (100% only from seeded data until EPIC-05)                        |
| GOAL-AC-24 | US-03-08-web                                           | delivered                                                                   |
| GOAL-AC-25 | US-03-02-web, US-03-08-api                             | delivered in part; **deferred** part → EPIC-04, EPIC-05 (D-03-05)           |
| GOAL-AC-26 | US-03-08-api, US-03-08-web                             | delivered; "creates no Progress Event" → EPIC-05 (D-03-05)                  |
| GOAL-AC-27 | US-03-07-api, US-03-07-web                             | delivered                                                                   |
| GOAL-AC-28 | US-03-07-web                                           | delivered                                                                   |
| GOAL-AC-29 | US-03-06-api, US-03-02-web                             | delivered in part; **deferred** part → EPIC-04, EPIC-05 (D-03-05)           |
| GOAL-AC-30 | US-03-07-api                                           | delivered                                                                   |
| GOAL-AC-31 | —                                                      | **deferred** → EPIC-06: no Weekly Focus exists yet (D-03-05)                |
| GOAL-AC-32 | —                                                      | **deferred** → EPIC-06 (D-03-05)                                            |
| GOAL-AC-33 | US-03-07-api, US-03-07-web                             | delivered                                                                   |
| GOAL-AC-34 | US-03-07-api, US-03-07-web                             | delivered                                                                   |
| GOAL-AC-35 | US-03-07-api                                           | delivered                                                                   |
| GOAL-AC-36 | US-03-07-api, US-03-08-api                             | delivered in part; **deferred** cross-epic proofs → EPIC-04/05/06/08        |
| GOAL-AC-37 | US-03-02-api, US-03-02-web, US-03-07-web               | delivered                                                                   |
| GOAL-AC-38 | US-03-11-api, US-03-12-api, US-03-12-web               | delivered                                                                   |
| GOAL-AC-39 | every api story                                        | delivered: all 9 `goals` endpoints carry `SessionGuard`                     |
| GOAL-AC-40 | US-03-01-api, US-03-06…08-api, US-03-14-web            | delivered (D-03-38 decided)                                                 |
| GOAL-AC-41 | US-03-01-api, US-03-06…08-api, US-03-01-web            | delivered                                                                   |
| GOAL-AC-42 | every web story                                        | delivered                                                                   |
| GOAL-AC-43 | US-03-07-web, US-03-08-web                             | delivered                                                                   |
| GOAL-AC-44 | US-03-01-api, US-03-03-web, US-03-14-web               | delivered                                                                   |
| GOAL-AC-45 | US-03-16-web                                           | delivered; manual keyboard and 320 px checks have no recorded evidence (F8) |

Requirements outside §5: every row of the backlog's second Coverage table has `DONE` stories.
This includes EPIC-02 PRJ-BR-026 and PRJ-AC-046 (US-03-17-web), PRJ-AC-012 (US-03-09-api,
US-03-09-web) and PRJ-AC-013, 014 and 029 (US-03-10-web).

## Findings

| #   | Severity     | Part        | Where                                                                                                                                                 | Finding                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              | Fix (a story to add, or the human action)                                                                                                                                                                                                                                                                                                                                                                                   |
| --- | ------------ | ----------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| F1  | blocking     | Delivery    | `decisions.md` D-03-40; `backlog.md` v8                                                                                                               | D-03-40 (owner, 2026-12-06) says: "A new EPIC-03 web story replaces the native `select` with a non-native listbox so that Enter opens the list in every browser … added by a backlog amend after US-00-21-web is accepted." US-00-21-web was accepted on 2026-12-06. Backlog v8 (2026-12-05) has no such story, and none of D-03-41…45 drops or moves it.                                                                                                                                                                                                                                                                                                                                                                                                                                                            | `backlog-sync` amends the backlog with the non-native `Select` story (web). The story changes the design README rule "A choice from a list is a native `select`" and removes the Safari limitation of GF-7 and GL-4. It is followed by an ops re-run of GF-7, GL-4 and GL-5 (`infra/AGENTS.md` → Manual verification). If the owner wants it in a later epic instead, record that in D-03-40 and add a `Hands off to` line. |
| F2  | blocking     | Promotion   | `docs/design/README.md` l.104–106 and l.347; mockup `06-create-goal.html` l.42; `mockups/epic-03-goals/goals.js` l.398–415                            | Three design promotions due at acceptance were never written. (a) D-03-36 (US-03-14-web): the README "Create from a Project" still says "The Project is preselected and stays changeable", and the mockup 06 From Project note says the same. (b) D-03-37 with the D-03-40 Safari limitation (US-00-21-web): Foundations → Forms still says "Enter is left alone on a button, a link and a native `select`". Pattern 10a was updated, so the README and pattern 10a now contradict each other. (c) D-03-39/D-03-44 (US-03-16-web): the README Load More text is settled, but the mockup 01/17 notes (`LOAD_MORE_NOTES`) still say **PROPOSAL**, and the pending state still swaps the label to "Loading…", which D-03-44 rejects. The US-03-15-ops review asked for (a) and (b) to be resolved before `EPIC_REVIEW`. | Human or orchestrator action, because stories never write `docs/design/` (design README → "Preparing an epic's mockups"): apply the Promote texts of D-03-36, D-03-37 (with D-03-40) and D-03-44 to the README, mockup 06 and `goals.js`.                                                                                                                                                                                   |
| F3  | non-blocking | Commits     | `git log dev..HEAD`                                                                                                                                   | 5 commits outside the story commits change app code, and no story `REVIEW` saw them: `191902d` fix(web) defers the session clock read (`connection()`); `8d1d39e` fix(web) mocks `connection()` and uses `APP_ORIGIN` in 9 route specs; `2fe81b2` and `949331f` refactor(web) remove the unused `requireSession`, `getSession` and `SessionView`; `7f6798f` fix(web) wraps `.data-table-meta` (CSS plus a `theme.spec.ts` test). I read the two `lib/auth/session.ts` diffs: they do not change the session lifecycle, cookies or expiry logic. Other non-story commits: docs and harness commits `4acc679`, `81c57bb`, `10a8acb`, `0a244eb`, `63841d7`, `d1c0696`, `132ea9a`, `7c9773e`, `d799840`; story-tagged extras `6e8712b` (docs promote, US-00-15-web) and `2139164` (`pnpm-lock.yaml`, US-03-11-api).      | Human: acknowledge the five app-code commits as owner changes at `HUMAN_EPIC_ACCEPTANCE`. A future fix of this kind goes through a story or is named in an epic decision.                                                                                                                                                                                                                                                   |
| F4  | non-blocking | Duplication | `features/goals/hooks/use-goal-list.ts` vs `features/projects/hooks/use-project-list.ts`; `utils/goal-list-query.ts` vs `utils/project-list-query.ts` | The view and Load More state machine (about 60 lines) and the query options and `*ReadError` classes are copied per list. The copies already differ: an empty placeholder is `none` in Goals and `loading` in Projects. This was accepted as F1 at US-03-17-web REVIEW, with focus logic moved to `useLoadMoreFocus`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                | Follow-up: the first EPIC-04 story that adds a third paged list extracts one shared paged-list hook (D-03-39 "later lists reuse the TanStack read").                                                                                                                                                                                                                                                                        |
| F5  | non-blocking | Decisions   | `backlog.md` v8                                                                                                                                       | Stale text: the header says "One product question is `OPEN`: … D-03-38" and "Two stories are `PROPOSED`". Coverage says "D-03-06 (OPEN)" (GOAL-AC-04) and "D-03-38, OPEN" (GOAL-AC-40). `decisions.md` v41 has no `OPEN` entry.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      | `backlog-sync` corrects these lines in the F1 amend.                                                                                                                                                                                                                                                                                                                                                                        |
| F6  | non-blocking | Promotion   | `apps/web/docs/patterns/09-styles.md` ("Three oranges"), `09a-interactive-elements.md` (Focus row)                                                    | The focus ring's colour, width and offset (`#cf6a36`, 2px, 1px offset, D-03-11/12) are stated in both files.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         | Human: keep the values in 09a Focus, and have 09 refer to it.                                                                                                                                                                                                                                                                                                                                                               |
| F7  | non-blocking | Carry-over  | `decisions.md`                                                                                                                                        | Some hand-offs name a later epic only under **Affects**, with no `Hands off to` line: D-03-13 and D-03-35 (`.badge-success` contrast) → EPIC-11; D-03-33 → EPIC-04, EPIC-09; D-03-39, D-03-41, D-03-42 → EPIC-04, EPIC-05 (later TanStack lists). Unsliced keyboard items: F-6 (Firefox Ctrl+Enter, now also GF-7 run 1; owner: "leave as is, no new story") and GL-6 (no focus target after Clear filters).                                                                                                                                                                                                                                                                                                                                                                                                         | `backlog-sync` adds `Hands off to` lines in the F1 amend. Human: decide whether F-6 and GL-6 go to EPIC-11.                                                                                                                                                                                                                                                                                                                 |
| F8  | non-blocking | Fit         | US-03-14-web, US-03-16-web, US-03-17-web `implementation.md`; US-03-13-ops review                                                                     | No artifact records the manual checks of US-03-14-web (locked Project, archived meanwhile, 320 px), US-03-16-web and US-03-17-web (Load More by keyboard in three browsers, throttled filter or status change, 320 px). US-03-16-web went from REVIEW to DONE in about a minute. US-03-13-ops left "no Goal row at 320 px" for `EPIC_REVIEW`. The US-03-15-ops re-run did not cover Load More (backlog Open questions, option (a)).                                                                                                                                                                                                                                                                                                                                                                                  | Human: run them before merging (For the human). If one fails, it becomes a web story.                                                                                                                                                                                                                                                                                                                                       |

Seams checked with no finding:

- **Web against api:** every goals adapter in `lib/api` types its path with `satisfies
<Op>Data['url']` against the generated client. All 9 goals paths and 4 projects paths exist in
  `openapi.json`. Every expected error code is there too: `goal_name_taken`, `project_archived`,
  `goal_archived`, `stale_write`, `goal_not_found`, `goal_progress_below_100`, `forbidden`,
  `session_*`.
- **Routes:** `goals/(list)`, `create`, `[id]`, `[id]/edit`, `projects/(list)` and `[id]` all sit
  under `(protected)`. The `proxy.ts` matcher covers every non-`api` path. The BFF `GET`
  `/api/goals` and `/api/projects` send `session_*` to `/api/session/clear` (D-03-41).
- **Security:** every mutating BFF handler for goals and projects (POST, PATCH) is wrapped with
  `withSameOrigin`. All 9 `goals` endpoints use `SessionGuard`. `weeks` has no controller. No
  module imports another module outside `contracts/` (the only hit is one `int-spec` in
  `projects` that predates the epic). No `forwardRef`.
- **Promotion:** every other Promote item of the 34 reviews is in its topic, `infra/AGENTS.md` or
  the module map, checked phrase by phrase.

## For the human

**Before merging**

1. Resolve F1: the owner confirms the non-native `Select` story for this epic, or records a
   hand-off. Then `backlog-sync` amends the backlog (it also clears F5 and F7).
2. Apply F2 (design README, mockup 06, `goals.js` Load More notes).
3. Make the manual checks without evidence (F8): Load More on the Goals List and the Projects List
   with 55+ rows, by keyboard in Chrome, Safari (Option+Tab) and Firefox; a throttled filter or
   status change; 320 px with Load More, its failure line and a Goal row; locked Project archived
   while Create Goal is open.
4. Acknowledge the five app-code commits outside stories (F3).

**Residual risks**

- The Goals and Projects list hooks are copies that already differ (F4).
- Safari does not open a select on Enter until the F1 story lands (D-03-40).
- Local `dev` carries 8 unpushed docs and harness commits. They go out with the `--no-ff` merge
  and push.

**Follow-ups for later epics**

- EPIC-04: `weeks` week rows, finalized state and lock (D-03-03); the Goal lifecycle eligibility
  query (D-03-05); the third paged list extracts the shared hook (F4); `requestId` (ADR-016).
- EPIC-05, 06, 08: the deferred parts of GOAL-AC-22, 25, 26, 29, 31, 32 and 36 (D-03-05).
- EPIC-11: no ring on mouse click and forced colors (D-03-13); `.badge-success` contrast
  (D-03-35); F-6 and GL-6 if the owner sends them there.
