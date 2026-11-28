---
artifact_type: epic_review
epic: EPIC-02
version: 1
status: DRAFT
verdict: PASS
reviewed_commit: 3c1f6cc695c6
base_commit: 2816e8b298d6
updated_at: 2026-11-28T11:44:53Z
produced_by: epic-reviewer
inputs:
  - { path: docs/stories/epic-02/backlog.md, version: 4 }
  - { path: docs/stories/epic-02/decisions.md, version: 20 }
  - { path: docs/epics/EPIC-02_Projects_Management.md, commit: 9fd29f1103f7 }
---

# EPIC-02 Projects Management — Epic review

## Verdict

PASS. Every check passes on `3c1f6cc695c6`. All 17 stories are `DONE` with one commit each. Every
epic AC is delivered or deferred with a named receiving epic. The merge into `dev` is a clean
fast-forward. The 11 findings below are all non-blocking. Most are documentation the human should
apply at or before `HUMAN_EPIC_ACCEPTANCE`.

## Checks

Run on branch `epic/02-projects-management` from the repo root, 2026-11-28.

| Command                                                         | Exit | Result                                                                                                                                                                                                                                                     |
| --------------------------------------------------------------- | ---- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `git status --porcelain`                                        | 0    | Only `docs/workflow/history.jsonl` and `docs/workflow/workflow-state.yaml` are modified. Both hold the harness's own EPIC_REVIEW transition (epic `REVIEW`, `current_stage: EPIC_REVIEW`, one history line). No app, package or story file is uncommitted. |
| `pnpm db:up`                                                    | 0    | PostgreSQL + Mailpit up                                                                                                                                                                                                                                    |
| `pnpm --filter @archipelago/api prisma:generate`                | 0    | generated                                                                                                                                                                                                                                                  |
| `pnpm --filter @archipelago/web prisma:generate`                | 0    | generated                                                                                                                                                                                                                                                  |
| `pnpm format:check`                                             | 0    | "All matched files use Prettier code style!"                                                                                                                                                                                                               |
| `pnpm turbo run lint typecheck test build`                      | 0    | 12/12 tasks. Every task came from the cache, so the command was re-run with `--force`                                                                                                                                                                      |
| `pnpm turbo run lint typecheck test build --force`              | 0    | 12/12, 0 cached. api 1505 unit tests passed, web 3820 passed. api lint 0 warnings; web lint 0 errors, 2 warnings (F9). No `BroadcastChannel` warning in `next build` (D-01-35)                                                                             |
| `pnpm --filter @archipelago/api test:int`                       | 0    | 37 files, 375 tests passed. 10 migrations, none pending on the test DB                                                                                                                                                                                     |
| `pnpm --filter @archipelago/api test:e2e`                       | 0    | 25 files, 438 tests passed                                                                                                                                                                                                                                 |
| `pnpm --filter @archipelago/web test:int`                       | 0    | 12 files, 257 tests passed. `route.int-spec.ts` passed against the NestJS at `API_BASE_URL`, so a local NestJS was running; see F3                                                                                                                         |
| Fresh-DB migration (`pnpm db:reset`)                            | —    | **Not run.** It is destructive and the stage contract forbids it. The epic adds one migration, `20261126132636_add_projects`, the latest in order; `test:int` applied it on the test DB                                                                    |
| `git fetch origin`                                              | 0    | —                                                                                                                                                                                                                                                          |
| `git merge-tree --write-tree origin/dev HEAD` (and local `dev`) | 0    | Clean. Both `origin/dev` (`33d8300b4ad9`) and local `dev` (`2816e8b298d6`) are ancestors of HEAD, so the merge is a fast-forward. Local `dev` is 11 commits ahead of `origin/dev`                                                                          |

## Epic AC delivery

Every story is `DONE`, no story is `DROPPED`, and the Coverage table of `backlog.md` v4 holds.

