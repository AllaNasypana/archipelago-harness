---
artifact_type: context
story: US-07-06-web
layer: web
version: 2
status: APPROVED
updated_at: 2026-12-23T19:27:59Z
produced_by: context-builder
inputs:
  - { path: docs/stories/epic-07/US-07-06-web/story.md, version: 2 }
rules:
  - { path: AGENTS.md, commit: d1c041a47c54 }
  - { path: apps/web/AGENTS.md, commit: f50d890b4edd }
  - { path: apps/web/docs/web-patterns.md, commit: ad76d6fa7c15 }
  - { path: docs/architecture/module-map.md, commit: fd117210bc0b }
  - { path: apps/web/docs/patterns/06-suspense.md, commit: 22fe9b2f5f1b }
  - { path: apps/web/docs/patterns/07-bff-errors.md, commit: f50d890b4edd }
  - { path: apps/web/docs/patterns/08-file-roles.md, commit: 103ee8ea68fd }
  - { path: apps/web/docs/patterns/09-styles.md, commit: fd117210bc0b }
  - { path: apps/web/docs/patterns/09a-interactive-elements.md, commit: a57a1cc18dac }
  - { path: apps/web/docs/patterns/10-localization.md, commit: b7d90680ec4f }
  - { path: apps/web/docs/patterns/12-tests.md, commit: d1c041a47c54 }
---

# US-07-06-web — Context

## Story in one line

A Current Week without a confirmed plan offers the one next step that can succeed: with tracked time,
Create Weekly Plan inside the comparison block; without time, one Empty Dashboard block chosen by what
the Workspace has (eligible Goal, no Project, Projects without Goals, Goals of which none is eligible).

## Sources

### docs/product/archipelago-business-requirements.md

#### Glossary

> | No Confirmed Plan / No Weekly Plan | State: week has no confirmed version | No Actual Data | S6 D23; S7 D11 |

> | No Actual Data | State: Tracked Time = 0; actual shares undefined (not 0%) | 0.0% Actual of one Goal | S6 D29; S7 D12 |

#### BR-009

> - **Rule:** Active ⇄ Archived; no Delete. Archived Project is read-only; blocks new Goals, new/edited/deleted Contributions and Progress updates for its Goals; does not change Goal status, progress or Weekly Focus; restore is immediate.

> - **Rule (cont., D43):** Archiving a Project also archives, in the same operation, every Goal of it that is not archived yet, Active or Completed. Restoring the Project restores exactly the Goals archived together with it; a Goal archived on its own before that stays archived. Goals of Projects archived before this rule are archived as if together with their Project.

#### BR-011

> - **Rule:** A Goal under an archived Project cannot be edited, completed, reopened, restored, progressed or receive Contributions. A Goal archived together with its Project comes back with Restore Project (BR-009, D43). A Goal archived on its own before its Project: Restore Project, then Restore Goal.

#### BR-014

> - **Rule:** Current Goal Active (not Completed, not Archived) and current Project Active; target week unfinalized; for dates on/after Goal creation the Goal must have been Active and not archived during part of that date; for dates before Goal creation the historical check is waived (approved exception).

#### BR-022

> - **Rule:** Newly added Goals must be Active in an Active Project; Goals already in a confirmed plan that later become Completed/Archived may be retained in later versions with a warning; the plan stays marked Needs Review under BR-019 (D44).

#### BR-025

> - **Rule:** No confirmed version → Focus/Unplanned/Deviation unavailable ("—"), never "100% Unplanned". trackedMinutes = 0 → "No Actual Data", never 0%. A planned Goal shows 0.0% Actual only when trackedMinutes > 0. Unplanned row Δ is "—".

#### BR-032

> - **Rule:** UI available in English (default) and Ukrainian at first MVP launch; all strings externalized from the start, each with its `en` and `uk` key (`AGENTS.md` §1), and the Ukrainian text is reviewed before launch (EPIC-11 REL-10…13, D68); user-authored content never auto-translated; localization never changes calculations or stored values.

