---
artifact_type: review
story: US-08-13-web
layer: web
version: 2
status: APPROVED
updated_at: 2026-12-28T16:04:08Z
produced_by: story-reviewer
verdict: PASS
inputs:
  - { path: docs/stories/epic-08/US-08-13-web/story.md, version: 2 }
  - { path: docs/stories/epic-08/US-08-13-web/context.md, version: 1 }
  - { path: docs/stories/epic-08/US-08-13-web/spec.md, version: 2 }
  - { path: docs/stories/epic-08/US-08-13-web/plan.md, version: 2 }
  - { path: docs/stories/epic-08/US-08-13-web/tests.md, version: 1 }
  - { path: docs/stories/epic-08/US-08-13-web/implementation.md, version: 3 }
  - { path: docs/stories/epic-08/US-08-09-web/spec.md, version: 2 }
---

# US-08-13-web — Review

## Verdict

PASS — every check passes, every AC is covered, and F1 to F3 of version 1 are resolved.

## Checks

All run again for this version.

| Command | Exit | Result |
| --- | --- | --- |
| `pnpm db:up` | 0 | PostgreSQL and Mailpit healthy |
| `prisma:generate` (api, web) | 0, 0 | generated |
| `pnpm format:check` | 0 | clean |
| `pnpm turbo run lint typecheck test build` | 0 | 12 of 12 tasks, 11 from the cache (web build executed); web 15109 tests, api 4005; 3 lint warnings, none in a file of the diff |
| `pnpm --filter @archipelago/web test:int` | 0 | 383 passed |
| `caffeinate -d -u pnpm --filter @archipelago/web test:browser` | 0 | 546 passed (5.8m), Chromium, Firefox, WebKit |
| `node scripts/pattern-check.mjs e77c24f`; `--gate` | 0, 0 | 0 lines |

The server on port 3000 runs from this repository's `apps/web` and was started after the last edit of production code.

**Test repairs.** Three of the 11 files of `tests.md` keep their hash. For the seven auth specs, undoing the recorded
repair (the mock line put back; in the two hook specs also the local helper) gives exactly the hash of `tests.md`, so
nothing else changed. `e2e/dashboard-updated.browser-spec.ts` could not be rebuilt this way, because its old message
and comment are not kept; its whole diff was read: the marker is still asserted before the submit and at the end of
the AC-2 case, and every step and value of the spec is there. All repairs are recorded and technical.

**Do the new tests fail when the code breaks?** Tried for version 1; the production code and the unit expectations have not
changed since. Each change made tests fail: the note not used (3), a known entry dated again (4), the note always `0` (3),
`traverse` noting the count (2), no `disarm()` (2).

## AC coverage

| AC | Test | Passing |
| --- | --- | --- |
| AC-1 | `e2e/dashboard-updated.browser-spec.ts`, both AC-1 cases; destinations, failures and the leave guard in the specs of both form hooks, `sign-in-form`, `register-form`, `session-recovery`; "gives none on the first open after a save (AC-3)" | yes |
| AC-2 | `e2e/dashboard-updated.browser-spec.ts`, the Delete case; `dashboard-read-store.spec.ts`, 7 new cases; `instrumentation-client.spec.ts`; the existing rows 12 and 14 to 16 of the plan | yes |
| AC-3 | existing: `week-snapshot.spec.ts` "another finalization"; `e2e/dashboard.browser-spec.ts`, the two US-08-11-web AC-3 cases | yes |

## Findings

No open finding. The findings of version 1:

| # | Severity | Part | File | Finding | State |
| --- | --- | --- | --- | --- | --- |
| F1 | blocking | Readability | seven specs under `apps/web/src/features/auth/` | dead `vi.mock('next/navigation', …)` | resolved: deleted in all seven |
| F2 | blocking | Readability | `apps/web/e2e/dashboard-updated.browser-spec.ts` | the marker set and asserted twice | resolved: one `markDocument`, one `expectSameDocument`, each used in both places |
| F3 | blocking | Readability | `use-sign-in-form.spec.tsx`, `use-register-form.spec.tsx` | `isUnloadPrevented` written twice | resolved: `apps/web/src/test/is-unload-prevented.ts`, imported by both |

## Promote

- **P1** — `apps/web/docs/patterns/13-browser-navigation.md`, table: replace the first cell of the row "The session ended
  (…)" with:

  ```text
  The session ended (logout, cross-tab sign-out, `session_*` BFF codes) or began through the sign-in or registration form (D-08-21, US-08-13-web)
  ```

  Index: no change.
- **P2** — the same table, new last row:

  ```text
  | See every navigation start (`Link`, `router.push` / `replace`, Back, Forward) | `onRouterTransitionStart` in `src/instrumentation-client.ts` | Next.js calls it at the press, before the page is asked for; `onNavigate` misses `router.push` and Back (US-08-13-web) |
  ```

  Index: no change.
- **P3** — `docs/architecture/module-map.md`, web features table, replace the `analytics` row (Alignment Dashboard) with:

