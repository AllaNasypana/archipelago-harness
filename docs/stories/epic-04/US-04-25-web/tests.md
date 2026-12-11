---
artifact_type: test_report
story: US-04-25-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-11T17:10:00Z
produced_by: test-writer
inputs:
  - { path: docs/stories/epic-04/US-04-25-web/story.md, version: 2 }
  - { path: docs/stories/epic-04/US-04-25-web/spec.md, version: 3 }
  - { path: docs/stories/epic-04/US-04-25-web/plan.md, version: 1 }
---

# US-04-25-web — Tests

Paths under `apps/web/src/features/contributions/`. No new test file; no stub (the changed
signatures are the plan's #1-#4, so `tsc` fails on the specs until IMPLEMENTATION).

## Tests

| AC               | Test file                                                      | Test name                                                                                  | Level     |
| ---------------- | -------------------------------------------------------------- | ------------------------------------------------------------------------------------------ | --------- |
| AC-1             | `utils/goal-contributions-href.spec.ts`                        | opens the list ... under the %s prefix (en, uk); carries to, projectId, goalId in order     | update    |
| AC-1             | `utils/goal-contributions-href.spec.ts`                        | round-trips through the list filter parse and the list href builder                        | update    |
| AC-5             | `utils/goal-contributions-href.spec.ts`                        | drops projectId and keeps to first when the Project is unknown                              | update    |
| AC-1             | `hooks/use-goal-contributions.spec.tsx`                        | `setup` takes `projectId`; populated href (en, uk) is the new form                          | update    |
| AC-5             | `hooks/use-goal-contributions.spec.tsx`                        | links without projectId, and not hidden, when the Project is unknown                        | update    |
| AC-6             | `hooks/use-goal-contributions.spec.tsx`                        | sends no projectId in the total and latest reads or their keys, with a Project given        | update    |
| AC-1             | `components/goal-contributions/goal-contributions-view.spec.tsx` | renders pass `projectId`; hook called once with `(GOAL, PROJECT, TODAY)`; link hrefs new form | update    |
| AC-1, AC-4       | `components/goal-contributions/goal-contributions-gate.spec.tsx` | gives the view the Project id of the Goal, archived Project or not                          | update    |
| AC-5             | `components/goal-contributions/goal-contributions-gate.spec.tsx` | gives the view a null Project id when the Goal could not be read                            | update    |
| AC-1, AC-3, AC-4, AC-5 | `hooks/use-contribution-filters.spec.tsx`                | describe "from Goal Details": state and narrowed Goals; URL-only state and Clear; archived label en/uk; no Project | update |
| AC-2             | `utils/contribution-range.spec.ts`                             | is "up to" for `to` with a Project and a Goal, as for `to` and the Goal                     | update    |

AC-2 list/total request and key halves: existing specs, unchanged (plan matrix). AC-3 refresh and
Back/Forward: stated reason in spec Tests (state has no source but the URL), no manual check.

## Stubs

None.

## Red run

`pnpm --filter @archipelago/web exec vitest run src/features/contributions` → exit 1, 15 failed
of the 1578 tests (4 files). Failing:

- `goal-contributions-href.spec.ts` (5): href is `?goalId=..&to=..` → expected `?to=..&projectId=..&goalId=..`
  (en, uk, key order, round trip, null Project).
- `goal-contributions-view.spec.tsx` (1): hook called with `(GOAL, TODAY)` → expected `(GOAL, PROJECT, TODAY)`.
- `goal-contributions-gate.spec.tsx` (2): `data-project-id` is `undefined` → expected `p-1` and `null`.
- `use-goal-contributions.spec.tsx` (7): the old `(goalId, today)` signature reads the new 3rd
  argument as `today`; href/reads differ (populated href, null Project, AC-6 keys, reads, `today === null`).
  Collateral setups fail the same way until the signature changes.

## Green on entry

Pass now, because the delivered list already does it (plan Approach: no list code changes), and
must stay green:

- `use-contribution-filters.spec.tsx` "from Goal Details" (AC-1, AC-3, AC-4, AC-5; 5 cases).
- `contribution-range.spec.ts` new AC-2 case.
- View spec cases other than the call arguments (the view mock does not read the prop).

## Test file hashes

| Test file                                                                          | SHA-256                                                          |
| ---------------------------------------------------------------------------------- | ---------------------------------------------------------------- |
| `utils/goal-contributions-href.spec.ts`                                            | bd265986bdd61de0f75a615edc31e4c66df8bb1baf41dca862832d63125e0724 |
| `hooks/use-goal-contributions.spec.tsx`                                            | 73908a62628af12868fcf2ab5f20d19cf4155ae7e21b92e917d2754ba301bf9c |
| `components/goal-contributions/goal-contributions-view.spec.tsx`                   | ad14ad02303793fa850a95201e98ca007a4e040603c7aac9389cd424758a6c38 |
| `components/goal-contributions/goal-contributions-gate.spec.tsx`                   | b21eb95bf8a20f3a92d4cf6827bab5d24a83ae761ab02d30fa8248e10dfa0ac5 |
| `hooks/use-contribution-filters.spec.tsx`                                          | 79430f09435595bf58bee44c6e1ea33c418180122ce67ad09de41219565683de |
| `utils/contribution-range.spec.ts`                                                 | 5ee1c8a476ae0f39ce232c3b191faf6db9d55ab6802b08887166214dd3481674 |
