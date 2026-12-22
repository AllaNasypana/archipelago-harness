---
artifact_type: test_report
story: US-06-03-web
layer: web
version: 2
status: APPROVED
updated_at: 2026-12-16T15:35:11Z
produced_by: test-writer
inputs:
  - { path: docs/stories/epic-06/US-06-03-web/story.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-03-web/spec.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-03-web/plan.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-03-api/spec.md, version: 2 }
feedback:
  - { at: 2026-12-16T15:34:23Z, from: IMPLEMENTATION, key: test_gap }
---

# US-06-03-web — Tests

Paths under `apps/web/src/`; `WTG` = `features/focus/components/week-tab-gate`. Network boundary
only is mocked (`fetch`, `getLiveAccessToken`, `requireWeekView`, `requireWeeklyPlan`,
`redirectIfSessionEnded`). Table and view specs render a stand-in `h2#week-tab-title` so the table
is named "Weekly Plan" / "Тижневий план".

## Feedback addressed

| Finding (IMPLEMENTATION `test_gap`) | Change |
| --- | --- |
| `get-weekly-plan.spec.ts` → `does not return a plan for an api %s` expected the api status for `403`, `429`, `400` without a code; spec → BFF and data maps all but the two `401` codes to `unexpectedFailure` | Renamed `returns unexpected for an api %s (AC-6)`; `500`, `403`, `429`, `400` without a code now expect `toEqual(unexpected)` (status 500, code `unexpected`). The `400 validation_failed` on `week` case moved to its own test `maps a 400 validation_failed on week to the field error (AC-6)`, expecting the field error passed through (spec: `fields: ['week']`; template `get-week-planning-state.spec.ts`). No other test changed. |

## Tests

| AC         | Test file                                       | Test name (gist)                                                                                     | Level     |
| ---------- | ----------------------------------------------- | ---------------------------------------------------------------------------------------------------- | --------- |
| 1, 4, 6    | `lib/api/get-weekly-plan.spec.ts`               | URL/Bearer/no-store/5000 ms, encoded week, mapped fields only, `plan: null`, order, 19 shape misses  | unit      |
| 6          | `lib/api/get-weekly-plan.spec.ts`               | token failures, `401` codes; `5xx`/`403`/`429`/`400` without a code → `unexpected`; `400 validation_failed` on `week` → field error; non-JSON, network, timeout, no logs | unit      |
| 4, 6       | `features/focus/utils/require-weekly-plan.spec.ts` | read returned; `plan: null` kept; `session_*` redirect; `5xx`/`400`/`429` → `null`                | unit      |
| 3          | `features/focus/utils/plan-goal-state.spec.ts`  | each flag, precedence of all three, archived + completed, none → `null`                              | unit      |
| 1, 5       | `WTG/week-tab-heading.spec.tsx`                 | h2 named by title only (C2), badges beside it, action after, none without slots; en, uk              | component |
| 1, 2       | `WTG/plan-version-badges.spec.tsx`              | v1 Original, v2/v3 Current, Needs Review + hidden icon only when true; en, uk                        | component |
| 5          | `WTG/edit-plan-button.spec.tsx`                 | enabled `type="button"` outline, en, uk; click does nothing (C1)                                     | component |
| 3          | `WTG/goal-state-badge.spec.tsx`                 | three states, en, uk                                                                                 | component |
| 1, 2, 3    | `WTG/plan-table.spec.tsx`                       | table name, two columns no Expected, link `href`, given order, Project, percent, Total, Not allocated only when `needsReview`, one badge for several flags, figures unchanged | component |
| 1, 3       | `WTG/weekly-plan-view.spec.tsx`                 | `Europe/Kyiv` + `2026-11-27T22:30:00Z` → `<time>` en/uk, `dateTime`; Confirmed; `originalKept` only v>1; one warning line only with a badge | component |
| 4          | `WTG/weekly-plan-empty.spec.tsx`                | `canPlan`: Empty + enabled Create (`default`); else No confirmed plan, no action; en, uk             | component |
| 1-6        | `WTG/index.spec.tsx` (`update`: mock setup only) | badge beside the single h2, table, Edit Plan on plannable current/future, none on past/finalized, Needs Review/Not allocated, v2, state badge + hint, Empty/No confirmed plan branches, Load error, redirect propagates, plan read with `view.weekStart`, none on beyond/Comparison/History | component |
| 1-5        | `features/i18n/utils/messages.spec.ts` (no edit) | parity of `focus.plan`: passes today; goes red-to-green only through the texts the new specs read    | unit      |