| `analytics` | Alignment Dashboard `/dashboard` (US-07-01-web, US-07-02-web, US-07-03-web, US-07-05-web, US-07-06-web, US-07-07-web, US-07-08-web, US-08-11-web, US-08-13-web): `?period=current\|previous` (current without it) in one Zod schema, an invalid value replaced by the bare URL with no api call; `requireDashboard` (`React.cache`, `server-only`) reads `GET /analytics/dashboard` (`lib/api/get-dashboard.ts`) once for all gates of a render, `null` = Load error; every part that waits for that read sits in `PeriodBoundary`, a `<Suspense>` keyed by the period; Current week badge, the api's date range, period pills and the Summary Cards ("—" with the reason without a plan or without time); the Attention Comparison under them: Planned, Actual and the api's Δ per Focus Goal, the Unplanned Attention row and the Total, Needs Review by the Planned sum only (D-07-08); the Focus Goals table under it: each Goal of the chosen version with its Project, Priority, at most one state badge, the week's and the all-time minutes as durations and the manual Progress, the name linking to Goal Details, not drawn without a plan; the Insights under it: the insights of the chosen version as the api gives them (kinds, order, at most four), with texts, rounding and links by the web, one line when there is none, not drawn without a plan; in the current week Underallocated Plan links to the Plan tab, and Missing Activity to Add Contribution (`addContributionHref` of `contributions`) only when an eligible Goal exists: `requireEligibleGoals` of `focus`, a second read made only for that case, once for both versions, whose failure leaves the text without the link; both versions are rendered on the server and `DashboardSections` holds the Current / Original choice (page state, Current after a period change, kept over a page re-read of the same week) for every section that follows the version; without a plan and with time, or in the Previous Week, two disabled pills and a text; in a Current Week without a plan `requireNextStep` (`server-only`) picks the one step that can succeed from `requireEligibleGoals` of `focus`, then `requireAllProjects` and, without time, `requireHasAnyGoal` of `goals`, each read only while the step is open: with time its link and a Contributions link stand in the comparison block, without time the Empty Dashboard replaces every section under the cards (Create Weekly Plan with Add Contribution, Create First Project, Create First Goal, all Goals or all Projects); a failed read leaves the block without the step, or without time is the Load error; `PlanLinkGate` in the header links to that week's plan through `weeklyFocusHref` of `focus` (Edit Plan, View Plan for a past week); the Summary Cards, their skeleton, the Attention Comparison, its version pills and its no-plan block are parts of `components/ui` typed on `ComparedVersion` (`lib/api/version-attention.ts`), shared with `reflections` (US-08-02-web); the web computes no week, share or deviation, only the Planned sum; the segment layout holds the page column and the Unverified banner of `auth`; the Previous Week by its status (US-07-07-web): `finalization` as the api gives it (an answer whose value does not fit its period is the Load error) alone selects the title badge (`PastWeekBadgeGate`) and the notice above the cards (`PastWeekNotice`: the not finalized or finalized banner, or the line of a week before the first week of use), with or without a plan; without a plan and with time its block links to the Contributions of that week (`contributionListHref` of `contributions`); `ReviewWeekGate` in the header, after the plan link, links to the Reflection page of that week (`reflectionWeekHref` of `reflections`) only while `finalization` is `not_finalized`, with or without a plan or time; after a finalization answered online the return to the page, Back included, shows Finalized without the link and without the line Updated (D-08-03, US-08-11-web); after a save made in this tab (`lib/utils/dashboard-save-store`) the return to the page, Back included, re-reads values asked for before it, also when the save ended while the page was being opened (`src/instrumentation-client.ts` notes the save count at each navigation start, US-08-13-web), and the status line Updated shows for 5 s when what the page draws for the week differs from what this tab last showed (`UpdatedNotice`, `utils/dashboard-read-store`, a server-made `weekSnapshot`; finalization alone does not count); `KeptContent` keeps the output of every gate over a failed background re-read, never over a save or for another week (US-07-08-web) | delivered | EPIC-07, EPIC-08, ADR-014, ADR-019, BR-025, BR-026, D69, D71, D73, D74, D-07-02, D-07-03, D-07-04, D-07-06, D-07-07, D-07-08, D-05-22, D56, D-07-05, D-07-09, D-07-10, D-08-03, D-08-21 |

## For the human

- **Look at:** `use-sign-in-form.ts` and `use-register-form.ts` (a success now loads a whole document),
  `instrumentation-client.ts` (new, runs on every navigation) and the one changed expression of `dashboard-read-store.ts`.
- **One browser failure stays unexplained.** The implementor's first full run failed at `reflection-week.browser-spec.ts:45`
  (Chromium) and its error was not kept. It did not come back in two full runs of REVIEW or in 5 repeats of both cases per browser. The cause is
  not established.
- **Accepted cost (spec):** after a save, Back or Forward to a Dashboard entry not shown before reads the page twice.
- **Commit trailers at acceptance:** `Story: US-07-08-web` and `Defect: escaped`.
