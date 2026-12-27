---
artifact_type: epic_context
epic: EPIC-08
version: 2
updated_at: 2026-12-25T15:47:10Z
produced_by: backlog-sync
---

# EPIC-08 — Epic context

The verbatim passages outside the epic file that bind this epic's stories. The epic file itself is
read whole by `CONTEXT`.

## Sources

### docs/product/archipelago-business-requirements.md

#### Glossary

> | Progress Event | Immutable record of one successful Progress change (previous %, new %, server timestamp, note) | Contribution | S5 §2.2 |

> | Week | Monday 00:00 (inclusive) to next Monday 00:00 (exclusive) in the timezone fixed for that week | ISO week number | S6 D1; S8 §4 |

> | Original Plan | First confirmed version (v1) of a week | Current Plan | S6 D3 |

> | Current Plan | Latest confirmed version of a week | Original Plan | S6 §3 |

> | Focus Goal | Goal included in a confirmed plan version (at least 1 per version; at most 100, BR-019) | Goal in general | S6 |

> | Actual Attention | A Goal's Contribution minutes ÷ all Contribution minutes in the week × 100 | Progress | S6 D26; S7 §4 |

> | Tracked Time | Sum of all Contribution minutes in the week | — | S7 D13 |

> | Focus Attention | Share of Tracked Time spent on Goals in the selected plan version | — | S7 D14 |

> | Unplanned Attention | Share of Tracked Time spent on Goals outside the selected plan version (canonical term; replaces "Outside Focus" in S10/S11) | Unallocated planned % | S6 D27; S7 §4; C9 |

> | Pending Reflection | A past, not-yet-finalized week | Current week | S8 D04 |

> | Finalized Week | Past week explicitly and irreversibly finalized; its historical data are immutable | Calendar-ended week | S8 |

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

#### BR-013

> - **Rule:** Not in the future; defaults to Today in the timezone of the current week (the profile timezone, except after a timezone change, which applies from the next week — BR-018); "not in the future" is judged by the same Today; week membership uses that week's fixed timezone.
> - **Source:** S4 §4; Q48/D47

#### BR-014

> - **Rule:** Current Goal Active (not Completed, not Archived) and current Project Active; target week unfinalized; for dates on/after Goal creation the Goal must have been Active and not archived during part of that date; for dates before Goal creation the historical check is waived (approved exception).
> - **Rule (cont., D23):** The historical check reads only the Goal's own state. The Project must be Active now; periods in which the Project was archived in the past are not checked and no Project archive history is kept for this rule. A Goal archived together with its Project (D43) is itself archived for that period, so after Restore a date that lies wholly inside the period is refused.
> - **Rule (cont., D24):** "Current Goal Active" applies to creating a Contribution. An existing Contribution of a Completed Goal can be neither edited nor deleted until Reopen (D-05-16, 2026-12-14, supersedes D24); an Archived Goal or Project blocks both (BR-011).
> - **Source:** S4 §3; S10 §6.3 (C2); Q24/D23, Q25/D24

#### BR-015

> - **Rule:** No create/edit/delete in a finalized week; cross-week date change requires both weeks unfinalized, else the whole update is rejected atomically. Restoring an entity never unlocks a finalized Contribution.
> - **Source:** S4 §3–4

#### BR-016

> - **Rule:** Absolute integer 0–100; may increase or decrease without confirmation; unchanged value cannot be saved; independent of Contributions in both directions.
> - **Source:** S5 §2.1

#### BR-017

> - **Rule:** Exactly one immutable event per successful change with previous %, new %, server timestamp, optional note ≤500. Events cannot be edited, deleted or backdated (no Effective Date); Contributions never create events; corrections append a new event. Event week = week containing its server timestamp.
> - **Source:** S5 §2.2–2.3; Q1/D1

#### BR-018

> - **Rule:** Week = [Monday 00:00, next Monday 00:00) in the week's snapshotted IANA timezone; profile timezone change applies from the next calendar week and never re-buckets history. Week ID = local Monday date.
> - **Rule (cont.):** The profile timezone is auto-detected from the browser at registration (fallback UTC) and editable in Settings.
> - **Rule (cont., D22):** A week's timezone is fixed when the week starts (its Monday 00:00). Until then a future week follows the profile timezone, also when a plan for it is already confirmed; the plan stays attached to the same Monday date. A week without any record has the timezone that was in effect when it started.
> - **Rule (cont., D48):** After a timezone change the current week is the latest week that has started, and "today" is the date in its timezone, so the date never goes back. The new timezone takes over at Monday 00:00 in the new timezone, and every instant around the change belongs to exactly one week (D-03-33, D-05-07): after a move east the week of the change is some hours shorter; after a move west the hours up to the new timezone's Monday already belong to the week of that Monday, read in the old timezone, so the week after the change is some hours longer. Past weeks are unchanged.
> - **Source:** S6 D1, D32; S10 §12; S8 D25; Q2/D2; Q23a/D22; Q49/D48

#### BR-020

> - **Rule:** Plans only for current and future weeks; past weeks read-only even if not finalized; no retrospective Original Plan. First Confirm = Original v1 = Current v1; each substantive Save Changes = new immutable version (unchanged save disabled). Stale concurrent saves rejected.
> - **Rule (cont., D40):** A plan can be created or changed for the current week and for at most the 4 weeks after it; a later week cannot be planned until it comes within that range. The range moves with the current week (BR-018). Past weeks can be opened without a limit.
> - **Rule (cont., D41):** The user sets the order of the Focus Goals. The order belongs to the plan of the week, not to a version: a substantive change is a change of the Focus Goals or of a Planned Attention, and a new order alone is saved without a new version.
> - **Source:** S6 D2–D3, D12–D16, D21–D24; Q41/D40; Q42/D41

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

#### BR-030

> - **Rule:** Start = latest Progress Event strictly before week start (else 0%); End = latest event strictly before week end (else Start); Change = End − Start (pp, may be negative). Goal set: deduplicated union of Original and Current Focus Goals; without a plan, Goals with Contributions or Progress Events in the week.
> - **Source:** S8 D13–D16, D29–D30; S5 §2.3.5

#### BR-031

> - **Rule:** Three optional prompts ("What went well?", "What didn't go as planned?", "What will I change next week?"), ≤2,000 characters each incl. newlines; server autosave with revision check; Finalize disabled while unsaved.
> - **Source:** S8 D07–D08, D17–D20, D31

#### BR-032

> - **Rule:** UI available in English (default) and Ukrainian at first MVP launch; all strings externalized from the start, each with its `en` and `uk` key (`AGENTS.md` §1), and the Ukrainian text is reviewed before launch (EPIC-11 REL-10…13, D68); user-authored content never auto-translated; localization never changes calculations or stored values.
> - **Source:** S9; S10 §12

#### FR-001

> - Given valid Full Name, Email, Password, Confirm and consent, when submitted, then User + Workspace + OWNER Membership exist and the user sees Welcome while Unverified.

#### FR-032

