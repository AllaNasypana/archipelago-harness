---
artifact_type: test_report
story: US-07-06-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-23T19:59:46Z
produced_by: test-writer
inputs:
  - { path: docs/stories/epic-07/US-07-06-web/story.md, version: 2 }
  - { path: docs/stories/epic-07/US-07-06-web/spec.md, version: 2 }
  - { path: docs/stories/epic-07/US-07-06-web/plan.md, version: 1 }
  - { path: docs/stories/epic-07/US-07-05-web/spec.md, version: 1 }
---

# US-07-06-web — Tests

Paths: `an/` = `apps/web/src/features/analytics/`; `gate` = `an/components/dashboard-gate/index.spec.tsx`;
`e2e/` = `apps/web/e2e/`.

## Tests

| AC | Test file | Test name | Level |
| --- | --- | --- | --- |
| 1-5 | `an/utils/require-next-step.spec.ts` | "offers the plan…", "offers the first Project…", "offers the Projects…", "offers the Goals…" (2), "offers the first Goal…" | unit |
| 6 | same | "answers null for a failed read of…" (eligible Goals, Projects, any Goal); the reads not made are asserted in each case | unit |
| 1-5 | `an/utils/next-step-view.spec.ts` | "gives the texts and the link of %s in en and uk" (6), "counts %i Projects in uk" (2, 5, 21), "shows a Project name that looks like a placeholder as written" | unit |
| 1 | gate | "in %s for the step %s shows the block with it and the Contributions link" (4) | component |
| 6 | gate | "keeps the cards and the Contributions link alone…", "asks for the step only on a current week without a plan", "shows the Load error alone…" | component |
| 2 | gate | "offers Create Weekly Plan and Add Contribution for an eligible Goal" | component |
| 3, 4, 5 | gate | "offers one link with %s" (5) | component |
| 1 | gate | "…shows the block and two disabled pills (AC-5)": Current Week cases removed, Previous Week kept | component, update |
| 3, 5 | gate | "draws no Insights…": split into the current week (no region) and the previous week (also no eligible Goals read) | component, update |
| - | gate | setup only: `requireNextStep` mocked, answers `plan` | component, update |
| 1-5 | `apps/web/src/features/i18n/utils/app-shell-messages.spec.ts` | "has the spec texts in %s": new keys, `withoutTime` gone | unit, update |
| 1, 2, 4 | `e2e/dashboard.browser-spec.ts` | "keyboard path from the pills through the block with time", "…through the Empty Dashboard to Add Contribution", "…to Create First Goal with the one Project chosen" | browser |
| 1, 2 | `e2e/no-horizontal-scroll.browser-spec.ts` | "Dashboard without a plan ${state}…": waits for the two links (with time) or the `ready` heading (without) | browser, update |
| 1 | same | "Dashboard without a plan and without an eligible Goal…" | browser |
| 3, 4, 5 | same | "Empty Dashboard ${state}…": noProject, oneProject (100 characters, no space), severalProjects, noActiveGoals, noActiveProjects | browser |
| - | `e2e/dashboard-data.ts` | new `bffCall`; `dashboardData` now makes its calls through it, same requests | helper, update |
| 6 | `require-eligible-goals.spec.ts`, `require-all-projects.spec.ts`, `require-has-any-goal.spec.ts` | session redirect propagates; unchanged | unit, existing |

## Stubs

Paths under `apps/web/src/`.

| File | Stub |
| --- | --- |
| `features/analytics/types.ts` | `NextStep`, `NextStepView` as planned (types only) |
| `features/analytics/utils/require-next-step.ts` | planned signature, `server-only`, throws `not implemented` |
| `features/analytics/utils/next-step-view.ts` | planned signature, throws `not implemented` |
| `features/goals/index.ts` | exports `requireHasAnyGoal` (the unit spec mocks it by this path) |

## Red run

`pnpm exec vitest run` in `apps/web`: exit 1; 14161 tests, 14123 passed, 38 failed, all new or updated.

