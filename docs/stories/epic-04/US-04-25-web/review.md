---
artifact_type: review
story: US-04-25-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-11T16:45:22Z
produced_by: story-reviewer
inputs:
  - { path: docs/stories/epic-04/US-04-25-web/story.md, version: 2 }
  - { path: docs/stories/epic-04/US-04-25-web/context.md, version: 2 }
  - { path: docs/stories/epic-04/US-04-25-web/spec.md, version: 3 }
  - { path: docs/stories/epic-04/US-04-25-web/plan.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-25-web/tests.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-25-web/implementation.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-22-web/spec.md, version: 1 }
verdict: PASS
---

# US-04-25-web — Review

## Verdict

PASS — every check passes, every AC has a passing test or the spec's stated reason, the four code
changes match plan #1–#4 exactly, and no test file differs from its `tests.md` hash.

## Checks

| Command                                          | Exit | Result                                                                                      |
| ------------------------------------------------ | ---- | ------------------------------------------------------------------------------------------- |
| `pnpm db:up`                                     | 0    | services up                                                                                 |
| `pnpm --filter @archipelago/api prisma:generate` | 0    | generated                                                                                   |
| `pnpm --filter @archipelago/web prisma:generate` | 0    | generated                                                                                   |
| `pnpm format:check`                              | 0    | All matched files use Prettier code style                                                   |
| `pnpm turbo run lint typecheck test build`       | 0    | 12/12 tasks (11 cached); web 560 files / 9810 tests, api 126 / 2865 passed                  |
| `pnpm --filter @archipelago/web test:int`        | 0    | 18 files / 319 tests passed                                                                 |
| `node scripts/pattern-check.mjs 4d934f2`         | 0    | nothing found; 0 lines (§8, §9, width)                                                      |
| `node scripts/pattern-check.mjs --width` (plan)  | 0    | 0 comment lines to rewrap                                                                   |
| `grep` callers of the three signatures (plan)    | —    | one caller each (hook → util, view → hook, gate → view); no other `/contributions?` builder |

Lint: 3 warnings in `priority-field/index.tsx`, `edit-goal.spec.tsx`, `edit-project.spec.tsx` —
none in a file of the diff.

## AC coverage

Paths under `apps/web/src/features/contributions/`.

| AC   | Test                                                                                                                                                                                                                                                 | Passing |
| ---- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------- |
| AC-1 | `utils/goal-contributions-href.spec.ts` en/uk exact href, key order, round trip; `use-goal-contributions.spec.tsx` populated href en/uk; view spec `(GOAL, PROJECT, TODAY)` + link href; gate spec `p-1`; filters-hook "from Goal Details" AC-1 case | yes     |
| AC-2 | `contribution-range.spec.ts` new "up to" case; existing list/total key and request specs (spec Tests, AC-2 row); equal rows = api AND (D-04-06)                                                                                                      | yes     |
| AC-3 | filters-hook AC-3 case (`clearHref` `/en/contributions`, same state on re-render); refresh/Back by the spec's stated reason (URL is the only source)                                                                                                 | yes     |
| AC-4 | filters-hook `it.each` en/uk `Old Plan (archived)` / `Old Plan (архівний)`; gate spec archived Project still `p-1`                                                                                                                                   | yes     |
| AC-5 | href spec `null` → `?to=T&goalId=G`; hook spec null-Project href; gate spec `null` Goal → `null`; filters-hook `projectId` undefined                                                                                                                 | yes     |
| AC-6 | hook spec: no `projectId` in `/total` and `/latest` requests or any query key                                                                                                                                                                        | yes     |

## Findings

| #   | Severity     | Part        | File:line                                                                  | Finding                                                                                                                                                                                                     | Fix                                                                                                                |
| --- | ------------ | ----------- | -------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------ |
| F1  | non-blocking | Readability | `hooks/use-goal-contributions.ts:18`, `utils/goal-contributions-href.ts:8` | Two adjacent `string \| null` positionals (`projectId`, `today`) can be swapped silently by the type checker; spec F3 / plan accepted it, and the exact-call and distinct-fixture tests catch a swap today. | Owner's choice: keep, or later pass `{ goalId, projectId, today }` as one object. No change needed for this story. |

Other parts, no finding:

- **Test repairs:** all six SHA-256 equal `tests.md`; `implementation.md` lists none.
- **Boundaries/Security:** no BFF, cookie, session or api change. The Project id comes from the
  server Goal read (`requireGoal`), with no new read. Nothing logged.
- **Contract:** the section's reads stay `{ goalId, to }` (D-04-26). The list gets the AND it
  already sends (D-04-06).
- **Patterns:** 04 (one href builder, `contributionListHref`; no derive or rewrite of the URL,
  D-04-42), 08 (util / hook / view / gate roles; `types.ts` unchanged), 10 (no new string),
  12 (co-located specs, real UUID fixtures).
- **Framework:** no Next.js API added. The spec's `use-search-params.md` path exists.
- **Scope:** 4 code files and 6 spec files, all in `features/contributions`. `features/goals` is
  untouched (D-04-29).

## Promote

None. The link form belongs to this feature's code. D-04-42 records it, and pattern 04 already
says a list href is built by its one builder. The module-map row for `contributions` (web) does
not describe link parameters, so it does not change.

## For the human

- No manual check is planned. AC-3 refresh and Back/Forward rest on the stated reason (the filter
  state has no source but the URL). The real-browser keyboard pass of "the filters from Goal
  Details" is US-04-26-ops (D-04-36 item 3).
- To look at: `goal-contributions-href.ts` now delegates to `contributionListHref`, so the link
  matches the href the filter bar pushes, including the `to, projectId, goalId` order.
- Residual: `docs/design/` README "From Goal Details" and mockup state "Only To · from Goal
  Details" still show the D-04-04 link with Project "All". D-04-34 and D-04-42 win; updating the
  design docs is outside story scope (context Drift).
- Residual (spec Open point): the list's total key `{ to, projectId, goalId }` differs from the
  section's `{ goalId, to }`, so arriving at the list reads the total once more. The values are
  equal.
