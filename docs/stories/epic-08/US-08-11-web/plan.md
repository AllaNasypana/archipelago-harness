---
artifact_type: implementation_plan
story: US-08-11-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-28T11:01:10Z
produced_by: implementation-planner
inputs:
  - { path: docs/stories/epic-08/US-08-11-web/story.md, version: 2 }
  - { path: docs/stories/epic-08/US-08-11-web/context.md, version: 1 }
  - { path: docs/stories/epic-08/US-08-11-web/spec.md, version: 2 }
  - { path: docs/stories/epic-08/US-08-11-web/spec-review.md, version: 2 }
  - { path: docs/stories/epic-08/US-08-09-web/spec.md, version: 2 }
---

# US-08-11-web — Implementation plan

## Approach

One new server gate, `ReviewWeekGate`, shaped like `PlanLinkGate`: it takes the week from the one
`requireDashboard` of the render and draws the link only for `finalization === 'not_finalized'`, inside
`KeptContent`. The page puts both gates in one wrapper inside the existing `PeriodBoundary`. The address
comes from `reflectionWeekHref`, now exported by `reflections`. No read, BFF route, hook or state is added:
the status after a finalization (AC-3) is delivered by `useFinalizeWeek` and the api's read, and the story
proves it with browser checks.

## Changes

Paths under `apps/web/src/`.

| #   | File (create / modify)                                            | What and why                                                                                                                                                                                                                                                          | AC               |
| --- | ----------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------- |
| 1   | modify `features/i18n/messages/en.json`, `uk.json`                | `dashboard.reviewWeek` beside `viewPlan` (spec → Strings)                                                                                                                                                                                                             | AC-1             |
| 2   | modify `features/reflections/index.ts`                            | export `reflectionWeekHref` from `./utils/reflection-week-href`                                                                                                                                                                                                       | AC-1             |
| 3   | create `features/analytics/components/review-week-gate/index.tsx` | `ReviewWeekGate({ locale, searchParams }: DashboardGateProps): Promise<ReactElement>`. Every outcome is a `KeptContent` with `isFailed={!week}`; its content is empty unless `not_finalized`, so a fresh `finalized` answer replaces a kept link. Link: spec → Design | AC-1, AC-2, AC-4 |
| 4   | modify `features/analytics/index.ts`                              | export `ReviewWeekGate`                                                                                                                                                                                                                                               | AC-1             |
| 5   | modify `app/[locale]/(protected)/dashboard/page.tsx`              | inside the one `PeriodBoundary` of `actions`, one wrapper `div` (spec → Design → Wrapper) holding `PlanLinkGate`, then `ReviewWeekGate`, both with `gateProps`                                                                                                        | AC-1, AC-2       |

## Impact

- Unchanged: `PlanLinkGate`, `PageHeader`, `DashboardGate`, `KeptContent`, the Reflection page, `useFinalizeWeek`,
  `weekSnapshot`.
- No new request: the gate shares the `React.cache` read of the render. No write and no lock.
- No existing expectation changes. `dashboard/page.spec.tsx` keeps holding (the wrapper is inside the
  boundary). `analytics` now loads the `reflections` index, which that spec imports through its partial mock
  of `analytics`; if the import needs a further mock, that is setup only.
- No cycle: `reflections` imports `auth`, `contributions` and `i18n` only (R6).
- Existing browser check `keyboard path to the contributions of the previous week` uses a week before the
  first week of use, so no link is added to its path.
- For the human, no plan change: spec-review F2 (title breaks in `uk` near 768 px) and F3 (offline
  exception in AC-3).
- At acceptance, not here: the `analytics` row of the module map. Row DB-21 of the keyboard runbook belongs
  to US-08-01-ops.

## Patterns

