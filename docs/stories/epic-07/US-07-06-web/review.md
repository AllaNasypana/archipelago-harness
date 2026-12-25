---
artifact_type: review
story: US-07-06-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-23T20:11:49Z
produced_by: story-reviewer
verdict: PASS
inputs:
  - { path: docs/stories/epic-07/US-07-06-web/story.md, version: 2 }
  - { path: docs/stories/epic-07/US-07-06-web/context.md, version: 2 }
  - { path: docs/stories/epic-07/US-07-06-web/spec.md, version: 2 }
  - { path: docs/stories/epic-07/US-07-06-web/plan.md, version: 1 }
  - { path: docs/stories/epic-07/US-07-06-web/tests.md, version: 1 }
  - { path: docs/stories/epic-07/US-07-06-web/implementation.md, version: 1 }
  - { path: docs/stories/epic-07/US-07-05-web/spec.md, version: 1 }
---

# US-07-06-web — Review

## Verdict

PASS — every check passes, every AC has a passing test, and no blocking finding was found.

## Checks

| Command | Exit | Result |
| --- | --- | --- |
| `pnpm db:up` | 0 | PostgreSQL and Mailpit healthy |
| `pnpm --filter @archipelago/api prisma:generate` | 0 | generated |
| `pnpm --filter @archipelago/web prisma:generate` | 0 | generated |
| `pnpm format:check` | 0 | all files formatted |
| `pnpm turbo run lint typecheck test build` | 0 | 12 of 12 tasks, all replayed from the cache; web 14161 tests, api 3781; 3 lint warnings, none in a file of the diff |
| `pnpm --filter @archipelago/web test:int` | 0 | 379 tests in 22 files |
| `pnpm --filter @archipelago/web test:browser` | 0 | 186 passed in Chromium, Firefox and WebKit, against the running `pnpm dev` of this repository |
| `node scripts/pattern-check.mjs fd11721`, `--gate` | 0 | nothing found |

The seven test files have the SHA-256 of `tests.md`: no test repair was made.

## AC coverage

`gate` = `dashboard-gate/index.spec.tsx`; `step` = `require-next-step.spec.ts`; `view` = `next-step-view.spec.ts`; `320` = `no-horizontal-scroll.browser-spec.ts`; `keys` = `dashboard.browser-spec.ts`.

| AC | Test | Passing |
| --- | --- | --- |
| AC-1 | `gate` "in %s for the step %s shows the block with it and the Contributions link" (4); `step`, `view`; `keys` "…through the block with time"; `320` with time, with and without an eligible Goal | yes |
| AC-2 | `gate` "offers Create Weekly Plan and Add Contribution…"; `step`, `view`; `keys` "…to Add Contribution"; `320` without time | yes |
| AC-3 | `gate` "offers one link with no Project"; `step`, `view`; `320` noProject | yes |
| AC-4 | `gate` one and several Projects; `step` Active Projects alone; `view` name, `uk` 2, 5, 21; `keys` "…to Create First Goal…"; `320` oneProject (100 characters, no space), severalProjects | yes |
| AC-5 | `gate` no eligible Goal, no Active Project; `step`, `view`; `320` noActiveGoals, noActiveProjects | yes |
| AC-6 | `step` three failed reads and the reads not made; `gate` "keeps the cards…", "asks for the step only…", "shows the Load error alone…"; existing session specs of the three helpers | yes |

## Findings

| # | Severity | Part | File:line | Finding | Fix |
| --- | --- | --- | --- | --- | --- |
| F1 | non-blocking | Correctness (copy) | `messages/uk.json` → `dashboard.empty.noActiveGoals.text` | «Створіть ціль, відкрийте її знову або відновіть» reads as if the new goal is the one to reopen or restore. The text is the spec's and the mockup's; the plan leaves its wording to the human | Optional: «Створіть нову ціль, відкрийте знову або відновіть наявну, щоб спланувати тиждень.», in spec → Strings, both specs that hold the text, and `uk.json` |
| F2 | non-blocking | Readability (tests) | `e2e/dashboard.browser-spec.ts:290,292,340`; `e2e/no-horizontal-scroll.browser-spec.ts:145,148,307,367` | The comments "…still load before the keys exist" and the `toBeDefined()` guards on message keys served only the red run; the keys exist now. Not blocking: the accepted US-07-02-web, US-07-03-web and US-07-05-web left the same lines in both files | Remove them all in one cleanup of the two files; no other expectation changes |

