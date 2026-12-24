---
artifact_type: context
story: US-07-08-web
layer: web
version: 2
status: APPROVED
updated_at: 2026-12-23T22:00:08Z
produced_by: context-builder
inputs:
  - { path: docs/stories/epic-07/US-07-08-web/story.md, version: 3 }
rules:
  - { path: AGENTS.md, commit: d1c041a47c54 }
  - { path: apps/web/AGENTS.md, commit: f50d890b4edd }
  - { path: apps/web/docs/web-patterns.md, commit: ad76d6fa7c15 }
  - { path: docs/architecture/module-map.md, commit: 8075fb1d83f7 }
  - { path: apps/web/docs/patterns/01-react-compiler.md, commit: 876a4643c716 }
  - { path: apps/web/docs/patterns/05-context.md, commit: ebf3fb4e7353 }
  - { path: apps/web/docs/patterns/06-suspense.md, commit: 22fe9b2f5f1b }
  - { path: apps/web/docs/patterns/07-bff-errors.md, commit: f50d890b4edd }
  - { path: apps/web/docs/patterns/08-file-roles.md, commit: 103ee8ea68fd }
  - { path: apps/web/docs/patterns/09-styles.md, commit: fd117210bc0b }
  - { path: apps/web/docs/patterns/10-localization.md, commit: b7d90680ec4f }
  - { path: apps/web/docs/patterns/12-tests.md, commit: d1c041a47c54 }
  - { path: apps/web/docs/patterns/13-browser-navigation.md, commit: fab4bf312b3a }
---

# US-07-08-web — Context

## Story in one line

Coming back to the Dashboard always shows fresh values, and after a save made in this tab that really
changed them a status line says Updated for 5 seconds. Two parts look delivered and are not: fresh
values on Back (E1) and a failed background re-read that keeps the values (E2).

## Sources

### docs/product/archipelago-business-requirements.md

#### BR-020

> - **Rule (cont., D41):** The user sets the order of the Focus Goals. The order belongs to the plan of the week, not to a version: a substantive change is a change of the Focus Goals or of a Planned Attention, and a new order alone is saved without a new version.

#### BR-032

> - **Rule:** UI available in English (default) and Ukrainian at first MVP launch; all strings externalized from the start, each with its `en` and `uk` key (`AGENTS.md` §1), and the Ukrainian text is reviewed before launch (EPIC-11 REL-10…13, D68); user-authored content never auto-translated; localization never changes calculations or stored values.

#### FR-039

> - **Acceptance criteria:** Given the user saved a Contribution, a plan or progress, when they return to the Dashboard in the same browser session and the values were recalculated, then a transient "Updated" notice appears and dismisses itself after a few seconds; the first open and a reload never show it (D56).

#### FR-049

>   - Given an action succeeds, then no notification is shown: the result itself is the confirmation (the page opened after a save, the closed dialog with refreshed data, the changed status).

>   - The inline status of a page is not a notification and is not changed by this rule: banners, Saving… / Saved / Save Failed (FR-042), the "Updated" notice (FR-039).

#### NFR-005

> - **Requirement:** WCAG 2.2 AA target; keyboard operation, visible focus, status not conveyed by color alone, accessible charts/tables.

>   - How it is verified (D65, ADR-021): stories started after the foundation story of ADR-021 verify it with browser checks in Playwright (Chromium, Firefox, WebKit), run locally and not in CI; the WebKit pass replaces the manual check of each story, and the manual pass in real Safari (`docs/runbooks/keyboard-verification.md`) is made once per epic, before the epic is accepted. Pages delivered before that story are not backfilled.

#### NFR-006

> - **Requirement:** Responsive web. Login, Add Contribution, Dashboard and Reflection fully usable at 320 px width; no screen has horizontal page scroll at 320 px.

#### NFR-007

> - **Requirement:** Light theme only; white/gray surfaces with orange accent; compact Grafana-inspired hierarchy; orange is not an error color.

#### D56

> - **Decision:** D56 — The "Updated" notice is shown when the user returns to the Dashboard after saving a Contribution, a plan or progress in the same browser session and the values were recalculated. Not on the first open and not on a reload. It dismisses itself after a few seconds. Affects FR-039, EPIC-07.