| Epic AC                    | Story                                                  | Status                                                             |
| -------------------------- | ------------------------------------------------------ | ------------------------------------------------------------------ |
| PRJ-AC-001                 | US-02-01-api                                           | delivered                                                          |
| PRJ-AC-002…005, 007        | US-02-01-api, US-02-01-web (US-02-06-web layout)       | delivered                                                          |
| PRJ-AC-006                 | US-02-01-web, US-02-04-web (+ api authority)           | delivered                                                          |
| PRJ-AC-008                 | US-02-01-web                                           | delivered                                                          |
| PRJ-AC-009…011             | US-02-02-api, US-02-02-web, US-02-05-web               | delivered (Goals column `0`, D-02-01 b)                            |
| PRJ-AC-012                 | —                                                      | deferred → EPIC-03 (D-02-01)                                       |
| PRJ-AC-013, 014            | US-02-03-api, US-02-03-web                             | delivered; the Goal-list part is deferred → EPIC-03                |
| PRJ-AC-015                 | US-02-02-web, US-02-03-web                             | delivered                                                          |
| PRJ-AC-016, 017, 020       | US-02-04-api, US-02-04-web                             | delivered                                                          |
| PRJ-AC-018                 | US-02-04-api                                           | delivered                                                          |
| PRJ-AC-019                 | US-02-04-web                                           | delivered, with the D-02-20 override for the list origin           |
| PRJ-AC-021                 | US-02-04-api                                           | the Project-record part is delivered; the rest → EPIC-06 (D-02-03) |
| PRJ-AC-022                 | US-02-05-api, US-02-05-web                             | delivered                                                          |
| PRJ-AC-023, 024            | US-02-05-web                                           | delivered                                                          |
| PRJ-AC-025                 | US-02-05-api                                           | partly delivered; the proof with Goals → EPIC-03 (D-02-02)         |
| PRJ-AC-026                 | —                                                      | deferred → EPIC-03/04/05 (D-02-02)                                 |
| PRJ-AC-027                 | —                                                      | deferred → EPIC-06 (D-02-03)                                       |
| PRJ-AC-028, 034, 041       | US-02-04-api, US-02-05-api                             | partly delivered; cross-epic tests → EPIC-04/05/06/08 (D-02-04)    |
| PRJ-AC-029                 | US-02-03-web, US-02-05-web                             | delivered; Goal statuses → EPIC-03                                 |
| PRJ-AC-030, 031            | US-02-05-api, US-02-05-web                             | delivered                                                          |
| PRJ-AC-032, 033            | US-02-05-api                                           | partly delivered; Goal and Focus parts deferred (D-02-02, D-02-03) |
| PRJ-AC-035                 | US-02-01…05-api                                        | delivered: `SessionGuard` on all 6 routes                          |
| PRJ-AC-036                 | US-02-01…05-api, US-02-03-web, US-00-11-web            | delivered (`403` page, D-02-18)                                    |
| PRJ-AC-037                 | US-02-04-api                                           | partly delivered; the Goal part is deferred (D-02-02)              |
| PRJ-AC-038                 | US-02-01-api, US-02-04-api                             | delivered                                                          |
| PRJ-AC-039                 | US-02-03-api, US-02-03-web                             | delivered: no `DELETE` in `openapi.json`                           |
| PRJ-AC-040                 | US-02-01-web, US-02-04-web, US-02-05-web, US-02-04-api | delivered                                                          |
| Carry-over D-01-09, 35, 37 | US-02-01-web, US-00-06-web, US-00-07-web               | delivered                                                          |

**Carry-over.** D-01-09, D-01-35 and D-01-37 are all mapped. D-01-01, D-01-02 and D-01-36 are not
received here; the backlog lists them. D-02-01 to D-02-04 each name a receiving epic under
`Hands off to`.

**Decisions.** `decisions.md` v20 has no `OPEN` entry, and no item still needs an ADR. The
backlog's Open questions still describe D-02-18 as OPEN; it is DECIDED (a), and `decisions.md`
wins.

## Findings

