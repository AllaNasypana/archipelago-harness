---
artifact_type: epic_context
epic: EPIC-07
version: 2
updated_at: 2026-12-23T20:36:37Z
produced_by: backlog-sync
---

# EPIC-07 — Epic context

The verbatim passages outside the epic file that bind this epic's stories. The epic file itself is
read whole by `CONTEXT`.

## Sources

### docs/product/archipelago-business-requirements.md

#### Glossary — weeks, plans, attention, missing data

> | Week | Monday 00:00 (inclusive) to next Monday 00:00 (exclusive) in the timezone fixed for that week | ISO week number | S6 D1; S8 §4 |
> | Weekly Plan | The set of confirmed versions for one week | Draft | S6 |
> | Draft | Unsaved, client-only selection/allocation; never used for analytics | Plan Version | S6 §3; S7 AD-AC-50 |
> | Carry Forward Draft | Draft prefilled from the immediately previous week's Current Plan | Confirmed plan | S6 D4, D17 |
> | Plan Version | Immutable full snapshot of Focus Goals + Planned Attention + version number + server timestamp | Draft | S6 §3 |
> | Original Plan | First confirmed version (v1) of a week | Current Plan | S6 D3 |
> | Current Plan | Latest confirmed version of a week | Original Plan | S6 §3 |
> | Focus Goal | Goal included in a confirmed plan version (at least 1 per version; at most 100, BR-019) | Goal in general | S6 |
> | Planned Attention | User-entered integer % (1–100) per Focus Goal | Expected Attention | S6 D6–D7 |

> | Actual Attention | A Goal's Contribution minutes ÷ all Contribution minutes in the week × 100 | Progress | S6 D26; S7 §4 |
> | Tracked Time | Sum of all Contribution minutes in the week | — | S7 D13 |
> | Focus Attention | Share of Tracked Time spent on Goals in the selected plan version | — | S7 D14 |
> | Unplanned Attention | Share of Tracked Time spent on Goals outside the selected plan version (canonical term; replaces "Outside Focus" in S10/S11) | Unallocated planned % | S6 D27; S7 §4; C9 |
> | Unallocated (planned) | 100 − total Planned Attention of a version | Unplanned Attention | S7 §4 |
> | Needs Review | Status of a confirmed plan that is valid but asks for the user's attention: its total Planned Attention is < 100%, or, in the current or a future week, it contains an inactive Goal (BR-019) | Ineligible carried Goal warning, which blocks the first confirmation | S6 D28; C6; Q45/D44 |
> | Deviation | Actual % − Planned %, in percentage points (pp) | Relative % change | S7 D8 |
> | Pending Reflection | A past, not-yet-finalized week | Current week | S8 D04 |
> | Finalized Week | Past week explicitly and irreversibly finalized; its historical data are immutable | Calendar-ended week | S8 |
> | No Confirmed Plan / No Weekly Plan | State: week has no confirmed version | No Actual Data | S6 D23; S7 D11 |
> | No Actual Data | State: Tracked Time = 0; actual shares undefined (not 0%) | 0.0% Actual of one Goal | S6 D29; S7 D12 |

#### BR-009

> - **Rule:** Active ⇄ Archived; no Delete. Archived Project is read-only; blocks new Goals, new/edited/deleted Contributions and Progress updates for its Goals; does not change Goal status, progress or Weekly Focus; restore is immediate.
> - **Rule (cont., D43):** Archiving a Project also archives, in the same operation, every Goal of it that is not archived yet, Active or Completed. Restoring the Project restores exactly the Goals archived together with it; a Goal archived on its own before that stays archived. Goals of Projects archived before this rule are archived as if together with their Project.
> - **Rule (cont., D45):** The confirmation states how many Goals will be archived with the Project and names the weeks whose plans will need a review (BR-019). Nothing is archived before the user confirms.
> - **Source:** S2 §2–3; S4 §3; S5 §2.1.8; Q44/D43, Q46/D45

#### BR-010

> - **Rule:** Status (Active/Completed) and Archived are independent. **Mark as Completed** only for an Active, non-archived Goal at 100% with confirmation; reaching 100% never completes automatically. Completed locks progress and blocks new Contributions until **Reopen**, which keeps progress and creates no Progress Event. Completed Goals may still have metadata edited.
> - **Rule (cont., D45):** The confirmations of Mark as Completed and of Archive name every current or future week whose plan will need a review for the affected Goal after the action, also when it already needed one for that Goal (BR-019, D-06-31). Mark as Completed also says, without a warning, when the Goal stays in the plan of the current week as completed. Nothing changes before the user confirms.
> - **Source:** S3 §2.2; S5 §2.1; S10 §6.2 (C1); Q46/D45

#### BR-011

> - **Rule:** A Goal under an archived Project cannot be edited, completed, reopened, restored, progressed or receive Contributions. A Goal archived together with its Project comes back with Restore Project (BR-009, D43). A Goal archived on its own before its Project: Restore Project, then Restore Goal.
> - **Source:** S3 §2.3–2.4; S4 §3; S5 §2.1.8; Q44/D43

#### BR-014

> - **Rule:** Current Goal Active (not Completed, not Archived) and current Project Active; target week unfinalized; for dates on/after Goal creation the Goal must have been Active and not archived during part of that date; for dates before Goal creation the historical check is waived (approved exception).
> - **Rule (cont., D23):** The historical check reads only the Goal's own state. The Project must be Active now; periods in which the Project was archived in the past are not checked and no Project archive history is kept for this rule. A Goal archived together with its Project (D43) is itself archived for that period, so after Restore a date that lies wholly inside the period is refused.
> - **Rule (cont., D24):** "Current Goal Active" applies to creating a Contribution. An existing Contribution of a Completed Goal can be neither edited nor deleted until Reopen (D-05-16, 2026-12-14, supersedes D24); an Archived Goal or Project blocks both (BR-011).
> - **Source:** S4 §3; S10 §6.3 (C2); Q24/D23, Q25/D24

#### BR-016

> - **Rule:** Absolute integer 0–100; may increase or decrease without confirmation; unchanged value cannot be saved; independent of Contributions in both directions.
> - **Source:** S5 §2.1

#### BR-018

> - **Rule:** Week = [Monday 00:00, next Monday 00:00) in the week's snapshotted IANA timezone; profile timezone change applies from the next calendar week and never re-buckets history. Week ID = local Monday date.
> - **Rule (cont.):** The profile timezone is auto-detected from the browser at registration (fallback UTC) and editable in Settings.
> - **Rule (cont., D22):** A week's timezone is fixed when the week starts (its Monday 00:00). Until then a future week follows the profile timezone, also when a plan for it is already confirmed; the plan stays attached to the same Monday date. A week without any record has the timezone that was in effect when it started.
> - **Rule (cont., D48):** After a timezone change the current week is the latest week that has started, and "today" is the date in its timezone, so the date never goes back. The new timezone takes over at Monday 00:00 in the new timezone, and every instant around the change belongs to exactly one week (D-03-33, D-05-07): after a move east the week of the change is some hours shorter; after a move west the hours up to the new timezone's Monday already belong to the week of that Monday, read in the old timezone, so the week after the change is some hours longer. Past weeks are unchanged.
> - **Source:** S6 D1, D32; S10 §12; S8 D25; Q2/D2; Q23a/D22; Q49/D48

#### BR-019