#### D73

> - **Decision:** D73 — Each Goal of the Focus Goals section shows two durations in the format of D70: the time recorded on it in the selected week (the minutes its Actual share is calculated from) and the time recorded on it in all weeks. The all-time value is the sum of all Contributions of the Goal as it is now, also when the selected week is the Previous Week or is finalized; it is a display value and changes no share, deviation or insight, and the Original/Current choice does not change it. Affects FR-036, EPIC-07 (§5, AD-AC-54).

### docs/epics/EPIC-07_Alignment_Dashboard.md

#### §2 decisions 4, 22

> 4. Automatically refresh data following Contributions, Weekly Plan, or Progress changes and when the Dashboard is reopened.

> 22. Contributions changed before week finalization recalculate Actual and Insights; after finalization historical data are immutable.

#### §3 progress

> - Goal Progress Events and manual progress percentage do not enter attention calculations. Progress changes can trigger a refresh of Goal presentation only.

#### §5 stale values, failed re-read

> - Use accessible text alongside color; Completed/Archived badges remain legible; keyboard-accessible toggles and links; loading/empty/error states should not show stale values as current. A failed background re-read (the return to the tab, a Workspace revision change) keeps the values already shown and shows no toast; a failed re-read after the tab's own save shows the Load error (EPIC-05 D-05-22, BRD FR-049).

#### §5 Auto-refresh and Updated Notice

> Refresh or invalidate dashboard data when relevant Contributions, Weekly Plan, or Progress mutations succeed and when the Dashboard is reopened. Changes to Progress update relevant Goal display only; they do not alter tracked time. **Updated** notice is transient and shown only after an actual relevant data recalculation; do not show it on every page visit, reload, or ordinary initial fetch. **When (BRD D56, FR-039):** the notice is shown when the user returns to the Dashboard after saving a Contribution, a plan or progress in the same browser session and the values were recalculated; not on the first open and not on a reload. It dismisses itself after a few seconds; the exact number of seconds is a UI detail.

#### AD-10

> **AD-10 — Refresh After Data Changes.** Save/edit/delete permitted Contributions or confirm plan → recalculate dependent values → show transient Updated notice only following actual recalculation, on the return to the Dashboard in the same browser session (BRD D56).

#### AD-AC

> - **AD-AC-06:** Relevant data refreshes following mutations and Dashboard reopening.

> - **AD-AC-18:** Progress Events do not alter Actual Attention or Tracked Time.

> - **AD-AC-33:** Permitted pre-finalization edits to historical Contributions recalculate Actual and Insights.

> - **AD-AC-42:** Insights update after relevant data changes.

> - **AD-AC-47:** An `Updated` banner appears only after actual recalculation and is transient, not persistent on reopen: it is shown on the return to the Dashboard after a Contribution, a plan or progress was saved in the same browser session and the values were recalculated, never on the first open or on a reload, and it dismisses itself after a few seconds (BRD D56).

> - **AD-AC-54:** Each Goal of the Focus Goals section shows, in the ADR-020 duration format, the time recorded on it in the selected week — the minutes its Actual share is calculated from, `0 min` when there are none — and the time recorded on it in all weeks. The all-time value is the sum of all Contributions of the Goal as it is now, also for the Previous Week and for a finalized week; it changes no share, deviation or insight, and the Original/Current choice does not change it (BRD D73).

#### §8 screens 12, 16

> | 12 | `/dashboard?period=previous` | Alignment Dashboard | Previous Week — Updated Actual | Approved; Updated notice only immediately after actual recalculation |

> | 16 | `/dashboard?period=current` | Alignment Dashboard | Auto-refresh / Updated Data | Approved; transient notice only following recalculation |

#### §10 edge cases 14, 15, 18

> 14. Changes to Progress without Contributions do not change Actual Attention.

> 15. A browser reload or normal navigation does not create a false Updated notice.

> 18. Contribution edits move time between Goals or weeks; recompute only affected, still-editable weeks, honoring EPIC-04 and finalization constraints.

