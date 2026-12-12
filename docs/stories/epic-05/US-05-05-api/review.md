---
artifact_type: review
story: US-05-05-api
layer: api
version: 1
status: APPROVED
updated_at: 2026-12-12T15:31:00Z
produced_by: story-reviewer
inputs:
  - { path: docs/stories/epic-05/US-05-05-api/story.md, version: 2 }
  - { path: docs/stories/epic-05/US-05-05-api/context.md, version: 1 }
  - { path: docs/stories/epic-05/US-05-05-api/spec.md, version: 2 }
  - { path: docs/stories/epic-05/US-05-05-api/plan.md, version: 1 }
  - { path: docs/stories/epic-05/US-05-05-api/tests.md, version: 1 }
  - { path: docs/stories/epic-05/US-05-05-api/implementation.md, version: 1 }
  - { path: docs/stories/epic-05/US-05-04-api/spec.md, version: 3 }
verdict: PASS
---

# US-05-05-api — Review

## Verdict

PASS — test-only story: every check passes, each AC has a passing e2e test asserting whole-row
equality plus a bystander, and no blocking finding.

## Checks

| Command | Exit | Result |
| --- | --- | --- |
| `pnpm db:up` | 0 | PostgreSQL + Mailpit up |
| `pnpm --filter @archipelago/api prisma:generate` | 0 | generated |
| `pnpm --filter @archipelago/web prisma:generate` | 0 | generated |
| `pnpm format:check` | 0 | clean |
| `pnpm turbo run lint typecheck test build` | 0 | 12/12 tasks; api 131 files / 3053 tests, web 560 / 9818; api lint 0 warnings (3 web warnings in files outside the diff) |
| `pnpm --filter @archipelago/api test:int` | 0 | 79 files, 785 tests passed |
| `pnpm --filter @archipelago/api test:e2e` | 0 | 45 files, 1044 tests passed |
| `vitest run --config ./vitest.config.e2e.ts test/goals-progress-independence.e2e-spec.ts` | 0 | 18 passed (matches `tests.md`) |
| `node scripts/pattern-check.mjs a62a810` | 0 | nothing found |
| SHA-256 of both test files vs `tests.md` | — | equal; no test repairs (`implementation.md` → None) |
| `git diff --stat a62a810 -- apps packages infra .github` + untracked | — | only `apps/api/test/support/goal-fixtures.ts` (+22) and the new e2e file; no `src`, OpenAPI, Prisma or migration change |

## AC coverage

| AC | Test (`apps/api/test/goals-progress-independence.e2e-spec.ts`) | Passing |
| --- | --- | --- |
| AC-1 | `create`, `edit in the open week`, `delete in the open week`, `edit then delete on a Completed Goal at 100%` (Goal row + `goal_transitions` + Event rows equal); `Update Progress leaves every Contribution and appends exactly one Event` (Contribution rows equal; earlier Event rows unchanged in order + one row 50 → 60); bystander in each | yes |
| AC-2 | `complete, then reopen, an Active Goal at 100%`: after each call 2xx, `progress` 100, Event rows equal, bystander equal | yes |
| AC-3 | 8 tests: Goal archive / restore / complete at 100% / reopen / edit, Project archive / restore / edit; Event rows (open + seeded finalized week) equal; 2xx; bystander | yes |
| AC-4 | `finalizing the week leaves the Events and lists them as finalized` (rows equal, `GET` 200, every item `finalized: true`); `patch` / `delete` probe → `404 route_not_found`, rows and bystander equal; OpenAPI paths with `progress-events` non-empty, each keys `['get']` | yes |

## Findings

| # | Severity | Part | File:line | Finding | Fix |
| --- | --- | --- | --- | --- | --- |
| F1 | non-blocking | Readability | `apps/api/test/goals-progress-independence.e2e-spec.ts:322-415` | The 8 AC-3 `it`s (and the AC-1 create/edit/delete trio) repeat seed → `bystander()` → `expectUnchanged`, differing only in seed options and call. Judged not blocking: it follows the per-operation `it` layout of the accepted template `contributions-lifecycle.e2e-spec.ts` (US-04-17-api), which the plan names as the model, and each test stays three readable lines. | Optional, for the human: fold into `it.each` of `{ name, seed, call }` — one test per operation stays. |
| F2 | non-blocking | Readability | `apps/api/test/goals-progress-independence.e2e-spec.ts:101-129` | Naming in `seedWorkspace`: the open Contribution is `openContributionId`, the finalized one `contributionId`; both are returned as `openId` / `finalizedId`. | Optional: `finalizedContributionId`, or name the locals `openId` / `finalizedId`. |

Checked, no finding:

- Boundaries/security: test-only; `progressEventFullRowsOf` is a Workspace-scoped read in
  `test/support/`; cleanup only via `cleanIdentity()` → `deleteProgressEventsOf`, no `TRUNCATE`, no
  trigger bypass (pattern 03, D-05-09, D-05-11). No secrets, no logging.
- Pattern 07: the probes assert `body.code === 'route_not_found'` (ADR-008), not only `404`.
- Cross-file duplication of `SeedOptions` / `seedWorkspace` / `expectUnchanged` with the template
  is accepted in plan → Impact; not a finding.
- `ProgressEventFullRow` lists all seven columns explicitly, as `contributionFullRowsOf` does;
  `progressEventsOf` untouched.
- AC-1 Event order: the new Event of AC-1 lands at the clock (2026-03-18), after both seeded
  Events, so the `occurred_at, id` prefix comparison is sound.

## Promote

None. The story settles no convention another module must follow; whole-row snapshots, the
bystander check and the cleanup rule are already in pattern 03 and the US-04-17-api template.
No module-map change (no module, contract or workflow changed).

## For the human

- No manual check in `tests.md`; nothing to make before accepting.
- Look at: `goals-progress-independence.e2e-spec.ts` AC-4 — the OpenAPI check pins `progress-events`
  paths to `get` only, so a future Event-editing route fails it on purpose (PRG-AC-16).
- F1, F2: style choices; keep as is (matches the template) or ask for the fold/rename.
- Residual: PRG-AC-33 via the real Finalize action and its race → EPIC-08 (D-05-03); Weekly Focus
  plans unchanged after Update Progress (PRG-AC-34 rest) → EPIC-06 (D-05-04).
