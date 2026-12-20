---
artifact_type: review
story: US-06-10-web
layer: web
version: 2
status: APPROVED
updated_at: 2026-12-20T10:14:04Z
produced_by: story-reviewer
inputs:
  - { path: docs/stories/epic-06/US-06-10-web/story.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-10-web/context.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-10-web/spec.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-10-web/plan.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-10-web/tests.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-10-web/implementation.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-10-api/spec.md, version: 2 }
verdict: PASS
---

# US-06-10-web — Review

## Verdict

PASS — rerun on `implementation.md` v2 (time formatted on the server, HUMAN_ACCEPTANCE comment): every check passes, each AC (AC-1 to AC-6) has a passing test, and there are no blocking findings.

## Rerun

`implementation.md` v2 → Feedback addressed: `formatDateTime` moved from the client `version-history.tsx` to the server `history-body.tsx`; `VersionHistoryRow` gains `confirmed: string`; `VersionHistory` props `{ rows }`. Read: `history-body.tsx`, `version-history.tsx` (no formatter of instants left; `<time dateTime>` keeps the ISO instant in the cell, the below-`sm` line and the snapshot), `types.ts`, the `version-history.spec.tsx` harness. Matches ADR-020 "Server and client" (verified at ADR-020 line 66) and ADR-006 (zone from the response). Previous findings F1, F2 were non-blocking; F1 still holds, F2 unchanged.

## Checks

Base `76cdcb6`; diff: 14 files changed, 13 files added, all under `apps/web/src`.