| Failing tests | Where they fail |
| --- | --- |
| `require-next-step.spec.ts`, all 13 | the stub: `not implemented: <locale> <hasTime>` |
| `next-step-view.spec.ts`, all 10 | the stub: `not implemented: <locale> <kind> 2026-11-23` |
| `app-shell-messages.spec.ts`, en and uk | `toEqual` on `dashboard`: the new keys are missing |
| gate: the 4 block-with-step cases and "keeps the cards…" | links: expected the step and Contributions links (or the latter alone), received `[]` |
| gate: "asks for the step only…" | `requireNextStep` expected once with `('en', true)`, not called |
| gate: "offers Create Weekly Plan…", "offers one link with %s" (5), "shows the Load error alone…" | no level-2 heading with the expected title or the Load error title |

Passing before the code, as guards of behaviour that must not change: the Previous Week pill cases and
both "draws no Insights" cases. The "no next-step read" negatives are one test with a positive control,
so it is red.

`pnpm exec playwright test -g "US-07-06-web|US-07-02-web AC-5"` in `apps/web`, against the running
`pnpm dev`, Chromium, Firefox, WebKit: exit 1, 57 of 57 failed.

| Failing browser tests | Where they fail |
| --- | --- |
| keyboard with time | guard: `viewContributions` message missing |
| keyboard to Add Contribution | Create Weekly Plan link not found on Tab |
| keyboard to Create First Goal; all `Empty Dashboard %s` | guard: `dashboard.empty` missing |
| without a plan, with time | no Create Weekly Plan link in the comparison region |
| without a plan, without time | guard: `dashboard.empty` missing |
| no eligible Goal | no Go to Goals link |

The full `pnpm exec playwright test --timeout 45000` then gave 109 passed, 77 failed: the 57 above and 20
delivered WebKit tests that timed out (mostly in sign-up) under the load of the run. Rerun with
`--project=webkit --workers=2` without the 57: 43 of 43 passed, so the refactored `dashboardData` breaks no
delivered test. The keyboard to Create First Goal locator was then scoped to the form (the back link
also holds the name); rerun, still red at the guard.

Seeds succeeded in each. `noActiveGoals` first answered 409 on `/complete`; it now archives the Goal and
was rerun (`-g noActiveGoals`, 6 failed at the guard). Steps after a message guard have not run yet: a
technical defect there shows only in IMPLEMENTATION.

Other checks: `node scripts/pattern-check.mjs --gate` nothing to fix; `pnpm lint` 0 errors, 3 warnings
in files this story does not touch; `pnpm typecheck` errors in the two browser specs for the missing
`dashboard.empty` and `viewContributions` keys.

## Test file hashes

| Test file | SHA-256 |
| --- | --- |
| `apps/web/src/features/analytics/utils/require-next-step.spec.ts` | `9dce63320336dc0721fa8ecdfd58e770ef40bd8096dacc65c60b96d61da8cb2d` |
| `apps/web/src/features/analytics/utils/next-step-view.spec.ts` | `794e2289f5248aaca304dd4fd663a03d6ba2fe5f018fe51c7c810d3235c94746` |
| `apps/web/src/features/analytics/components/dashboard-gate/index.spec.tsx` | `900d6db7b1c1dca24b8d528ae506c1b37cdbe5e10170375bdd30f5ce2e66fe22` |
| `apps/web/src/features/i18n/utils/app-shell-messages.spec.ts` | `6daec8434603408cdbc7ffabbcb3d9fa2b443943ee62a2d09fb5e303d4e61a86` |
| `apps/web/e2e/dashboard-data.ts` | `025672cebf27c19977911e4336692b2cda0f4365a9bcd3008713466cfccb265f` |
| `apps/web/e2e/dashboard.browser-spec.ts` | `6f1b2f7b56a5209947a1f354b67d6e101926b428b2186b42989452267ca77a5b` |
| `apps/web/e2e/no-horizontal-scroll.browser-spec.ts` | `f2cd27883595a62b889c903dc0e9086878266926ded303fbe208f53e4c09810d` |