> - **Rule:** At least 1 unique Focus Goal; each Planned Attention integer 1–100; total ≤100 (above blocks confirm/save), so the upper limit follows from the total: at most 100 Goals, and no other limit on their number (D46); total <100 is valid and marked **Needs Review** with the unallocated % shown.
> - **Rule (cont., D44):** The Current Plan of the current or a future week is also marked **Needs Review** while it contains an inactive Goal: one that is archived, belongs to an archived Project, or is Completed. Exception: a Goal completed during the plan's own week does not mark the plan of that week, even if it is archived afterwards; the latest completion counts, in the timezone of that week. The exception holds only while that completion stands: a Goal completed in the week, then reopened and archived afterwards (itself or with its Project), marks the plan (D-06-30). The plan names its reason or reasons and highlights the inactive Goals. The mark is derived when the plan is read: no plan version is written or changed, and the mark disappears when the Goal is removed from the plan, restored or reopened. Plans of past weeks and earlier versions in Version History are marked by their total only.
> - **Example:** 40+30+20 = 90 → Needs Review, 10% unallocated.
> - **Example:** A Goal of the plans of this week and the next is completed on Wednesday → this week's plan shows it as Completed without Needs Review; the next week's plan is marked Needs Review, also after that week becomes the current one.
> - **Source:** S6 D6–D8, D28; S10 §9 (C3); Q45/D44; Q47/D46

#### BR-020

> - **Rule:** Plans only for current and future weeks; past weeks read-only even if not finalized; no retrospective Original Plan. First Confirm = Original v1 = Current v1; each substantive Save Changes = new immutable version (unchanged save disabled). Stale concurrent saves rejected.
> - **Rule (cont., D40):** A plan can be created or changed for the current week and for at most the 4 weeks after it; a later week cannot be planned until it comes within that range. The range moves with the current week (BR-018). Past weeks can be opened without a limit.
> - **Rule (cont., D41):** The user sets the order of the Focus Goals. The order belongs to the plan of the week, not to a version: a substantive change is a change of the Focus Goals or of a Planned Attention, and a new order alone is saved without a new version.
> - **Source:** S6 D2–D3, D12–D16, D21–D24; Q41/D40; Q42/D41

#### BR-022

> - **Rule:** Newly added Goals must be Active in an Active Project; Goals already in a confirmed plan that later become Completed/Archived may be retained in later versions with a warning; the plan stays marked Needs Review under BR-019 (D44).
> - **Source:** S6 D5, D30; Q45/D44

#### BR-024

> - **Rule:** trackedMinutes = Σ minutes of all Contributions in week W. With a confirmed version V and trackedMinutes > 0: Actual(G) = 100·minutes(G)/tracked; Focus = 100·minutes(Goals ∈ V)/tracked; Unplanned = 100 − Focus. Classification is relative to the selected version (Original or Current). Progress never affects these values.
> - **Source:** S6 §4.5; S7 §4; S8 §5.1

#### BR-025

> - **Rule:** No confirmed version → Focus/Unplanned/Deviation unavailable ("—"), never "100% Unplanned". trackedMinutes = 0 → "No Actual Data", never 0%. A planned Goal shows 0.0% Actual only when trackedMinutes > 0. Unplanned row Δ is "—".
> - **Source:** S7 §4, D12, D16–D19; S8 §5.1

#### BR-026

> - **Rule:** Compute from exact integer minutes; display % and pp to one decimal; never adjust a row to force 100.0%; explain rounding differences in a tooltip. A share that is not zero and rounds to 0.0% reads "<0.1%" (owner, 2026-12-15; EPIC-06 §12).
> - **Source:** S7 D15, D30

#### BR-027

> - **Rule:** Deviation = Actual − Planned (pp). Insights are deterministic, rule-based, max 4, ordered: Missing Activity → Underallocated Plan → Unplanned Attention → deviations with |Δ| ≥ 10.0 pp (unrounded) by descending absolute deviation, ties by Goal ID ascending (D55). No synthetic Alignment Score; no AI.
> - **Example:** Planned 50%, Actual 40% → −10.0 pp → qualifies.
> - **Source:** S7 D7–D8, D25–D27, D31, §5 Insights Rules; Q56/D55

#### BR-028

> - **Rule:** Only weeks whose calendar end has passed; all past weeks from the user's first week of use; any order; never automatic; pending weeks never block current work.
> - **Rule (cont., D61):** Contributions dated before the first week of use (BR-014 accepts such dates) stay outside Reflection: they exist and are listed, and their weeks are never reviewed or finalized.
> - **Source:** S8 D01, D03–D04, D28. "First week of use": A2; Q62/D61

#### BR-029

> - **Rule:** Manual, confirmed, atomic, idempotent, irreversible. Locks the week's Contributions, Progress Events, Original/Current plan versions and Reflection answers. The only exception to immutability is self-service account deletion (FR-046), which removes all of the user's data. Allowed without a plan and/or without Contributions. A change of the data under review — the week's Contributions, its historical Progress or plan state, the Reflection draft revision or the week status — made after the user confirmed and before the finalization is committed invalidates that confirmation and requires re-review (EPIC-08 D32, §7.2, WR-AC-44).
> - **Source:** S8 D09–D12, D21–D24, D27, D32; Q6/D6

#### BR-032

> - **Rule:** UI available in English (default) and Ukrainian at first MVP launch; all strings externalized from the start, each with its `en` and `uk` key (`AGENTS.md` §1), and the Ukrainian text is reviewed before launch (EPIC-11 REL-10…13, D68); user-authored content never auto-translated; localization never changes calculations or stored values.
> - **Source:** S9; S10 §12

#### FR-005

> - **Priority:** Must · **Phase:** EPIC-01
> - **Acceptance criteria:**
>   - Given an unverified user, then all MVP features are available and a dismissible (per session) Dashboard banner is shown.
>   - Given a valid link, when opened, then nothing changes until the user presses Verify Email (POST).
>   - Given resend within 60 s, then it is refused; a new link invalidates the old one.
> - **Related rules:** BR-004 · **Source:** S1 EV-01–07, EV-AC-01–12

#### FR-007

> - **Priority:** Should · **Phase:** EPIC-01 (Welcome, Skip for Now); EPIC-06 (the wizard steps); EPIC-07 (the Dashboard after onboarding)
> - **Description:** Welcome → Create First Project → Create First Goal → Set Weekly Focus → Dashboard; every step skippable.
> - **Acceptance criteria:**
>   - Given any onboarding step, when Skip Setup is chosen, then the user lands on Dashboard and already-saved records remain.
>   - Given onboarding is skipped entirely, then Dashboard shows the empty state with Create First Project.
>   - Weekly Focus step follows EPIC-06 (at least 1 Goal, BR-019); no "up to 3" limit.
>   - Given the user leaves onboarding, then it is not offered again on later sign-ins.
>   - Given a step whose record is already saved, when the user goes Back to it, then the step shows that record for editing and saving it updates the record; no second Project or Goal is created (D42).
> - **Source:** S1 ONB-01–06, ONB-AC-01–29; Q12/D11; Q43/D42

#### FR-022

> - **Priority:** Must · **Phase:** EPIC-04
> - **Acceptance criteria:**
>   - Given an eligible Goal, when Goal/Date/Duration are entered in the dialog (from `/contributions` or Goal Details), then it is saved, the dialog closes, and aggregates refresh; no success notification (FR-049).
>   - Given the day total would exceed 24 h, then a warning is shown and saving is still allowed.
>   - Given a finalized week, a future date, or a historically inactive Goal, then specific errors appear ("Week finalized", "Future dates are not allowed", "Goal was not active on this date").
> - **Related rules:** BR-012–BR-015 · **Source:** S4 CF-01–02, CF-06, CON-AC-01–17

#### FR-032

> - **Priority:** Must · **Phase:** EPIC-06
> - **Acceptance criteria:** `/weekly-focus?week=YYYY-MM-DD` (Monday) is the source of truth; past weeks read-only with "Past Week · Not Finalized/Finalized"; future weeks plannable up to 4 weeks ahead (D40); any week can be reached from a calendar, with no limit backwards. A `week` that is a valid date but not a Monday opens the week that contains it and the URL is corrected to its Monday; a value that is not a date opens the current week (D-06-06). Reflection differs on purpose (FR-040, D60).
> - **Source:** S6 WF-09, WF-11–12, WF-AC-27–32