#### §11 Updated, failed fetch

> - Ensure transient Updated notification follows a real successful data refresh and is not shown for initial load or a reload (BRD D56).

> - Include loading, permission-denied, and recoverable server-error states; do not misrepresent a failed fetch as No Actual Data.

### docs/adr/ADR-001-web-testing.md

#### Decision — what a web story tests

>    - custom hooks via `renderHook`, including TanStack Query hooks with a test `QueryClient`;

>    - components with behavior (validation messages, disabled states, empty/error states),
>      queried by role and accessible name, not by CSS class;

### docs/adr/ADR-021-browser-checks-for-web-stories.md

#### Decision 2, 3

> 2. A web story that adds or changes a page or a dialog has, in its AC → test matrix, one browser
>    check row per rule that `jsdom` cannot show:

>    - **NFR-006:** at a 320 px viewport, in `en` and `uk`, each UI state the spec lists has
>      `document.documentElement.scrollWidth <= clientWidth`;

>    - **NFR-005:** the keyboard path the spec's Accessibility row states — where the focus is
>      after each step — in all three projects.

> 3. `TEST_FIRST` writes these checks red, `IMPLEMENTATION` makes them green, `REVIEW` runs
>    `test:browser` with the web checks. A browser check replaces the manual check of the same AC;
>    what still needs a person (a real provider, a judgement of the look) stays a manual check.

### docs/design/README.md

#### Precedence of the HTML mockups

> - **Precedence is unchanged:** BRD → epic → PRD decide behavior. The HTML mockup decides layout,
>   component choice, spacing and copy where those documents are silent. A note marked
>   **PROPOSAL** is not approved until the story's clarification confirms it.

#### Foundations — Messages

> - **Messages.** A toast (top right, just below the header, on every page; D-02-14) reports a
>   failed action only and disappears after 10 seconds (pause on hover and focus, Close stays); a
>   success shows no toast and no mockup draws one (BRD FR-049). A failure of a confirmation is
>   shown inside its dialog. A banner reports a lasting state of the page and may carry one link
>   under its text; a state block (icon, title, text, optional action) replaces the content for
>   Empty and load Error, and skeleton rows for Loading.

#### Foundations — Mobile

> - **Mobile.** The design is supported from 320 px (BRD NFR-006, D33): one column below `sm`, no
>   horizontal page scroll at 320 px on any screen. Every mockup is checked at 320, 360, 640, 1024
>   and 1440 px. A table that does not fit hides columns and shows their values as a muted line
>   under the name; the widths count the sidebar (the content column is 480 px wide at a 768 px
>   viewport).

#### EPIC-07 — Updated notice

> - The Updated notice is a status line under the period switch that disappears after 5 seconds
>   and has no Close control.

### docs/stories/epic-05/decisions.md

#### D-05-18

> - **Status:** DECIDED

> - **Decision:** Pages re-read their data so that a change made in another tab, browser or device
>   becomes visible: (1) on return to the tab — `visibilitychange` to visible, window `focus`,
>   `online`, `pageshow`; (2) while the tab is visible, when the Workspace revision changed — a
>   cheap poll of the revision about every 5 seconds through a BFF `GET` (interval: D-05-24). A
>   re-read invalidates the TanStack queries and runs `router.refresh()` in a transition for the
>   server-read parts. The global `QueryClient` default `refetchOnWindowFocus` stays `false`.
>   **Amends D-03-42** (EPIC-03, not edited here): "except the return/revision re-read done by one
>   listener in the (protected) layout".

#### D-05-19

> - **Status:** DECIDED

> - **Decision:** The `router.refresh()` of a re-read is held while the tab has unsaved changes
>   (the leave guard armed), any modal dialog is open (a form or a confirmation), or a mutation or
>   a hook's own re-read is pending; it runs once when all of them have ended. TanStack queries are
>   not held. A clean Edit Goal or Edit Project page is refreshed: its form is keyed by `version`
>   and remounts with the fresh values. Without the hold, Edit forms lose typed input
>   (`key={version}` in `edit-goal.tsx`, `edit-project.tsx`).

#### D-05-20

> - **Status:** DECIDED

