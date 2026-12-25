---
artifact_type: review
story: US-07-08-web
layer: web
version: 3
status: APPROVED
updated_at: 2026-12-24T00:01:18Z
produced_by: story-reviewer
inputs:
  - { path: docs/stories/epic-07/US-07-08-web/story.md, version: 3 }
  - { path: docs/stories/epic-07/US-07-08-web/context.md, version: 2 }
  - { path: docs/stories/epic-07/US-07-08-web/spec.md, version: 3 }
  - { path: docs/stories/epic-07/US-07-08-web/plan.md, version: 1 }
  - { path: docs/stories/epic-07/US-07-08-web/tests.md, version: 1 }
  - { path: docs/stories/epic-07/US-07-08-web/implementation.md, version: 3 }
  - { path: docs/stories/epic-07/US-07-07-web/spec.md, version: 2 }
verdict: PASS
---

# US-07-08-web — Review

## Verdict

PASS — the reload repair (F3) holds, every check passes, every AC is covered, and no blocking finding is left.

Previous blocking findings: F3 **resolved** (F2 since version 2).

## Checks

| Command | Exit | Result |
| --- | --- | --- |
| `pnpm db:up`; both `prisma:generate` | 0 | healthy; clients generated |
| `pnpm format:check` | 0 | clean |
| `pnpm turbo run lint typecheck test build` | 0 | 12 of 12 tasks, 11 from the cache; web 772 files, 14316 tests; api 169 files, 3781 tests; 3 web lint warnings, none in a file of the diff |
| `node scripts/pattern-check.mjs 8075fb1` and `--gate` | 0 | nothing found |
| `pnpm --filter @archipelago/web test:int` | 0 | 22 files, 379 tests |
| `pnpm --filter @archipelago/web test:browser` | 0 | 219 passed in Chromium, Firefox, WebKit; one run, no retry |
| `playwright test dashboard-updated --project=firefox -g "no line after a save" --repeat-each=60` | 0 | 60 passed, the longest 19.5 s |

The browser runs used the `pnpm dev` already listening on port 3000 from this repository's `apps/web`.

## AC coverage

Under `apps/web/src/features/analytics/` unless named.

| AC | Test | Passing |
| --- | --- | --- |
| 1 | `utils/dashboard-read-store.spec.ts` (outdated read), `hooks/use-dashboard-read.spec.tsx`, five mutation hook specs (save signal), `e2e/dashboard-updated` (link, Back, older entry); return to the tab: `e2e/dashboard` "Original stays chosen…" | yes |
| 2 | `components/updated-notice/index.spec.tsx`, `utils/week-snapshot.spec.ts`, `dashboard/page.spec.tsx`, `app-shell-messages.spec.ts`, `e2e/dashboard-updated` (link, Back, 320 px `en` / `uk`) | yes |
| 3 | store spec (first open, equal values, week not shown, no save), snapshot spec, `e2e/dashboard-updated` (save elsewhere, reload) | yes |
| 4 | store spec (two saves, period, hide, saves during a read), notice spec (period, Activity, Strict Mode), `e2e/dashboard-updated` (older entry) | yes |
| 5 | `components/dashboard-gate/dashboard-rereads.spec.tsx` (after a save, Try again), hook spec (a failed outdated answer) | yes |
| 6 | `dashboard-rereads.spec.tsx`, `dashboard-sections.spec.tsx`, the three header gate specs "on a failed re-read" | yes |

13 of the 17 test files match the hashes of `tests.md`. The other four are recorded repairs: the three gate specs (F2, checked in version 2, untouched since) and the browser spec (F3): with its reload line restored it gives its hash of `tests.md` again, so nothing else changed in it. No application file changed since version 1.

## Findings

| # | Severity | Part | File:line | Finding | Fix |
| --- | --- | --- | --- | --- | --- |
| F1 | non-blocking | Test design | `features/analytics/utils/week-snapshot.spec.ts` | No case would fail if the snapshot lost the priority, Planned, shares, deviation or insights. The code holds them all, and the spec's test row does not ask for these cases | Optional: a case each for priority, Planned and insights, when the file is next touched |
| F2 | resolved | Readability | `src/test/report-shown.ts` | The helper `reportShown` now exists once and the three gate specs import it | — |
| F3 | resolved | Test design | `e2e/dashboard-updated.browser-spec.ts:114` | Only the reload is retried with `toPass()`, with a comment why; every assertion stays outside the retry | — |

Judged, no finding: the tone pair `border-success bg-success-soft` in `updated-notice-line.tsx`, noted in `implementation.md`. §9 has the caller add the tone to `.notice-line`. §4: the hook parses the URL with the shared schema.

## Promote

**P1** — `apps/web/docs/patterns/13-browser-navigation.md`, after the "Revision poll" bullet:

```md
- A mutation that saves recorded time, a weekly plan or progress calls `reportDashboardSave()` (`lib/utils/dashboard-save-store.ts`) first in its `onSettled`, for the success outcome only, not after `mutateAsync`: a page hidden by Activity may return before that. Without it Back can show old values and the Updated line is missed. A rename, an archive or a refusal is not a save. (D56, US-07-08-web)
```