#### FR-033

> - **Priority:** Must · **Phase:** EPIC-06
> - **Acceptance criteria:**
>   - Given a confirmed plan and logged time, then Original vs Actual and Current vs Actual are shown, with Unplanned Attention as a separate row.
>   - Given no Contributions in the week, then "No Actual Data" is shown instead of 0%.
> - **Related rules:** BR-024, BR-025 · **Source:** S6 WF-08, WF-AC-36–40

#### FR-034

> - **Priority:** Must · **Phase:** EPIC-07
> - **Acceptance criteria:** Login lands on `/dashboard`; `period=current|previous` in URL (default current); sections Summary → Comparison → Focus Goals → Insights.
> - **Source:** S7 D1–D3, D32, AD-AC-01–09

#### FR-035

> - **Priority:** Must · **Phase:** EPIC-07
> - **Acceptance criteria:** Tracked Time / Focus / Unplanned cards; Current Plan vs Actual default, Original toggle reclassifies Focus/Unplanned without changing Tracked Time.
> - **Related rules:** BR-024–BR-026 · **Source:** S7 AD-AC-10–24, 43–44

#### FR-036

> - **Priority:** Must · **Phase:** EPIC-07
> - **Acceptance criteria:** All Goals of the selected snapshot incl. Completed/Archived, with Project, status, optional Progress, link to Goal Details. Planned and Actual of a Goal are shown in the attention comparison (FR-035) and are not repeated in this panel (D74). Each Goal also shows the time recorded on it in the selected week and in all weeks (D73).
> - **Source:** S7 D9, AD-05, AD-AC-22, AD-AC-54

#### FR-037

> - **Priority:** Must · **Phase:** EPIC-07
> - **Acceptance criteria:**
>   - Given a Goal with Planned 50% and Actual 40.0%, then a deviation insight "−10.0 pp" appears; at 9.99 pp it does not.
>   - Given more than four applicable insights, then only four are shown in the order Missing Activity → Underallocated → Unplanned → deviations.
>   - Given two deviation insights, then the one with the larger absolute deviation comes first, and of two equal ones the Goal with the smaller ID (D55).
> - **Related rules:** BR-027 · **Source:** S7 AD-AC-35–42, 45–46; Q56/D55

#### FR-038

> - **Priority:** Must · **Phase:** EPIC-07
> - **Acceptance criteria:** Distinct states for No Weekly Plan, No Actual Data, Empty, Previous·Not Finalized, Previous·Finalized; Add Contribution only when an eligible Goal exists.
>   - Given Add Contribution is chosen on the Dashboard, then `/contributions` opens with the Add Contribution dialog open; the Dashboard has no dialog of its own (D57).
>   - Given a Workspace with a Project and no Goal, then the empty state names the Project (when there is one) or the number of Projects and offers Create First Goal; there is no Projects panel (A7) (D58).
> - **Source:** S7 §5 table, AD-AC-25–34; S1 ONB-AC-26; Q58/D57, Q59/D58

#### FR-039

> - **Priority:** Should · **Phase:** EPIC-07
> - **Acceptance criteria:** Given the user saved a Contribution, a plan or progress, when they return to the Dashboard in the same browser session and the values were recalculated, then a transient "Updated" notice appears and dismisses itself after a few seconds; the first open and a reload never show it (D56).
> - **Source:** S7 D4, §5, AD-AC-47; Q57/D56

#### FR-049

> - **Priority:** Must · **Phase:** cross-cutting (from EPIC-02)
> - **Acceptance criteria:**
>   - Given an action fails (a form-level, server or unexpected error), then a toast notification states the error; field errors stay under their fields.
>   - Given an error notification is shown, then it disappears by itself after 10 seconds; the countdown pauses while the pointer or the keyboard focus is on it, and Close dismisses it earlier.
>   - Given an action succeeds, then no notification is shown: the result itself is the confirmation (the page opened after a save, the closed dialog with refreshed data, the changed status).
>   - The inline status of a page is not a notification and is not changed by this rule: banners, Saving… / Saved / Save Failed (FR-042), the "Updated" notice (FR-039).
> - **Related rules:** NFR-005 · **Source:** Q32/D31

#### NFR-002

> - **Requirement:** Every read and write is authorized server-side against the user's Workspace; guessing IDs grants nothing; UI visibility is not authorization.
> - **Source:** S2 PRJ-AC-036; S3 GOAL-AC-39; S11 §7

#### NFR-004

> - **Requirement:** Passwords, tokens (including Google codes and ID tokens), session IDs and reflection text never appear in logs or analytics.
> - **Requirement (cont., D66):** The logs of the BFF use the same structured format and the same never-logged list as those of the api (ADR-007).
> - **Source:** S10 §16; S11 §7; Q67/D66

#### NFR-005