> - **Decision:** The Workspace revision is a column on `app.workspaces`, bumped by a PostgreSQL
>   trigger on every table of schema `app` that has `workspace_id` (ADR-011), in the writer's
>   transaction. An integration test reads the catalog and fails when a table with `workspace_id`
>   has no revision trigger. The revision is read through the `workspaces` module contract. The
>   trigger writes into the `workspaces` module's table from other modules' tables; this decision
>   allows exactly that. The migration touches existing tables: risk high.

#### D-05-22

> - **Status:** DECIDED

> - **Question:** A failed background re-read keeps the data already shown instead of replacing it
>   with the error block (`hooks/use-paged-list.ts`,
>   `features/contributions/hooks/use-goal-contributions.ts`). Does that also apply to the re-read
>   after the tab's own mutation (a save or delete in this tab), or does that one show the error
>   block as today?

> - **Decision:** No. Only a failed **background** re-read (the return/revision re-read) keeps the
>   data shown; a failed re-read after the tab's own mutation (save, delete, restore) shows the
>   error block as today, since the rows are known to be out of date. A failed background re-read
>   shows no toast (FR-049).

### docs/stories/epic-07/decisions.md

#### D-07-01

>   4. Every web story verifies its own keyboard use and 320 px width with browser checks (ADR-021);
>      the pass in real Safari is the last story (US-07-01-ops, `track: manual`).

#### D-07-05

> - **Status:** DECIDED

> - **Decision:** No. Updated is shown only after a save made in this same tab; a save in another tab
>   of the browser does not count, although the figures are re-read either way (D-05-18). This is how
>   "in the same browser session" of D56 and AD-AC-47 is read. Option (a) of the question.

#### D-07-09

> - **Status:** DECIDED

> - **Decision:** Updated is shown only when the data of the shown week after the re-read really
>   differ from those shown before the save. A save that changed nothing in the shown week gives no
>   notice. This is how "the values were recalculated" of D56 and AD-AC-47 is read; it applies
>   together with D-07-05. Option (b) of the question.

#### D-07-10

> - **Status:** DECIDED

> - **Decision:** Yes. "The data of the shown week" of D-07-09 are everything the Dashboard shows for
>   that week: its time, plan and attention, and also each Goal's time in all weeks, its progress,
>   name, state and the order of the rows. After a save in this tab (D-07-05) any difference in them
>   gives the notice. Option (a) of the question.

## Existing code

Paths under `apps/web/src/` unless they start otherwise; `an/` = `features/analytics/`.

**What is missing today** (read from the code, Next.js 16.4.5; not run in a browser):

| # | Fact | Where |
| --- | --- | --- |
| E1 | **Back can show the old values.** On Back and Forward the router restores the page it kept, however old. Only a `router.refresh()` anywhere (or a Server Function) drops what it kept. The plan forms on Weekly Focus and Update Progress call it after a save; Contribution create, edit and delete only invalidate TanStack queries. The revision poll does not help: the tab's own mutation resets its baseline and the next answer is adopted without a re-read. So after a Contribution save, Back shows the old Dashboard until the next focus or visibility trigger. A `Link` reads again (`staleTimes` is not set) | `node_modules/next/dist/client/components/segment-cache/bfcache.js`, `router-reducer/reducers/refresh-reducer.js`; `components/layout/page-reread-listener/`; US-07-01-web spec, "Change of the period", hands it to this story |
| E2 | **A failed background re-read replaces the values.** `requireDashboard` gives `null` for every failure, and each gate then draws its failed state: `DashboardGate` the Load error, `WeekRangeGate`, `PlanLinkGate` and `PastWeekBadgeGate` nothing. In a Current Week without a plan and without time, a failed `requireNextStep` read is a Load error too. AC-4 needs all these parts to stay as shown | `an/utils/require-dashboard.ts`, `an/components/*-gate/` |

**What the story touches or reuses:**

