---
artifact_type: context
story: US-07-01-ops
layer: ops
version: 1
status: APPROVED
updated_at: 2026-12-24T00:14:33Z
produced_by: context-builder
inputs:
  - { path: docs/stories/epic-07/US-07-01-ops/story.md, version: 2 }
rules:
  - { path: AGENTS.md, commit: d1c041a47c54 }
  - { path: infra/AGENTS.md, commit: d1c041a47c54 }
---

# US-07-01-ops — Context

## Story in one line

Add a Dashboard group to `docs/runbooks/keyboard-verification.md` (keyboard rows, 320 px rows in `en`
and `uk`, data made in the application, the four checks the web stories deferred), and have the owner
run it once in real Safari before EPIC-07 is accepted. Track `manual`; no app code.

## Sources

### docs/product/archipelago-business-requirements.md

#### NFR-005

> - **Requirement:** WCAG 2.2 AA target; keyboard operation, visible focus, status not conveyed by color alone, accessible charts/tables.

>   - Dialogs: while a dialog is open the focus stays inside it and the page behind it cannot be reached; when it closes, the focus returns to the control that opened it, or to the page title when that control no longer exists.
>   - Tables: a data table is a semantic table with a name, column headers and a row header (the name of the row's item); its links and actions are reached with Tab. Cells are not navigated with arrow keys.
>   - Browsers: keyboard operation is verified in the current versions of Chrome, Safari and Firefox.
>   - How it is verified (D65, ADR-021): stories started after the foundation story of ADR-021 verify it with browser checks in Playwright (Chromium, Firefox, WebKit), run locally and not in CI; the WebKit pass replaces the manual check of each story, and the manual pass in real Safari (`docs/runbooks/keyboard-verification.md`) is made once per epic, before the epic is accepted. Pages delivered before that story are not backfilled.

#### NFR-006

> - **Requirement:** Responsive web. Login, Add Contribution, Dashboard and Reflection fully usable at 320 px width; no screen has horizontal page scroll at 320 px.

#### BR-032

> - **Rule:** UI available in English (default) and Ukrainian at first MVP launch; all strings externalized from the start, each with its `en` and `uk` key (`AGENTS.md` §1), and the Ukrainian text is reviewed before launch (EPIC-11 REL-10…13, D68); user-authored content never auto-translated; localization never changes calculations or stored values.

#### BR-014

> - **Rule:** Current Goal Active (not Completed, not Archived) and current Project Active; target week unfinalized; for dates on/after Goal creation the Goal must have been Active and not archived during part of that date; for dates before Goal creation the historical check is waived (approved exception).

#### BR-020

> - **Rule:** Plans only for current and future weeks; past weeks read-only even if not finalized; no retrospective Original Plan. First Confirm = Original v1 = Current v1; each substantive Save Changes = new immutable version (unchanged save disabled). Stale concurrent saves rejected.
> - **Rule (cont., D40):** A plan can be created or changed for the current week and for at most the 4 weeks after it; a later week cannot be planned until it comes within that range. The range moves with the current week (BR-018). Past weeks can be opened without a limit.

#### BR-025

> - **Rule:** No confirmed version → Focus/Unplanned/Deviation unavailable ("—"), never "100% Unplanned". trackedMinutes = 0 → "No Actual Data", never 0%. A planned Goal shows 0.0% Actual only when trackedMinutes > 0. Unplanned row Δ is "—".

#### BR-026

> - **Rule:** Compute from exact integer minutes; display % and pp to one decimal; never adjust a row to force 100.0%; explain rounding differences in a tooltip. A share that is not zero and rounds to 0.0% reads "<0.1%" (owner, 2026-12-15; EPIC-06 §12).

#### FR-049

>   - Given an action succeeds, then no notification is shown: the result itself is the confirmation (the page opened after a save, the closed dialog with refreshed data, the changed status).
>   - The inline status of a page is not a notification and is not changed by this rule: banners, Saving… / Saved / Save Failed (FR-042), the "Updated" notice (FR-039).

#### FR-050, form in a dialog

>   - Given a create or edit form in a dialog (Add / Edit Contribution, Update Progress) whose values differ from the ones it opened with, when the user closes the dialog by Esc, a click outside it or its close control, or starts to leave the page, then the same Unsaved Changes dialog is shown; the **Cancel** button of the form closes the dialog without a question (D35).

#### D56

> - **Decision:** D56 — The "Updated" notice is shown when the user returns to the Dashboard after saving a Contribution, a plan or progress in the same browser session and the values were recalculated. Not on the first open and not on a reload. It dismisses itself after a few seconds. Affects FR-039, EPIC-07.

#### D57

> - **Decision:** D57 — Add Contribution on the Dashboard navigates to `/contributions` with the Add Contribution dialog open. No dialog on the Dashboard. Affects FR-038, FR-022, EPIC-07.

#### D58

> - **Decision:** D58 — Dashboard with a Project and no Goal: the empty state (EPIC-07 screen 06) names the Project (when there is one) or the number of Projects and offers Create First Goal. No Projects panel (A7 stays). Affects FR-038, FR-007, EPIC-07.

#### D65

> - **Decision:** D65 — ADR-021 is Accepted (option A, Playwright with Chromium, Firefox, WebKit). A WebKit pass replaces the manual check of each story, and `docs/runbooks/keyboard-verification.md` stays for real Safari once per epic, before the epic is accepted; the checks run locally only, not in CI; the foundation story delivers the tool and one sample check, and only stories started after it write browser checks (delivered pages are not backfilled). Replaces "automated browser tests are considered at EPIC-11" (D39, the decisions of EPIC-03). Affects NFR-005, ADR-021, ADR-001, EPIC-11.

#### D69

> - **Decision:** D69 — When the Previous Week is before the first week of use, the Dashboard shows its Tracked Time and neither a finalization status nor Review Week. Affects FR-038, EPIC-07 (§5, AD-AC-09, AD-AC-53).

### docs/epics/EPIC-07_Alignment_Dashboard.md

#### §5 Load error and failed re-read

> - Use accessible text alongside color; Completed/Archived badges remain legible; keyboard-accessible toggles and links; loading/empty/error states should not show stale values as current. A failed background re-read (the return to the tab, a Workspace revision change) keeps the values already shown and shows no toast; a failed re-read after the tab's own save shows the Load error (EPIC-05 D-05-22, BRD FR-049).

#### §5 CTA eligibility

> **CTA eligibility correction (Screen 06):** Show **Add Contribution** only if there is an eligible Goal for contribution creation. **Add Contribution** navigates to `/contributions` with the Add Contribution dialog open; the Dashboard has no dialog of its own (BRD D57). If none exists, guide the user to create a Project/Goal (e.g., **Create First Project** when no Project exists). With a Project and no Goal, the empty state names the Project (when there is one) or the number of Projects and offers **Create First Goal**; there is no Projects panel (BRD D58; A7). The Create Weekly Plan CTA must respect EPIC-06 eligibility; it must not promise a valid plan without selectable Goals.

#### AD-AC-03

> - **AD-AC-03:** User can select Current or Previous Week; the selection is reflected in URL and survives refresh/Back/Forward.

#### AD-AC-07, AD-AC-08

> - **AD-AC-07:** Focus Goal links open Goal Details.
> - **AD-AC-08:** Edit Plan opens Weekly Focus with selected week context and obeys past-week restrictions.

#### AD-AC-20…22

> - **AD-AC-20:** Original Plan vs Actual is selectable.
> - **AD-AC-21:** Switching baselines updates Planned values, snapshot membership, Focus/Unplanned aggregates, Goal rows, and insights; raw Contributions and Tracked Time remain unchanged.
> - **AD-AC-22:** All Goals in selected confirmed snapshot remain visible, including Completed/Archived.

#### AD-AC-25…32

> - **AD-AC-25:** No plan + Contributions shows Tracked Time and No Weekly Plan.
> - **AD-AC-26:** No plan leaves Focus/Unplanned percentages and comparisons unavailable.
> - **AD-AC-27:** No plan + no Contributions shows Empty Dashboard.
> - **AD-AC-28:** Current-week empty state offers a Weekly Focus creation route, subject to Goal eligibility.
> - **AD-AC-29:** Add Contribution CTA appears only with an eligible Goal; otherwise offer relevant Project/Goal onboarding.
> - **AD-AC-30:** Confirmed plan + no Contributions shows Planned but No Actual Data for Actual, Focus/Unplanned, and Δ.
> - **AD-AC-31:** Previous Week without confirmed plan shows historical Contributions and no retrospective Create Plan.
> - **AD-AC-32:** Previous Week differentiates Not Finalized and Finalized statuses.

#### AD-AC-44

> - **AD-AC-44:** Summary percentages derive from exact minutes; tooltip explains independent display rounding differences.

#### AD-AC-45

> - **AD-AC-45:** Display no more than four insights, ordered Missing Activity → Underallocated → Unplanned → descending absolute deviations.

#### AD-AC-47

> - **AD-AC-47:** An `Updated` banner appears only after actual recalculation and is transient, not persistent on reopen: it is shown on the return to the Dashboard after a Contribution, a plan or progress was saved in the same browser session and the values were recalculated, never on the first open or on a reload, and it dismisses itself after a few seconds (BRD D56).

#### AD-AC-51…53

> - **AD-AC-51:** Add Contribution on the Dashboard opens `/contributions` with the Add Contribution dialog open; the Dashboard shows no Add Contribution dialog (BRD D57).
> - **AD-AC-52:** With at least one Project and no Goal, the empty state (state 06) names the Project when there is one, or the number of Projects when there are several, and offers Create First Goal; no Projects panel is shown (BRD D58; EPIC-01 ONB-AC-26).
> - **AD-AC-53:** When the Previous Week is before the first week of use (BRD D61), the Dashboard shows its Tracked Time, no finalization status and no Review Week (BRD D69).

#### AD-AC-54

> - **AD-AC-54:** Each Goal of the Focus Goals section shows, in the ADR-020 duration format, the time recorded on it in the selected week — the minutes its Actual share is calculated from, `0 min` when there are none — and the time recorded on it in all weeks. The all-time value is the sum of all Contributions of the Goal as it is now, also for the Previous Week and for a finalized week; it changes no share, deviation or insight, and the Original/Current choice does not change it (BRD D73).

#### Mobile gate

> Responsive web, no native app. The Dashboard must be fully usable at 320 px width; no screen has horizontal page scroll at 320 px. Desktop mockups stay the visual reference; no separate mobile mockups are required.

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

#### Answers of the owner — browsers

> - **Browsers:** a WebKit pass replaces the manual check of each story.
>   `docs/runbooks/keyboard-verification.md` stays for real Safari, run once per epic, before the
>   epic is accepted.

### docs/stories/epic-07/decisions.md

#### D-07-01, item 4

>   4. Every web story verifies its own keyboard use and 320 px width with browser checks (ADR-021);
>      the pass in real Safari is the last story (US-07-01-ops, `track: manual`).

#### D-07-02

> - **Decision:** The Dashboard is delivered before Reflection (epic §11). No story here draws Review
>   Week, not even disabled: AD-AC-09, AD-14 and the Reflection part of decision 28 are completed in
>   EPIC-08. The Finalized status of the Previous Week (AD-AC-32, AD-AC-34, state 10) is built here
>   and tested on weeks whose `finalized_at` the test sets, as in D-06-02; EPIC-08 proves it on a
>   really finalized week.

#### D-07-04

> - **Decision:** In a Current Week without a plan and without Contributions, a Workspace that has
>   Projects of which none is Active gets one Empty Dashboard block that links to Projects, where a
>   Project can be restored or created. The block stands whether or not Goals exist: with every
>   Project archived no Goal can be created, reopened or restored (BR-009, BR-011), so neither
>   Create First Goal (D58) nor the link to Goals is offered. The block that links to Goals when no
>   Goal is eligible covers only a Workspace with an Active Project. Option (b) of the question,
>   chosen by the owner at the clarification of US-07-06-web (Q1, 2026-12-23).

#### D-07-05

> - **Decision:** No. Updated is shown only after a save made in this same tab; a save in another tab
>   of the browser does not count, although the figures are re-read either way (D-05-18). This is how
>   "in the same browser session" of D56 and AD-AC-47 is read. Option (a) of the question.

#### D-07-08

> - **Decision:** On the Dashboard the Needs Review badge stands in the Total row of the Attention
>   Comparison and is shown only while the Planned total of the chosen version is below 100%. The
>   second reason of BR-019 (D44), an inactive Goal in the Current Plan of the current or a future
>   week, is not shown as Needs Review on the Dashboard: the inactive Goals carry their own badges in
>   the rows, and the full mark with its reasons stays on Weekly Focus. The Dashboard answer needs no
>   flag for it and the web makes no second request.

#### D-07-09

> - **Decision:** Updated is shown only when the data of the shown week after the re-read really
>   differ from those shown before the save. A save that changed nothing in the shown week gives no
>   notice. This is how "the values were recalculated" of D56 and AD-AC-47 is read; it applies
>   together with D-07-05. Option (b) of the question.

#### D-07-10

> - **Decision:** Yes. "The data of the shown week" of D-07-09 are everything the Dashboard shows for
>   that week: its time, plan and attention, and also each Goal's time in all weeks, its progress,
>   name, state and the order of the rows. After a save in this tab (D-07-05) any difference in them
>   gives the notice. Option (a) of the question.

### docs/stories/epic-05/decisions.md

#### D-05-22

> - **Decision:** No. Only a failed **background** re-read (the return/revision re-read) keeps the
>   data shown; a failed re-read after the tab's own mutation (save, delete, restore) shows the
>   error block as today, since the rows are known to be out of date. A failed background re-read
>   shows no toast (FR-049).

### docs/design/README.md

#### EPIC-07 decisions of the mockups

> - The period switch is two pill links under the page header (Foundations → Filters in the URL);
>   there are no ‹ › arrows around the date range (A6 only limits what such arrows may do).
> - The baseline switch is the two pills of the Weekly Focus Comparison tab, Current Plan v\<n> /
>   Original Plan v1, in the Attention Comparison heading; with one confirmed version it is not
>   drawn; without a confirmed plan both pills are drawn disabled (decision 24).

> - Without a confirmed plan the Focus Goals and Insights sections are not rendered; with a plan
>   and no valid insight the Insights section says so in one line.
> - For a past week the plan link reads **View Plan** instead of Edit Plan.
> - The Updated notice is a status line under the period switch that disappears after 5 seconds
>   and has no Close control.

> - Empty Dashboard with Goals of which none is eligible (all Completed or archived): a block
>   that links to Goals, with neither Create Weekly Plan nor Add Contribution.

### docs/stories/epic-07/US-07-01-web/tests.md

#### US-07-01-web — AC-6

> | 6 | Run `pnpm db:up` and `pnpm dev`; sign in with an account that has a confirmed plan this week. Set the window to 320 px wide. Stop only the api, reload `/en/dashboard`. Tab to "Try again" and press Enter. Start the api again, return to the browser and press Enter on "Try again" once the api is up (a return to the window may re-read first; then stop the api and repeat). Repeat on `/uk/dashboard` ("Спробувати ще раз"). | Load error: title, text, Try again, no date range, no value, no toast; no horizontal scroll. After the failed retry the focus stays on Try again. After the api is back the three cards show and the focus is on the page title. | A screenshot and the focused element after each step, per locale |

### docs/stories/epic-07/US-07-02-web/tests.md

#### US-07-02-web — AC-7

> | 7 | Run `pnpm db:up` and `pnpm dev`; sign in with an account that has a confirmed plan this week. Set the window to 320 px wide. Stop only the api and reload `/en/dashboard`. Repeat on `/uk/dashboard`. Same block as the row of `US-07-01-web/tests.md`. | One Load error (title, text, Try again) in place of cards and comparison; no table, pill or plan link; no horizontal scroll. After the api is back, Try again shows cards and comparison. | A screenshot per locale, before and after |

### docs/stories/epic-07/US-07-03-web/tests.md

#### US-07-03-web — AC-6

> | 6 | Run `pnpm db:up` and `pnpm dev`; sign in with an account that has a confirmed plan this week. Set the window to 320 px wide. Stop only the api and reload `/en/dashboard`. Repeat on `/uk/dashboard`. Same block as the rows of `US-07-01-web/tests.md` and `US-07-02-web/tests.md`: run once. | One Load error (title, text, Try again) in place of cards, comparison and Focus Goals; no table, pill or plan link; no horizontal scroll. After the api is back, Try again shows all three sections. | A screenshot per locale, before and after |

### docs/stories/epic-07/US-07-07-web/tests.md

#### US-07-07-web — AC-1

> | AC-1 | Sign in with an account created before the previous week, whose previous week has a confirmed plan and is not finalized. Set the viewport to 320 px. Open `/en/dashboard?period=previous`, then `/uk/dashboard?period=previous`, and scroll to the end. | The badge "Past week · Not finalized" / «Минулий тиждень · Не фіналізовано», the not finalized banner and every figure of the cards, comparison, Focus Goals and Insights are readable; the page has no horizontal scroll. | One screenshot per language, and `scrollWidth` and `clientWidth` of the document |

## Existing code

| What | Where | Use |
| --- | --- | --- |
| The runbook: rule list and story clauses l. 1–5; §1 purpose, a scope paragraph per pass, Columns, the 24 smoke rows, marks `B` / `C`; §2 S-1 to S-5; §3 P-1 to P-24 and weeks E, O, CP; §4 conventions; §5 groups M to SR, one "Re-run (story)" table per pass, "Deferred rows" table; §6 results template | `docs/runbooks/keyboard-verification.md` | extend each place, as US-06-16-ops did. No row checks the Dashboard now; free prefixes include `DB` |
| Page order: header (title, badge, range, plan link), period pills, Updated line, then banner, cards, comparison, Focus Goals, insights | `apps/web/src/app/[locale]/(protected)/dashboard/page.tsx`; `apps/web/src/features/analytics/components/dashboard-gate/dashboard-content.tsx` | Tab order of the rows |
| Tab stops with a plan: plan link (Edit Plan; previous week View Plan); Current Week, Previous Week; with two different versions Current Plan v<n>, Original Plan v1; Goal links; Unplanned Goal links; About rounding (only with time); Focus Goals links; insight links | `dashboard-gate/comparison-table.tsx`, `focus-goals-section.tsx`, `insight-item.tsx`; `plan-link-gate/index.tsx` | expected results |
| Insight links, current week only: Underallocated Plan → Edit Plan; Missing Activity → Add Contribution, only with an eligible Goal. The other two kinds have none | `features/analytics/utils/insight-view.ts` | same |
| Next steps without a plan. No time: Create Weekly Plan and Add Contribution (eligible Goal), Create First Project, Create First Goal, Go to Goals, Go to Projects. With time: the No weekly plan block, a next step and "View the contributions of this week"; both version pills disabled | `features/analytics/utils/next-step-view.ts`; `dashboard-gate/empty-dashboard.tsx`, `no-plan-comparison.tsx` | rows of the empty states |
| Previous week without a plan: "View the contributions of that week" only with time above 0 | `no-plan-comparison.tsx` | same |
| Texts, `en` and `uk` | `apps/web/src/features/i18n/messages/{en,uk}.json` → `dashboard`, `focus.comparison`, `focus.plan`, `contributions.add` | copy the expected names from there |
| Add Contribution by the link `/<locale>/contributions?…`: focus on Project; Esc, Close, Cancel or a save → the title of the **Contributions** page; the parameter leaves the URL; no reopening on refresh, Back, Forward | `docs/stories/epic-07/US-07-04-web/spec.md` AC-1, AC-2, AC-4 | "the focus after closing" of AC-1 |
| Updated line: after a save in this tab and a return by link, Back or Forward, only if the shown week differs; under the period pills, 5 s, `role="status"`, takes no focus | dependency spec AC-1 to AC-4, Strings | the Updated row |
| Load error: Try again keeps the focus after a failed retry; after a good one the focus goes to the page title | `features/analytics/hooks/use-dashboard-retry.ts` | the deferred row |
| What the browser checks already prove in Chromium, Firefox, WebKit | `apps/web/e2e/dashboard.browser-spec.ts`, `dashboard-updated.browser-spec.ts`, `add-contribution-link.browser-spec.ts`, `no-horizontal-scroll.browser-spec.ts` | keyboard paths to reuse as steps; no 320 px case has seven Goals, none has a not finalized previous week with a plan |
| Data of the last passes: each browser has its own account; seven Goals WF-1 to WF-7 in Project Focus (WF-7 = 60 letters without a space, WF-6 archived), G-Active, G-Search | `docs/stories/epic-06/US-06-30-ops/implementation.md`; runbook §3 | reuse the Safari account |

## Answered by the repository

| # | Question | Answer | Source |
| --- | --- | --- | --- |
| R1 | Which browsers? | Real Safari only: Safari-on ("Press Tab to highlight…" on) runs the new rows and the changed ones, Safari-default the smoke rows with Option+Tab. Chrome and Firefox are `n/a`. Runbook §1 still says three full columns and "`C` rows run in Chrome at least": this pass's scope paragraph must say otherwise | D65; story AC-3; `infra/AGENTS.md` → Recorded pass |
| R2 | "Full checklist" or only new and changed rows? | New and changed rows; every other row keeps its recorded result, named in the results | `infra/AGENTS.md`, last bullet; story AC-3 |
| R3 | Do the deferred rows give four rows? | Two. The Load error rows of US-07-01, 02 and 03-web are one block, run once per locale at 320 px; US-07-07-web AC-1 is a Previous Week row of AC-2. US-07-04, 05, 06 and 08-web deferred nothing. The "Deferred rows" table maps all four | the rows quoted above; the `tests.md` files |
| R4 | How is only the api stopped? | `pnpm dev` at the root starts both apps, so run `pnpm --filter @archipelago/api dev` and `pnpm --filter @archipelago/web dev` in two terminals and stop the first. A return to the window re-reads the page: when the api is back, that can clear the error before Try again is pressed | `package.json` of the root, api and web; D-05-18; US-07-01-web row |
| R5 | Is an SQL step needed? | No, and AC-4 forbids it. The one finalized week needs SQL (P-13) or EPIC-08, so its look is out | story Notes; D-07-02 |
| R6 | Where do the empty states come from? | New accounts (as P-24), two of them, because a confirmed plan cannot be deleted and a week with a plan never shows an empty state. **A** leaves onboarding on Welcome, never confirms a plan and passes through them in this order: no Project; one; several; an eligible Goal; no active Goal; no active Project; then time without a plan. Its Previous Week is before the first week of use only during the week it is registered (AD-AC-53). **B** finishes the wizard (OB-9, 60%): right after it the week has a plan and no time, which gives No Actual Data, Missing Activity with Add Contribution and Underallocated Plan with Edit Plan, on any day | runbook §3; `next-step-view.ts`; US-07-06-web AC-1 to AC-5 |
| R7 | How is a plan of seven Goals made in the current week? | Edit Plan, add Goals, Save Changes: a new version, so both version pills show too. WF-1 to WF-5, WF-7 and G-Search are Active | BR-020; runbook W-26 |
| R8 | Is evidence a screenshot? | No. In words, per row and locale: page scroll yes / no with `scrollWidth` and `clientWidth`; which figures were readable; what Tab reached; where the focus landed. The owner may keep screenshots; none is committed. A bare "met" is not evidence | runbook §1, §6; US-06-16-ops, US-06-30-ops |
| R9 | Which build? | `93270a2` or later on `epic/07-alignment-dashboard`, dev mode over HTTPS (S-1) | base commit; `README.md` |
| R10 | Who runs it, and a defect? | The owner, asked at IMPLEMENTATION with `NEEDS_HUMAN` and the observations listed up front. A defect is `not met` with its layer, then a web story; never fixed here | story AC-3; `stage-contract.md` → Manual checks |
| R11 | Is a missing Needs Review badge a defect when the plan holds an archived Goal (WF-6)? | No. At a Planned total of 100% the Dashboard shows none, though Weekly Focus does; the Goal carries its own Archived badge | D-07-08 |
| R12 | Is the cross-tab runbook in scope? | No: it has no Dashboard row and the story names only the keyboard runbook. A save in another tab gives no Updated line | `docs/runbooks/cross-tab-reread-verification.md`; D-07-05 |

## Questions for the human

### Q1 [environments] — blocking

- **Question:** When does the pass run? A Previous Week that is not finalized **and has a plan** can
  be shown only from Monday 2026-12-28. Do we split the pass around that Monday?
- **Why it matters:** The US-07-07-web row and AC-2 need that state, and a past week cannot be planned
  (BR-020). Today the previous week is Dec 14 – 20. Nothing recorded shows a plan in it (US-06-16-ops
  W-6 lists it only as not finalized; that row expects "No confirmed plan"). The week Dec 21 – 27 has
  a confirmed plan on the accounts of US-06-30-ops. The epic cannot be accepted before the pass.
- **Recommended:** Reuse the Safari account and split. By Sunday 2026-12-27: save the seven-Goal plan
  in the current week, record time on planned and unplanned Goals, run the current-week rows. From
  Monday 2026-12-28: only the Previous Week rows; nothing else waits (R6). The runbook names the
  weeks by condition, not by date. If the owner finds a plan in Dec 14 – 20, one day is enough. Alternative: only that preparation by
  Sunday and the whole pass from Monday, in one sitting but later.

### Q2 [verification] — blocking

- **Question:** Which existing rows count as "changed by this epic" (AC-3)?
- **Why it matters:** the size of the owner's pass and which old results stay valid.
- **Recommended:** ten rows in Safari-on, from `git diff dev...HEAD -- apps/web/src`: CA-1, CA-7 to
  CA-10 and CL-10 (the Add Contribution dialog has a new owner of its open state and closes when the
  page is hidden); W-22 (About rounding and the version choice moved to shared code); W-24, W-28, W-29
  (cell padding of the plan and comparison tables below 640 px). Also OB-9 and OB-10, which now end on
  the real Dashboard, checked on account B of R6. Safari-default re-runs the smoke rows among
  them, CA-1 and CA-7. Not re-run: W-25 to W-27 (one import moved) and the Edit, Delete and Update
  Progress rows (their saves only report to the Updated notice).

### Q3 [verification] — non-blocking

- **Question:** Which new rows are smoke rows in Safari-default?
- **Why it matters:** the smoke list and its count in runbook §1.
- **Recommended:** four, one per kind of control: a period pill (link), a version pill (button), About
  rounding (button with a Tooltip), Add Contribution opened from the Dashboard (dialog loop and the
  focus after Esc). The list grows from 24 to 28.

### Q4 [scope] — non-blocking

- **Question:** Do the 320 px rows of "an empty state" (AC-2) cover one empty state or all?
- **Why it matters:** the browser checks already measure page scroll for every empty state in both
  languages; a person adds only the judgement that the text is readable.
- **Recommended:** two: the Empty Dashboard with an eligible Goal (two buttons, stacked) and the state
  that names one Project, with a long Project name. The keyboard rows visit the other states at
  1280 px. Account A is unverified, so its first Tab row also names the stops of the
  unverified-email banner, which this epic moved above the title.

### Q5 [manual] — non-blocking

- **Question:** Is the Updated line also listened to once in VoiceOver?
- **Why it matters:** its announcement (`role="status"`) has never been heard by a person; the
  automated checks prove only the markup. AC-1 asks for the notice row, not for speech.
- **Recommended:** yes, one step of that row in Safari-on, as W-11 does.

## Needs an ADR

None.

## Drift

- NFR-005 "Browsers" names Chrome, Safari and Firefox; its D65 bullet and ADR-021 split them: browser
  checks for the engines, this pass for real Safari.
- The deferred Load error rows describe the page of their day ("three cards", "cards and
  comparison"). Now Try again brings back every delivered section, insights included.
- Those rows ask for screenshots; the runbook's words-only rule wins (R8).
- AD-AC-47 says "banner"; the design README → EPIC-07 decides the form: a status line, 5 seconds, no Close.
- D56 and AD-AC-47 say "same browser session"; D-07-05 reads it as this same tab.
