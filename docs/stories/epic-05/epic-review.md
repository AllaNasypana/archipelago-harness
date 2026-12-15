---
artifact_type: epic_review
epic: EPIC-05
version: 2
status: DRAFT
verdict: PASS
reviewed_commit: aa1628ec0599
base_commit: f1010277d5b8
updated_at: 2026-12-15T02:24:15Z
produced_by: epic-reviewer
inputs:
  - { path: docs/stories/epic-05/backlog.md, version: 7 }
  - { path: docs/stories/epic-05/decisions.md, version: 19 }
  - { path: docs/epics/EPIC-05_Progress_Tracking.md, commit: 4cc6d28537dd }
---

# EPIC-05 Progress Tracking — Epic review

## Verdict

PASS. Every check passes, every epic AC is delivered or handed off, every deferred manual check
has a result, and the merge preview is clean. The blockers of v1 (F1, F2) are closed by
US-05-11-web and US-05-12-ops. What is left is non-blocking. The most important items are two
document records the owner approved but nobody wrote: the ADR-011 amendment for D-05-20 (F9) and
the BRD / EPIC-04 amendment for D-05-16 (F10). Make them before the merge (For the human).

## Checks

Epic branch `epic/05-progress-tracking` at `aa1628ec0599`, repo root, 2026-12-15.

| Command                                          | Exit | Result                                                                                                                                                                                                                                                                                                                                                |
| ------------------------------------------------ | ---- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `git status --porcelain`                         | 0    | Only `docs/workflow/workflow-state.yaml` and `history.jsonl` are modified. They are harness state, written by the orchestrator for this stage. No app, package or story file is modified                                                                                                                                                              |
| `pnpm db:up`                                     | 0    | PostgreSQL + Mailpit healthy                                                                                                                                                                                                                                                                                                                          |
| `pnpm --filter @archipelago/api prisma:generate` | 0    | generated (Prisma 7.10.1)                                                                                                                                                                                                                                                                                                                             |
| `pnpm --filter @archipelago/web prisma:generate` | 0    | generated                                                                                                                                                                                                                                                                                                                                             |
| `pnpm format:check`                              | 0    | All matched files use Prettier code style                                                                                                                                                                                                                                                                                                             |
| `pnpm turbo run lint typecheck test build`       | 0    | 12/12 tasks, all replayed from the Turbo cache. api: 132 files, 3057 tests passed, lint 0 warnings. web: 608 files, 11052 tests passed, lint 3 warnings. The epic did not add any of them: `priority-field/index.tsx` is untouched, and the warned lines of `edit-goal.spec.tsx:44` and `edit-project.spec.tsx:39` come from EPIC-02/03 (`git blame`) |
| `pnpm --filter @archipelago/api test:int`        | 0    | 81 files, 819 tests passed                                                                                                                                                                                                                                                                                                                            |
| `pnpm --filter @archipelago/api test:e2e`        | 0    | 46 files, 1068 tests passed                                                                                                                                                                                                                                                                                                                           |
| `pnpm --filter @archipelago/web test:int`        | 0    | 21 files, 347 tests passed                                                                                                                                                                                                                                                                                                                            |
| `git fetch origin`                               | 0    | —                                                                                                                                                                                                                                                                                                                                                     |
| `git merge-tree --write-tree origin/dev HEAD`    | 0    | Clean (tree `54a16058843e`). `origin/dev` (`f1010277d5b8`) is an ancestor of HEAD. Local `dev` (`4cc6d28537dd`, 2 docs commits ahead of `origin/dev`) is an ancestor too, and the preview against it gives the same tree                                                                                                                              |

Not run: no migration was run on a fresh database, because this stage never runs `pnpm db:reset`.
The int and e2e runs applied the four new migrations to the test database, in order. The two
EPIC-05 v1 migrations create tables. The two US-05-13-api migrations
(`20261214160000_add_workspaces_revision`, `20261214160100_bump_workspace_revision`) alter the
existing `workspaces` table and add triggers to 8 existing tables. Run them on the dev database
(`prisma migrate dev`) before a manual try. AGENTS.md §7 still asks for a separate migration
review before any non-local database.

## Epic AC delivery

All 24 backlog stories are `DONE`; none is `DROPPED`.

