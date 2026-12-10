---
artifact_type: review
story: US-04-18-web
layer: web
version: 2
status: APPROVED
updated_at: 2026-12-10T21:57:15Z
produced_by: story-reviewer
inputs:
  - { path: docs/stories/epic-04/US-04-18-web/story.md, version: 2 }
  - { path: docs/stories/epic-04/US-04-18-web/context.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-18-web/spec.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-18-web/plan.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-18-web/tests.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-18-web/implementation.md, version: 2 }
  - { path: docs/stories/epic-04/US-04-06-api/spec.md, version: 1 }
verdict: PASS
---

# US-04-18-web — Review

## Verdict

PASS. Every check passes, every AC has a passing test, and the previous round's only blocking
finding (F1) is resolved. What remains is two non-blocking notes.

## Previous findings

| #   | Status   | Evidence                                                                                                                |
| --- | -------- | ----------------------------------------------------------------------------------------------------------------------- |
| F1  | resolved | `route.ts` and `contribution-day-total-query.ts` JSDoc rewrapped; no line over 100 columns in either file (`awk` check) |

## Checks

| Command                                          | Exit | Result                                                                |
| ------------------------------------------------ | ---- | --------------------------------------------------------------------- |
| `pnpm db:up`                                     | 0    | postgres, mailpit up                                                  |
| `pnpm --filter @archipelago/api prisma:generate` | 0    | generated                                                             |
| `pnpm --filter @archipelago/web prisma:generate` | 0    | generated                                                             |
| `pnpm format:check`                              | 0    | all matched files use Prettier style                                  |
| `pnpm turbo run lint typecheck test build`       | 0    | 12/12 tasks; api 2865, web 9636 (548 files) passed; build ok          |
| `pnpm --filter @archipelago/web test:int`        | 0    | 18 files / 319 tests passed                                           |
| `node scripts/pattern-check.mjs cd3b3c5`         | 0    | nothing found, 10 files                                               |
| plan → Checks: `grep -rln excludeId` (non-spec)  | —    | only the total read path and the test harness; not in URL filter code |

- Lint: 3 warnings, none in the diff (`priority-field.tsx`, `edit-goal.spec.tsx`,
  `edit-project.spec.tsx`).
- Test repairs: all 10 test and harness files match the `tests.md` SHA-256 values.
  `implementation.md` lists no repairs.

## AC coverage

Paths are under `apps/web/src/features/contributions/` unless noted.

| AC   | Test                                                                                                                                                                                        | Passing |
| ---- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------- |
| AC-1 | `components/edit-contribution-dialog.spec.tsx` "Edit dialog daily total warning": en + uk sentence in `status` on opening; `hooks/use-edit-contribution-form.spec.tsx` "at once on opening" | yes     |
| AC-2 | dialog spec: Save enabled and saves; removed ≤ 24 h and back; stored Duration never added; moved Date read with `excludeId`; `hooks/use-day-total-warning.spec.tsx`                         | yes     |
| AC-3 | dialog spec `it.each` failures + loading → none, no redirect, saves; `utils/contribution-day-total-query.spec.ts` (`401` → `failed`)                                                        | yes     |
| AC-4 | `components/edit-contribution-states.spec.tsx`: locked → none; `stale_write` follows the reloaded Duration and Date, keeps `excludeId`                                                      | yes     |
| AC-5 | dialog spec: the warning precedes the save-failed banner                                                                                                                                    | yes     |
| AC-6 | `app/api/contributions/total/route.spec.ts`, `lib/api/get-contribution-total.spec.ts`, `requests/get-contribution-total.spec.ts`, `schemas/contribution-filters-schema.spec.ts`             | yes     |

## Findings

| #   | Severity     | Part        | File:line                                 | Finding                                                                                                                          | Fix                                                  |
| --- | ------------ | ----------- | ----------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------- |
| F2  | non-blocking | Patterns §8 | `requests/get-contribution-total.ts:17`   | Inline parameter type `ContributionFilters & { excludeId?: string }`. The plan (#7) prescribed it, and it is not a declared type | Optional: a named type in `types.ts`. Owner's choice |
| F3  | non-blocking | Correctness | `hooks/use-edit-contribution-form.ts:100` | The read runs while the dialog is locked and is only hidden (plan → Decisions). That costs one extra GET                         | None                                                 |

Checked, no finding:

- **Boundaries.** The route reaches the feature through `server.ts`. The adapter stays in `lib/api`.
  `contributionFiltersSchema` and `ContributionFilters` are unchanged, so the list URL has four keys
  (pattern 04).
- **Security.** The route is still a `GET` with no cookie, no session end and `no-store`
  (pattern 11). `excludeId` is UUID-checked and lower-cased (ADR-005), and nothing new is logged.
- **Contract.** The change matches `GetContributionTotalData.query.excludeId` and US-04-06-api
  AC-2. `fields` = `FILTER_KEYS`, so a `400` on `excludeId` is `unexpected` (C2, pattern 07).
- **Cache.** The Edit key `[...DAY_TOTAL, date, id]` is not shared with Add. It stays under
  `['contributions']`, which the save's invalidation covers.
- **Patterns.** §01: no `useMemo`, and the hook is called unconditionally. §07: the read never
  redirects. §08–§12 hold. The single-line JSDoc over 100 columns in `constants.ts` and
  `use-day-total-warning.ts` matches the 111 such one-liners already in `apps/web/src`. It is not a
  finding.
- **Framework.** The cited `03-file-conventions/route.md` exists, and no new Next.js API is used.
- **Scope.** The diff touches only `apps/web/src`, and only the files in the plan and `tests.md`.

## Promote

- **P1** — `apps/web/docs/patterns/07-bff-errors.md`, bullet "A BFF `GET` read …":
  - Replace "(the day's total of Add Contribution)" with "(the day's total of Add and Edit
    Contribution; Edit's read leaves the edited entry out with `excludeId` under its own key)".
  - Append ", US-04-18-web" inside "(D-04-28, US-04-10-web)".
  - The index stays as it is.
- **P2** — `docs/architecture/module-map.md`, web `contributions` row (status `delivered`). Make
  three in-place substitutions:
  1. Replace "day-total warning in the Add dialog" with "day-total warning in the Add and Edit
     dialogs".
  2. Replace "key ['contributions','day-total',<date>]" with "key
     ['contributions','day-total',<date>] in Add, ['contributions','day-total',<date>,<id>] with
     `excludeId` = the edited entry in Edit".
  3. Replace "prefilled from the row, no day-total warning;" with "prefilled from the row, the
     day-total warning of Add without the entry itself (hidden while locked, recomputed after a
     `stale_write` reload);".

## For the human

- **Before accepting.** Nothing to check by hand. The plan has no manual checks, and the
  NFR-005/006 markup is unchanged.
- **What to look at in the diff.**
  - `use-edit-contribution-form.ts:100,196`: the hook call and the `null` returned while locked.
  - `contribution-day-total-query.ts`: how the key differs between Add and Edit.
  - `lib/api/get-contribution-total.ts`: `FILTER_KEYS` (the error fields) and `QUERY_KEYS` (what
    is sent).
- **Decide.** F2: whether to name the inline type.
- **Residual risk.** None. Opening Edit now makes one BFF GET per Date, as Add does.
- **Follow-ups.** None.