#### FR-007

>   - Given onboarding is skipped entirely, then Dashboard shows the empty state with Create First Project.

>   - Given the user leaves onboarding, then it is not offered again on later sign-ins.

#### FR-038

> - **Acceptance criteria:** Distinct states for No Weekly Plan, No Actual Data, Empty, Previous·Not Finalized, Previous·Finalized; Add Contribution only when an eligible Goal exists.

>   - Given Add Contribution is chosen on the Dashboard, then `/contributions` opens with the Add Contribution dialog open; the Dashboard has no dialog of its own (D57).

>   - Given a Workspace with a Project and no Goal, then the empty state names the Project (when there is one) or the number of Projects and offers Create First Goal; there is no Projects panel (A7) (D58).

#### NFR-005

> - **Requirement:** WCAG 2.2 AA target; keyboard operation, visible focus, status not conveyed by color alone, accessible charts/tables.

>   - Browsers: keyboard operation is verified in the current versions of Chrome, Safari and Firefox.

>   - How it is verified (D65, ADR-021): stories started after the foundation story of ADR-021 verify it with browser checks in Playwright (Chromium, Firefox, WebKit), run locally and not in CI; the WebKit pass replaces the manual check of each story, and the manual pass in real Safari (`docs/runbooks/keyboard-verification.md`) is made once per epic, before the epic is accepted. Pages delivered before that story are not backfilled.

#### NFR-006

> - **Requirement:** Responsive web. Login, Add Contribution, Dashboard and Reflection fully usable at 320 px width; no screen has horizontal page scroll at 320 px.

#### NFR-007

> - **Requirement:** Light theme only; white/gray surfaces with orange accent; compact Grafana-inspired hierarchy; orange is not an error color.

#### D57

> - **Decision:** D57 — Add Contribution on the Dashboard navigates to `/contributions` with the Add Contribution dialog open. No dialog on the Dashboard. Affects FR-038, FR-022, EPIC-07.

#### D58

> - **Decision:** D58 — Dashboard with a Project and no Goal: the empty state (EPIC-07 screen 06) names the Project (when there is one) or the number of Projects and offers Create First Goal. No Projects panel (A7 stays). Affects FR-038, FR-007, EPIC-07.

#### A7

> - `A7 (C20):` Notifications, help center, Activity feed, Dashboard "Your Projects/Next Steps" panels and Reflection "History" tab are out of MVP scope unless approved later.

### docs/epics/EPIC-07_Alignment_Dashboard.md

#### §2 decisions 11, 17, 20, 24, 28

> 11. No Weekly Plan: show **No Weekly Plan**, with **Create Weekly Plan** CTA for the current week.

> 17. No confirmed plan but Contributions exist: display Tracked Time and No Weekly Plan; do not calculate Focus/Unplanned percentages or Planned vs Actual.

> 20. Neither plan nor Contributions: Empty Dashboard with Create Weekly Plan and Add Contribution only when an eligible Goal exists.

> 24. Without a confirmed plan, disable comparison toggle and display No Confirmed Plan.

#### §5 states without a plan, current

> | No confirmed plan + Contributions, current | Sum of all minutes | Unavailable | Disabled | No Weekly Plan; Create Weekly Plan |

> | No plan + no Contributions, current | 0 min | Unavailable | Disabled | Empty Dashboard; Create Weekly Plan; Add Contribution only with eligible Goal |

#### §5 Summary Cards, accessibility

> - Summary Cards: Tracked Time, Focus Attention, Unplanned Attention; unavailable metrics show `—` / `No Actual Data` rather than fabricated `0%`.

> - Use accessible text alongside color; Completed/Archived badges remain legible; keyboard-accessible toggles and links; loading/empty/error states should not show stale values as current.

#### §5 CTA eligibility correction