| Epic AC                   | Story                                                                         | Status                                                                                                      |
| ------------------------- | ----------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------- |
| PRG-AC-01                 | US-05-04-api (0% at creation: EPIC-03 US-03-01-api)                           | delivered                                                                                                   |
| PRG-AC-02                 | US-05-02-api, US-05-06-web (shared vectors `progress.ts`, ADR-004)            | delivered                                                                                                   |
| PRG-AC-03, 07, 10, 11     | US-05-02-web; 03 also US-05-07-ops                                            | delivered                                                                                                   |
| PRG-AC-04                 | US-05-02-web, 07-ops, 09-web, 10-ops, 11-web, 12-ops                          | delivered. D-4 and D-5 are closed in Chrome, Firefox and Safari-on (US-05-12-ops items 2–5)                 |
| PRG-AC-05, 06, 08, 09, 38 | US-05-02-api, US-05-02-web, US-05-06-web, US-05-09-web                        | delivered                                                                                                   |
| PRG-AC-12…17              | US-05-02-api, US-05-08-api (database trigger, D-05-09, D-05-11), US-05-05-api | delivered                                                                                                   |
| PRG-AC-18…20              | US-05-04-api, US-05-04-web, US-05-07-ops                                      | delivered                                                                                                   |
| PRG-AC-21, 22             | US-05-02-api, US-05-02-web                                                    | delivered                                                                                                   |
| PRG-AC-23                 | US-05-02-web (the confirmation itself is EPIC-03)                             | delivered                                                                                                   |
| PRG-AC-24, 26, 27, 28     | US-05-03-api, US-05-02-web, US-05-03-web                                      | delivered                                                                                                   |
| PRG-AC-25                 | US-05-05-api                                                                  | delivered                                                                                                   |
| PRG-AC-29                 | US-05-01-api, US-05-04-api, US-05-04-web                                      | delivered, with a timezone entry written by the test. A real timezone change is handed to EPIC-09 (D-05-03) |
| PRG-AC-30, 31             | US-05-01/03/04/05-api, US-05-04-web                                           | delivered on seeded finalized weeks (D-05-03)                                                               |
| PRG-AC-32                 | —                                                                             | deferred to EPIC-08 (D-05-02)                                                                               |
| PRG-AC-33                 | US-05-05-api                                                                  | partly delivered. Finalizing through the Finalize action is handed to EPIC-08 (D-05-03)                     |
| PRG-AC-34                 | US-05-05-api                                                                  | the Contributions part is delivered. The Weekly Focus plans part is handed to EPIC-06 (D-05-04)             |
| PRG-AC-35, 36, 39, 40     | US-05-02-api, US-05-03-api, US-05-04-api, US-05-03-web                        | delivered                                                                                                   |
| PRG-AC-37                 | US-05-03-web                                                                  | delivered                                                                                                   |
| D-05-16, D-05-26, D-05-27 | US-05-14-api, 17-web, 18-web, 19-web, 20-ops                                  | delivered. The product documents still say the opposite (F10)                                               |
| D-05-17, D-05-29          | US-05-18-web, US-05-19-web, US-05-20-ops (CG-5…CG-8)                          | delivered. EPIC-04 CON-AC-33a names Delete only (F11)                                                       |
| D-05-18, 19, 22…24, 28    | US-05-15-web, US-05-16-web, US-05-20-ops (RR-1…RR-8, RH-1…RH-4)               | delivered                                                                                                   |
| D-05-20                   | US-05-13-api                                                                  | delivered. No ADR records it (F9)                                                                           |

**Deferred manual checks.** Eleven stories have a deferred or manual check section in `tests.md`.
Each row has a result:

- **US-05-02/03/04/06-web:** run in US-05-07-ops.
- **US-05-09-web:** run in US-05-10-ops.
- **US-05-11-web (4 rows):** run in US-05-12-ops items 2–4, all `met`.
- **US-05-13-api:** "None", because every AC is automated.
- **US-05-15-web (5), US-05-16-web (4), US-05-18-web (1), US-05-19-web (1):** run in US-05-20-ops
  and mapped there (RR, RH, CG-5, CG-7). All `met`, with three exceptions, each with its reason:
  - RR-9 (US-05-16-web AC-1 in another browser or on another device) is `n/a`. Signing in
    elsewhere ends the first session (BR-003).
  - RR-5 and RR-7 are `n/a` in Safari-on.
  - The Overdue part of GD-1 is `not run`. No past Deadline can be set (BR-008).

D-2 is closed. D-3 is handed to EPIC-11 (D-03-47, D-05-12). D-4 and D-5 are closed.

## Findings

Status of the v1 findings:

- **F1, F2:** resolved by US-05-11-web and US-05-12-ops.
- **F3:** resolved by D-05-15.
- **F5:** resolved. Backlog v7 cites D-05-05 and lists D-05-05 and D-05-13…15 as `DECIDED`.
- **F6:** resolved. D-05-10 has its **Hands off to** line.
- **F4, F7, F8:** still open (rows below).