> - **Priority:** Must · **Phase:** EPIC-06
> - **Acceptance criteria:** `/weekly-focus?week=YYYY-MM-DD` (Monday) is the source of truth; past weeks read-only with "Past Week · Not Finalized/Finalized"; future weeks plannable up to 4 weeks ahead (D40); any week can be reached from a calendar, with no limit backwards. A `week` that is a valid date but not a Monday opens the week that contains it and the URL is corrected to its Monday; a value that is not a date opens the current week (D-06-06). Reflection differs on purpose (FR-040, D60).
> - **Source:** S6 WF-09, WF-11–12, WF-AC-27–32

#### FR-034

> - **Priority:** Must · **Phase:** EPIC-07
> - **Acceptance criteria:** Login lands on `/dashboard`; `period=current|previous` in URL (default current); sections Summary → Comparison → Focus Goals → Insights.
> - **Source:** S7 D1–D3, D32, AD-AC-01–09

#### FR-038

> - **Priority:** Must · **Phase:** EPIC-07
> - **Acceptance criteria:** Distinct states for No Weekly Plan, No Actual Data, Empty, Previous·Not Finalized, Previous·Finalized; Add Contribution only when an eligible Goal exists.
>   - Given Add Contribution is chosen on the Dashboard, then `/contributions` opens with the Add Contribution dialog open; the Dashboard has no dialog of its own (D57).
>   - Given a Workspace with a Project and no Goal, then the empty state names the Project (when there is one) or the number of Projects and offers Create First Goal; there is no Projects panel (A7) (D58).
> - **Source:** S7 §5 table, AD-AC-25–34; S1 ONB-AC-26; Q58/D57, Q59/D58

#### FR-039

> - **Priority:** Should · **Phase:** EPIC-07
> - **Acceptance criteria:** Given the user saved a Contribution, a plan or progress, when they return to the Dashboard in the same tab and what it shows for the selected week differs from what it showed before the save, then a transient "Updated" notice appears and dismisses itself after a few seconds; the first open, a reload and a save made in another tab never show it (D56, D75).
> - **Source:** S7 D4, §5, AD-AC-47; Q57/D56, Q79/D75

#### FR-040

> - **Priority:** Must · **Phase:** EPIC-08
> - **Acceptance criteria:** `/reflection` lists past weeks with Pending/Finalized; `?week=YYYY-MM-DD` opens a week; Dashboard "Review Week" preserves week context.
>   - Given past weeks exist, then the overview lists all of them newest first, each with Pending Reflection or Finalized, and loads more as the other lists do (ADR-013) (D62).
>   - Given no past week exists yet (every account in its first week), then an empty state gives the date the first week ends and says that its reflection appears then; it offers no action (D59).
>   - Given a `week` value that is the current week, a future week, a week before the first week of use, a date that is not a Monday or not a date at all, then the overview is shown and the parameter is dropped from the URL; a non-Monday date is not rounded to its Monday (D60).
> - **Related rules:** BR-028 · **Source:** S8 WR-01–02, WR-14, WR-AC-01–07; Q60/D59, Q61/D60, Q63/D62

#### FR-041

> - **Priority:** Must · **Phase:** EPIC-08
> - **Acceptance criteria:**
>   - Given a pending week, then attention uses the same formulas as the Dashboard with an Original/Current toggle.
>   - Given a Goal with last event 20% before the week and 35% inside it, then Start 20%, End 35%, Change +15 pp; with no event inside the week, Change 0 pp.
>   - Given the toggle is switched, then the Progress Review Goal set does not change.
>   - Given a past week with recorded time, then the week page shows Weekly Attention: the time recorded on each day of the week by Goal, as a stacked bar per day (By day) or as a grid of Goals and days (By goal), with a filter of the Goals shown; it changes no share, deviation or progress value, and it is not shown for a week with no recorded time (D76).
> - **Related rules:** BR-024–BR-026, BR-030 · **Source:** S8 WR-03–04, WR-AC-08–18, 41–42

#### FR-042

> - **Priority:** Must · **Phase:** EPIC-08
> - **Acceptance criteria:** Saving…/Saved/Save Failed + Retry; stale revision rejected with reload option; no Discard Changes action.
> - **Related rules:** BR-031 · **Source:** S8 WR-05–08, WR-15, WR-AC-19–26, 43

#### FR-043

> - **Priority:** Must · **Phase:** EPIC-08
> - **Acceptance criteria:** Confirmation lists locked data; success shown only after server commit; on conflict, refreshed review + reconfirmation; on server error only "Retry Finalization"; allowed without plan/activity.
> - **Related rules:** BR-029 · **Source:** S8 WR-09–12, WR-16, WR-AC-27–40, 44–45

#### FR-049

> - **Priority:** Must · **Phase:** cross-cutting (from EPIC-02)
> - **Acceptance criteria:**
>   - Given an action fails (a form-level, server or unexpected error), then a toast notification states the error; field errors stay under their fields.
>   - Given an error notification is shown, then it disappears by itself after 10 seconds; the countdown pauses while the pointer or the keyboard focus is on it, and Close dismisses it earlier.
>   - Given an action succeeds, then no notification is shown: the result itself is the confirmation (the page opened after a save, the closed dialog with refreshed data, the changed status).
>   - The inline status of a page is not a notification and is not changed by this rule: banners, Saving… / Saved / Save Failed (FR-042), the "Updated" notice (FR-039).
> - **Related rules:** NFR-005 · **Source:** Q32/D31

#### FR-050 — not covered

> - **Not covered:** Weekly Focus has the same dialog by FR-030; Reflection answers are autosaved (FR-042).

#### NFR-002

> - **Requirement:** Every read and write is authorized server-side against the user's Workspace; guessing IDs grants nothing; UI visibility is not authorization.
> - **Source:** S2 PRJ-AC-036; S3 GOAL-AC-39; S11 §7

#### NFR-003

> - **Requirement:** Name uniqueness, progress updates, plan versions, reflection drafts and finalization are safe under concurrent requests; stale writes are rejected, never silently overwritten; finalized history cannot be modified by a race.
> - **Requirement (cont., D30):** Repeating an action after an unclear failure never applies it twice: a repeated save creates no duplicate Contribution, and repeating Archive, Restore, Complete, Reopen or Finalize on an item already in that state succeeds without any further effect. The application never repeats a change on its own; the user sees the current state and decides.
> - **Source:** S2 PRJ-AC-038; S4 CON-AC-41; S5 PRG-AC-36; S6 §4.3; S8 §7.2; Q31/D30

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

#### NFR-008

> - **Requirement:** Server-side rate limiting and progressive slowdown on login, verification resend and reset; no permanent lockout.

#### NFR-010

> - **Requirement:** p95 API latency < 300 ms at 100 users; Dashboard first meaningful render < 2 s; Add Contribution completable in < 10 s by a returning user; availability best-effort; daily DB backup kept 30 days.
> - **Requirement (cont., D67):** The latency and render targets are measured on a fixed data profile: 100 accounts, each with 10 Projects, 50 Goals and 52 weeks of history with 20 Contributions a week. "First meaningful render" of the Dashboard is measured as Largest Contentful Paint.
> - **Requirement (cont., D68):** The external health check alerts the owner by email. Where the backups are stored off the host is open (Q72).
> - **Source:** Q17/D16; Q68/D67; Q69/D68