Nothing to note: security (server reads only, no new route or browser data beyond links and a Project's name), concurrency (the page writes nothing), patterns, scope.

## Promote

No new pattern. Module map, `docs/architecture/module-map.md` → Web features, the `analytics` row becomes:

| `analytics` | Alignment Dashboard `/dashboard` (US-07-01-web, US-07-02-web, US-07-03-web, US-07-05-web, US-07-06-web): `?period=current\|previous` (current without it) in one Zod schema, an invalid value replaced by the bare URL with no api call; `requireDashboard` (`React.cache`, `server-only`) reads `GET /analytics/dashboard` (`lib/api/get-dashboard.ts`) once for all gates of a render, `null` = Load error; every part that waits for that read sits in `PeriodBoundary`, a `<Suspense>` keyed by the period; Current week badge, the api's date range, period pills and the Summary Cards ("—" with the reason without a plan or without time); the Attention Comparison under them: Planned, Actual and the api's Δ per Focus Goal, the Unplanned Attention row and the Total, Needs Review by the Planned sum only (D-07-08); the Focus Goals table under it: each Goal of the chosen version with its Project, Priority, at most one state badge, the week's and the all-time minutes as durations and the manual Progress, the name linking to Goal Details, not drawn without a plan; the Insights under it: the insights of the chosen version as the api gives them (kinds, order, at most four), with texts, rounding and links by the web, one line when there is none, not drawn without a plan; in the current week Underallocated Plan links to the Plan tab, and Missing Activity to Add Contribution (`addContributionHref` of `contributions`) only when an eligible Goal exists: `requireEligibleGoals` of `focus`, a second read made only for that case, once for both versions, whose failure leaves the text without the link; both versions are rendered on the server and `DashboardSections` holds the Current / Original choice (page state, Current after a period change, kept over a page re-read of the same week) for every section that follows the version; without a plan and with time, or in the Previous Week, two disabled pills and a text; in a Current Week without a plan `requireNextStep` (`server-only`) picks the one step that can succeed from `requireEligibleGoals` of `focus`, then `requireAllProjects` and, without time, `requireHasAnyGoal` of `goals`, each read only while the step is open: with time its link and a Contributions link stand in the comparison block, without time the Empty Dashboard replaces every section under the cards (Create Weekly Plan with Add Contribution, Create First Project, Create First Goal, all Goals or all Projects); a failed read leaves the block without the step, or without time is the Load error; `PlanLinkGate` in the header links to that week's plan through `weeklyFocusHref` of `focus` (Edit Plan, View Plan for a past week); the web computes no week, share or deviation, only the Planned sum; the segment layout holds the page column and the Unverified banner of `auth`; the Previous Week by its status and the Updated notice follow | delivered | EPIC-07, ADR-014, ADR-019, BR-025, BR-026, D71, D73, D74, D-07-03, D-07-04, D-07-06, D-07-07, D-07-08 |

## For the human

- Look at: `dashboard-gate/index.tsx` (the branch without a plan) and `utils/require-next-step.ts` (the order of the reads).
- F1 is a choice of Ukrainian wording; approving keeps the text of the spec.
- F2 is a pattern of the whole epic, so it is better cleaned once than in this story alone.
- The implementor's note on the action wrapper of `empty-dashboard.tsx` holds (§9): the spec gives this class set and no other place in `src` has it.
- With 0 min, no eligible Goal and an Active Project the page makes three reads one after another before the block appears. The spec asks for this order, so that no read is made needlessly.
- Shared change: the title of every card-form `StateBlock` can now break inside a long word.
- No deferred manual checks. Real Safari stays with US-07-01-ops.
