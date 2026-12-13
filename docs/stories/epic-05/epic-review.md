---
artifact_type: epic_review
epic: EPIC-05
version: 1
status: DRAFT
verdict: CHANGES_REQUIRED
reviewed_commit: b3f6c3f3553d
base_commit: f1010277d5b8
updated_at: 2026-12-13T20:37:47Z
produced_by: epic-reviewer
inputs:
  - { path: docs/stories/epic-05/backlog.md, version: 4 }
  - { path: docs/stories/epic-05/decisions.md, version: 10 }
  - { path: docs/epics/EPIC-05_Progress_Tracking.md, commit: 4cc6d28537dd }
---

# EPIC-05 Progress Tracking — Epic review

## Verdict

CHANGES_REQUIRED (`backlog_gap`). Every check passes, every epic AC is delivered or handed off,
and the merge preview is clean. The blocker is two `not met` defects from the epic's last
verification pass, D-4 and D-5 (US-05-10-ops). Both were sent to "a web story by backlog amend",
but no story and no hand-off decision exists for either (F1, F2).

## Checks

Epic branch `epic/05-progress-tracking` at `b3f6c3f3553d`, repo root, 2026-12-13.

| Command                                          | Exit | Result                                                                                                                                                                                                                                                                                 |
| ------------------------------------------------ | ---- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `git status --porcelain`                         | 0    | Only `docs/workflow/workflow-state.yaml` and `history.jsonl` are modified. These are harness state, written by the orchestrator for this stage (EPIC-04 precedent). No app, package or story file is modified                                                                          |
| `pnpm db:up`                                     | 0    | PostgreSQL + Mailpit up                                                                                                                                                                                                                                                                |
| `pnpm --filter @archipelago/api prisma:generate` | 0    | generated                                                                                                                                                                                                                                                                              |
| `pnpm --filter @archipelago/web prisma:generate` | 0    | generated                                                                                                                                                                                                                                                                              |
| `pnpm format:check`                              | 0    | All matched files use Prettier code style                                                                                                                                                                                                                                              |
| `pnpm turbo run lint typecheck test build`       | 0    | 12/12 tasks, all replayed from the Turbo cache (no input changed since the last run). api: 131 files, 3053 tests passed, lint 0 warnings. web: 585 files, 10605 tests passed, lint 3 warnings, none in a file this epic touched (`git diff --stat dev...HEAD` on the 3 files is empty) |
| `pnpm --filter @archipelago/api test:int`        | 0    | 79 files, 785 tests passed                                                                                                                                                                                                                                                             |
| `pnpm --filter @archipelago/api test:e2e`        | 0    | 45 files, 1044 tests passed                                                                                                                                                                                                                                                            |
| `pnpm --filter @archipelago/web test:int`        | 0    | 20 files, 340 tests passed                                                                                                                                                                                                                                                             |
| `git fetch origin`                               | 0    | —                                                                                                                                                                                                                                                                                      |
| `git merge-tree --write-tree origin/dev HEAD`    | 0    | Clean (tree `bb60ffe7fe13`). `origin/dev` (`f1010277d5b8`) is an ancestor of HEAD. Local `dev` (`4cc6d28537dd`, 2 docs commits ahead of `origin/dev`) is an ancestor too; the preview against it is also clean                                                                         |

Not run: no migration run on a fresh database. This stage never runs `pnpm db:reset`. The two new
migrations (`20261212121220_add_goal_progress_events`, `20261212134755_refuse_goal_progress_event_changes`)
were applied in order to the test database by the int and e2e runs.

## Epic AC delivery

All 14 backlog stories are `DONE`; none is `DROPPED`.