#### D30

> - **Decision:** D30 — No duplicate Contribution on a repeated save; a repeated Archive / Restore / Complete / Reopen / Finalize succeeds without further effect; no automatic repeat of a change. Mechanism: ADR-016. Affects NFR-003, BR-029, EPIC-02…EPIC-08.

#### D47

> - **Decision:** D47 — "Today" everywhere (the Goal Deadline "not before today", Overdue, the default and the limit of a Contribution date, the `/contributions` default) is the date in the timezone of the current week, as BR-013, ADR-014 and the delivered code already have it (D-04-14, D-04-18). It differs from the profile timezone only between a timezone change and the end of that week. No code changes. Affects BR-008, BR-013, FR-021, D13, D15, EPIC-03, PRD CT-02.

#### D48

> - **Decision:** D48 — The current week is the latest week that has started, and "today" is the date in its timezone, so the date never goes back. The new timezone takes over at Monday 00:00 in the new timezone, and every instant around the change belongs to exactly one week (D-03-33, D-05-07): after a move east the week of the change is some hours shorter; after a move west the hours up to the new timezone's Monday already belong to the week of that Monday, read in the old timezone, so the week after the change is some hours longer. Past weeks are unchanged. (Worded on 2026-12-21 as the delivered `weeks` module and the ADR-014 amendment have it; the interview said "the current week is longer after a move west", which D-05-07 does not give.) The story that writes the timezone entry never writes one whose start has already passed (D-05-08). Written into ADR-014 (Amendment of 2026-12-21). Affects BR-018, FR-008, EPIC-09 (SET-05, SET-AC-05), ADR-014.

#### D56

> - **Decision:** D56 — The "Updated" notice is shown when the user returns to the Dashboard after saving a Contribution, a plan or progress in the same browser session and the values were recalculated. Not on the first open and not on a reload. It dismisses itself after a few seconds. Affects FR-039, EPIC-07.

#### D59

> - **Decision:** D59 — Reflection with no past week: an empty state that gives the date the first week ends and says its reflection appears then. No action. Affects FR-040, EPIC-08.

#### D60

> - **Decision:** D60 — An invalid `/reflection?week=` value: the api answers 400 `validation_failed` as the lists do (D-03-20, D-04-25); the web normalizes the URL, drops the parameter and shows the overview. A non-Monday date is invalid; it is not rounded to its Monday. Affects FR-040, EPIC-08.

#### D61

> - **Decision:** D61 — Contributions dated before the first week of use stay outside Reflection: they exist and are listed, their weeks are never reviewed or finalized. EPIC-08 D03 is unchanged; Create keeps accepting such dates. Affects BR-028, EPIC-08.

#### D62

> - **Decision:** D62 — The Reflection overview lists all past weeks newest first, each with Pending Reflection or Finalized, loading more by ADR-013. Affects FR-040, EPIC-08.

#### D65

> - **Decision:** D65 — ADR-021 is Accepted (option A, Playwright with Chromium, Firefox, WebKit). A WebKit pass replaces the manual check of each story, and `docs/runbooks/keyboard-verification.md` stays for real Safari once per epic, before the epic is accepted; the checks run locally only, not in CI; the foundation story delivers the tool and one sample check, and only stories started after it write browser checks (delivered pages are not backfilled). Replaces "automated browser tests are considered at EPIC-11" (D39, the decisions of EPIC-03). Affects NFR-005, ADR-021, ADR-001, EPIC-11.

#### D69

> - **Decision:** D69 — When the Previous Week is before the first week of use, the Dashboard shows its Tracked Time and neither a finalization status nor Review Week. Affects FR-038, EPIC-07 (§5, AD-AC-09, AD-AC-53).

#### D70

> - **Decision:** D70 — Tracked Time is shown in the shared locale-aware duration format of ADR-020. Affects FR-038, EPIC-07 §4–§5.

#### D75

> - **Decision:** D75 — D56 is read as follows. "The same browser session" is the same tab: a save in another tab does not show the notice, although the values are re-read. "The values were recalculated" means that the data the Dashboard shows for the selected week differ from those shown before the save: its time, plan and attention, and each Goal's time in all weeks, progress, name, state and row order. A save that changes none of them shows no notice. Affects FR-039, EPIC-07 (§5, AD-10, AD-AC-47; its decisions D-07-05, D-07-09, D-07-10).

#### D76

> - **Decision:** D76 — The week page of Reflection shows **Weekly Attention** between the summary and the attention comparison, for a pending and for a finalized week: the time recorded in the week by day and Goal. A day is the date of the Contribution; the Goals are those with recorded time in the week. **By day** is a stacked bar per day with a segment per Goal and the times of a day on demand; **By goal** is a grid of Goals and days with the minutes of each cell. A filter chooses the Goals shown and acts on this section only, with Select all. A Goal keeps its colour whatever is filtered; at most eight Goals have their own colour, the rest are shown together as "Other goals". The chosen view is not kept in the URL. The section is not shown for a week with no recorded time. It is a display of recorded time and changes no share, deviation, progress value or insight. Affects FR-041, EPIC-08 (§5.3, WR-AC-54…57).

#### Assumptions A2, A7

> - `A2 (S8 D03):` "User's first week of app use" = the calendar week (in the registration timezone) containing account creation.

> - `A7 (C20):` Notifications, help center, Activity feed, Dashboard "Your Projects/Next Steps" panels and Reflection "History" tab are out of MVP scope unless approved later.

### docs/product/Archipelago_PRD_v1.2.md

#### §11 — answers not translated, §16 — snapshots

> - User-authored project and goal names, contribution notes and reflection answers are not automatically translated.

> - Preserve immutable historical plan versions, events and finalized snapshots.

> - Finalizing a week derives its progress review from historical events, never from current goal progress, and never changes goals, contributions or plans.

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
>    _Noted 2026-12-21 (owner, BRD D65):_ ADR-021 (Accepted) brings Playwright forward: its
>    foundation story adds the tool for real-browser checks of single pages, before the first
>    end-to-end journey.

### docs/adr/ADR-004-shared-validation-vectors.md

#### Decision

> **Option A.**
>
> - Location: `packages/shared/src/validation-vectors/<rule-set>.ts`, re-exported only from the
>   subpath `@archipelago/shared/validation-vectors` (not from the main entry).
> - Shape: `export const passwordVectors = { accept: [{ value, note }], reject: [{ value, note }] }`
>   — values and a one-line reason only; no error messages or codes (those differ per side).
>   An accept entry of a normalizing rule may also carry `stored`, the expected stored string; the
>   api and the web tests both assert it (D-02-09: `storedNameVectors`, `descriptionVectors`).
> - Ownership: the **api** story that owns the rule writes the set (at `TEST_FIRST`, as a test
>   fixture with its hash in `tests.md`); the **web** story only imports it. A missing set is an api
>   contract gap (`stage-map.yaml` → `web_depends_on_api`).
> - Each set names its rule ID (e.g. BR-002) in a comment.

### docs/adr/ADR-005-id-strategy.md