| Command | Exit | Result |
| --- | --- | --- |
| `pnpm db:up` | 0 | postgres and mailpit healthy |
| `pnpm --filter @archipelago/api prisma:generate` | 0 | client generated |
| `pnpm --filter @archipelago/web prisma:generate` | 0 | client generated |
| `pnpm format:check` | 0 | all files formatted |
| `pnpm turbo run lint typecheck test build` | 0 | 12/12 tasks successful (11 from cache, replaying the implementor's run on the same sources); build ok; lint: 3 warnings, none in the diff |
| web lint warnings | — | 3 warnings, all in files the story did not touch (`priority-field`, `edit-goal.spec`, `edit-project.spec`); none in the diff |
| `pnpm --filter @archipelago/web test:int` | 0 | 22 files, 379 tests passed |
| `node scripts/pattern-check.mjs 76cdcb6` | 1 | 2 lines, §9: `version-history.tsx:67` (`px-4 py-3 text-left font-normal`), `:85` (`hidden px-4 py-3 sm:table-cell`). Covered by the exception in 09-styles → data table: "Column widths, paddings and hide classes stay in the table's JSX" (US-03-04-web); every other data table does the same. Not a finding |
| Test hashes vs `tests.md` | — | 9 of 11 match; `index.spec.tsx` and `version-history.spec.tsx` differ, see Test repairs. No `.skip`/`.only`/`.todo`/`it.fails` in the 11 files |
| Next.js docs cited by the plan | — | both paths exist under `apps/web/node_modules/next/dist/docs/01-app/` (`ls`) |

## AC coverage

| AC | Test | Passing |
| --- | --- | --- |
| AC-1 list, labels, time in the zone, count, Needs Review | `version-history.spec.tsx` (order, Original/Current, `formatDateTime` in the cell and the below-`sm` line, figures line, badge at 100%), `index.spec.tsx` (read on History only, table named by h2, count en 1/2, uk 1/2/5), `needs-review-badge.spec.tsx`, `week-tab-heading.spec.tsx`, `messages.spec.ts`, `list-weekly-plan-versions.spec.ts` | yes |
| AC-2 View opens the snapshot, focus, live names, stored allocations | `version-history.spec.tsx`, `plan-table.spec.tsx` (`labelledBy`, `isSnapshot` Not allocated on `unallocated > 0`), `index.spec.tsx` (server-rendered snapshot), `use-version-snapshot.spec.tsx` | yes |
| AC-3 Hide, switch, not in the URL | `version-history.spec.tsx` (`hidden` region before View and after Hide, focus kept, switch), `use-version-snapshot.spec.tsx`, `index.spec.tsx` (`key` closes on week change) | yes |
| AC-4 no plan, current/future/beyond, Go to Plan | `index.spec.tsx`, `history-empty.spec.tsx` | yes |
| AC-5 no plan, past/finalized, no link | `index.spec.tsx`, `history-empty.spec.tsx` | yes |
| AC-6 Load error, session redirect | `require-plan-history.spec.ts`, `list-weekly-plan-versions.spec.ts`, `index.spec.tsx` | yes |

## Test repairs

All three are recorded in `implementation.md` → Test repairs and are technical:

- line 480: a mock is set to `planHistory({ items: [] })` before an older "reads no plan on the %s tab" case. Only the mock's data changes; every expectation stays the same. Read in full (lines 474-487): the case asserts that the plan is neither read nor shown on a tab other than Plan (`readPlan` once, no button, no table, no `Current v`/`Needs Review`). None of its assertions concern History's own content, and with a version the table would appear legitimately, so the repair is technical.
- line 953: the "no count" regex is anchored (`/^\d+ (versions?|версі[яїй])$/`). The old pattern also matched the uk heading "Історія версій". The test still asserts that no count is shown.
- `version-history.spec.tsx` (SHA-256 `19351a3e…ed46`, matches the report): only `rowsOf`/`show` change — they build `confirmed` with `formatDateTime(locale, confirmedAt, zone)` instead of passing a `timeZone` prop, because the human moved that input to the server. Every `it` and `expect` reads as listed in `tests.md`. The zone proof that now matters sits at the gate, unmocked: `index.spec.tsx:863` "passes the zone of the read to the times" (Pacific/Kiritimati → "Nov 27, 2026"), passing.

## Findings

| # | Severity | Part | File:line | Finding | Fix |
| --- | --- | --- | --- | --- | --- |
| F1 | non-blocking | Correctness | `week-tab-gate/history-body.tsx` | Deviation: the History branch is a new server part, which plan row 14 allowed; `implementation.md` records it. The `key={view.weekStart}` sits on `VersionHistory` inside it, so a change of week still closes the snapshot (tested) | none |
| F2 | non-blocking | Readability | `lib/api/list-weekly-plan-versions.ts:44-58` | `toItem` narrows with `as number` / `as PlanGoal[]` after runtime checks. This is correct, though a typed guard would read better | optional: leave as is, or narrow through a local `isInteger(value): value is number` guard in a later story that touches `lib/api` |
| F3 | non-blocking | Correctness | `spec.md` → Components (`version-history.tsx` props, `VersionHistoryRow`, gate row) | The spec still says `{ timeZone; rows }` and no `confirmed`; the code follows the human's comment (recorded deviation in `implementation.md`). `version-history.spec.tsx` "moves the time with the zone" now proves only the harness; the gate test carries the zone | none in this story; the spec is working material, the code and the module-map row hold the rule |

Boundaries and security: the adapter is `server-only`. It uses the bearer token from `getLiveAccessToken` with `no-store` and a timeout, never logs, and never throws. There is no route handler, no cookie or session write and no client cache (ADR-019 server gate). `401` goes through `redirectIfSessionEnded`. The browser receives only rendered markup and the snapshot items. The contract matches `US-06-10-api` → `WeeklyPlanVersionsResponseDto` / item DTO; the path is checked with `satisfies ListWeeklyPlanVersionsData['url']`, and `needsReviewReasons` / `causesNeedsReview` are dropped as spec → Out of scope says. Patterns: 01 (no manual memo), 06 (the read stays in the gate under the existing Suspense), 07 (`apiFailure`/`unexpectedFailure`), 08 (types and constants in their files, one hook call, `NeedsReviewBadge` flat because both of its importers are in `week-tab-gate/`), 09 (`split-row`, `data-table*`, one home for the badge), 09a (View/Hide is a `<button type="button">` with the `link` utility, `aria-expanded`/`aria-controls`; the table is named by `aria-labelledby`), 10 (en + uk, plurals through `formatPlural`, instants through `formatDateTime` with the response zone, formatted in the Server Component `history-body.tsx` and passed as text, ADR-020), 12 (specs beside their files, fixtures in `test/fixtures`). Framework: the only Next.js use is the `'use client'` interleaving the plan cites, and `05-server-and-client-components.md` and `03-api-reference/01-directives/use-client.md` both exist. Scope: web only. The plan's checks were `prettier --check`, `pattern-check --gate` and the turbo run, all covered above.

## Promote

- Module map, `docs/architecture/module-map.md`, web row `focus` (status `delivered`, EPIC-06): insert before "; later Weekly Focus parts":
  "; the History tab reads `GET /focus/plans/{week}/versions` in the gate (`requirePlanHistory`, `lib/api/list-weekly-plan-versions.ts`, `server-only`; only on History, Load error on failure, session codes redirect): every version newest first, not paged, with Version N, the Original / Current badges, the confirmation time formatted on the server in the week's zone, Goals, Total and the api's `needsReview`, and "N versions" beside the `h2`; View/Hide (`useVersionSnapshot`, one open at a time, page state only, focus on the snapshot `h3`) shows the server-rendered read-only `PlanTable` (`isSnapshot`: Not allocated on `unallocated > 0`); without versions a no-plan block (Go to Plan on a current, future or beyond week; none on a past or finalized week) (US-06-10-web, D-06-20, D-06-11)"
- Patterns: none. The disclosure (an always-rendered `hidden` region and focus to its heading) is used once; promote it if a second feature needs it.

## For the human

- Deferred to the epic's verification pass: 3 checks, `tests.md` → Deferred manual checks (keyboard path and focus moves, the focus on the Plan tab after Go to Plan, 320 / 360 px).
- Residual: on a current week, the Current item can carry Needs Review at 100% total (US-06-20-api) and History shows no reason for it. This is intended until US-06-20-web (clarification C1); look at it when that story lands.
- ADR-020 "Server and client" (the basis of this round) is not quoted in `context.md`; it is permissive and was the human's explicit instruction, so no context gap.
- Follow-up: US-06-11-web may extract the no-plan block for Comparison (C3). `HistoryEmpty` takes `planHref` and can be reused there.