| §   | Topic                | How the plan follows it (Changes #)                                                                                                                                                                                                         |
| --- | -------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 6   | Suspense             | the read stays in a gate inside the existing keyed `PeriodBoundary`, fallback `null`; the page awaits no `searchParams` (#3, #5)                                                                                                            |
| 8   | File roles           | UI-only gate in its own folder with its spec; other features imported through `index.ts`; no second address helper (#2–#5)                                                                                                                  |
| 9   | Styles               | `ButtonLink` `outline`, no new token. The link's classes are three layout utilities shared with `PlanLinkGate`, fixed by the spec (R1) and below the set of four that `pattern-check.mjs` counts; the wrapper set has no other use (#3, #5) |
| 9a  | Interactive elements | navigation is a link with the shared states; icon `aria-hidden`; named by its text (#3)                                                                                                                                                     |
| 10  | Localization         | the label in both files; the href keeps the locale (#1, #3)                                                                                                                                                                                 |
| 12  | Tests                | browser checks sign up per test, locate by message names, move weeks with `pastWeekData` and finalize through the page (matrix)                                                                                                             |
| 13  | Browser APIs         | plain `Link` navigation; nothing added to the re-read, no `reportDashboardSave()` (#3)                                                                                                                                                      |

## Decisions

- No new library or pattern, no ADR.
- The link is `ButtonLink`, i.e. `next/link` with its default `prefetch` and `replace={false}`, so Back returns to
  the Dashboard (`apps/web/node_modules/next/dist/docs/01-app/03-api-reference/02-components/link.md`,
  Reference).

## AC → test matrix

Paths under `apps/web/`. `gate spec` = `src/features/analytics/components/review-week-gate/index.spec.tsx`;
`page spec` = `src/app/[locale]/(protected)/dashboard/page.spec.tsx`; `flow` = `e2e/dashboard.browser-spec.ts`;
`320` = `e2e/no-horizontal-scroll.browser-spec.ts`. "Guard" = passes before the code too, so it has no red run.

Test support: `finalizeShownWeek(page, locale)` in `e2e/past-weeks.ts` presses Finalize Week on the open week
page (once enabled), confirms and waits for the Finalized title; used by `flow` and `320`. Inline copies in
other specs stay. It also waits for the dialog to be hidden. After a client navigation the left page may stay hidden in
the DOM, so `flow` locates visible elements only (by role, or `:visible`). Component fixtures of the previous week give an explicit past `weekStart`.

| AC             | Test level          | Test file                                                                                                                                                 | Cases (incl. boundaries)                                                                                                                                                                                                                                                                                                         |
| -------------- | ------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| AC-1           | component           | gate spec                                                                                                                                                 | `en`, `uk` × with a plan, without a plan, without time: one link, its name, `/<locale>/reflection?week=<weekStart of the read>`                                                                                                                                                                                                  |
| AC-1           | component           | page spec (new case)                                                                                                                                      | one `PeriodBoundary` in `actions`; `PlanLinkGate` before `ReviewWeekGate`; both `{ locale, searchParams }`                                                                                                                                                                                                                       |
| AC-2           | component           | gate spec                                                                                                                                                 | current week and `finalized`, each with and without a plan; `outside_reflection`: renders nothing                                                                                                                                                                                                                                |
| AC-4           | component           | gate spec                                                                                                                                                 | first read failed → nothing; failed re-read keeps the link and address; after a save reported in this tab → gone; new answer `finalized` → gone                                                                                                                                                                                  |
| AC-2           | browser             | flow                                                                                                                                                      | guard: 320 px, new account on `?period=previous`, once the body says before the first week: neither link; the header's bottom equals the date range's bottom (fails for a wrapper that keeps its gap)                                                                                                                            |
| AC-1 (NFR-005) | browser             | flow                                                                                                                                                      | week with a plan: View Plan → Tab (`Alt+Tab` in WebKit) → Review Week → Tab → Current Week pill; Enter on Review Week → `/en/reflection?week=<Monday>` with that page's title                                                                                                                                                    |
| AC-3           | browser             | flow                                                                                                                                                      | Back: seed `pastWeekData` `{ hasTime: true, versions: 2 }`; at least one insight shown; note Tracked Time, comparison table, insights (not all-time time or Progress, AD-AC-54); enter by pressing Review Week; `finalizeShownWeek`; Back; badge and body notice say finalized → no Review Week, the same three, no Updated line |
| AC-3           | browser             | flow                                                                                                                                                      | sidebar: same seed; start on `?period=previous` with Review Week shown, press it, `finalizeShownWeek`, then Dashboard in the sidebar and Previous Week → finalized badge and notice, no Review Week, no Updated line                                                                                                             |
| AC-3           | browser             | flow                                                                                                                                                      | plan and time, from that Dashboard (same test as sidebar): View Plan → no Edit Plan; Goal link → its Contributions row says Finalized, no Edit, no Delete                                                                                                                                                                        |
| NFR-006        | browser             | 320                                                                                                                                                       | `en`, `uk`, week with a plan: both links; finalized: View Plan alone (guard)                                                                                                                                                                                                                                                     |
| NFR-006        | browser             | 320                                                                                                                                                       | `en`, `uk`, week without a plan: Review Week alone; finalized: no link (guard)                                                                                                                                                                                                                                                   |
| NFR-006        | browser, existing   | 320                                                                                                                                                       | `Dashboard before the first week of use …`, unchanged                                                                                                                                                                                                                                                                            |
| AC-3 (offline) | component, existing | `src/components/layout/page-reread-listener/use-page-reread.spec.tsx`                                                                                     | `re-reads on online …` (spec → Tests), unchanged                                                                                                                                                                                                                                                                                 |
| AC-3           | unit, existing      | `src/features/analytics/utils/week-snapshot.spec.ts`                                                                                                      | row `another finalization`, unchanged                                                                                                                                                                                                                                                                                            |
| AC-3           | component, existing | `src/features/focus/components/week-tab-gate/index.spec.tsx`, `src/features/contributions/components/goal-contributions/goal-contribution-table.spec.tsx` | read-only plan and time of a finalized week (rows named in spec → Tests), unchanged                                                                                                                                                                                                                                              |
| AC-1 (BR-032)  | unit, existing      | `src/features/i18n/utils/messages.spec.ts`                                                                                                                | `en and uk have the same keys`                                                                                                                                                                                                                                                                                                   |

## Checks

- `pnpm --filter @archipelago/web build` (the new export crosses two feature indexes).
- `caffeinate -d -u pnpm --filter @archipelago/web test:browser` (Chromium, Firefox, WebKit), with `pnpm db:up`
  and `pnpm dev` running, screen on (web-patterns §12).