#### Decision

> **Option A.**
>
> - Every `app` table's primary key is `id uuid` with default `uuidv7()`; in Prisma:
>   `id String @id @default(dbgenerated("uuidv7()")) @db.Uuid`.
> - The database generates IDs; application code does not, unless a use case must know an ID before
>   insert — then it uses a UUIDv7 generator chosen in that story's plan.
> - On the wire and in logs an ID is the canonical lowercase hyphenated string. Clients treat it as
>   opaque; no ordering or time semantics are promised.

### docs/adr/ADR-006-date-time-handling.md

#### Decision

> **Option A.**
>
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
> - No date library is added now. The first story that needs timezone arithmetic (EPIC-06 week
>   boundaries) chooses one in its plan. _2026-11-25: decided by ADR-017 — `temporal-polyfill`,
>   only inside the `weeks` module (ADR-014)._
> - `apps/web` formats instants for display in the user's locale and timezone; it sends and
>   receives the wire formats above.

### docs/adr/ADR-007-logging-format.md

#### Decision

> **Option A.**
>
> - `apps/api` logs through the NestJS `Logger` backed by `ConsoleLogger` with `json: true`, one
>   JSON object per line on stdout. Docker collects it; no log shipping in MVP.
> - **Message:** a short constant description (`outbox event delivery failed`), never interpolated
>   with data. Data goes in fields.
> - **Allowed fields:** `level`, `timestamp` (ADR-006 format), `context` (class or module),
>   `message`, and an allowlist of non-sensitive identifiers and facts: entity IDs (`userId`,
>   `workspaceId`, `eventId`, ADR-005), `requestId`, `eventType`, `attempt`, `durationMs`, `status`,
>   and an error class / code. A new field name is added to the allowlist by the story that needs
>   it, in api-patterns.
> - **Never logged** (AGENTS.md §7, NFR-004): passwords, access / refresh tokens, session
>   identifiers, verification / reset tokens, links containing them, OAuth codes and ID tokens,
>   email addresses, names, email bodies, Reflection text, request bodies. Errors from external
>   systems (SMTP, Prisma) are logged by class and code, not by their raw message, because messages
>   can echo input.
> - **Levels:** `error` (needs attention: a terminal failure), `warn` (recovered or retried
>   failure), `log` (lifecycle events), `debug` / `verbose` off in production.
> - Each story that logs sensitive-adjacent data has a test that captures the output and asserts the
>   forbidden values do not appear.
> - Scope: `apps/api`. `apps/web` follows the same never-logged list; its format is decided when the
>   BFF first logs.

### docs/adr/ADR-008-api-error-format.md

#### Decision

> **Option A.**
>
> - Every non-2xx response from `apps/api` has the body
>
>   ```ts
>   type ApiError = {
>     code: string; // stable snake_case machine code, e.g. 'invalid_credentials'
>     fieldErrors?: Record<string, string[]>; // DTO property → error codes
>   };
>   ```
>
>   No `message`, no translated text, no stack trace, no internal detail. The HTTP status keeps its
>   meaning.
>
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
> - **Enumeration (BR-005):** where an outcome must not reveal account existence, every such case
>   returns the same status and the same `code` with no `fieldErrors`.
> - **OpenAPI:** one `ApiError` schema, referenced by every endpoint's error responses with the
>   codes it can return.
> - **401 is split by `code` (owner-approved 2026-11-13).** NestJS answers both a failed sign-in and a
>   dead session with `401`. `apps/web` maps `ApiError` to `BffError` in `lib/api` and keys on
>   `code`: only `session_invalid` means "session ended" (web-patterns §7: clear client state,
>   redirect to Session Expired; _noted:_ only the BFF's `session_missing` goes to Login, D-01-24,
>   D-01-25); `invalid_credentials` reaches the sign-in form as a form-level error. When
>   accepted, web-patterns §7's "`401` → session ended" is narrowed to `code: 'session_invalid'`.
>   The alternative was a non-401 status for a failed sign-in; it was not chosen because 401 is the
>   HTTP meaning of "authentication failed". _2026-11-15, D-01-24 (US-01-04-api):
>   `session_expired` (lifetime limit reached) also means "session ended"._

### docs/adr/ADR-011-workspace-scoping.md

#### Decision

> **Option A and option X.**
>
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

#### Amendment (2026-12-15, owner, D-05-20)

> The Decision stands; one write across module tables is allowed, and only this one.
>
> - **The Workspace revision.** `app.workspaces.revision` is raised by the PostgreSQL function
>   `workspaces_bump_revision()`, run by a deferred constraint trigger on every table of schema
>   `app` that has `workspace_id`, in the writer's own transaction (US-05-13-api). The trigger
>   writes the `workspaces` module's table from other modules' tables. This amendment allows
>   exactly that write; no application code of another module writes `app.workspaces`.
> - **Every new table with `workspace_id` carries the trigger.** An integration test reads the
>   catalog and fails when such a table has none.
> - **One Workspace per transaction.** The triggers are deferred, so the Workspace row is locked
>   at `COMMIT`, after every lock of ADR-014's order; a transaction that writes rows of two
>   Workspaces is not supported.
> - **Reading it.** The revision is read through the `workspaces` module contract
>   (`GET /api/v1/workspace/revision`, Workspace from the principal). It is a `bigint` sent as an
>   opaque decimal string and compared only for equality; it is not an ADR-012 `version` and no
>   caller does arithmetic on it or orders by it.
> - **EPIC-09.** Account deletion keeps to one Workspace per transaction and runs
>   `SET CONSTRAINTS ALL IMMEDIATE` before any `ALTER` that follows a write (D-05-10, D-05-20).

### docs/adr/ADR-012-optimistic-concurrency.md

#### Decision

> **Option A.**
>
> - **Column.** A resource the user edits and that an epic protects against stale writes has
>   `version integer NOT NULL DEFAULT 1`. In MVP: Project, Goal, Contribution (added by the owner
>   on 2026-12-07: Edit Contribution carries `version`; Delete does not), the Weekly Plan of a
>   week, the Reflection draft of a week. A Goal has one `version` for its metadata, status, archive flag and
>   progress.
> - **Read.** Every response DTO of such a resource includes `version`.
> - **Write.** A request that changes field values (edit a Project or Goal, update progress, save a
>   plan, autosave a draft) carries the `version` the client read (required integer ≥ 1; _noted 2026-12-21:_ `0` on the
>   first create of a resource keyed by a natural key, the Weekly Plan — One name below,
>   api-patterns §1). The
>   adapter writes with a conditional statement in the use case's transaction —
>   `UPDATE … SET …, version = version + 1 WHERE id = $1 AND version = $2` — and zero rows means the
>   write is stale (api-patterns §1, conditional write). A Weekly Plan save that only reorders its
>   Goals, or changes nothing, compares `version` under a `FOR UPDATE` lock of the plan row but does
>   not increment it; only a change of Goals or Planned Attention stores a new version (D-06-16;
>   noted 2026-12-15, project owner).
> - **Refusal.** A stale write is `409 stale_write` in the ADR-008 format, with no `fieldErrors`
>   and no copy of the current state. The client reads the resource again and shows the conflict.
>   Where an epic requires the conflict to show the current value (EPIC-05 PRG-AC-37) the web
>   layer satisfies it by that re-read; the save stays blocked until it completes.
> - **One name.** The field is `version` on the wire for every resource. Epic terms map to it:
>   EPIC-06 `expectedCurrentVersion` is the plan's version number (the latest confirmed version, `0`
>   when none exists), EPIC-08 `revision` is the draft's `version`.
> - **State transitions without a payload** (archive, restore, complete, reopen) do not take
>   `version`. Their conditional write checks the state they start from (`WHERE … AND archived_at IS
NULL`) and increments `version`. A transition whose target state is already reached is a
>   success with the current resource and no change; one that is not allowed from the current state
>   is a `409` with the resource's own code, named in that story's spec (ADR-016 §4; amended
>   2026-11-25).
> - **Uniqueness** races (two creates of the same name) are not this mechanism: the unique index
>   decides, and the loser gets the resource's `409 …_name_taken` code.
> - **Web.** A `409 stale_write` never auto-retries. The hook invalidates the resource's query, the
>   form or dialog shows the conflict state the epic defines, and a new save uses the new `version`.