| #   | Severity | Part            | Where                                                                                                             | Finding                                                                                                                                                                                                                                                                                                                                                                                                                                           | Fix (a story to add, or the human action)                                                                                                                      |
| --- | -------- | --------------- | ----------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| F1  | medium   | Promotion       | `docs/adr/ADR-004-shared-validation-vectors.md`                                                                   | D-02-09 and US-02-01-api review → Promote ask for ADR-004 to record the optional `stored` field of a normalizing vector set (`NormalizedVectorSet`). ADR-004 does not mention it, and EPIC-03 Goal names reuse the shape.                                                                                                                                                                                                                         | Human: amend ADR-004 in a `docs(adr)` commit before merging.                                                                                                   |
| F2  | medium   | Promotion       | `docs/architecture/module-map.md`                                                                                 | The backend module `projects` and the web feature `projects` still show `planned`. US-02-01-api review → For the human asked to set them to `delivered` and to note that `workspaces/contracts` publishes `CallerWorkspace` and `assertWorkspaceResource`. No epic commit touches the map.                                                                                                                                                        | Human: update the module map in a `docs` commit before merging.                                                                                                |
| F3  | medium   | Fit / Promotion | `apps/web/src/app/api/projects/[id]/route.int-spec.ts`; `apps/web/docs/patterns/12-tests.md`; root `AGENTS.md` §6 | Web `test:int` now needs a running NestJS. Each run also registers a user and leaves Projects in the dev `app` database (US-02-04-web F10; this review's run did so too). `12-tests.md` and the AGENTS.md §6 row still say "needs DB + `apps/web/.env`". The review left the decision to the human, who accepted the story without a note.                                                                                                        | Human: decide the test level. Keep it and document it in `12-tests.md` and the AGENTS.md §6 row, or add a web story that isolates it.                          |
| F4  | low      | Promotion       | `apps/web/docs/patterns/09-styles.md:45`                                                                          | The Banner bullet has garbled citations: "…(title only). (US-02-05-web). (US-02-03-web, US-02-04-web) A loading placeholder…".                                                                                                                                                                                                                                                                                                                    | Human: give it one trailing citation.                                                                                                                          |
| F5  | low      | Promotion       | `apps/web/docs/patterns/06-suspense.md`, "Signed-in pages" bullet 3                                               | The US-00-09-web insertion leaves "It lets the layout read the sidebar cookie…" right after the catch-all sentence, so "It" reads as the catch-all page.                                                                                                                                                                                                                                                                                          | Human: split it into two bullets, `instant` allow-list and sidebar cookie.                                                                                     |
| F6  | low      | Promotion       | `apps/web/docs/patterns/06-suspense.md`, last bullet                                                              | Broken wrap: "A page\n column shared…".                                                                                                                                                                                                                                                                                                                                                                                                           | Human: rewrap the paragraph.                                                                                                                                   |
| F7  | low      | Promotion       | `apps/web/docs/patterns/03-url-dialogs.md`; `apps/web/docs/patterns/07-bff-errors.md` (`stale_write` bullet)      | Lean check. The `ConfirmDialog` paragraph lists component internals (focus start, `isBusy`, `keepFocus`); those belong to the component and its spec. The `stale_write` bullet runs to about 7 sentences, over the five-line guideline.                                                                                                                                                                                                           | Human: keep only "a local confirmation uses `ConfirmDialog`" and trim the `stale_write` bullet to the rule.                                                    |
| F8  | low      | Duplication     | `features/projects/utils/{to-create,to-update}-project-outcome.ts`, `{parse-create,parse-update}-project-body.ts` | Two pairs of near-copies from US-02-01-web and US-02-04-web. Each pair differs only in schema, type and two `409` cases. The schemas themselves are shared correctly (`nameField` etc.).                                                                                                                                                                                                                                                          | Follow-up: merge each pair when a story next touches them (e.g. the EPIC-03 Goal forms).                                                                       |
| F9  | low      | Fit             | `features/projects/components/priority-field.tsx:41`; `edit-project.spec.tsx:34`                                  | Web lint has 2 warnings, both from this epic: `aria-invalid` on a native radio (`jsx-a11y/role-supports-aria-props`, an a11y nit under NFR-005) and an unused `_project`.                                                                                                                                                                                                                                                                         | Follow-up: a small web fix, e.g. move `aria-invalid` to the `fieldset`, or fold it into the next story that touches the form.                                  |
| F10 | low      | Commits         | `b838616`, `5e4fe4e`, `9c7498d`, `9092b42`                                                                        | All 17 story commits are present. Of the non-story commits, `b838616 chore(harness)` also changes root `package.json` (the `format` script globs), outside `docs/`, `.claude/` and `scripts/`. `5e4fe4e`, `9c7498d` and `9092b42` change `apps/web/AGENTS.md`, `apps/web/docs/` and root `AGENTS.md`. No commit changes app source. The other non-story commits (`docs(design)` ×5, `50e7c9f chore(harness)`) stay within `docs/` and `.claude/`. | None. Listed for the record.                                                                                                                                   |
| F11 | low      | Delivery        | the `tests.md` of the 11 web stories                                                                              | Manual checks (360 px NFR-006 gate, keyboard and focus, real-browser toasts and system pages) are recorded as `not met` / `not run` in every web story's `tests.md`. By design the human makes them at `HUMAN_ACCEPTANCE`, and no evidence of them is kept in the repo. NFR-006 is an epic-level gate (epic "Shared MVP mobile release gate").                                                                                                    | Human: confirm that the 360 px pass was made on all EPIC-02 pages (List, Create, Details, Edit, Archive dialog, system pages), or make it once before merging. |

Seams checked with no finding:

- **Fit.** Every `lib/api/*project*` path is typed with `satisfies <Op>Data['url']` against the generated client. `openapi.json` has all 6 operations, with the fields the adapters read and the codes the web handles (`project_name_taken`, `project_not_found`, `project_archived`, `stale_write`, `forbidden`, `validation_failed`). Route files exist for list, create, `[id]`, `[id]/edit`, `[id]/not-found`, `(protected)/forbidden`, `(protected)/error` and `[...rest]`. Every link and redirect target in `features/projects` lands on one of them. `projects/layout.tsx` replaced `[id]/layout.tsx`, and the "nearest segment layout" rule follows it. Files touched by several stories (`features/projects/index.ts`, `projects.controller.ts`, `prisma-project-repository.ts`, `banner.tsx`) are coherent, and all suites pass.
- **Security.** `SessionGuard` is on all 6 NestJS routes, and there is no Delete route. All 4 BFF project handlers are wrapped in `withSameOrigin`, rebuild the body from known keys and never log. The `proxy.ts` matcher skips `/api`, so handlers get their session from `getLiveAccessToken`. `forbidden()` has `experimental.authInterrupts: true` in `next.config.ts`. The refused-access `warn` logs only `userId`, `resourceType` and `resourceId` (D-02-16). The epic changes no `apps/web/prisma` file, so the `app`/`bff` split holds.
- **Promotion.** Every other `review.md` → Promote item (32 checked) is in its topic or index row. The ADR-018 "Equality is not ordering" correction is in place.

## For the human

Before you merge:

1. Apply F1 (ADR-004 `stored` field) and F2 (module map: `projects` delivered, `workspaces`
   contract methods). Decide F3 (web `test:int` needs NestJS) and document it. F4–F7 are small
   pattern-file edits that can go into the same `docs` commit. A docs commit after this review
   moves HEAD past `reviewed_commit`, so `/so:approve` will refuse until the review runs again
   (`artifact-schema.md` → Epic review). Either apply them on `dev` after the merge, or re-run
   EPIC_REVIEW.
2. F11: confirm the 360 px / keyboard manual passes across the EPIC-02 pages.
3. The push of `dev` also carries the 11 harness commits that are on local `dev` but not on
   `origin/dev`. This is expected: they stay unpushed until EPIC-02 merges.

Residual risks and follow-ups for the next epics:

- **EPIC-03.**
  - Add the `projects` contract method that Goals use to read the parent's state (D-02-02).
  - Move `NoControlCharacters` from `identity/contracts` into `common/` once Goal names need it
    (US-02-01-api review).
  - Extract the unique-violation detector at its third copy (US-02-01-api F2).
  - Replace the Goals `0` column and the "No goals yet" section with real data (D-02-01).
- **EPIC-04/05.** Archive racing an in-flight Contribution or Progress request (epic §13.7).
- **EPIC-04/05/06/08.** The cross-epic immutability tests (D-02-04).
- **EPIC-06.** Weekly Focus effects and Priority snapshots (D-02-03, epic §13.5).
- **Epic text drift.** D-02-20 overrides PRJ-BR-022, PRJ-AC-019, UF-03 step 4 and epic §4 for an
  edit started from the list. The epic text is unchanged, so the owner may want to reword it.
- **Known limits accepted at story level.**
  - A `403` confirms that an ID exists (ADR-011).
  - Browser Back may show an earlier list after Archive or Restore (US-02-05-web AC-5).
  - The toast's `4rem` offset assumes the current header height (US-00-08-web).