Index `web-patterns.md`, row 13, end of "Read it when the story…": add ", or a mutation that saves time, a plan or progress".

**P2** — `docs/architecture/module-map.md`, web features, replace the `analytics` row:

```md
| `analytics` | Alignment Dashboard `/dashboard` (US-07-01-web, US-07-02-web, US-07-03-web, US-07-05-web, US-07-06-web, US-07-07-web, US-07-08-web): `?period=current\|previous` (current without it) in one Zod schema, an invalid value replaced by the bare URL with no api call; `requireDashboard` (`React.cache`, `server-only`) reads `GET /analytics/dashboard` (`lib/api/get-dashboard.ts`) once for all gates of a render, `null` = Load error; every part that waits for that read sits in `PeriodBoundary`, a `<Suspense>` keyed by the period; Current week badge, the api's date range, period pills and the Summary Cards ("—" with the reason without a plan or without time); the Attention Comparison under them: Planned, Actual and the api's Δ per Focus Goal, the Unplanned Attention row and the Total, Needs Review by the Planned sum only (D-07-08); the Focus Goals table under it: each Goal of the chosen version with its Project, Priority, at most one state badge, the week's and the all-time minutes as durations and the manual Progress, the name linking to Goal Details, not drawn without a plan; the Insights under it: the insights of the chosen version as the api gives them (kinds, order, at most four), with texts, rounding and links by the web, one line when there is none, not drawn without a plan; in the current week Underallocated Plan links to the Plan tab, and Missing Activity to Add Contribution (`addContributionHref` of `contributions`) only when an eligible Goal exists: `requireEligibleGoals` of `focus`, a second read made only for that case, once for both versions, whose failure leaves the text without the link; both versions are rendered on the server and `DashboardSections` holds the Current / Original choice (page state, Current after a period change, kept over a page re-read of the same week) for every section that follows the version; without a plan and with time, or in the Previous Week, two disabled pills and a text; in a Current Week without a plan `requireNextStep` (`server-only`) picks the one step that can succeed from `requireEligibleGoals` of `focus`, then `requireAllProjects` and, without time, `requireHasAnyGoal` of `goals`, each read only while the step is open: with time its link and a Contributions link stand in the comparison block, without time the Empty Dashboard replaces every section under the cards (Create Weekly Plan with Add Contribution, Create First Project, Create First Goal, all Goals or all Projects); a failed read leaves the block without the step, or without time is the Load error; `PlanLinkGate` in the header links to that week's plan through `weeklyFocusHref` of `focus` (Edit Plan, View Plan for a past week); the web computes no week, share or deviation, only the Planned sum; the segment layout holds the page column and the Unverified banner of `auth`; the Previous Week by its status (US-07-07-web): `finalization` as the api gives it (an answer whose value does not fit its period is the Load error) alone selects the title badge (`PastWeekBadgeGate`) and the notice above the cards (`PastWeekNotice`: the not finalized or finalized banner, or the line of a week before the first week of use), with or without a plan; without a plan and with time its block links to the Contributions of that week (`contributionListHref` of `contributions`); Review Week comes with EPIC-08 (D-07-02); after a save made in this tab (`lib/utils/dashboard-save-store`) the return to the page, Back included, re-reads values asked for before it, and the status line Updated shows for 5 s when what the page draws for the week differs from what this tab last showed (`UpdatedNotice`, `utils/dashboard-read-store`, a server-made `weekSnapshot`; finalization alone does not count); `KeptContent` keeps the output of every gate over a failed background re-read, never over a save or for another week (US-07-08-web) | delivered | EPIC-07, ADR-014, ADR-019, BR-025, BR-026, D69, D71, D73, D74, D-07-02, D-07-03, D-07-04, D-07-06, D-07-07, D-07-08, D-05-22, D56, D-07-05, D-07-09, D-07-10 |
```

## For the human

- Look at `utils/dashboard-read-store.ts` first: all the timing rules of the spec are there. The rest of the diff reports to it or draws from it.
- Decide, both built as the spec states: **F5 of the spec review**, a change only in `finalization` gives no line (no week can be finalized before EPIC-08, which should revisit it); **F7**, a save that settles between a link click and the page's frame can miss the line and the new values until the next re-read.
- Residual risk, an open point of the spec not run in a browser: with two reads of one entry in flight, an older answer shown first could cost the line; the newer one still brings the values.
- A save that settles while the Dashboard is on screen costs two page re-reads, by design of the spec.
- Run the browser checks alone. The F3 case takes 13–20 s of Playwright's 30 s; beside a full unit run the implementor saw it time out.
- Outside the diff: a timeout inside `signUp` failed 2 of the 5 full browser runs of the three review rounds, each time in Chromium, not in this one. It can fail a later review; worth its own look.
- Failed re-reads are proven only in component tests: a browser cannot make the server's read fail. `tests.md` has no deferred manual checks; real Safari is US-07-01-ops.