### docs/adr/ADR-013-pagination.md

#### Decision

> **Option A.**
>
> - **Request.** `limit` (integer, 1–100; the default is the epic's page size, or 100 where the
>   epic sets none) and `cursor` (optional opaque string). Filters and sorting are separate
>   parameters defined by the epic.
> - **Response.** One envelope for every list endpoint:
>
>   ```ts
>   type Page<T> = {
>     items: T[];
>     nextCursor: string | null; // null: no further rows
>   };
>   ```
>
>   An endpoint adds `totalCount` only when its epic shows a count (EPIC-05 "Showing X of Y").
>
> - **Order.** Every list has a total, deterministic order: the epic's sort keys followed by `id`
>   as the last key (Contributions: `date` descending, then `id` descending). The query is a keyset
>   condition on that tuple, never `OFFSET`.
> - **Cursor.** The base64url encoding of the last returned row's sort tuple. It is opaque to
>   clients, valid only with the same filters and sort, and carries nothing secret. An undecodable
>   cursor is `400 validation_failed` with `fieldErrors.cursor`.
> - **Unpaged lists.** A list whose epic sets no page size uses the same envelope with the default
>   limit of 100, and the web follows `nextCursor` until it is `null`, so the reader gets every
>   row. If a Workspace outgrows this, the list gets a page size in its epic; the API does not
>   change.
>   _Amended 2026-12-05 (owner, D-03-39):_ the Projects List (EPIC-02 PRJ-BR-026) and the Goals
>   List (EPIC-03 §3.1) now have a page size of **50** with Load More and are paged lists. Still
>   unpaged: the Project select of Create Goal, the Project filter options of the Goals List and
>   the Goals section of Project Details.
> - **Web.** A paged list is a TanStack `useInfiniteQuery`; the cursor is query state, not a URL
>   parameter. Filters and sorting stay in the URL (web-patterns §4), and a filter change starts
>   from the first page. The control is **Load More** (or Next), without page numbers. Rows are
>   not loaded on scroll and a list is not virtualized (owner, 2026-12-05).

### docs/adr/ADR-014-weeks-module.md

#### Decision

> **Option A.**

#### Decision → Ownership

> `apps/api/src/modules/weeks/` owns three things and nothing else: the timezone that applies to
> each week, the identity and boundaries of a week, and whether a week is finalized. It depends on
> no other domain module _(noted 2026-12-21: except the `identity` and `workspaces` contracts, which
> its protected reads import, US-04-02-api C1; `docs/architecture/module-map.md`)_. `contributions`, `goals` (progress), `focus`, `analytics` and
> `reflections` depend on its `contracts/`; it never imports them.

#### Decision → Timezone per week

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

#### Decision → Contract

> Other modules use only these operations, inside their own transaction:

> | the week of a local date | Contribution date → week; `?week=YYYY-MM-DD` validation (must be a Monday) |
> | the week containing an instant | Progress Event timestamp → week; "current week"; "today" |
> | the boundaries of a week as instants | Queries over `timestamptz` columns (history, Start/End progress) |
> | assert that the given weeks are open | Every mutation of week-owned data; takes the lock described below |
> | mark a week finalized | Only the finalization workflow of EPIC-08 |
> | the status of weeks (current, past, finalized) | Read models: Dashboard, Reflection overview, per-Event Finalized marker |

#### Decision → Finalized state and the lock

> - A week has a row `(workspace_id, week_start)` with `finalized_at` (null while open). The row is
>   created on first use.
> - A mutation of week-owned data calls "assert open" for every week it touches (both weeks of a
>   cross-week Contribution edit) before changing anything. The call ensures the row exists and
>   takes a shared row lock on it; a finalized week raises the module's error, which the caller
>   maps to its own `409` code (EPIC-04 "Week finalized").
> - Finalization takes an exclusive lock on the same row, so it waits for running mutations and
>   later mutations see the finalized state. Neither side can slip between check and write.
> - Lock order, to avoid deadlocks: week rows first, in ascending `week_start`, then the module's
>   own rows. This extends api-patterns §1.
> - Until EPIC-08 ships nothing sets `finalized_at`, but every mutation written from EPIC-04 on
>   already calls the contract.

#### Decision → Finalization

> EPIC-08 adds `src/workflows/week-finalization/`: one Unit of Work that validates the review,
> stores the finalized Reflection through the `reflections` contract and marks the week finalized
> through the `weeks` contract (AGENTS.md §3.9). `reflections` does not write week state itself.

#### Decision → Web

> The browser and the BFF never compute week boundaries or "today". They send local dates
> (`YYYY-MM-DD`) and receive the week and its status from the API read models.

#### Amendment (2026-12-21, owner, BRD D48)

> The Decision stands. The owner confirmed how the current week and "today" behave after a profile
> timezone change, as the stories had settled it (D-03-33, D-04-14, D-04-17, D-05-07, D-05-08 in
> `docs/stories/epic-03…05/decisions.md`) and as `weeks` already implements it. No code changes.
>
> - **Which entry owns an instant (D-03-33).** The entry whose `effective_from_week` Monday 00:00,
>   taken in the entry's **own** timezone, is the latest such start ≤ the instant. A new entry
>   therefore takes over at Monday 00:00 in the **new** timezone.
> - **The current week and "today" (BRD D47, D48; D-04-14).** The current week is the latest week
>   that has started: the local Monday of the current instant in the timezone of the entry that
>   owns it. "Today" is the date in that timezone, so the date does not go back at the switch. This
>   is what "the week that contains it" means under Timezone per week.
> - **The weeks around the switch.** After a move east the new timezone's Monday comes first, so
>   the week in which the change was made is shorter by the difference. After a move west the old
>   timezone keeps the instants up to the new timezone's Monday; they already belong to the week
>   of that Monday, with the old timezone (D-05-07), so that week is longer by the difference. Past
>   weeks are unchanged.
> - **Fixed and owning timezone.** The timezone of week `W` is still the entry with the greatest
>   `effective_from_week` ≤ `W`. The timezone that owns an instant differs from it only inside the
>   gap of a move west (D-05-07).
> - **A week before the first entry (D-04-17)** takes the timezone of the Workspace's earliest
>   entry.
> - **Writing an entry (D-05-08).** The story that writes a timezone entry (EPIC-09) never writes
>   one whose start, Monday 00:00 in the new timezone, has already passed, so no recorded Progress
>   Event changes its week.