> - **Requirement:** WCAG 2.2 AA target; keyboard operation, visible focus, status not conveyed by color alone, accessible charts/tables.
> - **Keyboard operation (D38, D39):**
>   - Forms: the Tab order follows the visual order; Enter follows FR-051. Exception (D-06-41): in a Weekly Focus plan form row stacked below 400 px the Tab order stays handle, Planned Attention, Remove, as at every other width.
>   - Menus: arrow-key navigation as in FR-045.
>   - Dialogs: while a dialog is open the focus stays inside it and the page behind it cannot be reached; when it closes, the focus returns to the control that opened it, or to the page title when that control no longer exists.
>   - Tables: a data table is a semantic table with a name, column headers and a row header (the name of the row's item); its links and actions are reached with Tab. Cells are not navigated with arrow keys.
>   - Browsers: keyboard operation is verified in the current versions of Chrome, Safari and Firefox.
>   - How it is verified (D65, ADR-021): stories started after the foundation story of ADR-021 verify it with browser checks in Playwright (Chromium, Firefox, WebKit), run locally and not in CI; the WebKit pass replaces the manual check of each story, and the manual pass in real Safari (`docs/runbooks/keyboard-verification.md`) is made once per epic, before the epic is accepted. Pages delivered before that story are not backfilled.
> - **Source:** S10 §13; Q39/D38; Q40/D39; Q66/D65

#### NFR-006

> - **Requirement:** Responsive web. Login, Add Contribution, Dashboard and Reflection fully usable at 320 px width; no screen has horizontal page scroll at 320 px.
> - **Source:** S10 §13; Q9/D9; Q34/D33

#### NFR-007

> - **Requirement:** Light theme only; white/gray surfaces with orange accent; compact Grafana-inspired hierarchy; orange is not an error color.
> - **Source:** S10 §13; S3 §6.1

#### NFR-010

> - **Requirement:** p95 API latency < 300 ms at 100 users; Dashboard first meaningful render < 2 s; Add Contribution completable in < 10 s by a returning user; availability best-effort; daily DB backup kept 30 days.
> - **Requirement (cont., D67):** The latency and render targets are measured on a fixed data profile: 100 accounts, each with 10 Projects, 50 Goals and 52 weeks of history with 20 Contributions a week. "First meaningful render" of the Dashboard is measured as Largest Contentful Paint.
> - **Requirement (cont., D68):** The external health check alerts the owner by email. Where the backups are stored off the host is open (Q72).
> - **Source:** Q17/D16; Q68/D67; Q69/D68

#### D55

> - **Decision:** D55 — The insight tie-break is approved, no longer a recommendation: absolute deviation descending, then Goal ID ascending. Affects BR-027, FR-037, EPIC-07, PRD §10.

#### D56

> - **Decision:** D56 — The "Updated" notice is shown when the user returns to the Dashboard after saving a Contribution, a plan or progress in the same browser session and the values were recalculated. Not on the first open and not on a reload. It dismisses itself after a few seconds. Affects FR-039, EPIC-07.

#### D57

> - **Decision:** D57 — Add Contribution on the Dashboard navigates to `/contributions` with the Add Contribution dialog open. No dialog on the Dashboard. Affects FR-038, FR-022, EPIC-07.

#### D58

> - **Decision:** D58 — Dashboard with a Project and no Goal: the empty state (EPIC-07 screen 06) names the Project (when there is one) or the number of Projects and offers Create First Goal. No Projects panel (A7 stays). Affects FR-038, FR-007, EPIC-07.

#### D61

> - **Decision:** D61 — Contributions dated before the first week of use stay outside Reflection: they exist and are listed, their weeks are never reviewed or finalized. EPIC-08 D03 is unchanged; Create keeps accepting such dates. Affects BR-028, EPIC-08.

#### D65

> - **Decision:** D65 — ADR-021 is Accepted (option A, Playwright with Chromium, Firefox, WebKit). A WebKit pass replaces the manual check of each story, and `docs/runbooks/keyboard-verification.md` stays for real Safari once per epic, before the epic is accepted; the checks run locally only, not in CI; the foundation story delivers the tool and one sample check, and only stories started after it write browser checks (delivered pages are not backfilled). Replaces "automated browser tests are considered at EPIC-11" (D39, the decisions of EPIC-03). Affects NFR-005, ADR-021, ADR-001, EPIC-11.

#### D69

> - **Decision:** D69 — When the Previous Week is before the first week of use, the Dashboard shows its Tracked Time and neither a finalization status nor Review Week. Affects FR-038, EPIC-07 (§5, AD-AC-09, AD-AC-53).

#### D70

> - **Decision:** D70 — Tracked Time is shown in the shared locale-aware duration format of ADR-020. Affects FR-038, EPIC-07 §4–§5.

#### D71

> - **Decision:** D71 — An invalid `period` shows Current Week and the parameter is dropped from the URL, as for other page URLs (D-03-20, D60). Affects FR-038, EPIC-07 §3.

#### D73

> - **Decision:** D73 — Each Goal of the Focus Goals section shows two durations in the format of D70: the time recorded on it in the selected week (the minutes its Actual share is calculated from) and the time recorded on it in all weeks. The all-time value is the sum of all Contributions of the Goal as it is now, also when the selected week is the Previous Week or is finalized; it is a display value and changes no share, deviation or insight, and the Original/Current choice does not change it. Affects FR-036, EPIC-07 (§5, AD-AC-54).

#### D74

> - **Decision:** D74 — The Focus Goals panel does not repeat Planned and Actual; they are shown in the attention comparison of FR-035. Affects FR-036, EPIC-07 §5 (no change there).

#### Assumptions A2, A6, A7

> - `A2 (S8 D03):` "User's first week of app use" = the calendar week (in the registration timezone) containing account creation.

> - `A6 (C19):` Dashboard period navigation is limited to Current/Previous Week.

> - `A7 (C20):` Notifications, help center, Activity feed, Dashboard "Your Projects/Next Steps" panels and Reflection "History" tab are out of MVP scope unless approved later.

### docs/product/Archipelago_PRD_v1.2.md

#### §10 Alignment Analytics

> - Tracked Time = sum of all contribution minutes in the week.
> - ActualAttention(goal) = LoggedMinutes(goal) / TrackedMinutes(week) × 100%.
> - Focus Attention = minutes on goals in the selected plan version / Tracked Time × 100%; Unplanned Attention = the remainder.
> - Deviation = Actual − Planned, displayed in percentage points (pp), one decimal place, computed from exact minutes.
> - Show Original Plan vs Actual and Current Plan vs Actual using the same whole-week actuals; Unplanned classification is relative to the selected plan version.
> - Goals removed from a later plan remain visible in comparisons to Original Plan.
> - When no time is logged, actual shares are undefined (**No Actual Data**), not 0%.
> - When no confirmed plan exists, Focus/Unplanned and expected-versus-actual comparison are unavailable (never "100% Unplanned").
> - Rule-based insights only (max 4: Missing Activity → Underallocated Plan → Unplanned Attention → deviations ≥ 10.0 pp, by absolute deviation descending, then Goal ID ascending — BRD D55). Do not assign a single productivity or alignment score in MVP.
> - The dashboard supports the current and previous week; older unfinalized weeks remain accessible through Pending Reflections.

### docs/adr/ADR-001-web-testing.md

#### Decision

> 1. **Vitest + Testing Library** for unit, hook and component tests in `apps/web`.
>    - Same runner, versions and conventions as `apps/api`: `*.spec.ts(x)` next to the code,
>      Vitest globals, `pnpm test`.
>    - `jsdom` environment; `@testing-library/react` (`render`, `renderHook`),
>      `@testing-library/user-event`, `@testing-library/jest-dom` matchers.
>    - Config: `apps/web/vitest.config.ts`; setup: `apps/web/src/test/setup.ts`.
> 2. **What must be tested in a `web` story:**
>    - pure functions and Zod schemas (valid and invalid cases, boundaries);
>    - custom hooks via `renderHook`, including TanStack Query hooks with a test `QueryClient`;
>    - components with behavior (validation messages, disabled states, empty/error states),
>      queried by role and accessible name, not by CSS class;
>    - BFF route handlers: request mapping and error mapping, with the NestJS client mocked.
> 3. **Playwright** for a few end-to-end journeys (sign in, add a Contribution, finalize a week).
>    Added by the first story that delivers such a journey, not before.

### docs/adr/ADR-006-date-time-handling.md

#### Decision — instants, calendar dates, now

> - **Instants** (a moment: created, expires, next attempt): PostgreSQL `timestamptz`
>   (`@db.Timestamptz(3)` in Prisma), JavaScript `Date` in code, ISO 8601 UTC with milliseconds and
>   `Z` on the wire (`2026-11-12T16:19:01.000Z`). All arithmetic and comparisons are in UTC.
> - **Calendar dates** (a day, e.g. a week's local Monday): PostgreSQL `date`, a `YYYY-MM-DD` string
>   in code and on the wire, never a `Date`. When the day depends on a timezone, the IANA timezone
>   name (e.g. `Europe/Kyiv`) is stored next to it.
> - **Durations** (expiry, cooldown, retry delay) are configured in whole milliseconds or seconds
>   with the unit in the name (`resetTokenTtlSeconds`).
> - **"Now"** comes from an injectable `Clock` port (`now(): Date`) in `src/common/`; domain and
>   application code never call `new Date()` / `Date.now()` directly, so tests control time. The
>   first story that needs it adds it.
> - **Database "now"**: a column default `now()` is allowed for audit timestamps (`created_at`,
>   `updated_at`); rule decisions (expiry, eligibility) use the `Clock`.

#### Decision — web

> - `apps/web` formats instants for display in the user's locale and timezone; it sends and
>   receives the wire formats above.

### docs/adr/ADR-008-api-error-format.md

#### Decision — status, validation, mapping

> - **Status → typical code:** `400 validation_failed` (with `fieldErrors`), `401` for
>   authentication failures (`invalid_credentials`, `session_invalid`), `403 forbidden`,
>   `404 <resource>_not_found`, `409` for conflicts (`email_already_registered`), `422` for a
>   business rule refusing a valid request, `429 rate_limited`, `500 internal_error`.
> - **Validation:** one global `ValidationPipe` with explicitly configured options (`whitelist`,
>   `forbidNonWhitelisted`, `transform`) and an `exceptionFactory` that turns `class-validator`
>   results into `400 validation_failed` with `fieldErrors` = property → constraint codes in
>   snake_case (`is_email`, `max_length`); nested properties use dot paths.
> - **Mapping:** one global exception filter in `src/common/` renders `ApiError`. Domain errors are
>   plain classes carrying a `code`; the presentation layer maps them to a status. Unknown errors
>   become `500 internal_error` and are logged per ADR-007 with the error, never the request body.

### docs/adr/ADR-011-workspace-scoping.md

#### Decision

> - **Resolution.** The `workspaces` module publishes one application contract that returns the
>   caller's Workspace for a `userId` inside the caller's transaction. A use case takes
>   `principal.userId` (`@CurrentPrincipal()`, api-patterns §8), resolves the Workspace through that
>   contract, and passes `workspaceId` on. No endpoint accepts a Workspace ID from the URL, query or
>   body.
> - **Ownership column.** Every table that holds Workspace data carries `workspace_id uuid NOT NULL`
>   with a foreign key to `app.workspaces` — child tables too (a Goal, a Contribution, a Progress
>   Event, a plan version, a Reflection), not only the root of an aggregate. A child's
>   `workspace_id` equals its parent's; where both tables belong to one module this is enforced by a
>   composite foreign key `(parent_id, workspace_id)`. Indexes and unique constraints that scope by
>   Workspace start with `workspace_id`.
> - **Lists and searches** always filter by `workspace_id`. They never return a row of another
>   Workspace and never answer `403`.
> - **A single resource by ID** is loaded by ID, then checked:
>   1. no row → `404 <resource>_not_found`;
>   2. a row of another Workspace → `403 forbidden`, with no detail about the resource;
>   3. otherwise the use case continues.
>      The check is one shared application helper used by every module's use cases, so the order and
>      the codes cannot differ between modules. A write uses the same load-then-check inside its
>      transaction before it changes anything.
> - **References in a request** (a `projectId` when creating a Goal, a `goalId` when adding a
>   Contribution) are resolved through the owning module's contract with the caller's `workspaceId`
>   and follow the same `404` / `403` rule.
> - **Logging.** A `403` from this rule is logged once at `warn` with `userId` and the resource
>   type and ID (ADR-007); it is a signal of a bug or of probing.
> - **Tests.** Every module has an integration or e2e test that reads and mutates each of its
>   resources as a user of another Workspace and expects `403`, and lists them and expects an empty
>   result.

### docs/adr/ADR-014-weeks-module.md

#### Decision — ownership

> `apps/api/src/modules/weeks/` owns three things and nothing else: the timezone that applies to
> each week, the identity and boundaries of a week, and whether a week is finalized. It depends on
> no other domain module _(noted 2026-12-21: except the `identity` and `workspaces` contracts, which
> its protected reads import, US-04-02-api C1; `docs/architecture/module-map.md`)_. `contributions`, `goals` (progress), `focus`, `analytics` and
> `reflections` depend on its `contracts/`; it never imports them.

#### Decision — timezone per week

> - The module stores the Workspace's timezone history: `(workspace_id, time_zone,
effective_from_week)` where `effective_from_week` is a local Monday (`date`, ADR-006).
> - Registration writes the first entry, effective from the registration week (REG-05, A2). The
>   registration workflow calls the `weeks` contract in its Unit of Work. The EPIC-04 story that
>   introduces the module backfills one entry per existing Workspace from `users.time_zone`.
> - A profile timezone change (FR-008, EPIC-09) writes an entry effective from the **next** week's
>   Monday, replacing an entry already scheduled for that week. Past and current weeks are not
>   touched.
> - The timezone of week `W` is the entry with the greatest `effective_from_week` ≤ `W`. This is
>   D22 without a scheduled job: a week that has started can no longer be affected by a change, a
>   future week follows the latest change made before it starts, and a week with no record of any
>   kind still has a defined timezone.
> - "Today" for a Workspace is the current instant (`Clock`) in the timezone of the week that
>   contains it.

#### Decision — web

> The browser and the BFF never compute week boundaries or "today". They send local dates
> (`YYYY-MM-DD`) and receive the week and its status from the API read models.

#### Amendment — a week before the first entry

> - **A week before the first entry (D-04-17)** takes the timezone of the Workspace's earliest
>   entry.

### docs/adr/ADR-019-list-reads.md

#### Decision — server gate, TanStack, one place

> - **Server gate** — a list that shows every row (no Load More) and changes only by navigation:
>   Projects, Goals. The gate reads through `lib/api` and follows `nextCursor` to the end
>   (ADR-013 → Unpaged lists). Filters are `Link`s parsed by one Zod schema on both sides
>   (web-patterns §4); during a filter change the `<Suspense>` fallback replaces the list (§6).
>   After a mutation the list is fresh because the user navigates to it or the page is refreshed;
>   no client cache holds it.
> - **TanStack Query** — a list that is paged (Load More), or that must change in place after a
>   mutation made on the same page without a navigation (a dialog that adds, edits or deletes a
>   row): Contributions (EPIC-04), Progress History (EPIC-05). The parsed filters go into the
>   query key, a filter change runs in `useTransition`, and a mutation invalidates the list's keys.
> - **One list, one place.** A list is never read in both; a page may hold a gate-read part and a
>   TanStack part when they are different data.

### docs/adr/ADR-020-locale-aware-formatting.md

#### Decision

> **Option A.**
>
> - **One place.** `features/i18n` exports the formatting functions; components, hooks and route
>   handlers never call `Intl.*`, `toLocaleString` or `toLocaleDateString` themselves. A spec scans
>   `src/` for those calls outside `features/i18n`. _(detail)_ _(Noted: one exception,
>   `features/auth/utils/browser-time-zone.ts`, time-zone detection — web-patterns §10.)_
> - **Locale tags.** The route locale maps to a fixed BCP 47 tag: `en` → `en-US`, `uk` → `uk-UA`.
>   The formatters always receive that tag, never the default locale of the runtime or the browser.
>   _(detail: `en-US` matches the dates drawn in the mockups, "Nov 23, 2026")_
> - **Calendar dates** (`YYYY-MM-DD`, ADR-006: a Deadline, a Contribution date, a week's Monday)
>   are formatted as that day, with no timezone conversion: the string is parsed as a UTC date and
>   formatted with `timeZone: 'UTC'`. They are never passed through `new Date(string)` in local
>   time.
> - **Instants** (ISO 8601 UTC: created, updated, a Progress Event) are formatted in an IANA
>   timezone that comes from the server with the data — the timezone of the week or of the account
>   (BR-018, FR-008) — never in the timezone of the browser or of the Node process. An instant
>   without a timezone from the server is a contract gap, not a reason to guess. _(detail)_
> - **Named styles, not free options.** The functions offer a closed set of styles, so the same
>   kind of value looks the same on every page: a date (`medium`: "Nov 23, 2026" / "23 лист. 2026
>   р."), a date range, a date with time, an integer, a percentage. A story that needs a new style
>   adds it there with its `en` and `uk` expectation in the spec. _(detail)_
> - **Numbers.** Integers and percentages go through `Intl.NumberFormat` with the locale tag. A
>   duration ("2 h 30 min") is a message with two numbers, not a number format.
> - **Plurals.** A message that depends on a count is an object under its usual key, with the CLDR
>   categories as keys: `en` has `one` and `other`; `uk` has `one`, `few`, `many` and `other`.
>   `formatPlural(locale, message, count)` _(argument order corrected 2026-12-21 to the delivered
>   function, web-patterns §10)_ picks the category with `Intl.PluralRules` and fills
>   `{count}` with the formatted number. The key structure and `formatMessage` stay; a plural
>   message is the one place where `en` and `uk` differ in shape, and the parity test checks that
>   each locale has exactly the categories its rules produce. _(detail)_
> - **Existing strings stay.** Texts that avoid a plural on purpose ("Goals: {count}", "{seconds}
>   с") are not rewritten by this ADR; a story changes one only when its copy changes.
> - **Server and client.** A value is formatted where it is rendered. Because the locale tag and
>   the timezone are always explicit, the server and the browser are given the same input; a
>   Client Component that renders a date during hydration uses the same function. Where the two
>   runtimes could still differ (the ICU data of an old browser), the value is formatted in a
>   Server Component and passed down as text. _(detail)_
> - **What the web still does not do.** It computes no week boundary, no "today" and no Overdue
>   state: those come from the api (ADR-014). Formatting is display only.
> - **Not covered now.** Relative time ("2 days ago"), lists, currencies and units have no use case
>   yet. The first story that needs one adds it to `features/i18n` on the same rules, without a new
>   ADR, unless it needs a dependency.

### docs/adr/ADR-021-browser-checks-for-web-stories.md

#### Decision 1, 2

> 1. `apps/web` gets Playwright with three projects: Chromium, Firefox, WebKit. Browser checks are
>    `apps/web/e2e/*.browser-spec.ts`, run by `pnpm --filter @archipelago/web test:browser` against
>    the locally started web app, api and database (like `test:int`: local only, not in CI).
> 2. A web story that adds or changes a page or a dialog has, in its AC → test matrix, one browser
>    check row per rule that `jsdom` cannot show:
>    - **NFR-006:** at a 320 px viewport, in `en` and `uk`, each UI state the spec lists has
>      `document.documentElement.scrollWidth <= clientWidth`;
>    - **NFR-005:** the keyboard path the spec's Accessibility row states — where the focus is
>      after each step — in all three projects.

#### Decision 3, 4

> 3. `TEST_FIRST` writes these checks red, `IMPLEMENTATION` makes them green, `REVIEW` runs
>    `test:browser` with the web checks. A browser check replaces the manual check of the same AC;
>    what still needs a person (a real provider, a judgement of the look) stays a manual check.
> 4. Delivered by one foundation story (`US-00-<nn>-ops`: the dependency, the config, the seeded
>    sign-in helper _(noted: delivered as `signUp(page)`, a fresh user per test through the register
>    page, no seed — US-00-38-ops, web-patterns §12)_, the `REVIEW` check line in `stage-map.yaml`, the topic in
>    `apps/web/docs/patterns/12-tests.md`), proposed by the next `BACKLOG_SYNC`. Until it is `DONE`
>    the manual checks stay as they are.

#### Answers of the owner (D65)

> - **Browsers:** a WebKit pass replaces the manual check of each story.
>   `docs/runbooks/keyboard-verification.md` stays for real Safari, run once per epic, before the
>   epic is accepted.
> - **Where it runs:** locally only, not in CI.
> - **Scope of the first story:** the foundation story delivers the tool and one sample check. Only
>   stories started after it write browser checks; delivered pages are not backfilled.

### docs/design/README.md

#### Precedence of the HTML mockups

> - **Precedence is unchanged:** BRD → epic → PRD decide behavior. The HTML mockup decides layout,
>   component choice, spacing and copy where those documents are silent. A note marked
>   **PROPOSAL** is not approved until the story's clarification confirms it.

#### Foundations — Page column

> - **Page column.** Page content is `mx-auto flex w-full max-w-6xl flex-col gap-6`, so the title
>   starts at the same left edge on every page. A form card is `w-full max-w-3xl` inside it.

#### Foundations — Page header

> - **Page header.** `h1.page-title` with its badges, `p.page-subtitle` under it, the page actions
>   on the right from `sm` and stacked full-width below. A page under a list (create, details,
>   edit) has a **back link** above the title that names its parent; there are no breadcrumbs.

#### Foundations — Templates

> - **Templates.** List: header, filter row, a table in `.card` (`p-0`). Details: header, optional
>   banner, one `.card` per section. Form: header, the form in `.card p-6 sm:p-8`, fields
>   `gap-6`, the actions last with no divider line, Cancel left of the submit. Confirmation: a
>   centered dialog (`max-w-md`) over a dimmed page, Cancel and one confirm action.

#### Foundations — Tables

> - **Tables** (BRD NFR-005, D39). A native `table` with a name (`aria-labelledby` the heading of the
>   page or section that shows it, D-03-08), `th scope="col"` headers and the item's name cell as
>   `th scope="row"`. Links and actions are reached with Tab; cells have no arrow-key navigation
>   and a row is never clickable as a whole. `table`, `tr`, `th` and `td` keep their table
>   `display` (a column is hidden with `hidden sm:table-cell`), or Safari drops the table
>   semantics. The one exception is the Plan form below 400 px (EPIC-06): its parts change display
>   and each carries its explicit table role.

#### Foundations — Badges

> - **Badges.** Priority: P1 `badge-accent`, P2 `badge-warning`, P3 `badge-neutral`. Status:
>   Active `badge-success`, Archived `badge-neutral`. The label carries the meaning, never the
>   color alone.

#### Foundations — Badges, Goal statuses

> - **Badges, Goal statuses** (EPIC-03): Completed `badge-info` with a check icon, Overdue
>   `badge-warning` with a clock icon.

#### Foundations — Messages

> - **Messages.** A toast (top right, just below the header, on every page; D-02-14) reports a
>   failed action only and disappears after 10 seconds (pause on hover and focus, Close stays); a
>   success shows no toast and no mockup draws one (BRD FR-049). A failure of a confirmation is
>   shown inside its dialog. A banner reports a lasting state of the page and may carry one link
>   under its text; a state block (icon, title, text, optional action) replaces the content for
>   Empty and load Error, and skeleton rows for Loading.

#### Foundations — Dates

> - **Dates.** Every date field is the shared `DatePicker` (owner decision, 2026-12-07; it replaces
>   the native date input, whose format and calendar differ by browser and system): a button with
>   the field surface that shows the date in the language of the page (ADR-020, "Nov 28, 2026" /
>   "28 лист. 2026 р.") and opens our calendar — `react-day-picker` in a
>   `@radix-ui/react-popover` panel, both dependencies approved with the decision; versions are
>   pinned by the story that adds them. The date is chosen in the calendar and is not typed, so
>   D-03-19 (a partly typed date) no longer applies. The week starts on Monday in both languages
>   (BRD BR-018); today has a ring, the chosen day is filled, a day outside the allowed range is
>   dimmed. Enter, Space or Arrow Down on the field opens the calendar and does not submit or move
>   on (as a closed Select, D-03-37); arrows move by day and week, Page Up / Page Down by month;
>   Enter or Space chooses and closes, Esc closes with no change; the focus returns to the field.
>   Options of the one component: the first and last day that can be chosen ("today" is the
>   date the server gives, in the timezone of the current week — BRD BR-013 — never the browser clock); Clear for an optional date; a
>   month and a year Select in the caption for a date that may be far away (Deadline). Drawn in
>   [Foundations](mockups/foundations/index.html) → Date picker.

#### Foundations — Mobile

> - **Mobile.** The design is supported from 320 px (BRD NFR-006, D33): one column below `sm`, no
>   horizontal page scroll at 320 px on any screen. Every mockup is checked at 320, 360, 640, 1024
>   and 1440 px. A table that does not fit hides columns and shows their values as a muted line
>   under the name; the widths count the sidebar (the content column is 480 px wide at a 768 px
>   viewport).

#### EPIC-06 — Comparison

> - **Comparison.** One table at a time; the compared version is chosen with pills (Current by
>   default, Original), page state. Unplanned Attention is always a row and lists the outside
>   Goals with their share and time. Below `sm` Planned is a line under the Goal.

#### EPIC-06 — Actual percentages

> - **Actual percentages** follow BRD BR-026, as on the Dashboard and in Reflection: from exact
>   minutes, one decimal, no row adjusted to reach 100.0%; an info button beside the Total opens
>   the shared Tooltip with the rounding explanation. Planned stays a whole percent. A share that
>   is not zero and rounds to 0.0% reads "<0.1%". (The whole-percent rounding first chosen at the
>   review was withdrawn the same day because it contradicted BR-026.)

#### EPIC-06 — Past weeks

> - **Past weeks.** A banner above the tabs and the title badge tell Not finalized from Finalized;
>   a past week without a plan shows "No confirmed plan"; the link to Reflection is added by
>   EPIC-08.

#### Foundations — Actions

> - **Actions.** One primary (`default`) action per page or dialog; other actions are `outline`;
>   icon actions in a table row are `ghost` `icon` controls with an accessible name: a link when
>   they navigate, a button when they act on the page (web-patterns §9a). The confirm
>   button of an action that removes data is the filled `destructive` variant (white on
>   `--destructive`) with the trash icon (owner, 2026-12-07; first used by Delete Contribution);
>   Archive is not such an action and keeps the primary button.

#### EPIC-07

> Spec: [EPIC-07](../epics/EPIC-07_Alignment_Dashboard.md) §8 (screen inventory 01–16).
>
> **Reference: the HTML mockups**, index [epic-07-alignment-dashboard/index.html](mockups/epic-07-alignment-dashboard/index.html).
> Approved by the owner on 2026-12-23; the earlier PNG boards were removed.
>
> | #                | File                                                                                         | Route                        | States                                                                                                                                                                                                                                                                                           |
> | ---------------- | -------------------------------------------------------------------------------------------- | ---------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
> | 01–04, 08, 13–16 | [01-dashboard.html](mockups/epic-07-alignment-dashboard/01-dashboard.html)                   | `/dashboard?period=current`  | Default Current Week, Original vs Actual, Focus Goals Overview (Completed, Archived), Rule-based Insights (more than four valid; none), Unplanned Attention, Negative Deviation, Positive Deviation (tie), Underallocated Plan, Updated, Rounding tooltip, Unverified email, Loading, Load error |
> | 05–07            | [05-dashboard-empty.html](mockups/epic-07-alignment-dashboard/05-dashboard-empty.html)       | `/dashboard?period=current`  | No Weekly Plan + Activity, Empty Dashboard (eligible Goal; no Project; one Project without a Goal; several Projects without Goals; no eligible Goal), Plan + No Actual Data                                                                                                                      |
> | 09–12            | [09-dashboard-previous.html](mockups/epic-07-alignment-dashboard/09-dashboard-previous.html) | `/dashboard?period=previous` | Not Finalized, Finalized, No Confirmed Plan, Updated Actual, Previous Week before the first week of use, Finalized without a confirmed plan                                                                                                                                                      |
>
> Numbers follow EPIC-07 §8; every state is the one page `/dashboard`. The sample dates follow the
> "today" of the other mockups (Sat, Nov 28, 2026: the current week is Nov 23 – 29, the previous
> one Nov 16 – 22), not the Nov 2 – 8 of EPIC-07 §8, and the sample plan and minutes are those of
> the EPIC-06 Comparison tab. Every figure is computed in `dashboard.js` by the formulas of
> EPIC-07 §4 and the Insights Rules of §5, so each state is consistent with its data. Durations,
> percentages and plurals follow [ADR-020](../adr/ADR-020-locale-aware-formatting.md).
>
> Decisions the mockups make where the epic is silent, approved with them:
>
> - The period switch is two pill links under the page header (Foundations → Filters in the URL);
>   there are no ‹ › arrows around the date range (A6 only limits what such arrows may do).
> - The baseline switch is the two pills of the Weekly Focus Comparison tab, Current Plan v\<n> /
>   Original Plan v1, in the Attention Comparison heading; with one confirmed version it is not
>   drawn; without a confirmed plan both pills are drawn disabled (decision 24).
> - Focus Goals shows Goal, Project, Priority, the time recorded on the Goal in the selected week
>   and in all weeks (BRD D73, AD-AC-54), and Progress. Planned and Actual are not repeated there:
>   they stand in the Attention Comparison directly above (BRD D74, FR-036).
> - Without a confirmed plan the Focus Goals and Insights sections are not rendered; with a plan
>   and no valid insight the Insights section says so in one line.
> - For a past week the plan link reads **View Plan** instead of Edit Plan.
> - The Updated notice is a status line under the period switch that disappears after 5 seconds
>   and has no Close control.
> - The banner of a finalized Previous Week says that its plan and recorded time are locked. It
>   does not say that the values of the page no longer change: a Goal's time in all weeks, its
>   Progress and its state are shown as they are now (AD-AC-54, BRD D73; owner, 2026-12-23).
> - Δ is coloured by its sign (owner, 2026-12-23): above the plan `text-info`, below it
>   `text-warning-text`, a Δ that reads 0.0 pp muted. Blue and orange, not green and red: the
>   success green does not reach 4.5:1 as text, and a deviation is not a good or a bad result.
> - Empty Dashboard with Goals of which none is eligible (all Completed or archived): a block
>   that links to Goals, with neither Create Weekly Plan nor Add Contribution.
>
> Product rules decided at the review and written into the BRD (v1.16) and EPIC-07: each Goal of
> Focus Goals shows the time recorded on it in the selected week and in all weeks (D73,
> AD-AC-54); Focus Goals does not repeat Planned and Actual (D74).

### docs/epics/EPIC-01_Authentication_and_User_Onboarding.md

#### EV-05

> **EV-05.** Unverified users see a nonintrusive Dashboard banner and email status on the Account page (A9). The banner may be dismissed **until the end of the current session**; the Account status and resend remain available.

#### ONB-06, ONB-07

> **ONB-06.** Dashboard shows actual persisted state: empty if nothing was created, or the saved Project/Goal/Focus information. No fabricated 33% progress or unsupported overall Project Progress.
>
> **ONB-07.** Onboarding is offered only immediately after registration. Leaving it (Skip, navigation or sign-out) ends it; it is not resumed or re-offered on later sign-ins (D11).

#### ONB-AC-25…28

> - **ONB-AC-25:** With no Project, Dashboard shows an appropriate empty state.
> - **ONB-AC-26:** With Project but no Goal, Dashboard reflects Project and contextual next action.
> - **ONB-AC-27:** With Project and Goal, Dashboard reflects persisted records only.
> - **ONB-AC-28:** Missing entities can be created later from standard app sections.

#### UI-12, UI-18

> | UI-12 | Dashboard Unverified Banner | Visible, dismissed for current session | Remains absent until session ends; Account status persists |

#### UI-18

> | UI-18 | Dashboard after onboarding | Empty, Project only, Project+Goal, persisted Weekly Focus | Actual saved data only; no fabricated 33% or overall Project Progress |

### docs/epics/EPIC-04_Contributions_Management.md

#### §5 Routes

> - `/contributions` — Contributions List and its Create/Edit/Delete dialogs.
> - `/goals/[id]` — Goal Details; **Add Contribution** opens a dialog with Goal preselected.
> - No `/contributions/create`, `/contributions/[id]`, or `/contributions/[id]/edit` page in MVP.

#### §5 Default week

> - Without date parameters the list shows the **current week** (Monday–Sunday in that week's fixed timezone, BR-018); 25 rows per page (D15). The mockup preset "Last 7 days" is superseded.

### docs/epics/EPIC-06_Weekly_Focus_Planning.md

#### §8 One owner

> - **One owner of the attention calculation.** Actual, Focus and Unplanned Attention (§4.5) are shown on Weekly Focus, the Dashboard (EPIC-07 §4) and Reflection (EPIC-08 §5.1, "do not implement a competing formula"). This epic is delivered first, so its api story puts the calculation behind one application contract that EPIC-07 and EPIC-08 reuse; the owning module is `analytics` (D-06-23; `docs/architecture/module-map.md`).

### docs/epics/EPIC-08_Weekly_Reflection.md

#### §12 Review Week

> - Dashboard **Review Week** (EPIC-07 decision 28, AD-AC-09) and the Finalized status of the previous week (EPIC-07 state 10) are completed in this epic.

### docs/stories/epic-01/decisions.md

#### D-01-02

> - **Status:** DECIDED
> - **Decision:** ONB-AC-25…28 are covered by the EPIC-07 Dashboard backlog; US-00-04-web ships only a placeholder Dashboard.
> - **Source:** human, 2026-11-09, slice review
> - **Affects:** US-00-04-web, EPIC-07 backlog
> - **Hands off to:** EPIC-07

### docs/stories/epic-02/decisions.md

#### D-02-05

> - **Status:** DECIDED
> - **Decision:** Every NestJS read of a page under `(protected)` or `(onboarding)` runs inside a
>   `<Suspense>` boundary; a `session_*` failure takes the same redirect as `requireAccount`
>   (`/api/session/clear` → Session Expired with `reason` and `returnTo`, D-01-25); no page awaits
>   the session before its frame; no page under those groups exports `instant = false`. On a first
>   document load an ended session may briefly paint the shell and the page's static frame before
>   the streamed redirect, as long as no account or page data reaches the browser. The session read
>   stays in React `cache`, never `'use cache'` / `'use cache: private'`. Written into web-patterns
>   §6 and §11 by US-00-07-web.
> - **Source:** D-01-37; human, US-00-07-web CLARIFICATION Q1, Q3, Q6, 2026-11-26
> - **Affects:** US-00-07-web; every EPIC-02 web story that adds a protected page

### docs/stories/epic-03/decisions.md

#### D-03-20

> - **Status:** DECIDED
> - **Decision:** The Goals list read answers an invalid filter value (unknown archive view or
>   `status`, a `priority` outside the allowed set, a non-UUID `projectId`) with
>   `400 validation_failed` and `fieldErrors.<param>` (`is_in`, `is_uuid`), as D-02-15 does for
>   Projects. The web normalizes the page URL, always sends a known value and shows the default for
>   an unknown one (epic §3.1, GOAL-AC-18 "handled gracefully" stays on the page).
> - **Source:** owner, 2026-12-03 (US-03-04-api CLARIFICATION Q1: "400 validation_failed
>   (Recommended)"); D-02-15, epic §3.1, GOAL-AC-18
> - **Affects:** US-03-04-api, US-03-05-web, US-03-10-web

### docs/stories/epic-04/decisions.md

#### D-04-17

> - **Status:** DECIDED
> - **Decision:** When no timezone-history entry has `effective_from_week` ≤ the week's Monday (a
>   date before the registration or backfilled first week), the week takes the timezone of the
>   Workspace's earliest entry. "The week of a local date" therefore always answers for a Workspace
>   with at least one entry; a Workspace with no entry remains an invariant breach (`500`, as
>   `today`). Whether Create accepts a date before registration is not decided here (US-04-04-api).
> - **Source:** owner, 2026-12-08, CLARIFICATION of US-04-01-api (Q1); BR-018 (D22); ADR-014 →
>   Timezone per week; CON-AC-13
> - **Affects:** US-04-01-api, US-04-02-api, US-04-04-api, US-04-05-api, EPIC-09
> - **Hands off to:** EPIC-09 (its timezone change keeps this rule: a week before the first
>   timezone entry takes the earliest entry's timezone)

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
> - **Promote at US-05-15-web HUMAN_ACCEPTANCE:** web pattern 13 (and the D-03-42 rule where it is
>   promoted) gets the rule.
> - **Source:** owner, 2026-12-14 (backlog amend, D-C)
> - **Affects:** US-05-15-web, US-05-16-web, US-05-20-ops; every later page under `(protected)`

#### D-05-19

> - **Status:** DECIDED
> - **Decision:** The `router.refresh()` of a re-read is held while the tab has unsaved changes
>   (the leave guard armed), any modal dialog is open (a form or a confirmation), or a mutation or
>   a hook's own re-read is pending; it runs once when all of them have ended. TanStack queries are
>   not held. A clean Edit Goal or Edit Project page is refreshed: its form is keyed by `version`
>   and remounts with the fresh values. Without the hold, Edit forms lose typed input
>   (`key={version}` in `edit-goal.tsx`, `edit-project.tsx`).
> - **Source:** owner, 2026-12-14 (backlog amend, D-D)
> - **Affects:** US-05-15-web, US-05-16-web, US-05-20-ops

#### D-05-20

> - **Status:** DECIDED
> - **Decision:** The Workspace revision is a column on `app.workspaces`, bumped by a PostgreSQL
>   trigger on every table of schema `app` that has `workspace_id` (ADR-011), in the writer's
>   transaction. An integration test reads the catalog and fails when a table with `workspace_id`
>   has no revision trigger. The revision is read through the `workspaces` module contract. The
>   trigger writes into the `workspaces` module's table from other modules' tables; this decision
>   allows exactly that. The migration touches existing tables: risk high.
> - **Owned by US-05-13-api:** the ADR-011 Amendment (or a short ADR) that allows exactly this write,
>   promoted at its HUMAN_ACCEPTANCE (AGENTS.md §8) unless the owner writes it first; this
>   decision is the owner's approval (AGENTS.md §3.12). No stage writes `docs/adr/`.
> - **Source:** owner, 2026-12-14 (backlog amend, D-E, approved)
> - **Affects:** US-05-13-api, US-05-16-web
> - **Hands off to:** EPIC-09 (account deletion deletes by `workspace_id` past the revision
>   triggers, with D-05-10)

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
> - **Source:** owner, 2026-12-14 (backlog amend, story 3 question a); answered "b" at
>   US-05-15-web CLARIFICATION (2026-12-14)
> - **Affects:** US-05-15-web

### docs/stories/epic-06/decisions.md

#### D-06-02

> - **Status:** DECIDED
> - **Decision:** Proposed placement, as D-05-03. Nothing finalizes a week before EPIC-08, so the
>   finalized-week cases of this epic (WF-AC-28; past-week banners; refusals) are tested on weeks
>   whose `finalized_at` the test sets. Nothing changes a profile timezone before EPIC-09, so
>   WF-AC-32 is tested with a second timezone entry written by the test. WF-AC-31 (Reflection may
>   finalize a past week without a confirmed plan) is an EPIC-08 behaviour: nothing in this epic
>   blocks it, and it is delivered and tested there.
> - **Source:** backlog-sync, 2026-12-15; D-05-03, D-04-10 precedents; ADR-014; to be confirmed at
>   HUMAN_BACKLOG_APPROVAL
> - **Affects:** US-06-01-api, US-06-04-api, US-06-07-api, US-06-12-api, US-06-01-web,
>   US-06-19-web (D-06-24)
> - **Hands off to:** EPIC-08 (WF-AC-31; plan versions of a really finalized week), EPIC-09 (a real
>   timezone change never moves a week's boundaries, WF-AC-32)

#### D-06-23

> - **Status:** DECIDED
> - **Decision:** A new module `analytics` (`apps/api/src/modules/analytics/`) owns the calculation
>   of Actual, Focus and Unplanned Attention and publishes it as one application contract, which
>   EPIC-07 and EPIC-08 reuse (epic §8 "One owner"). It depends on the contracts of `contributions`,
>   `focus`, `goals`, `weeks` and `workspaces`; none of them imports `analytics`. The owner's
>   approval replaces an ADR; the module map row is added at HUMAN_ACCEPTANCE of US-06-11-api.
> - **Source:** owner, 2026-12-16 ("New analytics module (Recommended)"), clarification of
>   US-06-11-api Q1
> - **Affects:** US-06-11-api, US-06-11-web, EPIC-07, EPIC-08