> **CTA eligibility correction (Screen 06):** Show **Add Contribution** only if there is an eligible Goal for contribution creation. **Add Contribution** navigates to `/contributions` with the Add Contribution dialog open; the Dashboard has no dialog of its own (BRD D57). If none exists, guide the user to create a Project/Goal (e.g., **Create First Project** when no Project exists). With a Project and no Goal, the empty state names the Project (when there is one) or the number of Projects and offers **Create First Goal**; there is no Projects panel (BRD D58; A7). The Create Weekly Plan CTA must respect EPIC-06 eligibility; it must not promise a valid plan without selectable Goals.

#### AD-07

> **AD-07 — Missing Weekly Plan.** No confirmed plan → show Tracked Time if any → disable comparison and derived Focus/Unplanned → current week offers eligible Create Weekly Plan CTA.

#### AD-AC, data and states

> - **AD-AC-05:** All metrics use real persisted data; no invented Dashboard values.

> - **AD-AC-24:** Without a confirmed plan, comparison is unavailable.

> - **AD-AC-25:** No plan + Contributions shows Tracked Time and No Weekly Plan.

> - **AD-AC-26:** No plan leaves Focus/Unplanned percentages and comparisons unavailable.

> - **AD-AC-27:** No plan + no Contributions shows Empty Dashboard.

> - **AD-AC-28:** Current-week empty state offers a Weekly Focus creation route, subject to Goal eligibility.

> - **AD-AC-29:** Add Contribution CTA appears only with an eligible Goal; otherwise offer relevant Project/Goal onboarding.

> - **AD-AC-49:** No plan means no Focus/Unplanned classification, even if all recorded Goals might otherwise seem unplanned.

> - **AD-AC-50:** Unconfirmed carry-forward Drafts do not count as confirmed analytics plans.

> - **AD-AC-51:** Add Contribution on the Dashboard opens `/contributions` with the Add Contribution dialog open; the Dashboard shows no Add Contribution dialog (BRD D57).

> - **AD-AC-52:** With at least one Project and no Goal, the empty state (state 06) names the Project when there is one, or the number of Projects when there are several, and offers Create First Goal; no Projects panel is shown (BRD D58; EPIC-01 ONB-AC-26).

#### §8 screens 05, 06

> | 05 | `/dashboard?period=current` | Alignment Dashboard | No Weekly Plan + Activity | Approved |

> | 06 | `/dashboard?period=current` | Alignment Dashboard | Empty Dashboard | Approved; Add Contribution only if eligible Goal (it opens `/contributions` with the dialog, BRD D57); otherwise onboarding CTA — Project without Goal: names the Project or the number of Projects, Create First Goal (BRD D58) |

#### §10 edge cases 6, 17

> 6. No confirmed plan but positive tracked time; never claim 100% Unplanned by default.

> 17. User has no Project/Goal; show relevant onboarding CTA rather than invalid Add Contribution.

#### §11 failed fetch

> - Include loading, permission-denied, and recoverable server-error states; do not misrepresent a failed fetch as No Actual Data.

#### Carried over from EPIC-01

> EPIC-01 shipped a placeholder Dashboard at `/<locale>/dashboard` (US-00-04-web) with the Unverified-email banner (EPIC-01 EV-05, UI-12); this epic replaces the placeholder and keeps the banner. Its backlog also covers the Dashboard states after onboarding that EPIC-01 deferred ([`docs/stories/epic-01/decisions.md`](../stories/epic-01/decisions.md), D-01-02): EPIC-01 ONB-AC-25…28 and UI-18 — empty state with no Project, Project without Goal with a contextual next action, persisted records only, missing entities creatable from the standard sections. They map to state 06 and AD-AC-27…29 here. ONB-AC-26 (Project but no Goal) is settled by BRD D58: state 06 names the Project (when there is one) or the number of Projects and offers **Create First Goal**; no Projects panel (A7 stays) — AD-AC-52.

### docs/epics/EPIC-01_Authentication_and_User_Onboarding.md

#### ONB-06, ONB-07