### docs/adr/ADR-016-idempotent-mutations.md

#### 1. Edits — `version`

> A repeated edit is handled by ADR-012. If the first attempt was applied, the repeat is
> `409 stale_write`; the client re-reads the resource and sees the change. Nothing is applied twice.

#### 4. State transitions — the target state

> - A transition whose target state is already reached is a **success**: `200` with the current
>   resource, no change, no `version` increment, no outbox event or other side effect. This holds
>   for Archive, Restore, Complete, Reopen and **Finalize** (EPIC-08 D23, WR-AC-30).
> - A transition that is not allowed from the current state (Complete an archived Goal, a mutation
>   in a finalized week) stays a `409` with the resource's own code.
> - The adapter still writes conditionally (`WHERE … AND archived_at IS NULL`); zero rows leads to a
>   re-read that decides between the two cases above.
> - Finalize repeated on a finalized week returns the finalized status even when the confirmation
>   it carries is out of date; on a week that is still open, a stale confirmation is refused as
>   EPIC-08 describes (D32).

#### 6. Web: no automatic retry

> - Neither the BFF nor a mutation hook repeats a mutation on its own. Queries (`GET`) are not
>   affected.
> - After an ambiguous failure — a timeout, a network error, a `5xx` — the form or dialog stays
>   open with the entered values and shows the error; the queries of the affected resource are
>   invalidated so the user sees the authoritative state; the user repeats the action. The repeat
>   is safe by rules 1–5.
>   _Noted (owner, 2026-12-22; US-02-04-web):_ as delivered, an edit form keeps its input and does
>   not re-read its resource after a timeout or `5xx`; list queries are still invalidated when the
>   mutation settles (web-patterns §7).
> - The submit guard (web-patterns, forms; PRJ-AC-008) still prevents a double click; it is a
>   convenience, not the protection.

### docs/adr/ADR-019-list-reads.md

#### Decision

> **Option A.**
>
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
> - **Epic wording.** "TanStack Query keys include the filters" in an epic binds a list only when
>   this ADR makes it a TanStack list. For a gate list the same intent — no stale or wrongly
>   shared result — is met by reading on every request with the filters of the URL.
> - _(detail)_ **Settled with the first TanStack list** (US-03-16-web; noted 2026-12-21, these two
>   details were open when the ADR was accepted): how a BFF `GET` read reports an ended session
>   without changing session state in a `GET` handler — web-patterns §7 (D-03-41); the retry
>   setting of read queries — web-patterns §5 (D-03-42).
> - _(detail)_ **Outgrowing a gate.** If an unpaged list gets a page size in its epic (ADR-013), it
>   moves to TanStack Query in that story.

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

#### Decision

> **Option A.**
>
> 1. `apps/web` gets Playwright with three projects: Chromium, Firefox, WebKit. Browser checks are
>    `apps/web/e2e/*.browser-spec.ts`, run by `pnpm --filter @archipelago/web test:browser` against
>    the locally started web app, api and database (like `test:int`: local only, not in CI).
> 2. A web story that adds or changes a page or a dialog has, in its AC → test matrix, one browser
>    check row per rule that `jsdom` cannot show:
>    - **NFR-006:** at a 320 px viewport, in `en` and `uk`, each UI state the spec lists has
>      `document.documentElement.scrollWidth <= clientWidth`;
>    - **NFR-005:** the keyboard path the spec's Accessibility row states — where the focus is
>      after each step — in all three projects.
> 3. `TEST_FIRST` writes these checks red, `IMPLEMENTATION` makes them green, `REVIEW` runs
>    `test:browser` with the web checks. A browser check replaces the manual check of the same AC;
>    what still needs a person (a real provider, a judgement of the look) stays a manual check.
> 4. Delivered by one foundation story (`US-00-<nn>-ops`: the dependency, the config, the seeded
>    sign-in helper _(noted: delivered as `signUp(page)`, a fresh user per test through the register
>    page, no seed — US-00-38-ops, web-patterns §12)_, the `REVIEW` check line in `stage-map.yaml`, the topic in
>    `apps/web/docs/patterns/12-tests.md`), proposed by the next `BACKLOG_SYNC`. Until it is `DONE`
>    the manual checks stay as they are.

#### Answers of the owner (2026-12-21, BRD D65)

> The three questions asked with the proposal are answered:
>
> - **Browsers:** a WebKit pass replaces the manual check of each story.
>   `docs/runbooks/keyboard-verification.md` stays for real Safari, run once per epic, before the
>   epic is accepted.
> - **Where it runs:** locally only, not in CI.
> - **Scope of the first story:** the foundation story delivers the tool and one sample check. Only
>   stories started after it write browser checks; delivered pages are not backfilled.
>
> This replaces "automated browser tests are considered at EPIC-11" (BRD D39; EPIC-03 decisions).

### docs/design/README.md

#### Foundations — Page header

> - **Page header.** `h1.page-title` with its badges, `p.page-subtitle` under it, the page actions
>   on the right from `sm` and stacked full-width below. A page under a list (create, details,
>   edit) has a **back link** above the title that names its parent; there are no breadcrumbs.

#### Foundations — Actions

> - **Actions.** One primary (`default`) action per page or dialog; other actions are `outline`;
>   icon actions in a table row are `ghost` `icon` controls with an accessible name: a link when
>   they navigate, a button when they act on the page (web-patterns §9a). The confirm
>   button of an action that removes data is the filled `destructive` variant (white on
>   `--destructive`) with the trash icon (owner, 2026-12-07; first used by Delete Contribution);
>   Archive is not such an action and keeps the primary button.

#### Foundations — Tables

> - **Tables** (BRD NFR-005, D39). A native `table` with a name (`aria-labelledby` the heading of the
>   page or section that shows it, D-03-08), `th scope="col"` headers and the item's name cell as
>   `th scope="row"`. Links and actions are reached with Tab; cells have no arrow-key navigation
>   and a row is never clickable as a whole. `table`, `tr`, `th` and `td` keep their table
>   `display` (a column is hidden with `hidden sm:table-cell`), or Safari drops the table
>   semantics. The one exception is the Plan form below 400 px (EPIC-06): its parts change display
>   and each carries its explicit table role.

#### Foundations — Dialogs

> - **Dialogs** (BRD NFR-005, D39). The focus stays inside an open dialog and the page behind it
>   is inert (the Radix modal behaviour; no `inert` attribute, D-03-08). A confirmation opens with the focus on Cancel. On close the focus returns to the
>   control that opened the dialog, or to the page title when the action removed that control;
>   Unsaved Changes opened over a dialog form returns it to that form. A dialog that holds a form
>   (owner, 2026-12-07; first used by Add / Edit Contribution) is wider (`max-w-lg`), has a close
>   control in the title row and opens with the focus on its first field that needs input; its
>   padding is 16 px below 360 px.