| What | Where | Use |
| --- | --- | --- |
| Page: header, pills, body | `app/[locale]/(protected)/dashboard/page.tsx` | the notice stands between `PeriodPills` and the body's `PeriodBoundary` |
| `getDashboard`, `DashboardWeek` | `lib/api/get-dashboard.ts` | the one read of the page, reduced to the fields it shows; `weekStart` names the week. No new endpoint, error or vector set |
| `DashboardSections` | `an/components/dashboard-gate/` | holds the Current / Original choice, which a re-read keeps |
| `PageRereadListener` | `components/layout/page-reread-listener/` | the delivered re-read on return and on a changed revision, with its holds; one refresh at a time |
| `page-reread-store.ts` | `lib/utils/` | example of a small module store read with `useSyncExternalStore`: lives in the tab, gone on a reload |
| `useRefreshTransition`, `useRetryLoad` | `hooks/` | a page's own `router.refresh()`; Try again of the Load error |
| `useBackgroundFailure` | `hooks/` | TanStack queries only: it does not solve E2 |
| `ContributionSavedRegion` | `features/contributions/components/contribution-saved-region/` | example: a `role="status"` region mounted outside `<Suspense>`, so the line is announced when it appears; `empty:-mt-6` cancels the column gap |
| `useSavedContributionState` | `features/contributions/hooks/` | example: cleared in a layout-effect cleanup, so a page kept by Activity does not come back with an old line |
| `.notice-line`, `.line-icon` | `styles/components.css` | the line of the mockup |
| `dashboardWeek()` | `test/fixtures/dashboard-week.ts` | the read in component tests |
| `signUp`, `bffCall`, `dashboardData`, `previousWeekTime` | `apps/web/e2e/` | see R8 |

**Success paths of the saves** (each hook has one place where the outcome is known):

| Save | Hook | Successful outcome |
| --- | --- | --- |
| Contribution create (list, Goal Details) | `features/contributions/hooks/use-contribution-form.ts` | `created` (also the repeat of a stored save) |
| Contribution edit | `…/use-edit-contribution-form.ts` | `updated` |
| Contribution delete | `…/use-delete-contribution-state.ts` | `deleted`; after Activity hid the page `confirm()` returns before it acts, but the entry is deleted |
| Plan confirm and save (Weekly Focus, onboarding step 3) | `features/focus/hooks/use-plan-form.ts` | `confirmed`, `saved` |
| Progress | `features/goals/hooks/use-update-progress-form.ts` | `updated` |