> **ONB-06.** Dashboard shows actual persisted state: empty if nothing was created, or the saved Project/Goal/Focus information. No fabricated 33% progress or unsupported overall Project Progress.

> **ONB-07.** Onboarding is offered only immediately after registration. Leaving it (Skip, navigation or sign-out) ends it; it is not resumed or re-offered on later sign-ins (D11).

#### ONB-AC-25…28

> - **ONB-AC-25:** With no Project, Dashboard shows an appropriate empty state.

> - **ONB-AC-26:** With Project but no Goal, Dashboard reflects Project and contextual next action.

> - **ONB-AC-27:** With Project and Goal, Dashboard reflects persisted records only.

> - **ONB-AC-28:** Missing entities can be created later from standard app sections.

#### UI-18

> | UI-18 | Dashboard after onboarding | Empty, Project only, Project+Goal, persisted Weekly Focus | Actual saved data only; no fabricated 33% or overall Project Progress |

### docs/adr/ADR-001-web-testing.md

#### Decision — what a web story tests

>    - pure functions and Zod schemas (valid and invalid cases, boundaries);

>    - components with behavior (validation messages, disabled states, empty/error states),
>      queried by role and accessible name, not by CSS class;

### docs/adr/ADR-020-locale-aware-formatting.md

#### Decision — one place, plurals

> - **One place.** `features/i18n` exports the formatting functions; components, hooks and route
>   handlers never call `Intl.*`, `toLocaleString` or `toLocaleDateString` themselves. A spec scans
>   `src/` for those calls outside `features/i18n`. _(detail)_ _(Noted: one exception,
>   `features/auth/utils/browser-time-zone.ts`, time-zone detection — web-patterns §10.)_

> - **Plurals.** A message that depends on a count is an object under its usual key, with the CLDR
>   categories as keys: `en` has `one` and `other`; `uk` has `one`, `few`, `many` and `other`.
>   `formatPlural(locale, message, count)` _(argument order corrected 2026-12-21 to the delivered
>   function, web-patterns §10)_ picks the category with `Intl.PluralRules` and fills
>   `{count}` with the formatted number. The key structure and `formatMessage` stay; a plural
>   message is the one place where `en` and `uk` differ in shape, and the parity test checks that
>   each locale has exactly the categories its rules produce. _(detail)_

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

#### Foundations — Actions

> - **Actions.** One primary (`default`) action per page or dialog; other actions are `outline`;
>   icon actions in a table row are `ghost` `icon` controls with an accessible name: a link when
>   they navigate, a button when they act on the page (web-patterns §9a). The confirm
>   button of an action that removes data is the filled `destructive` variant (white on
>   `--destructive`) with the trash icon (owner, 2026-12-07; first used by Delete Contribution);
>   Archive is not such an action and keeps the primary button.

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

#### EPIC-07 — states without a plan

> - The baseline switch is the two pills of the Weekly Focus Comparison tab, Current Plan v\<n> /
>   Original Plan v1, in the Attention Comparison heading; with one confirmed version it is not
>   drawn; without a confirmed plan both pills are drawn disabled (decision 24).

> - Without a confirmed plan the Focus Goals and Insights sections are not rendered; with a plan
>   and no valid insight the Insights section says so in one line.

> - Empty Dashboard with Goals of which none is eligible (all Completed or archived): a block
>   that links to Goals, with neither Create Weekly Plan nor Add Contribution.

### docs/stories/epic-01/decisions.md

#### D-01-02

> - **Status:** DECIDED

> - **Decision:** ONB-AC-25…28 are covered by the EPIC-07 Dashboard backlog; US-00-04-web ships only a placeholder Dashboard.

### docs/stories/epic-07/decisions.md

#### D-07-01

> - **Status:** DECIDED

>   3. Web: the page with its period and cards, then one story per section in page order. The version
>      choice comes with the comparison (US-07-02-web), before the sections that follow it. Opening
>      Add Contribution from a link (US-07-04-web, feature `contributions`) comes before the two
>      stories that use the link. Then the states without a plan, the Previous Week, the Updated
>      notice.