| #   | Severity     | Part        | Where                                                                                                            | Finding                                                                                                                                                                                                                                                                                                                                                                                                                                                                 | Fix (a story to add, or the human action)                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| --- | ------------ | ----------- | ---------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| F4  | Non-blocking | Commits     | `c0bbf48 fix(web)`; `3a2a8e2 chore(harness)`                                                                     | Carried from v1, still unaccepted. `c0bbf48` changes app code (`update-progress-form.tsx`) with no story ID. US-05-10-ops verified it in real browsers, and v1 read its diff. `3a2a8e2` also touches `infra/AGENTS.md` and the frozen `US-05-07-ops/story.md`                                                                                                                                                                                                           | Human: accept both as they are (EPIC-01 F8 precedent). History is not rewritten                                                                                                                                                                                                                                                                                                                                                                                                                             |
| F7  | Non-blocking | Promotion   | `apps/web/docs/patterns/09a-interactive-elements.md` l. 58                                                       | Still open. "(US-05-04-web)" sits mid-sentence, before "only if it was on the control when activated…". The condition reads as if it belonged to the tag                                                                                                                                                                                                                                                                                                                | Docs fix: move "(US-05-04-web)" to the end of the sentence                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| F8  | Non-blocking | Duplication | `apps/api/src/modules/goals/application/progress-event-cursor.ts:5`                                              | Carried. The `UUID` regex has six copies in `apps/api/src`: the goal, progress-event, contribution and project cursors, `jose-access-token-issuer.ts` and `outbox-event-rules.ts`                                                                                                                                                                                                                                                                                       | Follow-up only: one `isUuid` in `src/common/`. If deferred, add a `decisions.md` entry with **Hands off to:** a named epic (owner's standing rule)                                                                                                                                                                                                                                                                                                                                                          |
| F9  | Non-blocking | Decisions   | `docs/adr/ADR-011-workspace-scoping.md`; `decisions.md` D-05-20 "Owned by US-05-13-api"                          | **No ADR records D-05-20.** ADR-011 has no amendment: no mention of the revision, the trigger or `workspaces_bump_revision`, and no new ADR exists. D-05-20 is the owner's approval (AGENTS.md §3.12), but its written ADR was due at US-05-13-api's HUMAN_ACCEPTANCE. Without it, `workspaces_bump_revision()` writes `app.workspaces` from 8 other modules' tables, and no binding ADR says that this is allowed (Decisions check: a "needs an ADR" item with no ADR) | Owner, before the merge: an ADR-011 Amendment (or a short ADR) with what US-05-13-api review → For the human lists. It covers the trigger's write into `app.workspaces`, the rule that every new `workspace_id` table carries the trigger (catalog int test), and one Workspace per transaction. It should also say that `revision` is an opaque decimal string, compared only for equality: US-05-13-api spec Open points 5 left that choice open, and no decision records it. No stage writes `docs/adr/` |
| F10 | Non-blocking | Promotion   | BRD l. 218 (BR-014 cont., D24), l. 1079 (D24), FR-024, FR-025; EPIC-04 l. 352 (§13 item 6), l. 357 (Q-04-2)      | **The product documents contradict the shipped code.** US-05-14-api review → Promote P3 was never applied. The BRD still says "An existing Contribution of a Completed, non-archived Goal … can still be edited and deleted", and EPIC-04 Q-04-2 says "Allowed". The api now answers `409 goal_completed` (D-05-16, D-05-26). The BRD comes first on a conflict (AGENTS.md §5.1), so the next epic's CONTEXT meets the conflict too                                     | Owner, before the merge: apply P3 as written in `US-05-14-api/review.md` → Promote. That covers BRD BR-014 (cont., D24), §8.6 D24, FR-024, FR-025, and EPIC-04 §3 Edit and Delete, CON-AC-26 (or a new AC), Q-04-2, §13 item 6 and the revision log. Update the D-04-20 and D-04-31 wording in `docs/stories/epic-04/decisions.md` in the same commit (`version + 1`)                                                                                                                                       |
| F11 | Non-blocking | Promotion   | EPIC-04 l. 247 CON-AC-33a                                                                                        | US-05-18-web wrote CON-AC-33a as "gives each entry the list's Delete". US-05-19-web then added Edit, but only updated the design README (its P2), so the AC is now out of date (D-05-17 owns that line)                                                                                                                                                                                                                                                                 | Docs fix: "the list's Edit and Delete", with D-05-17 cited, in the same commit as F10                                                                                                                                                                                                                                                                                                                                                                                                                       |
| F12 | Non-blocking | Carry-over  | `backlog.md` v7 Open questions; "Handed off by this backlog"                                                     | Open questions still list D-05-22…D-05-25 as `OPEN`, but all four are `DECIDED` in `decisions.md` v19, and no entry there is `OPEN`. "Handed off by this backlog" leaves out D-05-20 → EPIC-09, which D-05-20 itself has                                                                                                                                                                                                                                                | Docs fix (`backlog.md` `version + 1`): mark them decided, and add D-05-20 → EPIC-09 to the hand-off line                                                                                                                                                                                                                                                                                                                                                                                                    |
| F13 | Non-blocking | Promotion   | `apps/web/docs/patterns/13-browser-navigation.md` l. 18                                                          | The US-05-16-web poll sentences landed inside the US-05-15-web bullet, before "It runs one `router.refresh()`…". "It" now reads as the poll. The bullet is about 10 lines at print width, which is over the five-line limit for a rule (`web-patterns.md` → Adding)                                                                                                                                                                                                     | Docs fix: split it into two bullets. First the return re-read and its hold (D-05-18, D-05-19), then the revision poll (D-05-24)                                                                                                                                                                                                                                                                                                                                                                             |
| F14 | Non-blocking | Carry-over  | design README → EPIC-04 → Restricted rows (l. 492); mockups `01-contributions-list.html`, `07-goal-details.html` | D-05-21 item 4 (the design update) is still not done. Restricted rows has no Completed-Goal row (D-05-25), and the mockups still draw no row actions on Goal Details. US-05-17/18/19-web waived "mockup first". US-05-17-web review also notes that the mockup's "keeps Edit and Delete" now contradicts the code                                                                                                                                                       | Owner action outside the workflow: the README line (Completed badge, no action, one badge in the D-05-25 order) and the mockups. If it waits, add a `decisions.md` entry with **Hands off to:** a named epic                                                                                                                                                                                                                                                                                                |
| F15 | Non-blocking | Fit         | `apps/web/src/components/layout/page-reread-listener/get-revision.ts`                                            | The browser `fetch` of the revision poll has no timeout (US-05-16-web review residual risk, spec Open points 5, accepted as open). If one poll stalls, the in-flight guard stays set and polling stops until the page reloads. The return re-read still works                                                                                                                                                                                                           | Follow-up web story: `AbortSignal.timeout(REVISION_POLL_MS)`, with an abort treated as no answer. If deferred, add a `decisions.md` entry with **Hands off to:** a named epic                                                                                                                                                                                                                                                                                                                               |
| F16 | Non-blocking | Decisions   | US-05-20-ops `spec.md` Open points (l. 270–275); its `implementation.md` and `review.md`                         | Two owner choices were proposed but never recorded. Review F7 maps the session-end half of US-05-16-web AC-7 to RR-8 instead of a "sign out in B" row. Review F10 makes Safari-default GD-1 `n/a`. The implementation and the review both say "not answered; decide at the gate", and HUMAN_ACCEPTANCE was approved with no note. So the defaults stand, but no record shows that the owner chose them                                                                  | Owner: confirm or change both in one `decisions.md` entry, in their own words, in the same docs commit (owner's standing rule)                                                                                                                                                                                                                                                                                                                                                                              |

### Parts checked without a finding

- **Fit.**
  - The web calls these paths, all typed against `@archipelago/api-client` `Data['url']` (`satisfies`), and all exist in `openapi.json`:
    - `PATCH /api/v1/goals/{id}/progress`
    - `GET /api/v1/goals/{id}/progress-events`
    - `GET /api/v1/workspace/revision`
    - `GET /api/v1/contributions`
    - `PATCH` and `DELETE /api/v1/contributions/{id}`
  - The fields match too: `revision` (string, `^[0-9]+$`) and `ContributionGoalDto.completed` (required, D-05-27).
  - `goal_completed` is in the `contributions/{id}` responses, and the web maps it on Edit and Delete.
  - No new page route. The BFF route `app/api/workspace/revision` is a `GET` that writes no cookie. `/api/contributions/latest` reads through `listContributionPage`.
  - Migrations apply in order (see Checks).
  - Files touched by several stories pass every suite. These are the `contributions` hooks and tables (US-05-15…19-web), `use-page-reread.ts` (15, 16), `en.json` / `uk.json` and `types.ts`.
- **Duplication.**
  - None of the exported names added since v1 is declared twice, apart from route `GET`s.
  - `isRevision` is one helper, used by both the BFF adapter and the poll.
  - F8 is unchanged.
- **Security.**
  - `GET /workspace/revision` has `@UseGuards(SessionGuard)` and `Cache-Control: no-store`, and its Workspace comes from the principal (ADR-011).
  - The BFF revision route ends no session (D-05-28; pattern 07 l. 23).
  - `proxy.ts` skips `/api` by design.
  - No change to the `bff` schema. The revision triggers are in `app` only.
  - Nothing on the never-log list is added.
- **Commits.**
  - Each of the 24 `DONE` stories has exactly one `feat(<layer>): … (<StoryId>)` commit.
  - Besides those: `fcaf96c`, `3a2a8e2` and `45eaabe` (`chore(harness)`; `45eaabe` touches only `.claude/`, `docs/workflow/` and `scripts/`), and `c0bbf48` (F4).
  - `587742a` removes `workspaces/presentation/.gitkeep` when it fills the folder (owner's rule).
- **Promotion.** Every Promote item of the story reviews since v1 is in place, except US-05-14-api P3 (F10):
  - **US-05-11-web P1:** 09a l. 26.
  - **US-05-13-api:** P1 is in 06 l. 17 and index §6; P2 in 03-tests l. 25; P3 in the module map `workspaces` row and its dependency line.
  - **US-05-14-api:** P1 and P2 are in the module map.
  - **US-05-15-web:** P1 is in 05 l. 10; P2 and P3 in 13 l. 18–19 (see F13); P4 in index row 13; P5 in module map l. 79.
  - **US-05-16-web:** P1 is in 13 l. 18; P2 in 07 l. 23; the module map change is in l. 79.
  - **US-05-17-web:** P1 is in 09 (`GoalStatusBadge`); P2 in the module map.
  - **US-05-18-web:** P1 and P2 are in 09 l. 42 and 62; P3 in the module map; P4 in README l. 475; P5 is CON-AC-33a (see F11).
  - **US-05-19-web:** P1 is in the module map; P2 in README l. 475.
  - US-05-12-ops and US-05-20-ops promote nothing.
- **Decisions.**
  - No `OPEN` entry in `decisions.md` v19.
  - Owner choices proposed in story specs but not recorded: F16, and the `revision` string under F9.

## For the human

- **Before merging, in one `docs(epic-05)` commit, then a delta review:**
  - F9: the ADR-011 amendment.
  - F10 and F11: the BRD and EPIC-04 edits for D-05-16 and D-05-17, plus the EPIC-04 `decisions.md` wording.
  - F7, F12 and F13: docs fixes.
  - F16: the owner's `decisions.md` entry on RR-8 and Safari-default GD-1.
  - Accept F4.
  - Decide whether F8, F14 and F15 are fixed now, or handed off with a named epic.
- **Residual risks still open from the story reviews:**
  - US-05-03-api F4: a Complete or Archive can land between the Goal load and the guarded write. The caller then gets `stale_write` or `goal_progress_unchanged` instead of the state code.
  - US-05-08-api: `app_user` owns the Event table and could disable its trigger.
  - US-05-04-web: "Showing 12 of 13" can go stale between pages. The US-05-16-web poll now re-reads it.
  - US-05-15-web: `page-reread-store.ts` is global state. A future spec that never releases an owner leaks a hold.
  - US-05-16-web: there are blind windows after load, after a return trigger and after the tab's own mutation. A change made elsewhere during them joins the baseline. The poll also costs one BFF request per visible tab every 5 s.
  - US-05-12-ops: PR-23 (320 px) was not re-run on the % field wrapper of `0dcdc5a`. The owner accepted this.
- **Local data:** P-18's finalized W5 row of G-Rows stays in the local dev database (US-05-20-ops).
- **Flaky tests:** the Mailpit and outbox int specs time out now and then. They passed in this run.
- **Hand-offs to carry:**
  - EPIC-06: D-05-04.
  - EPIC-08: D-05-02, D-05-03.
  - EPIC-09: D-05-03, D-05-08, D-05-10, D-05-20. D-05-20 covers account deletion past the revision triggers: one Workspace per transaction, and `SET CONSTRAINTS ALL IMMEDIATE` before an `ALTER`.
  - EPIC-11: D-3, through D-03-47.
- **Local `dev`** is 2 docs commits ahead of `origin/dev` (`4ef9768`, `4cc6d28`). They go out with this epic's merge and push.