| Epic AC                   | Story                                                                         | Status                                                                                     |
| ------------------------- | ----------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------ |
| PRG-AC-01                 | US-05-04-api (0% at creation: EPIC-03 US-03-01-api)                           | delivered                                                                                  |
| PRG-AC-02                 | US-05-02-api, US-05-06-web (shared vectors `progress.ts`, ADR-004)            | delivered                                                                                  |
| PRG-AC-03, 07, 10, 11     | US-05-02-web; 03 also US-05-07-ops                                            | delivered                                                                                  |
| PRG-AC-04                 | US-05-02-web, US-05-07-ops, US-05-09-web, US-05-10-ops                        | delivered; the slider's disabled states still have defects D-4 and D-5 (F1, F2)            |
| PRG-AC-05, 06, 08, 09, 38 | US-05-02-api, US-05-02-web, US-05-06-web, US-05-09-web                        | delivered                                                                                  |
| PRG-AC-12…17              | US-05-02-api, US-05-08-api (database trigger, D-05-09, D-05-11), US-05-05-api | delivered                                                                                  |
| PRG-AC-18…20              | US-05-04-api, US-05-04-web, US-05-07-ops                                      | delivered                                                                                  |
| PRG-AC-21, 22             | US-05-02-api, US-05-02-web                                                    | delivered                                                                                  |
| PRG-AC-23                 | US-05-02-web (the confirmation itself is EPIC-03)                             | delivered                                                                                  |
| PRG-AC-24, 26, 27, 28     | US-05-03-api, US-05-02-web, US-05-03-web                                      | delivered                                                                                  |
| PRG-AC-25                 | US-05-05-api                                                                  | delivered                                                                                  |
| PRG-AC-29                 | US-05-01-api, US-05-04-api, US-05-04-web                                      | delivered with a test-written timezone entry; a real change is handed to EPIC-09 (D-05-03) |
| PRG-AC-30, 31             | US-05-01/03/04/05-api, US-05-04-web                                           | delivered on seeded finalized weeks (D-05-03)                                              |
| PRG-AC-32                 | —                                                                             | deferred to EPIC-08 (D-05-02)                                                              |
| PRG-AC-33                 | US-05-05-api                                                                  | partly delivered; finalizing through the Finalize action is handed to EPIC-08 (D-05-03)    |
| PRG-AC-34                 | US-05-05-api                                                                  | Contributions part delivered; Weekly Focus plans part handed to EPIC-06 (D-05-04)          |
| PRG-AC-35, 36, 39, 40     | US-05-02-api, US-05-03-api, US-05-04-api, US-05-03-web                        | delivered                                                                                  |
| PRG-AC-37                 | US-05-03-web                                                                  | delivered                                                                                  |

**Deferred manual checks.** Five web stories have a deferred or manual check section in
`tests.md`: US-05-02-web, US-05-03-web, US-05-04-web, US-05-06-web and US-05-09-web. The first
four are run in US-05-07-ops `implementation.md` (PR rows, GD and P rows, 320 px PR-22 and PR-23).
US-05-09-web's six rows are run in US-05-10-ops `implementation.md` (items 2 to 8). Each row has a
result. D-2 is closed. D-3 is handed to EPIC-11 (D-03-47, D-05-12). D-4 and D-5 are `not met`
and have no home (F1, F2).

## Findings