#### Foundations — Filters in the URL

> - **Filters in the URL.** A view filter (Active / Archived / All) is a row of pill links with
>   `aria-current`; other filters are the shared Select or DatePicker; no counts.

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
>   a past week without a plan shows "No confirmed plan". The banner of a week that is not
>   finalized carries a link to its Reflection page (drawn with the EPIC-08 mockups).

#### EPIC-07 — pills, plan link, Updated, finalized banner, Δ

> - The baseline switch is the two pills of the Weekly Focus Comparison tab, Current Plan v\<n> /
>   Original Plan v1, in the Attention Comparison heading; with one confirmed version it is not
>   drawn; without a confirmed plan both pills are drawn disabled (decision 24).

> - For a past week the plan link reads **View Plan** instead of Edit Plan.

> - The Updated notice is a status line under the period switch that disappears after 5 seconds
>   and has no Close control.

> - The banner of a finalized Previous Week says that its plan and recorded time are locked. It
>   does not say that the values of the page no longer change: a Goal's time in all weeks, its
>   Progress and its state are shown as they are now (AD-AC-54, BRD D73; owner, 2026-12-23).

> - Δ is coloured by its sign (owner, 2026-12-23): above the plan `text-info`, below it
>   `text-warning-text`, a Δ that reads 0.0 pp muted. Blue and orange, not green and red: the
>   success green does not reach 4.5:1 as text, and a deviation is not a good or a bad result.

#### EPIC-08

> Numbers follow EPIC-08 §10. The sample dates follow the "today" of the other mockups (Sat,
> Nov 28, 2026): the reviewed week is Nov 16 – 22, the account's first week is Oct 5 – 11. The
> summary cards and the Attention Comparison are drawn by the EPIC-07 functions of
> `dashboard.js` (EPIC-08 §5.1), so their figures follow the same formulas.
>
> Decisions the mockups make where the epic is silent, approved with them:
>
> - **One page, no tabs.** A week is one page read from top to bottom: summary cards, Weekly
>   Attention, Attention Comparison, Goal Progress, Your Reflection, the finalization. The boards' tabs (Plan &
>   Results / Reflection / Summary) and the History tab (A7) are not drawn.
> - **Weekly Attention** (BRD D76, EPIC-08 §5.3, WR-AC-54…57; owner, 2026-12-25). A section between the cards and the Attention Comparison with two views of the time recorded
>   in the week by day and Goal: **By day**, a stacked bar per day with a segment per Goal and a
>   tooltip with the day's times; **By goal**, a grid of Goals and days with the minutes of each
>   cell, also as a step of one hue. The chips under it are the legend and a filter of this
>   section only, with Select all. Drawn in the product with Recharts. Eight Goal colours in a
>   fixed order, checked for colour-vision deficiency; a Goal keeps its colour when others are
>   filtered; from the ninth Goal on, one grey "Other goals". The grid is blue, not the brand
>   orange, which is a Goal colour. The view is not kept in the URL; the section is not drawn
>   for a week with no recorded time.
> - **The title of a week page is the week**, with the status badge **Pending Reflection**
>   (`badge-warning`, hourglass) or **Finalized** (`badge-neutral`, lock) and a back link to the
>   overview. There is no "Ready to Finalize" status.
> - **Overview.** A table of Week, Status and the time of finalization; no Pending / Finalized
>   filter and no figures of the week; 25 weeks, then Load more (ADR-013).
> - **Goal Progress.** Start, End and Change in whole percentage points; the Change is coloured
>   by its sign as the Δ of the Attention Comparison (owner, 2026-12-27; it replaces the
>   uncoloured Change of 2026-12-25): a rise `text-info`, a fall `text-warning-text`, a 0 pp
>   muted; below 640 px Start and End stand under the Goal.
> - **Autosave status** stands in the heading of Your Reflection; each field shows its count
>   against 2,000 and stops at the limit. A draft version conflict is a warning banner in the
>   section with **Load the latest answers**; the fields are read-only until then.
> - **Finalize Week** is the one primary action, in a row under the answers, with a line that
>   says what it locks or why it is disabled. The confirm button of the dialog is primary, not
>   destructive.
> - **Finalized** answers are text, not fields; a blank one reads "No answer". The banner gives
>   the time of finalization. Screens 11 and 12 are one page state (BRD FR-049).
> - **Finalization conflict and server error** are shown on the page, not in the dialog (an
>   exception to Foundations → Messages): a banner above the refreshed review; after a server
>   error the primary action reads **Retry Finalization** and opens no second dialog.
>
> Links from the earlier epics, drawn with these mockups: **Review Week** of the Dashboard
> (EPIC-07 AD-AC-09) and the link of the past-week banner of Weekly Focus (EPIC-06 → Past weeks)
> open the week page.
>
> The chart colours are not theme tokens yet: the eight Goal colours, in this order, are
> `#257de0`, `#f47230`, `#00b894`, `#f2a600`, `#ee7fac`, `#008a17`, `#6a4ce2`, `#ec4647`; the
> grid steps are `#cce3fd`, `#9dc8f7`, `#6aabf1`, `#2370cd`, `#0f4a96` (white text on the last
> two). Four of the Goal colours are below 3:1 on white, which is why the By goal grid and the
> chips always name the Goals. The story that builds the chart adds them to `theme.css`.
>
> Product rule decided at the review and written into the BRD (v1.18) and EPIC-08: Weekly
> Attention on the week page (D76, §5.3).

### docs/epics/EPIC-02_Projects_Management.md

#### PRJ-BR-020, PRJ-AC-028, 034, 041

> | PRJ-BR-020 | Archiving/restoring does not delete Contributions, Progress Events or historical/finalized Weekly Reflections. |

> - **PRJ-AC-028:** Archive does not delete or rewrite Contributions, Progress Events, saved Weekly Plans or finalized Reflections.

> - **PRJ-AC-034:** Restore does not rewrite finalized historical records.

> - **PRJ-AC-041:** Changes to current Project state do not retroactively modify finalized weeks or stored plan versions.

### docs/epics/EPIC-03_Goals_Management.md

#### GOAL-AC-36

> - **GOAL-AC-36:** Archive, Restore, Complete and Reopen do not rewrite finalized Contributions, Progress Events, weekly plan versions or Reflections.

### docs/epics/EPIC-04_Contributions_Management.md

#### CON-AC-17, 18, 19, 41

> - **CON-AC-17:** Creation in a finalized week is rejected.

> - **CON-AC-18:** Finalized Contributions are read-only and cannot be edited or deleted.

> - **CON-AC-19:** Cross-week Date changes require both weeks to be unfinalized.

> - **CON-AC-41:** Concurrent finalization and Contribution mutations cannot alter finalized history.

### docs/epics/EPIC-05_Progress_Tracking.md

#### PRG-AC-30…33