**Specs the change may make wrong:** `dashboard/page.spec.tsx` (order and number of the page's parts);
`features/i18n/utils/app-shell-messages.spec.ts` (compares the whole `dashboard` object);
`an/components/dashboard-gate/index.spec.tsx` and `dashboard-sections.spec.tsx` (query one or no
`status`), only if the notice is drawn inside the gate.

## Answered by the repository

| # | Question | Answer | Source |
| --- | --- | --- | --- |
| R1 | Which actions are a save? | The five of the table above. Complete, Reopen, Archive, Restore, a rename or another edit of a Goal or Project are not | D56; AD-10; story Notes |
| R2 | How long does "this tab" last? | Until the page is loaded anew: a reload forgets the save and the values shown before it, so it gives no notice | D-07-05; D56 |
| R3 | Copy, look and place? | "**Updated.** The values include your latest changes." / «**Оновлено.** Значення враховують ваші останні зміни.»; `p.notice-line border-success bg-success-soft`, icon `circle-check` in `text-success`; under the period pills, above the banner or line of a past week. New keys under `dashboard` | mockup `dashboard.js` → `updatedNotice`, `page`; README → EPIC-07 |
| R4 | Is it a toast? Does it pause on hover? | No. It is an inline status of the page; the 10 seconds, the pause and Close belong to error notifications | FR-039, FR-049; README |
| R5 | What if the user leaves within the 5 seconds? | It does not come back on the next return: one save gives at most one notice, and Activity must not restore it | AC-3; `useSavedContributionState` |
| R6 | A failed read on a return by `Link` with nothing saved? | The Load error, as today: it is a navigation, not a background re-read. An ended session redirects as today in every case | epic §5; D-05-22; pattern 06 |
| R7 | Does the notice move the focus or add a control? | No. It is announced through `role="status"` and has nothing to focus | AC-2; NFR-005 |
| R8 | How does a browser check make a save? | "In this tab" needs the page's own form: `bffCall` posts past the hooks, so it stands for a save made elsewhere (fresh values, no notice). A new account reaches the Current Week with a plan and time, and a Previous Week before its first week | `e2e/dashboard-data.ts`; pattern 12 |
| R9 | Is an order-only save of a plan visible here? | Yes: it writes no version, but the rows of the Dashboard follow the plan's order. Whether it counts is part of Q1 | BR-020 (D41); `get-week-attention.int-spec.ts` |

## Questions for the human

### Q1 [acceptance] — blocking: which changes count as "the data of the shown week" (D-07-10)

- **Question:** After a save in this tab, does any difference in what the Dashboard shows for that week
  give the notice, or only a difference in the week's own time, plan and attention? (a) anything shown:
  also a Goal's time in all weeks, its progress, name, state and the order of the rows; (b) not the time
  in all weeks.
- **Why it matters:** it is what the comparison compares, and the cases of the tests. Progress changes no
  time, plan or attention (AD-AC-18), yet D56 names a progress save as a reason for the notice, so a
  strict reading "only the week's time and plan" would contradict D56.
- **Recommended:** (a). The user sees a figure change and the notice explains it; one comparison of the
  whole answer is the simplest rule. A rename alone still gives nothing, since it is not a save (R1).

### Q2 [acceptance] — blocking: returning to the other period

- **Question:** The user looks at Previous Week, saves, and comes back by the sidebar link to Current
  Week. What are the values compared with, and is the save then used up?
- **Why it matters:** AC-2 compares with the values shown before the save, AC-3 forbids a notice on a
  change of period and allows one per save. It fixes what is remembered and when it is forgotten.
- **Recommended:** compare with the last values shown in this tab for the same week; if that week was not
  shown before the save, no notice. The first successful read on the return uses the save up, with or
  without a notice, so a later change of period gives none. A change of period also removes a notice that
  is still shown.

### Q3 [states]: Try again after a failed return

- **Question:** The read on the return after a save fails (Load error), then Try again brings the changed
  values. Does the notice appear?
- **Why it matters:** AC-4 says only that the failed read gives no notice; it decides whether a failure
  uses the save up.
- **Recommended:** yes. The save was not reported yet, the values differ from those shown before it, and
  it is still one notice per save. It follows from Q2: only a successful read uses the save up.

### Q4 [acceptance]: a save here without effect, together with a change from another tab

- **Question:** A save in this tab changes nothing in the shown week, but before the return another tab or
  device changed it. Does the notice appear?
- **Why it matters:** AC-3 says that neither gives a notice; the page can compare values, but it cannot
  tell whose save changed them.
- **Recommended:** yes, accept the notice in this rare overlap: there was a save here (D-07-05) and the
  values differ (D-07-09).

## Needs an ADR

None.

## Drift

- US-07-07-web `spec.md` → Out of scope calls "a failed background re-read keeps the values shown"
  delivered. It is not (E2): US-07-01-web decided the opposite for its gates (`context.md` R15). The epic
  (§5, 2026-12-23) and AC-4 win, so this story builds it for the Dashboard. Other pages read in gates stay
  as they are.
- The backlog calls AC-1 "on top of the delivered return re-read". That re-read covers the tab, not Back
  after a Contribution save (E1).
- The deferred manual check of `US-07-01-web/tests.md` (AC-6) reaches the Load error by a reload and warns
  that a return to the window may re-read first. Its reload still works; a failed return re-read over shown
  values no longer gives the Load error after this story.
- AD-AC-47 says "banner"; the README, approved later, makes it a status line without Close.

## Mockups (web)

Under `docs/design/mockups/epic-07-alignment-dashboard/`; markup and texts in `dashboard.js` →
`updatedNotice()`, place in `page()`.

| File | State |
| --- | --- |
| `01-dashboard.html` | `updated` (16 Updated Data) |
| `09-dashboard-previous.html` | `updated` (12 Previous Week — Updated Actual); its banner texts and Review Week are superseded by US-07-07-web and D-07-02 |