| #   | Severity     | Part        | Where                                                                    | Finding                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         | Fix (a story to add, or the human action)                                                                                                                                                                                                                            |
| --- | ------------ | ----------- | ------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| F1  | Blocking     | Deferred    | US-05-10-ops `implementation.md` item 9; its `review.md` → For the human | **D-4, `not met`, layer web.** In the stale state (PR-17, Chrome, Firefox, Safari-on), keyboard focus follows the pointer over the disabled slider and leaves Reload Current Progress. The defect was routed to "a web story by backlog amend". Backlog v4 has no such story, and `decisions.md` v10 has no hand-off. `infra/AGENTS.md` → Manual verification: a failed check becomes a story of the layer that owns the defect                                                                                                                                                                                 | `backlog-sync` amend: add a web story that keeps the focus on Reload Current Progress over the disabled slider in stale (PR-17). Then a re-run of PR-17 in a `track: manual` ops story (US-04-26-ops, US-05-10-ops precedent). Or the owner hands it off by decision |
| F2  | Blocking     | Deferred    | same; D-05-13 (Disabled: 60% opacity)                                    | **D-5, `not met`, layer web.** In stale and locked (PR-17, PR-19, PR-24 (5), (6)), the disabled fill shows as a strip through the semi-transparent thumb. The cause is D-05-13 itself: 60% opacity applies to both the slider and the `ProgressBar` fill under it. The fix needs an owner decision on how the disabled thumb hides the fill, which amends D-05-13                                                                                                                                                                                                                                               | Same amend: a D-05 decision (asked at the story's CLARIFICATION) and a web story for the disabled look. The re-run rows go into the same verification story as F1. Or the owner hands it off by decision                                                             |
| F3  | Non-blocking | Deferred    | US-05-10-ops `review.md` F6; runbook §4                                  | In default Safari, plain Tab goes from the field to the Note and stops. It reaches neither the slider nor the buttons. Option+Tab reaches every stop with the ring, and the slider has the ring at open. D-05-13 asks for the ring "whatever key moved the keyboard focus there"; that is met. Nobody chose between (a) treating this as Safari's plain-Tab skip in runbook §4 and (b) making it a web story                                                                                                                                                                                                    | Owner: choose (a) or (b) in the same amend, and record the choice beside D-05-13                                                                                                                                                                                     |
| F4  | Non-blocking | Commits     | `c0bbf48 fix(web)`; `3a2a8e2 chore(harness)`                             | `c0bbf48` changes app code (`update-progress-form.tsx`, +9 −7) with no story ID, after US-05-09-web was committed. It moves the same-value hint into the percent wrapper as `absolute`, with `pb-12 sm:pb-7` reserved when there is no percent error. US-05-10-ops verified it in real browsers (build `c0bbf48`, PR-10, PR-11, PR-23), but no story `REVIEW` read it. **This review read the diff:** tokens only, no `style={{}}`, the hint keeps `id={hintId}`, and all suites pass. `3a2a8e2` also touches `infra/AGENTS.md` and the frozen `US-05-07-ops/story.md`, outside `docs/`, `.claude/`, `scripts/` | Human: accept both as they are, as with EPIC-01 F8. History is not rewritten                                                                                                                                                                                         |
| F5  | Non-blocking | Decisions   | `backlog.md` Coverage PRG-AC-05; Open questions                          | The PRG-AC-05 note still says "D-05-05 (OPEN)", and Open questions still list D-05-05 and D-05-13 as OPEN. Both are `DECIDED` in `decisions.md` v10. No entry in `decisions.md` is `OPEN`                                                                                                                                                                                                                                                                                                                                                                                                                       | `backlog-sync`: correct the notes in the F1/F2 amend                                                                                                                                                                                                                 |
| F6  | Non-blocking | Carry-over  | `decisions.md` D-05-10                                                   | The hand-off to EPIC-09 (account deletion's way past the Event triggers) appears only under **Affects**. There is no **Hands off to** line, which is what `/so:epic EPIC-09` reads. D-05-02, D-05-03, D-05-04 and D-05-08 each have one                                                                                                                                                                                                                                                                                                                                                                         | Add `Hands off to: EPIC-09` to D-05-10 in the amend                                                                                                                                                                                                                  |
| F7  | Non-blocking | Promotion   | `apps/web/docs/patterns/09a-interactive-elements.md` l. 58               | The US-05-04-web insertion landed mid-sentence: "…to its row header (…) (US-05-04-web) only if it was on the control when activated…". The condition now reads as if it belonged to the tag                                                                                                                                                                                                                                                                                                                                                                                                                     | Move "(US-05-04-web)" to the end of the sentence, or move the row-header clause after the "only if" condition. A docs edit                                                                                                                                           |
| F8  | Non-blocking | Duplication | `apps/api/src/modules/goals/application/progress-event-cursor.ts:5`      | A fifth copy of the `UUID` regex. `goal-cursor.ts` in the same module already has one, and it is also in `contribution-cursor.ts`, `project-cursor.ts` and `jose-access-token-issuer.ts`. This follows the existing per-cursor practice                                                                                                                                                                                                                                                                                                                                                                         | Follow-up only: one `isUuid` in `src/common/cursor.ts` for every cursor parser                                                                                                                                                                                       |

### Parts checked without a finding

- **Fit.**
  - The web calls `PATCH /api/v1/goals/{id}/progress` and `GET /api/v1/goals/{id}/progress-events`. Both paths are typed against `@archipelago/api-client` `Data['url']` (`satisfies`) and both exist in `openapi.json`.
  - Request fields `progress`, `note`, `version` and response fields `items`, `nextCursor`, `totalCount`, `id`, `previousProgress`, `newProgress`, `note`, `occurredAt`, `timeZone`, `weekStart`, `finalized` match the DTO schemas.
  - Every code `update-goal-progress.ts` expects is in the 401/409 descriptions: `session_invalid`, `session_expired`, `stale_write`, `goal_completed`, `goal_archived`, `project_archived`.
  - `week_finalized` deliberately maps to `500 unexpected`: US-05-03-web spec AC-7, and C14 makes it unreachable.
  - No new page route. The dialog is local state on `/goals/[id]`.
  - Migrations apply in order (see Checks).
  - The files several stories touched (`update-progress-form.tsx` ×5, `use-update-progress-form.ts`, `types.ts`, `en.json`/`uk.json`) pass every suite. `en` and `uk` keys match, apart from the `uk` plural forms `few` and `many`.
- **Security.** Both new NestJS routes carry `@UseGuards(SessionGuard)`. The BFF `PATCH` is wrapped in `withSameOrigin`, and the `GET` changes no session or cookie state. `proxy.ts` skips `/api` by design. No change to the `bff` schema or `apps/web/prisma`. The Event trigger is in `app` only.
- **Commits.** Each of the 14 `DONE` stories has exactly one `feat(<layer>): … (<StoryId>)` commit. Besides those: `fcaf96c` and `3a2a8e2` (`chore(harness)`), and `c0bbf48` (F4).
- **Promotion.** Every Promote item of the story reviews is in place:
  - US-05-01-api P1, P2: module map `weeks` row, api-patterns §4.
  - US-05-02-web P1, P2: 09-styles `.section-heading-row`, module map `goals` web row.
  - US-05-03-web P1 to P3: 07-bff-errors, 08-file-roles, module map.
  - US-05-04-web P1 to P3: 09a (see F7), 09-styles `.split-row`, 04-url-filters `totalCount`.
  - US-05-08-api P1, P2: 03-tests cleanup helper, 06-persistence trigger migration.

  No index line was added. Each added rule names a shared element or practice another feature
  follows, and none repeats another.

## For the human

- **Before merging:** decide F1 and F2 (one amend: a web story, its re-run rows and a D-05 decision on the disabled thumb) and F3. Accept F4.
- **Residual risks from the story reviews, still open:**
  - US-05-03-api F4: a race window where a Complete or Archive lands between the Goal load and the guarded write, so the caller gets `stale_write` or `goal_progress_unchanged` instead of the state code. Option A is kept as built; option B (re-read `FOR UPDATE`) was never chosen.
  - US-05-08-api: `app_user` owns the table and could disable the trigger. It guards against faulty code, not a hostile role.
  - US-05-04-web: "Showing 12 of 13" can go stale after another tab saves between pages.
- **Design docs, outside the workflow:**
  - `docs/design/` (README → EPIC-05 slider "accent color", `progress.js`) still shows the old look. D-05-13 amended defines the new one (owner: "I'll update docs/design later").
  - README → EPIC-05 Conflict still says "the fields disabled". The locked Note became read-only (US-05-03-web owner 4).
- **Follow-ups for later stories:**
  - US-05-02-web: two `.section-heading-row` copies remain (`goal-contributions-frame.tsx:17`, `project-goals-section.tsx:42`).
  - US-05-06-web: the `errors.control_characters` copy, and eleven `isRecord`/`isCodes` copies.
  - US-05-02-api and US-05-03-api: Mailpit and outbox int specs time out now and then. They passed in this run.
- **Hand-offs to carry:**
  - EPIC-06: D-05-04.
  - EPIC-08: D-05-02, D-05-03.
  - EPIC-09: D-05-03, D-05-08, D-05-10 (F6).
  - EPIC-11: D-3, via D-03-47.
- **Local `dev`** is 2 docs commits ahead of `origin/dev` (`4ef9768`, `4cc6d28`). They ride with this epic's merge and push.
