---
artifact_type: review
story: US-05-03-api
layer: api
version: 1
status: APPROVED
updated_at: 2026-12-12T14:40:00Z
produced_by: story-reviewer
inputs:
  - { path: docs/stories/epic-05/US-05-03-api/story.md, version: 2 }
  - { path: docs/stories/epic-05/US-05-03-api/context.md, version: 1 }
  - { path: docs/stories/epic-05/US-05-03-api/spec.md, version: 2 }
  - { path: docs/stories/epic-05/US-05-03-api/plan.md, version: 1 }
  - { path: docs/stories/epic-05/US-05-03-api/tests.md, version: 1 }
  - { path: docs/stories/epic-05/US-05-03-api/implementation.md, version: 1 }
  - { path: docs/stories/epic-05/US-05-02-api/spec.md, version: 2 }
verdict: PASS
---

# US-05-03-api — Review

## Verdict

PASS. Every check passes, every AC has a passing test, the diff matches the spec's step table and
the plan, and nothing blocks. The findings below are notes only.

## Checks

Base commit `3942420`; repository root.

| Command | Exit | Result |
| --- | --- | --- |
| `pnpm db:up` | 0 | up |
| `pnpm --filter @archipelago/api prisma:generate` | 0 | generated |
| `pnpm --filter @archipelago/web prisma:generate` | 0 | generated |
| `pnpm format:check` | 0 | clean |
| `pnpm turbo run lint typecheck test build` | 0 | 12/12 tasks; api lint 0 warnings; api unit 128 files / 2995 tests; web 560 / 9818. The web lint shows 3 warnings, all in files this story does not touch |
| `pnpm --filter @archipelago/api test:int` (run 1) | 1 | 770/771. The one failure was `smtp-email-sender.int-spec.ts` (Mailpit), a 5000 ms timeout outside the story |
| `vitest run --config ./vitest.config.integration.ts src/infrastructure/email/smtp-email-sender.int-spec.ts` | 0 | 1/1 |
| `pnpm --filter @archipelago/api test:int` (run 2) | 0 | 77 files / 771 tests |
| `pnpm --filter @archipelago/api test:e2e` | 0 | 43 files / 1007 tests, including `openapi.e2e-spec.ts` (no drift) |
| `node scripts/pattern-check.mjs 3942420` | 0 | 0 lines; 10 files checked for comment width |

All 6 test-file SHA-256 values equal `tests.md`, and `implementation.md` lists no test repairs.
The generated client (`openapi.json`, `types.gen.ts`) differs only in the `409` description text,
which is consistent with `openapi:generate`.

## AC coverage

| AC | Test | Passing |
| --- | --- | --- |
| AC-1 Completed → `goal_completed`; Reopen recovery | unit "locked states" + C1 pairs; int lifecycle "Completed", "Reopen" (re-read / old version stale); e2e "409 goal_completed … any version or value", "200 after Reopen …" | yes |
| AC-2 Goal / Project archived, both, Archived+Completed; Project archive leaves Goal | unit "locked states", pairs; int lifecycle "archived Goal", "archived Project", "archiving the Project" (both cases); e2e `goal_archived`, `project_archived` (Goal row unchanged) | yes |
| AC-3 finalized week wins; earlier weeks do not block | unit "finalized week … before the Project lock"; int lifecycle "finalized week" (seeded row kept), "wins over every Goal state", "earlier week finalized"; e2e `week_finalized`, "200 with only earlier weeks finalized" | yes |
| AC-4 one code in C1 order; 400/403/404 first | unit pairs (5) + "Completed at stored value"; int "Completed + other version"; e2e pairs (3), "Completed with stale / stored value", "403 and 404 and 400 before any state error" | yes |
| AC-5 race with Archive Project / Archive Goal / Complete | int archive-race (a) ×3, (b) ×3; unit "after a lost guarded write" (re-read in same `tx`); repository int: guard answers `null` for Archived / Completed / both | yes |
| AC-6 nothing written (Goal, Events, week rows) | int lifecycle "a refusal writes nothing" (8 snapshot cases incl. stale, unchanged); e2e `expectRefused` snapshots + "409 stale_write … leaves no week row"; existing 422 e2e | yes |
| AC-7 Restore (a)–(d) | int lifecycle AC-7 (a)–(d); e2e "200 after Restore Project then Restore Goal" | yes |

## Findings

| # | Severity | Part | File:line | Finding | Fix |
| --- | --- | --- | --- | --- | --- |
| F1 | note | Correctness | `update-goal-progress.archive-race.int-spec.ts:80-117,138-157` | The (a) cases take the update's locks and writes by hand (`lockOfChild`, `setProgress`, `appendProgressEvent`) and do not take the week lock, so they never run `UpdateGoalProgress` itself. This follows the plan and the `complete-goal.archive-race` precedent, and the (b) cases do run the real use case and its re-read. | None needed. |
| F2 | note | Readability | `test/goals-progress.e2e-spec.ts` "403 and 404 and 400 before any state error" | These cases assert only the status. They do not assert the `{ code }` body, which other US-05-02 e2e tests already cover. | Optional: assert `forbidden` / `goal_not_found` / `validation_failed`. |
| F3 | note | Readability | `test/goals-progress.e2e-spec.ts` `act` helper | `.post(\`${path}\`)` wraps `path` in a template literal it does not need. | Optional: `.post(path)`. |

No boundary, security or pattern finding:

- **Boundaries.** `weeks` and `projects` are reached only through `contracts/`.
- **Locks and patterns.** The lock order is week → Project → Goal (ADR-014; pattern 01 §week). The conditional write plus re-read in the same `tx` lets a blocking state win over `stale_write` (pattern 01, D-02-17, D-03-25).
- **Errors.** Domain errors are mapped in `presentation/` with no `fieldErrors` (pattern 07).
- **Authorization.** `assertWorkspaceResource` still runs first (pattern 08).
- **Scope.** No new log call, migration or DTO change.

## Promote

None. The rule that a blocking state wins over stale, with a re-read after a conditional write, is
already in pattern 01. The week-lock order is in pattern 01 and ADR-014. The module map's `goals`
row already covers progress and depends on `weeks`, and no contract or workflow changed.

## For the human

- **Residual risk: race window F4 (spec Open points, option A kept).** Steps 4–6 judge the Goal
  as it was loaded without a lock. A Complete or Archive Goal that commits between that load and
  the guarded write still writes nothing. However, a request carrying an older `version` then
  answers `stale_write`, and a request carrying the stored value answers
  `goal_progress_unchanged`, instead of the state's code. The options are:
  - **A:** keep this as built.
  - **B:** re-read the Goal `FOR UPDATE` after `lockOfChild` and judge steps 4–6 on that row. This
    needs one new port method.

  Neither option is approved yet.
- **Flaky integration tests outside the story.** `test:int` timed out once in
  `smtp-email-sender.int-spec.ts` (here) and once in `outbox-delivery.int-spec.ts` (during
  implementation). Both are Mailpit/outbox tests that are close to the 5000 ms default, and both
  passed when re-run. This is a candidate follow-up: a longer timeout for the Mailpit int specs.
- **Behavior change in the diff.** A stale or unchanged request now takes the week and Project
  locks before it is refused. The rollback means it leaves no week row (AC-6).
- **Follow-up for US-05-03-web.** It maps the 4 new `409` codes to the Restore and Reopen
  guidance.