> - **PRG-AC-30:** Finalized Progress Events remain immutable and viewable.
> - **PRG-AC-31:** A new update is allowed in an open current week even when previous weeks are finalized.
> - **PRG-AC-32:** Weekly starting Progress equals the last value before week start, or 0% if none exists.
> - **PRG-AC-33:** Finalizing a week does not modify existing Progress Events.

### docs/epics/EPIC-06_Weekly_Focus_Planning.md

#### WF-AC-27, 31

> - **WF-AC-27:** Past weeks are read-only for planning, even when not finalized.

> - **WF-AC-31:** Reflection may finalize a past week without a confirmed plan.

### docs/epics/EPIC-07_Alignment_Dashboard.md

#### §5 Previous Week, not finalized; before the first week of use

> | Previous Week, not finalized | Historical sum | Computed if eligible | Read-only | Past Week — Not Finalized; Review Week (delivered with EPIC-08, §11); actual may update |

> | Previous Week before the first week of use (BRD D61, D69) | Historical sum | Unavailable | Disabled | No finalization status and no Review Week: the week is outside Reflection |

#### AD-14, AD-AC-09, 32, 34, 47, 53

> **AD-14 — Open Weekly Reflection.** Select Review Week → navigate to Reflection with selected week context; Reflection owns manual finalization.

> - **AD-AC-09:** Review Week opens Reflection with selected week context; it is not offered for a week before the first week of use (AD-AC-53).

> - **AD-AC-32:** Previous Week differentiates Not Finalized and Finalized statuses.

> - **AD-AC-34:** Finalized historical data and resulting analytics remain immutable.

> - **AD-AC-47:** An `Updated` banner appears only after actual recalculation and is transient, not persistent on reopen: it is shown on the return to the Dashboard after a Contribution, a plan or progress was saved in the same tab and what the Dashboard shows for the selected week differs from what it showed before the save, never on the first open, on a reload or after a save in another tab, and it dismisses itself after a few seconds (BRD D56, D75).

> - **AD-AC-53:** When the Previous Week is before the first week of use (BRD D61), the Dashboard shows its Tracked Time, no finalization status and no Review Week (BRD D69).

### docs/stories/epic-05/decisions.md

#### D-05-07

> - **Decision:** "The week containing an instant" returns the local Monday of the instant in the
>   timezone of the entry that owns it (D-03-33), and that owning timezone. For a history of Kyiv
>   from 2026-10-26 and New York from 2026-11-02, `2026-11-02T02:00Z` is week 2026-11-02 with
>   `Europe/Kyiv`: the same week as `currentWeek` at that instant. The returned timezone differs
>   from the week's fixed timezone (ADR-014 "greatest ≤ W") only inside that gap; everywhere else
>   they are equal. US-05-02-api locks the returned week; US-05-04-api shows the Event in the
>   returned timezone.

#### D-05-18

> - **Decision:** Pages re-read their data so that a change made in another tab, browser or device
>   becomes visible: (1) on return to the tab — `visibilitychange` to visible, window `focus`,
>   `online`, `pageshow`; (2) while the tab is visible, when the Workspace revision changed — a
>   cheap poll of the revision about every 5 seconds through a BFF `GET` (interval: D-05-24). A
>   re-read invalidates the TanStack queries and runs `router.refresh()` in a transition for the
>   server-read parts. The global `QueryClient` default `refetchOnWindowFocus` stays `false`.
>   **Amends D-03-42** (EPIC-03, not edited here): "except the return/revision re-read done by one
>   listener in the (protected) layout".

#### D-05-19

> - **Decision:** The `router.refresh()` of a re-read is held while the tab has unsaved changes
>   (the leave guard armed), any modal dialog is open (a form or a confirmation), or a mutation or
>   a hook's own re-read is pending; it runs once when all of them have ended. TanStack queries are
>   not held. A clean Edit Goal or Edit Project page is refreshed: its form is keyed by `version`
>   and remounts with the fresh values. Without the hold, Edit forms lose typed input
>   (`key={version}` in `edit-goal.tsx`, `edit-project.tsx`).

#### D-05-20

> - **Decision:** The Workspace revision is a column on `app.workspaces`, bumped by a PostgreSQL
>   trigger on every table of schema `app` that has `workspace_id` (ADR-011), in the writer's
>   transaction. An integration test reads the catalog and fails when a table with `workspace_id`
>   has no revision trigger. The revision is read through the `workspaces` module contract. The
>   trigger writes into the `workspaces` module's table from other modules' tables; this decision
>   allows exactly that. The migration touches existing tables: risk high.

#### D-05-22

> - **Decision:** No. Only a failed **background** re-read (the return/revision re-read) keeps the
>   data shown; a failed re-read after the tab's own mutation (save, delete, restore) shows the
>   error block as today, since the rows are known to be out of date. A failed background re-read
>   shows no toast (FR-049).

### docs/stories/epic-06/decisions.md

#### D-06-03

> - **Decision:** Proposed placement of the carry-overs D-02-03, D-02-04, D-03-05 and D-05-04. The
>   warnings for a Focus Goal that is Completed, archived or of an archived Project are read live
>   by the plan read (US-06-03-api) and shown on the read view (US-06-03-web) and in Edit
>   (US-06-07-api, US-06-07-web); a priority change moves Expected only (US-06-05-api). That
>   Project, Goal, progress and Contribution operations never rewrite a stored version is proven by
>   one cross-module test story (US-06-12-api). A version stores Goal IDs and allocations, no
>   priority, which answers EPIC-02 §13.5.

#### D-06-23

> - **Decision:** A new module `analytics` (`apps/api/src/modules/analytics/`) owns the calculation
>   of Actual, Focus and Unplanned Attention and publishes it as one application contract, which
>   EPIC-07 and EPIC-08 reuse (epic §8 "One owner"). It depends on the contracts of `contributions`,
>   `focus`, `goals`, `weeks` and `workspaces`; none of them imports `analytics`. The owner's
>   approval replaces an ADR; the module map row is added at HUMAN_ACCEPTANCE of US-06-11-api.

### docs/stories/epic-07/decisions.md

#### D-07-11

> - **Decision:** The epic was accepted with these findings of `epic-review.md` v1 left as they are.
>   Each goes to the epic named; its `backlog-sync` places it or the owner drops it there.
>   1. **EPIC-08, before its first web story:** the browser helper `signUp` (`apps/web/e2e/sign-up.ts`)
>      failed now and then in three story reviews, cause not established: a small maintenance story
>      (F5).
>   2. **EPIC-08, with its change of the Updated notice:** the two Dashboard stores live as long as
>      the tab and may survive a change of account that does not load a new page (a server gate
>      `redirect()`, `router.replace` of sign-in); the next user's first open could then show a
>      false Updated line. Read from the code, not reproduced; no value of the first user can
>      appear. Check it, and clear both stores when the account changes if it is confirmed (F6).
>   3. **EPIC-08:** decide whether a change only in finalization shows the Updated line (now it does
>      not); `WeekAttention.of` takes a resolved `WeekRef`, not a `weekStart`; a save that settles
>      between a link click and the Dashboard's first frame can miss the Updated line and the new
>      values until the next re-read (US-07-08-web review).