>   4. Every web story verifies its own keyboard use and 320 px width with browser checks (ADR-021);
>      the pass in real Safari is the last story (US-07-01-ops, `track: manual`).

#### D-07-03

> - **Status:** DECIDED

> - **Decision:** The empty states need to know whether there is a Project, its name when there is
>   one, whether there is a Goal and whether one is eligible. The delivered reads of active
>   Projects, Goal counts (archived Goals included) and eligible Goals answer this, so no api story
>   is cut for it. The page reads them only where a state needs them: a current week without a plan,
>   and the Missing Activity link. An eligible Goal is the same for a plan and for a new
>   Contribution: Active, not archived, in an Active Project (BR-014, BR-022).

#### D-07-04

> - **Status:** DECIDED

> - **Decision:** In a Current Week without a plan and without Contributions, a Workspace that has
>   Projects of which none is Active gets one Empty Dashboard block that links to Projects, where a
>   Project can be restored or created. The block stands whether or not Goals exist: with every
>   Project archived no Goal can be created, reopened or restored (BR-009, BR-011), so neither
>   Create First Goal (D58) nor the link to Goals is offered. The block that links to Goals when no
>   Goal is eligible covers only a Workspace with an Active Project. Option (b) of the question,
>   chosen by the owner at the clarification of US-07-06-web (Q1, 2026-12-23).

#### D-07-06

> - **Status:** DECIDED

> - **Decision:** The loading state of the Dashboard shows a skeleton only for the sections that are
>   delivered. US-07-01-web draws the skeleton of the three Summary Cards; each later story adds the
>   skeleton of the section it delivers, together with that section. No skeleton stands for a section
>   that does not exist yet.

## Existing code

Paths under `apps/web/src/` unless they start otherwise; `gate/` = `features/analytics/components/dashboard-gate/`.

| What | Where | Use |
| --- | --- | --- |
| `DashboardGate`, branch `!current` | `gate/index.tsx` | draws `SummaryCards` and `NoPlanComparison` for both periods; this story changes only its Current Week |
| `NoPlanComparison` | `gate/no-plan-comparison.tsx` | heading, two disabled pills, inline `StateBlock` without an action. Gets the action for tracked time; with 0 min in the Current Week the Empty Dashboard replaces it, so `dashboard.comparison.noPlan.withoutTime` (en, uk) loses its use there |
| `requireDashboard`: `period`, `weekStart`, `trackedMinutes`, `current` | `features/analytics/utils/require-dashboard.ts` | gives the state; no change of the Dashboard answer |
| `requireEligibleGoals(locale)` | `@/features/focus` | `null` on failure, redirects on an ended session; reads every page; not in `React.cache`. The gate already calls it for Missing Activity |
| `requireActiveProjects(locale)` → `{ id, name }[] \| null` | `@/features/goals` | Active Projects, cached per render |
| `requireAllProjects(locale)` → `{ id, name, archived }[] \| null` | `@/features/goals` | one read that also tells "only archived" from "none" (Q1) |
| `requireHasAnyGoal(locale)` → `boolean \| null` | `features/goals/utils/require-has-any-goal.ts`, not exported from `index.ts` | one row of `GET /goals?view=all`, archived included (R5) |
| `countGoals()` | `lib/api/count-goals.ts` | `GET /goals/counts` per Project, archived included; no `require…` helper with the session redirect |
| `weeklyFocusHref(locale, { week, tab: 'plan' })` | `@/features/focus` | Create Weekly Plan |
| `addContributionHref(locale)` | `@/features/contributions` | Add Contribution (US-07-04-web) |
| `createGoalHref(locale, projectId)` | `features/projects/utils/create-goal-href.ts`, not exported from `index.ts` | `/goals/create?projectId=` |
| `goalListHref(locale, filters)` | `features/goals/utils/goal-list-href.ts`, not exported from `index.ts` | Goals list address with a view (Q5) |
| `StateBlock` | `components/ui/state-block` | card form (`h2` title, `action`) for the Empty Dashboard, `inline` for the comparison block. Its title has no `wrap-anywhere`: a long Project name without spaces can break 320 px |
| `ButtonLink`, `.icon-link` | `components/ui/button-link`, `styles/components.css` | actions are links, because they navigate (§9a) |
| `CreateGoalNoProjects`, `ProjectListEmpty` | `features/goals/components/create-goal-gate/`, `features/projects/components/project-list/` | examples of a `StateBlock` with one link |
| `formatPlural`, `formatMessage` | `@/features/i18n` | number of Projects; Project name in the title |
| Labels `focus.plan.empty.create` (Create Weekly Plan), `contributions.add.action` (Add Contribution) | `features/i18n/messages/{en,uk}.json` | reuse; the block texts and Create First Project / Create First Goal are new keys under `dashboard` |
| `DashboardLoadError` | `gate/dashboard-load-error.tsx` | the page's one Load error with Try again (Q2) |
| Specs the story makes wrong | `gate/index.spec.tsx` ("without a plan": Current Week with 0 min, and "no link" with time), `features/i18n/utils/app-shell-messages.spec.ts` (whole `dashboard` object), `apps/web/e2e/no-horizontal-scroll.browser-spec.ts` ("without a plan without time" waits for the comparison region) | change with the behaviour |
| `signUp(page)`, `dashboardData(page, { hasTime, hasPlan })` | `apps/web/e2e/` | a new account is the no-Project state; `hasPlan: false` gives an eligible Goal with or without time. No option for Projects without a Goal or for no eligible Goal |

