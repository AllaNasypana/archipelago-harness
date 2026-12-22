---
artifact_type: review
story: US-06-20-api
layer: api
version: 2
status: APPROVED
updated_at: 2026-12-17T16:52:28Z
produced_by: story-reviewer
inputs:
  - { path: docs/stories/epic-06/US-06-20-api/story.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-20-api/context.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-20-api/spec.md, version: 4 }
  - { path: docs/stories/epic-06/US-06-20-api/plan.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-20-api/tests.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-20-api/implementation.md, version: 3 }
  - { path: docs/stories/epic-06/US-06-10-api/spec.md, version: 2 }
verdict: PASS
---

# US-06-20-api — Review

## Verdict

PASS — rerun on `implementation.md` v3: every check passes, each AC has a passing test, and F2–F4 are resolved.

## Previous findings

| # | Status | Evidence |
| -- | -- | -- |
| F2 | resolved | `needs-review.ts` `needsReviewOf`: both `if` blocks braced |
| F3 | resolved | `weekly-plan-assembler.ts` `assemble`: one `goalIds` const for `summariesOf` and the private helper |
| F4 | resolved | `weekly-plan.response.dto.ts`: `import type { NeedsReviewReason }` |

## Checks

Base `2e2d008`, local Docker PostgreSQL + Mailpit, run from the repo root in order, after `implementation.md` v3.

| Command | Exit | Result |
| -- | -- | -- |
| `pnpm db:up` | 0 | postgres, mailpit healthy |
| `pnpm --filter @archipelago/api prisma:generate` | 0 | client 7.10.1 generated |
| `pnpm --filter @archipelago/web prisma:generate` | 0 | client generated |
| `pnpm format:check` | 0 | all files formatted |
| `pnpm turbo run lint typecheck test build` | 0 | 12/12 tasks; api 159 files, 3642 tests; web 665 files, 12306 tests; api lint 0 warnings, 0 errors (web's 3 warnings are in files outside the diff) |
| `pnpm --filter @archipelago/api test:int` | 0 | 97 files, 1002 tests passed |
| `pnpm --filter @archipelago/api test:e2e` | 0 | 55 files, 1320 tests passed |
| `node scripts/pattern-check.mjs 2e2d008` | 0 | nothing found (40 files checked for comment width) |

Plan → Checks: `openapi:generate` output is in the diff (`packages/api-client/openapi.json`, `types.gen.ts`: only the two fields, the enum and the new `needsReview` text); web typecheck is covered by the turbo run.

## AC coverage

| AC | Test | Passing |
| -- | -- | -- |
| AC-1 | `needs-review.spec.ts` (inactive states, order, reason lists, totals 1/90/99/100); `get-weekly-plan.spec.ts`, `.int-spec.ts` (three causes, both reasons); `focus-plan-read.e2e-spec.ts` (API archive → `['inactive_goals']` + cause) | yes |
| AC-2 | `needs-review.spec.ts` (before/in/after, `start` in, `end` out, DST, no transition, reopened then archived, latest of two, exempt after archive); `get-weekly-plan.int-spec.ts` (in-week exempt also after archive, before-week cause); `prisma-goal-repository.references.int-spec.ts` (latest, `reopened` ignored) | yes |
| AC-3 | `needs-review.spec.ts` (`appliesToWeek: false`); `list-weekly-plan-versions.spec.ts` / `.int-spec.ts`; `focus-plan-versions.e2e-spec.ts` (only `current` item marked, past week total only) | yes |
| AC-4 | `needs-review.spec.ts` (restored Active clears, restored still Completed stays); `get-weekly-plan.int-spec.ts` (removal by save, restores, reopen; rows unchanged); `focus-plan-independence.e2e-spec.ts` (stored rows unchanged); no migration in the diff | yes |
| AC-5 | `goal-references.spec.ts` (caller Workspace, `[]` no read); repository int (foreign Workspace dropped); confirm/save/carry-forward int and e2e bodies; `openapi.e2e-spec.ts` (required, enum); other user `plan: null` (e2e) | yes |

Test hashes (re-checked on v3): all 33 files match `tests.md` v2. The one repair (`focus-plan-versions.e2e-spec.ts`, `GoalRow` type for the casts) is listed in `implementation.md` and is typing only. The `weekly-plan.spec.ts` `needsReview` column removal is spec R1; each total keeps its expectation in `needs-review.spec.ts` (50+49 → total 99 case).

## Findings

| # | Severity | Part | File:line | Finding | Fix |
| -- | -- | -- | -- | -- | -- |
| F1 | non-blocking | Readability | `focus/application/weekly-plan-assembler.ts` private `inactiveGoalIdsOf` | The private method has the same name as the imported domain function it calls, so `inactiveGoalIdsOf(...)` and `this.inactiveGoalIdsOf(...)` sit side by side | Owner's choice: rename the method (e.g. `causesOf`) or keep |

Boundaries: rule in `focus/domain` with no framework import; `goals` reached only through `GoalReferences` (contracts), `weeks` through `WeekCalendar` (`positionOf`, `dayBounds`, ADR-014/-017; no timezone arithmetic in `focus`); the new statement reads `app.goal_transitions` filtered by `workspace_id` (ADR-011), no lock, nothing written. Security: guards unchanged (pattern 08), no logging added, no secret. Contract: OpenAPI and client regenerated, not hand-edited; no shared vectors (no validation rule). Pattern 03: unit DB-free, repository in int, HTTP in e2e. Pattern 07: no new status or code.

## Promote

Patterns: none (how one feature works stays in its code).

Module map, `docs/architecture/module-map.md`, at HUMAN_ACCEPTANCE (spec Open points):

- **M1** `focus` row (Modules table): replace "Needs Review derived, not stored" with "Needs Review derived, not stored (`domain/needs-review.ts`: `needsReviewOf` — total below 100, then inactive Goals of the Current version of a current or future week from `inactiveGoalIdsOf`; `needsReviewReasons`, per-Goal `causesNeedsReview`, US-06-20-api)", and in the plan read replace "zone from `WeekCalendar.weekOf`" with "zone and kind from `WeekCalendar.positionOf`; latest completion through `GoalReferences.latestCompletionsOf`, week bounds from `dayBounds`".
- **M2** `goals` row (Modules table), full row:

```text
| `goals` | Goals, their lifecycle history, progress value and Progress Events; `GoalReferences.latestCompletionsOf` (latest `completed` transition per Goal, Workspace-scoped, no lock, US-06-20-api) | delivered | EPIC-03, 05, 06 | ADR-012, ADR-014, ADR-015 |
```

## For the human

- F1 is the owner's naming call (private `inactiveGoalIdsOf` shadows the domain function's name).
- Deferred manual checks: none (`tests.md` has no such section).
- Meaning of `needsReview` changes (either reason). Until US-06-20-web lands, the delivered web shows "Not allocated 0%" for a 100% plan with an inactive Goal (spec F5); EPIC_REVIEW should check US-06-20-web is DONE before the merge into `dev`.
- Confirm and save now read the timezone history once more (assembler `positionOf`, spec F3); accepted in the spec.
- A Completed Goal with no `completed` transition (pre-transition data, C1) is a cause; no backfill.
- Look at `weekly-plan-assembler.ts` (the only non-trivial production change) and `prisma-goal-repository.ts` `latestCompletionsOf`.