`index.spec.tsx` existing cases are unchanged and still pass (13): `requireWeeklyPlan` defaults to
`{ timeZone: 'UTC', plan: null }`. Absence checks ("reads no plan on beyond / Comparison / History
/ failed view", "no Needs Review when false") first assert a positive read or badge, so they fail
now.

## Stubs

Throw `not implemented`; IMPLEMENTATION fills them (types are final):

- `lib/api/get-weekly-plan.ts` (`getWeeklyPlan`, `WeeklyPlanRead`, `PlanVersion`, `PlanGoal`)
- `features/focus/utils/require-weekly-plan.ts`, `features/focus/utils/plan-goal-state.ts`
- `WTG/week-tab-heading.tsx`, `plan-version-badges.tsx`, `edit-plan-button.tsx`,
  `goal-state-badge.tsx`, `plan-table.tsx`, `weekly-plan-view.tsx`, `weekly-plan-empty.tsx`
- Fixture `test/fixtures/weekly-plan.ts` (final: `planGoal`, `planVersion`, `weeklyPlan`).

No `en.json`/`uk.json` key is added: the component specs read the texts of spec → Strings.

## Red run

`pnpm --filter @archipelago/web exec vitest run src/features/i18n src/lib/api src/features/focus`
→ exit 1; 134 failed, 1741 passed (the passing ones are existing tests, among them the 13 old
`index.spec.tsx` cases). All 134 are new tests, none passes on entry.

- `get-weekly-plan.spec.ts` (41), `require-weekly-plan.spec.ts` (7), `plan-goal-state.spec.ts` (7),
  every `WTG` part spec (edit-plan-button 3, goal-state-badge 6, plan-table 21,
  plan-version-badges 8, week-tab-heading 4, weekly-plan-empty 4, weekly-plan-view 9): the stub
  call throws `not implemented`.
- `index.spec.tsx` (24 new): at the `expect` of the AC: text or role not found (`Original · Current
  v1`, `Needs Review`, `No weekly plan yet`, `No confirmed plan`, `load-error`, Edit Plan, Create,
  table "Weekly Plan"); `requireWeeklyPlan` called 0 times instead of once with
  `('en', '2026-11-23')`; the plan-read redirect resolves instead of rejecting.
- `pnpm --filter @archipelago/web typecheck`: passes with the stubs. `lint`: no warning on the
  new files. `node scripts/pattern-check.mjs --gate`: 0 lines to fix.

## Green on entry

Re-entry run: `pnpm --filter @archipelago/web exec vitest run src/features/i18n src/lib/api src/features/focus`
→ exit 0, 1875 passed. `get-weekly-plan.spec.ts`: 41 passed.

- `returns unexpected for an api %s (AC-6)` (4 cases) and `maps a 400 validation_failed on week to
  the field error (AC-6)`: green, because IMPLEMENTATION already maps non-`200` through `apiFailure`
  as spec → BFF and data states; only the expectation was wrong.

`eslint` on the changed file: clean. `node scripts/pattern-check.mjs --gate`: 0 lines to fix.

## Deferred manual checks

| AC   | Steps                                                                                                                                                                         | Expected                                                                                  | Evidence to capture                   |
| ---- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------- | ------------------------------------- |
| 1, 3 | Open `/en/weekly-focus` in a browser at 320 px and 360 px on a week whose plan has a very long Goal name, a long Project name and a Goal with a state badge; scroll the page | No horizontal page scroll; names wrap; badges wrap; Planned column readable (NFR-006)     | Screenshots at 320 and 360 px         |
| 1, 5 | Keyboard only on a week with a plan: Tab from the week tabs; then on a plannable week without a plan                                                                           | Edit Plan first, then each Goal link in plan order, visible focus ring; Empty: Create Weekly Plan | A note per state (plan, empty)        |

## Test file hashes

| Test file                                                     | SHA-256                                                          |
| ------------------------------------------------------------- | ---------------------------------------------------------------- |
| `lib/api/get-weekly-plan.spec.ts`                             | 75c670237acb78a97eb7f4b223787ac64847cf806e1dda6c1a1a1c58670123b6 |
| `features/focus/utils/require-weekly-plan.spec.ts`            | a6ea748081b41e3f7c67e7a04a2d07df505b67b5df63656a049ad87e2e645e45 |
| `features/focus/utils/plan-goal-state.spec.ts`                | 01b66e062d7757c7f1deeb2c747c5f8f57318ee6d6d80d9752558273f0d51a75 |
| `features/focus/components/week-tab-gate/edit-plan-button.spec.tsx`    | 6d3c1cb3dc941e73a59798b59ea3e724c355da8956a8c41977991b3fb053fe69 |
| `features/focus/components/week-tab-gate/goal-state-badge.spec.tsx`    | da3fe2b4fc06f3a910085813142fdbd16816052a75888602b4df8b406788bc99 |
| `features/focus/components/week-tab-gate/index.spec.tsx`               | 2e2e15bf931cb0de0cb793bc69a2b719ce7f92bebbbe7736da5dece50797a17f |
| `features/focus/components/week-tab-gate/plan-table.spec.tsx`          | 97cfb7c8d89b8d46400cabb7e93c5e6f6099155d67639f693a550fbf8107450f |
| `features/focus/components/week-tab-gate/plan-version-badges.spec.tsx` | ab0610b4ca8091d15e477cbe46affc703ddab63974b959f6971453d4be79fc5d |
| `features/focus/components/week-tab-gate/week-tab-heading.spec.tsx`    | 6914cb9c7d2ea0f9bb93366404629daa9e0702e9f8fd81907192360f4524ff37 |
| `features/focus/components/week-tab-gate/weekly-plan-empty.spec.tsx`   | 2615546258217e1fce1e666fa6190aa885ef5db6e067038fb2f3be2266b9446b |
| `features/focus/components/week-tab-gate/weekly-plan-view.spec.tsx`    | d89ca35396ab98b837d27915a1da05e7e9cfc347ad1699e4f5980f36abda187f |
| `test/fixtures/weekly-plan.ts`                                | f691f27a2c97663826bccb7a887e47f2040745b1da9762cd7e1c1ece81bde53b |