The dependency adds nothing else: no new endpoint, error or vector set.

## Answered by the repository

| # | Question | Answer | Source |
| --- | --- | --- | --- |
| R1 | Where does Create Weekly Plan lead? | The Plan tab of the Dashboard's week, where the user presses Create, or finds last week's plan carried forward. The open form has no address of its own | `weeklyFocusHref`; module map → `focus`; US-07-05-web R5 |
| R2 | Where do Create First Project and Create First Goal lead? | To the standard pages `/projects/create` and `/goals/create`, not to the wizard. With one Project the Goal form opens with it chosen, and Cancel returns to that Project | ONB-07, ONB-AC-28; `createGoalHref`, `resolveCreateGoalOrigin` |
| R3 | Which Projects are named or counted? | Active ones only: no Goal can be created in an archived Project | D-07-03; BR-009 |
| R4 | What is "no Goal"? | No Goal at all, archived ones included. An archived or Completed Goal leads to AC-5 | D-07-03; story AC-5 |
| R5 | Which read tells whether a Goal exists? | `requireHasAnyGoal` fits better than the Goal counts D-07-03 names: the same answer (archived included), one row, with the session redirect. Also a delivered read | `lib/api/list-goals.ts` |
| R6 | When are the reads made? | Only in a Current Week without a plan, after the Dashboard read. With tracked time only the eligible Goals: a Goal exists, since Goals are never deleted. With 0 min and no eligible Goal, also Projects and "any Goal" | D-07-03; root `AGENTS.md` §5.2 |
| R7 | What stays above the Empty Dashboard? | The three cards: "0 min", and "—" with "No confirmed plan". One block replaces all three sections | mockup `dashboard.js` → `page`; AD-AC-26 |
| R8 | Does the Previous Week change? | No. Its block, its Contributions link and its status are US-07-07-web | story US-07-07-web AC-3 |
| R9 | Does the skeleton change? | No. What the week holds is unknown until the read ends | D-07-06 |
| R10 | Do the states follow a change made elsewhere? | Yes, the page re-read renders the gate again | module map → page re-read; D-05-18 |
| R11 | How is the number of Projects worded? | A whole sentence per plural category. In `uk` the category `one` also covers 21, 31…, so the mockup's «Ваші … ще не мають» does not fit it | ADR-020; pattern 10 |

## Questions for the human

### Q1 [states] — blocking: every Project is archived (D-07-04, OPEN)

- **Question:** What does the Empty Dashboard offer when all Projects are archived and there is no Goal?
  (a) The no-Project state with Create Project instead of Create First Project; (b) a block that links
  to Projects, where one can be restored or created. And does the same block stand when all Projects are
  archived but Goals exist?
- **Why it matters:** D58 would offer Create First Goal, which BR-009 makes impossible. In the second case
  AC-5 links to Goals, and its text says to create, reopen or restore a Goal, which BR-011 refuses until
  a Project is restored. It decides the block, its texts and which Projects read is made.
- **Recommended:** (b), for both cases: with no Active Project but an archived one, the step that can
  succeed is on Projects. AC-5 then covers only a Workspace with an Active Project. The link opens
  `/projects?status=archived` or the list with all Projects, since the default list shows Active ones only.

### Q2 [states] — blocking: a read behind the next step fails

- **Question:** What is shown when the eligible Goals, the Projects or the "any Goal" read fails?
- **Why it matters:** without it the page cannot tell which step can succeed, and a wrong block would say
  something false ("no projects yet"). No source names this case; epic §11 forbids misrepresenting a
  failed fetch.
- **Recommended:** with tracked time, the comparison block without a button, as Missing Activity loses
  only its link (US-07-05-web R3). With 0 min, the page's Load error with Try again in place of cards and
  block: its text says that nothing is shown, so it cannot stand under the cards. Alternative for 0 min:
  the cards and the delivered block "There is no confirmed plan to compare with yet.", with no action.

### Q3 [navigation] — tracked time, no plan, no eligible Goal

- **Question:** AC-1 takes Create Weekly Plan away here. Does a link to Goals replace it?
- **Why it matters:** the user recorded time and has since completed or archived every Goal. AD-AC-29 asks
  for "relevant Project/Goal onboarding" when no Goal is eligible; the story and the mockup draw nothing.
- **Recommended:** yes, the same Go to Goals link as in AC-5 (or the link to Projects, by Q1), under the
  block's text, so the state is not a dead end.

### Q4 [scope] — "View the contributions of this week"

- **Question:** The mockup draws this link under Create Weekly Plan when time is tracked. AC-1 does not
  name it, and the clarification of US-07-02-web left the link to the week's Contributions to
  US-07-07-web. Is it part of this story?
- **Why it matters:** one more link, text and browser step; US-07-07-web builds the same link for the
  Previous Week.
- **Recommended:** yes: the state is approved with it, and for the Current Week it is the plain
  `/contributions`, whose default is that week.

### Q5 [navigation] — what Go to Goals opens

- **Question:** Does Go to Goals open the default Goals list or the one with archived Goals?
- **Why it matters:** the default view shows only Goals that are not archived. When every Goal is archived
  the link would land on "No goals match these filters", although the block says to restore one.
- **Recommended:** the All view (`/goals?view=all`): it shows Completed and archived Goals alike.

## Needs an ADR

None.

## Drift

- Epic §5 table lists Create Weekly Plan for the Current Week without a plan without a condition; the CTA
  correction under it, AD-AC-28 and the story require an eligible Goal.
- Epic decision 24 wants the version toggle disabled without a plan; in the Empty Dashboard no section and
  so no toggle is drawn (mockup, approved 2026-12-23). With tracked time the pills stay disabled.

## Mockups (web)

Under `docs/design/mockups/epic-07-alignment-dashboard/`; texts (`en`, `uk`), icons and markup are in
`dashboard.js` → `emptyDashboard()`, `comparison()` (branch without a version), `createPlan()`.

| File | States |
| --- | --- |
| `05-dashboard-empty.html` | `no-plan` (time, no plan), `empty` (eligible Goal), `no-project`, `one-project`, `projects`, `no-eligible`. `no-actual` is delivered |

No state is drawn for Q1, Q2 or Q3.
