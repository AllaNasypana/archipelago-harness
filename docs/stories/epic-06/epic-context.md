---
artifact_type: epic_context
epic: EPIC-06
version: 6
updated_at: 2026-12-17T11:53:36Z
produced_by: backlog-sync
---

# EPIC-06 — Epic context

The verbatim passages outside the epic file that bind this epic's open stories: the BRD rules of
Weekly Focus and of the Goal and Project states it reads, the cross-cutting rules, the decisions
D40–D45, the `Decision` bullets of the Accepted ADRs the open stories touch (ADR-021 is Proposed
and not quoted), the design README Foundations and EPIC-06 section, the onboarding rules of
EPIC-01, the archive, restore and confirmation rules of EPIC-02…04 and the README that D43–D45
changed (D-06-29), and the carried-over decisions. The offline failure of US-00-36-web (D-06-26)
rests on NFR-003, FR-049, FR-050 and ADR-016 §6. Passages only `DONE` stories needed were dropped
in v6; their `context.md` keeps them.
The epic file itself is read whole by `CONTEXT`.

## Sources

### docs/product/archipelago-business-requirements.md

#### Glossary — weekly planning terms

> | Week | Monday 00:00 (inclusive) to next Monday 00:00 (exclusive) in the timezone fixed for that week | ISO week number | S6 D1; S8 §4 |
> | Weekly Plan | The set of confirmed versions for one week | Draft | S6 |
> | Draft | Unsaved, client-only selection/allocation; never used for analytics | Plan Version | S6 §3; S7 AD-AC-50 |
> | Carry Forward Draft | Draft prefilled from the immediately previous week's Current Plan | Confirmed plan | S6 D4, D17 |
> | Plan Version | Immutable full snapshot of Focus Goals + Planned Attention + version number + server timestamp | Draft | S6 §3 |
> | Original Plan | First confirmed version (v1) of a week | Current Plan | S6 D3 |
> | Current Plan | Latest confirmed version of a week | Original Plan | S6 §3 |
> | Focus Goal | Goal included in a confirmed plan version (1–5 per version) | Goal in general | S6 |
> | Planned Attention | User-entered integer % (1–100) per Focus Goal | Expected Attention | S6 D6–D7 |
> | Expected Attention | Advisory recommendation computed from priorities (40% Project / 60% Goal), normalized over selected Focus Goals; never auto-fills | Planned Attention | S6 D10, D31 |
> | Actual Attention | A Goal's Contribution minutes ÷ all Contribution minutes in the week × 100 | Progress | S6 D26; S7 §4 |
> | Tracked Time | Sum of all Contribution minutes in the week | — | S7 D13 |
> | Focus Attention | Share of Tracked Time spent on Goals in the selected plan version | — | S7 D14 |
> | Unplanned Attention | Share of Tracked Time spent on Goals outside the selected plan version (canonical term; replaces "Outside Focus" in S10/S11) | Unallocated planned % | S6 D27; S7 §4; C9 |
> | Unallocated (planned) | 100 − total Planned Attention of a version | Unplanned Attention | S7 §4 |

#### Glossary — missing-data states

> | Finalized Week | Past week explicitly and irreversibly finalized; its historical data are immutable | Calendar-ended week | S8 |
> | No Confirmed Plan / No Weekly Plan | State: week has no confirmed version | No Actual Data | S6 D23; S7 D11 |
> | No Actual Data | State: Tracked Time = 0; actual shares undefined (not 0%) | 0.0% Actual of one Goal | S6 D29; S7 D12 |

#### Glossary — Needs Review

> | Needs Review | Status of a confirmed plan that is valid but asks for the user's attention: its total Planned Attention is < 100%, or, in the current or a future week, it contains an inactive Goal (BR-019) | Ineligible carried Goal warning, which blocks the first confirmation | S6 D28; C6; Q45/D44 |

#### §6 Week and Plan Version

> - **Week** — identified by its local Monday (`YYYY-MM-DD`); timezone snapshotted per week; status: Current / Future / Past·Pending / Past·Finalized. Source S6 D32; S8 §4.
> - **Plan Version** — immutable; created only by explicit Confirm/Save Changes for current/future weeks. Source S6.

#### BR-009

> - **Rule:** Active ⇄ Archived; no Delete. Archived Project is read-only; blocks new Goals, new/edited/deleted Contributions and Progress updates for its Goals; does not change Goal status, progress or Weekly Focus; restore is immediate.
> - **Rule (cont., D43):** Archiving a Project also archives, in the same operation, every Goal of it that is not archived yet, Active or Completed. Restoring the Project restores exactly the Goals archived together with it; a Goal archived on its own before that stays archived.
> - **Rule (cont., D45):** The confirmation states how many Goals will be archived with the Project and names the weeks whose plans will need a review (BR-019). Nothing is archived before the user confirms.


#### BR-010

> - **Rule:** Status (Active/Completed) and Archived are independent. **Mark as Completed** only for an Active, non-archived Goal at 100% with confirmation; reaching 100% never completes automatically. Completed locks progress and blocks new Contributions until **Reopen**, which keeps progress and creates no Progress Event. Completed Goals may still have metadata edited.
> - **Rule (cont., D45):** The confirmations of Mark as Completed and of Archive name the weeks whose plans will need a review because of the action (BR-019). Mark as Completed also says, without a warning, when the Goal stays in the plan of the current week as completed. Nothing changes before the user confirms.


#### BR-011

> - **Rule:** A Goal under an archived Project cannot be edited, completed, reopened, restored, progressed or receive Contributions. A Goal archived together with its Project comes back with Restore Project (BR-009, D43). A Goal archived on its own before its Project: Restore Project, then Restore Goal.


#### BR-014 (cont., D23)

> - **Rule (cont., D23):** The historical check reads only the Goal's own state. The Project must be Active now; periods in which the Project was archived in the past are not checked and no Project archive history is kept for this rule. A Goal archived together with its Project (D43) is itself archived for that period, so after Restore a date that lies wholly inside the period is refused.

#### BR-016

> ### BR-016 — Progress value

#### BR-018

> - **Rule:** Week = [Monday 00:00, next Monday 00:00) in the week's snapshotted IANA timezone; profile timezone change applies from the next calendar week and never re-buckets history. Week ID = local Monday date.
> - **Rule (cont.):** The profile timezone is auto-detected from the browser at registration (fallback UTC) and editable in Settings.
> - **Rule (cont., D22):** A week's timezone is fixed when the week starts (its Monday 00:00). Until then a future week follows the profile timezone, also when a plan for it is already confirmed; the plan stays attached to the same Monday date. A week without any record has the timezone that was in effect when it started.
> - **Source:** S6 D1, D32; S10 §12; S8 D25; Q2/D2; Q23a/D22

#### BR-019

> - **Rule:** 1–5 unique Focus Goals; each Planned Attention integer 1–100; total ≤100 (above blocks confirm/save); total <100 is valid and marked **Needs Review** with the unallocated % shown.
> - **Rule (cont., D44):** The Current Plan of the current or a future week is also marked **Needs Review** while it contains an inactive Goal: one that is archived, belongs to an archived Project, or is Completed. Exception: a Goal completed during the plan's own week does not mark the plan of that week, even if it is archived afterwards; the latest completion counts, in the timezone of that week. The plan names its reason or reasons and highlights the inactive Goals. The mark is derived when the plan is read: no plan version is written or changed, and the mark disappears when the Goal is removed from the plan, restored or reopened. Plans of past weeks and earlier versions in Version History are marked by their total only.
> - **Example:** 40+30+20 = 90 → Needs Review, 10% unallocated.
> - **Example:** A Goal of the plans of this week and the next is completed on Wednesday → this week's plan shows it as Completed without Needs Review; the next week's plan is marked Needs Review, also after that week becomes the current one.


#### BR-020

> - **Rule:** Plans only for current and future weeks; past weeks read-only even if not finalized; no retrospective Original Plan. First Confirm = Original v1 = Current v1; each substantive Save Changes = new immutable version (unchanged save disabled). Stale concurrent saves rejected.
> - **Rule (cont., D40):** A plan can be created or changed for the current week and for at most the 4 weeks after it; a later week cannot be planned until it comes within that range. The range moves with the current week (BR-018). Past weeks can be opened without a limit.
> - **Rule (cont., D41):** The user sets the order of the Focus Goals. The order belongs to the plan of the week, not to a version: a substantive change is a change of the Focus Goals or of a Planned Attention, and a new order alone is saved without a new version.
> - **Source:** S6 D2–D3, D12–D16, D21–D24; Q41/D40; Q42/D41

#### BR-021

> - **Rule:** Entering an unplanned current/future week prefills a client-only draft from the **immediately preceding** week's Current Plan (Goals + allocations); if that week has no confirmed plan, the draft is empty (older weeks not searched). Ineligible carried Goals stay visible with a warning and must be removed/replaced before first confirmation. Nothing is persisted or auto-confirmed.
> - **Source:** S6 D4, D17–D20; supersedes S10 §9.2 (C7)

#### BR-022

> - **Rule:** Newly added Goals must be Active in an Active Project; Goals already in a confirmed plan that later become Completed/Archived may be retained in later versions with a warning; the plan stays marked Needs Review under BR-019 (D44).


#### BR-023

> - **Rule:** Weight(i) = 0.4 × ProjectPriorityWeight(i) + 0.6 × GoalPriorityWeight(i); Expected(i) = Weight(i) / Σ Weight × 100%, over the currently selected Focus Goals; PriorityWeight P1=3, P2=2, P3=1; integer % by largest-remainder method summing to exactly 100, ties broken by Goal order in the plan; uses current priorities; advisory only, never auto-fills.
> - **Example:** Goal A (Project P1, Goal P1) → 0.4·3+0.6·3 = 3.0; Goal B (P2, P3) → 0.4·2+0.6·1 = 1.4; Goal C (P3, P2) → 0.4·1+0.6·2 = 1.6; Σ = 6.0 → 50.0 / 23.33 / 26.67 → 50 / 23 / 27.
> - **Source:** S6 §3, D25, D31; S10 §9.1; S12 §9.1; Q3/D3

#### BR-024

> - **Rule:** trackedMinutes = Σ minutes of all Contributions in week W. With a confirmed version V and trackedMinutes > 0: Actual(G) = 100·minutes(G)/tracked; Focus = 100·minutes(Goals ∈ V)/tracked; Unplanned = 100 − Focus. Classification is relative to the selected version (Original or Current). Progress never affects these values.
> - **Source:** S6 §4.5; S7 §4; S8 §5.1

#### BR-025

> - **Rule:** No confirmed version → Focus/Unplanned/Deviation unavailable ("—"), never "100% Unplanned". trackedMinutes = 0 → "No Actual Data", never 0%. A planned Goal shows 0.0% Actual only when trackedMinutes > 0. Unplanned row Δ is "—".
> - **Source:** S7 §4, D12, D16–D19; S8 §5.1

#### BR-026

> - **Rule:** Compute from exact integer minutes; display % and pp to one decimal; never adjust a row to force 100.0%; explain rounding differences in a tooltip.
> - **Source:** S7 D15, D30

#### BR-029

> - **Rule:** Manual, confirmed, atomic, idempotent, irreversible. Locks the week's Contributions, Progress Events, Original/Current plan versions and Reflection answers. The only exception to immutability is self-service account deletion (FR-046), which removes all of the user's data. Allowed without a plan and/or without Contributions. Any relevant data change after confirmation invalidates it and requires re-review.

#### BR-032

> - **Rule:** UI available in English (default) and Ukrainian at first MVP launch; Ukrainian may be implemented after core epics but before launch; all strings externalized from the start; user-authored content never auto-translated; localization never changes calculations or stored values.

#### FR-007

> - **Priority:** Should · **Phase:** EPIC-01
> - **Description:** Welcome → Create First Project → Create First Goal → Set Weekly Focus → Dashboard; every step skippable.
> - **Acceptance criteria:**
>   - Given any onboarding step, when Skip Setup is chosen, then the user lands on Dashboard and already-saved records remain.
>   - Given onboarding is skipped entirely, then Dashboard shows the empty state with Create First Project.
>   - Weekly Focus step follows EPIC-06 (1–5 Goals); no "up to 3" limit.
>   - Given the user leaves onboarding, then it is not offered again on later sign-ins.
>   - Given a step whose record is already saved, when the user goes Back to it, then the step shows that record for editing and saving it updates the record; no second Project or Goal is created (D42).
> - **Source:** S1 ONB-01–06, ONB-AC-01–29; Q12/D11; Q43/D42

#### FR-012

> - **Priority:** Must · **Phase:** EPIC-02
> - **Acceptance criteria:** Given valid Name/Priority, when created, then the Project is Active and the user lands on `/projects/[id]`; given a duplicate normalized name, then an inline error appears and values are kept.
> - **Related rules:** BR-007 · **Source:** S2 UF-01, PRJ-AC-001–008

#### FR-014

> - **Priority:** Must · **Phase:** EPIC-02
> - **Acceptance criteria:** Only Active Projects; Priority change updates recommendations but not saved plan versions; archived-meanwhile update is rejected.

#### FR-015

> - **Priority:** Must · **Phase:** EPIC-02
> - **Acceptance criteria:** Archive requires confirmation explaining effects; Cancel changes nothing; restore is immediate, without a confirmation or a success notification (FR-049); Goals keep their status and progress.
>   - Given a Project with Goals that are not archived, when Archive is chosen, then the confirmation states how many Goals will be archived with it and, if any of them is in a plan that will need a review, names those weeks; on confirmation the Project and these Goals are archived together.
>   - Given a Project is restored, then the Goals archived together with it are restored and the Goals archived before it stay archived.
>   - Given the affected Goals and plans cannot be read, then Archive cannot be confirmed and the user can try again.

#### FR-016

> - **Priority:** Must · **Phase:** EPIC-03
> - **Acceptance criteria:** From `/goals/create` the Project is chosen manually; from Project Details `/goals/create?projectId=` preselects it; archived/foreign `projectId` never bypasses eligibility.
> - **Related rules:** BR-008 · **Source:** S3 GF-01–02, GOAL-AC-01–11

#### FR-018

> - **Priority:** Must · **Phase:** EPIC-03
> - **Acceptance criteria:** Active or Completed Goal; Name/Description/Priority/Deadline only; Project read-only; no progress control on this page.

#### FR-019

> - **Priority:** Must · **Phase:** EPIC-03
> - **Acceptance criteria:** Mark as Completed visible only at 100% for an eligible Active Goal and requires confirmation; Reopen keeps progress and creates no event.
>   - Given the Goal is in a plan that will need a review after the completion, then the confirmation names those weeks; given it is in the plan of the current week, then the confirmation says that it stays there as completed (D45).
>   - Given the affected plans cannot be read, then the completion cannot be confirmed and the user can try again.

#### FR-020

> - **Priority:** Must · **Phase:** EPIC-03
> - **Acceptance criteria:** Archive Active or Completed Goal with confirmation; Goal stays in its Weekly Focus plans with an Archived warning; Restore blocked while Project archived.
>   - Given the Goal is in plans that will need a review after the archiving, then the confirmation names those weeks (D45).
>   - Given the affected plans cannot be read, then Archive cannot be confirmed and the user can try again.


#### FR-028

> - **Priority:** Must · **Phase:** EPIC-06
> - **Acceptance criteria:** Given 1–5 eligible Goals with valid allocations, when Confirm is pressed for a current/future week, then Original v1 = Current v1 is stored; total >100 disables confirmation; total <100 confirms as Needs Review.
>   - Given a confirmed plan of the current or a future week contains an inactive Goal, then the plan is marked Needs Review with that reason and the Goal is highlighted, except for a Goal completed during that same week (BR-019, D44).
>   - Given a week more than 4 weeks after the current week, then no plan can be created for it (D40).
>   - Given two or more Focus Goals, then the user can change their order by dragging and from the keyboard (D41).


#### FR-029

> - **Priority:** Must · **Phase:** EPIC-06
> - **Acceptance criteria:**
>   - Given the previous week has a Current Plan, when an unplanned current/future week is opened, then its Goals and allocations prefill an unsaved draft labelled with the source week/version.
>   - Given a carried Goal is now Completed/Archived, then it shows a warning and Confirm stays disabled until it is removed or replaced.
>   - Given the previous week has no confirmed plan, then the draft is empty.
> - **Related rules:** BR-021 · **Source:** S6 WF-02–03, WF-AC-21–26

#### FR-030

> - **Priority:** Must · **Phase:** EPIC-06
> - **Acceptance criteria:** Save Changes enabled only on substantive valid change → vN+1; Version History shows number, server timestamp, read-only snapshot; unsaved navigation prompts Stay/Discard.
>   - Given only the order of the Focus Goals was changed, when Save Changes is pressed, then the new order is kept and no version is created (D41).
> - **Source:** S6 WF-04–05, WF-10, WF-AC-12–20

#### FR-031

> - **Priority:** Must · **Phase:** EPIC-06
> - **Acceptance criteria:**
>   - Given selected Goals with (Project, Goal) priorities (P1,P1), (P2,P3), (P3,P2), then Expected shows 50 / 23 / 27 and Planned inputs are not changed.
>   - Given a priority changes after confirmation, then recommendations update and saved versions do not.
> - **Related rules:** BR-023 · **Source:** S6 WF-AC-33–35

#### FR-032

> - **Priority:** Must · **Phase:** EPIC-06
> - **Acceptance criteria:** `/weekly-focus?week=YYYY-MM-DD` (Monday) is the source of truth; past weeks read-only with "Past Week · Not Finalized/Finalized"; future weeks plannable up to 4 weeks ahead (D40); any week can be reached from a calendar, with no limit backwards.
> - **Source:** S6 WF-09, WF-11–12, WF-AC-27–32

#### FR-033

> - **Priority:** Must · **Phase:** EPIC-06
> - **Acceptance criteria:**
>   - Given a confirmed plan and logged time, then Original vs Actual and Current vs Actual are shown, with Unplanned Attention as a separate row.
>   - Given no Contributions in the week, then "No Actual Data" is shown instead of 0%.
> - **Related rules:** BR-024, BR-025 · **Source:** S6 WF-08, WF-AC-36–40

#### FR-045 — no sidebar on onboarding

>   - Given a Visitor or the Welcome/onboarding screens, then no sidebar is shown.

#### FR-049

> - **Priority:** Must · **Phase:** cross-cutting (from EPIC-02)
> - **Acceptance criteria:**
>   - Given an action fails (a form-level, server or unexpected error), then a toast notification states the error; field errors stay under their fields.
>   - Given an error notification is shown, then it disappears by itself after 10 seconds; the countdown pauses while the pointer or the keyboard focus is on it, and Close dismisses it earlier.
>   - Given an action succeeds, then no notification is shown: the result itself is the confirmation (the page opened after a save, the closed dialog with refreshed data, the changed status).
>   - The inline status of a page is not a notification and is not changed by this rule: banners, Saving… / Saved / Save Failed (FR-042), the "Updated" notice (FR-039).
> - **Related rules:** NFR-005 · **Source:** Q32/D31

#### FR-050

> - **Priority:** Must · **Phase:** cross-cutting (from EPIC-02)
> - **Acceptance criteria:**
>   - Given a create or edit form whose values differ from the ones it opened with, when the user starts to leave the page inside the application (a link, the navigation, the browser Back button, the language toggle, Log out), then an Unsaved Changes dialog offers **Stay on Page** and **Discard Changes**; Stay keeps the edits, Discard leaves and drops them. The dialog has no Save action.
>   - Given the same form, when the user closes or reloads the tab or leaves the application, then the browser's own confirmation is shown.
>   - Given the user presses **Cancel** on the form, then the form is left without a question.
>   - Given the values equal the ones the form opened with, or the form has just been saved, then no question is asked.
>   - Given a create or edit form in a dialog (Add / Edit Contribution, Update Progress) whose values differ from the ones it opened with, when the user closes the dialog by Esc, a click outside it or its close control, or starts to leave the page, then the same Unsaved Changes dialog is shown; the **Cancel** button of the form closes the dialog without a question (D35).
> - **Not covered:** Weekly Focus has the same dialog by FR-030; Reflection answers are autosaved (FR-042).
> - **Source:** Q33/D32; Q36/D35

#### FR-051

> - **Priority:** Must · **Phase:** cross-cutting (from EPIC-03; the Project forms of EPIC-02 are brought in line)
> - **Acceptance criteria:**
>   - Given a create or edit form, on a page or in a dialog, when the user presses Enter in a single-line field or in a group of options, then the focus moves to the next field of the form and the form is not submitted.
>   - Given the last single-line field or group of options of the form with no field after it, when the user presses Enter, then the focus moves to the submit button and the form is not submitted; Enter on the button submits it (D37).
>   - Given a multi-line text field, then Enter adds a new line.
>   - Given any field of the form, when the user presses Ctrl+Enter (Cmd+Enter on macOS) or activates the submit button, then the form is submitted.
>   - Sign in, registration and the password forms are not changed: Enter submits them.
> - **Related rules:** NFR-005 · **Source:** Q37/D36; Q38/D37

#### NFR-002

> - **Requirement:** Every read and write is authorized server-side against the user's Workspace; guessing IDs grants nothing; UI visibility is not authorization.
> - **Source:** S2 PRJ-AC-036; S3 GOAL-AC-39; S11 §7

#### NFR-003

> - **Requirement:** Name uniqueness, progress updates, plan versions, reflection drafts and finalization are safe under concurrent requests; stale writes are rejected, never silently overwritten; finalized history cannot be modified by a race.
> - **Requirement (cont., D30):** Repeating an action after an unclear failure never applies it twice: a repeated save creates no duplicate Contribution, and repeating Archive, Restore, Complete, Reopen or Finalize on an item already in that state succeeds without any further effect. The application never repeats a change on its own; the user sees the current state and decides.
> - **Source:** S2 PRJ-AC-038; S4 CON-AC-41; S5 PRG-AC-36; S6 §4.3; S8 §7.2; Q31/D30

#### NFR-004

> - **Requirement:** Passwords, tokens (including Google codes and ID tokens), session IDs and reflection text never appear in logs or analytics.

#### NFR-005

> - **Requirement:** WCAG 2.2 AA target; keyboard operation, visible focus, status not conveyed by color alone, accessible charts/tables.
> - **Keyboard operation (D38, D39):**
>   - Forms: the Tab order follows the visual order; Enter follows FR-051.
>   - Menus: arrow-key navigation as in FR-045.
>   - Dialogs: while a dialog is open the focus stays inside it and the page behind it cannot be reached; when it closes, the focus returns to the control that opened it, or to the page title when that control no longer exists.
>   - Tables: a data table is a semantic table with a name, column headers and a row header (the name of the row's item); its links and actions are reached with Tab. Cells are not navigated with arrow keys.
>   - Browsers: keyboard operation is verified in the current versions of Chrome, Safari and Firefox.
> - **Source:** S10 §13; Q39/D38; Q40/D39

#### NFR-006

> - **Requirement:** Responsive web. Login, Add Contribution, Dashboard and Reflection fully usable at 320 px width; no screen has horizontal page scroll at 320 px.
> - **Source:** S10 §13; Q9/D9; Q34/D33

#### NFR-007

> - **Requirement:** Light theme only; white/gray surfaces with orange accent; compact Grafana-inspired hierarchy; orange is not an error color.

#### A5

> - `A5 (C8):` "Offer replacement when 5 Goals selected" is a Could-level UX hint.

#### D40

> - **Decision:** D40 — A plan can be created or changed for the current week and at most 4 weeks after it; past weeks open without a limit. Affects BR-020, FR-028, FR-032, EPIC-06.

#### D41

> - **Decision:** D41 — The user orders the Focus Goals; the order belongs to the plan of the week, not to a version, and a new order alone is saved without a new version. Affects BR-020, BR-023 (the tie-break order), FR-028, FR-030, EPIC-06.

#### D42

> - **Decision:** D42 — Every onboarding step has Back; a step whose record is saved is shown as the edit form of that record, and saving it updates the record. Affects FR-007, EPIC-01 (ONB-03), EPIC-06 (the carried-over wizard stories), EPIC-02 and EPIC-03 (their edit forms are reused).


#### D43

> - **Decision:** D43 — Archiving a Project archives every Goal of it that is not archived yet, Active or Completed, in one operation; restoring it restores exactly those Goals. Goals of Projects archived before this rule are archived as if together with their Project. Supersedes "archiving does not cascade". Accepted consequence: the Goal is archived for that period in the historical check of BR-014. Affects BR-009, BR-011, BR-014, FR-015, EPIC-02, EPIC-03, EPIC-04.

#### D45

> - **Decision:** D45 — The existing confirmations of Archive Project, Archive Goal and Mark as Completed show the consequences that apply: the number of Goals archived with the Project and the weeks whose plans will need a review. A consequence that does not apply is not shown. When these data cannot be read, the action cannot be confirmed. The list is information: a plan changed elsewhere while the dialog is open does not block the action. Affects BR-009, BR-010, FR-015, FR-019, FR-020, EPIC-02, EPIC-03.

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
>   The check is one shared application helper used by every module's use cases, so the order and
>   the codes cannot differ between modules. A write uses the same load-then-check inside its
>   transaction before it changes anything.
> - **References in a request** (a `projectId` when creating a Goal, a `goalId` when adding a
>   Contribution) are resolved through the owning module's contract with the caller's `workspaceId`
>   and follow the same `404` / `403` rule.
> - **Logging.** A `403` from this rule is logged once at `warn` with `userId` and the resource
>   type and ID (ADR-007); it is a signal of a bug or of probing.
> - **Tests.** Every module has an integration or e2e test that reads and mutates each of its
>   resources as a user of another Workspace and expects `403`, and lists them and expects an empty
>   result.


### docs/adr/ADR-012-optimistic-concurrency.md

#### Decision

> - **Column.** A resource the user edits and that an epic protects against stale writes has
>   `version integer NOT NULL DEFAULT 1`. In MVP: Project, Goal, Contribution (added by the owner
>   on 2026-12-07: Edit Contribution carries `version`; Delete does not), the Weekly Plan of a
>   week, the Reflection draft of a week. A Goal has one `version` for its metadata, status, archive flag and
>   progress.
> - **Read.** Every response DTO of such a resource includes `version`.
> - **Write.** A request that changes field values (edit a Project or Goal, update progress, save a
>   plan, autosave a draft) carries the `version` the client read (required integer ≥ 1). The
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
> NULL`) and increments `version`. A transition whose target state is already reached is a
>   success with the current resource and no change; one that is not allowed from the current state
>   is a `409` with the resource's own code, named in that story's spec (ADR-016 §4; amended
>   2026-11-25).
> - **Uniqueness** races (two creates of the same name) are not this mechanism: the unique index
>   decides, and the loser gets the resource's `409 …_name_taken` code.
> - **Web.** A `409 stale_write` never auto-retries. The hook invalidates the resource's query, the
>   form or dialog shows the conflict state the epic defines, and a new save uses the new `version`.


### docs/adr/ADR-013-pagination.md

#### Decision — unpaged lists

> - **Unpaged lists.** A list whose epic sets no page size uses the same envelope with the default
>   limit of 100, and the web follows `nextCursor` until it is `null`, so the reader gets every
>   row. If a Workspace outgrows this, the list gets a page size in its epic; the API does not
>   change.
>   _Amended 2026-12-05 (owner, D-03-39):_ the Projects List (EPIC-02 PRJ-BR-026) and the Goals
>   List (EPIC-03 §3.1) now have a page size of **50** with Load More and are paged lists. Still
>   unpaged: the Project select of Create Goal, the Project filter options of the Goals List and
>   the Goals section of Project Details.


### docs/adr/ADR-014-weeks-module.md

#### Decision — ownership, timezone, contract, lock

> ### Ownership
>
> `apps/api/src/modules/weeks/` owns three things and nothing else: the timezone that applies to
> each week, the identity and boundaries of a week, and whether a week is finalized. It depends on
> no other domain module. `contributions`, `goals` (progress), `focus`, `analytics` and
> `reflections` depend on its `contracts/`; it never imports them.
>
> ### Timezone per week
>
> - The module stores the Workspace's timezone history: `(workspace_id, time_zone,
>   effective_from_week)` where `effective_from_week` is a local Monday (`date`, ADR-006).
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
>
> ### Contract
>
> Other modules use only these operations, inside their own transaction:
>
> | Operation                                   | Use                                                                                  |
> | ------------------------------------------- | ------------------------------------------------------------------------------------ |
> | the week of a local date                    | Contribution date → week; `?week=YYYY-MM-DD` validation (must be a Monday)           |
> | the week containing an instant              | Progress Event timestamp → week; "current week"; "today"                             |
> | the boundaries of a week as instants        | Queries over `timestamptz` columns (history, Start/End progress)                     |
> | assert that the given weeks are open        | Every mutation of week-owned data; takes the lock described below                    |
> | mark a week finalized                       | Only the finalization workflow of EPIC-08                                            |
> | the status of weeks (current, past, finalized) | Read models: Dashboard, Reflection overview, per-Event Finalized marker           |
>
> ### Finalized state and the lock
>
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

#### Decision — web

> ### Web
>
> The browser and the BFF never compute week boundaries or "today". They send local dates
> (`YYYY-MM-DD`) and receive the week and its status from the API read models.


### docs/adr/ADR-016-idempotent-mutations.md

#### Decision §1 Edits

> ### 1. Edits — `version`
>
> A repeated edit is handled by ADR-012. If the first attempt was applied, the repeat is
> `409 stale_write`; the client re-reads the resource and sees the change. Nothing is applied twice.

#### Decision §4 State transitions

> - A transition whose target state is already reached is a **success**: `200` with the current
>   resource, no change, no `version` increment, no outbox event or other side effect. This holds
>   for Archive, Restore, Complete, Reopen and **Finalize** (EPIC-08 D23, WR-AC-30).
> - A transition that is not allowed from the current state (Complete an archived Goal, a mutation
>   in a finalized week) stays a `409` with the resource's own code.

#### Decision §6 Web

> ### 6. Web: no automatic retry
>
> - Neither the BFF nor a mutation hook repeats a mutation on its own. Queries (`GET`) are not
>   affected.
> - After an ambiguous failure — a timeout, a network error, a `5xx` — the form or dialog stays
>   open with the entered values and shows the error; the queries of the affected resource are
>   invalidated so the user sees the authoritative state; the user repeats the action. The repeat
>   is safe by rules 1–5.
> - The submit guard (web-patterns, forms; PRJ-AC-008) still prevents a double click; it is a
>   convenience, not the protection.


### docs/adr/ADR-017-date-library.md

#### Decision — boundary, other modules, web

> - **Boundary.** Only `modules/weeks/domain/` imports it. It is plain TypeScript with no
>   framework, so the domain rule of AGENTS.md §3.8 holds. No `Temporal` type appears in the
>   module's `contracts/`, in a DTO, in Prisma code or in another module: across the boundary a
>   calendar date is a `YYYY-MM-DD` string, an instant is a `Date`, a timezone is an IANA name
>   (ADR-006).
> - **Other modules** do no timezone arithmetic. They ask the `weeks` contract (ADR-014). Adding
>   or subtracting a fixed duration from an instant in UTC (a token expiry, a cooldown) is not
>   timezone arithmetic and stays plain `Date` code.
> - **`apps/web`** does not get the dependency. It never computes a week boundary or "today"
>   (ADR-014) and formats dates for display with the built-in `Intl` through the i18n layer.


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

> - **One place.** `features/i18n` exports the formatting functions; components, hooks and route
>   handlers never call `Intl.*`, `toLocaleString` or `toLocaleDateString` themselves. A spec scans
>   `src/` for those calls outside `features/i18n`. _(detail)_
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
>   `formatPlural(messages, count, locale)` picks the category with `Intl.PluralRules` and fills
>   `{count}` with the formatted number. The key structure and `formatMessage` stay; a plural
>   message is the one place where `en` and `uk` differ in shape, and the parity test checks that
>   each locale has exactly the categories its rules produce. _(detail)_

> - **What the web still does not do.** It computes no week boundary, no "today" and no Overdue
>   state: those come from the api (ADR-014). Formatting is display only.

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

#### Foundations — Actions

> - **Actions.** One primary (`default`) action per page or dialog; other actions are `outline`;
>   icon actions in a table row are `ghost` `icon` links with an accessible name. The confirm
>   button of an action that removes data is the filled `destructive` variant (white on
>   `--destructive`) with the trash icon (owner, 2026-12-07; first used by Delete Contribution);
>   Archive is not such an action and keeps the primary button.

#### Foundations — Tables

> - **Tables** (BRD NFR-005, D39). A native `table` with a name (`aria-labelledby` the heading of the
>   page or section that shows it, D-03-08), `th scope="col"` headers and the item's name cell as
>   `th scope="row"`. Links and actions are reached with Tab; cells have no arrow-key navigation
>   and a row is never clickable as a whole. `table`, `tr`, `th` and `td` keep their table
>   `display` (a column is hidden with `hidden sm:table-cell`), or Safari drops the table
>   semantics.

#### Foundations — Dialogs

> - **Dialogs** (BRD NFR-005, D39). The focus stays inside an open dialog and the page behind it
>   is inert (the Radix modal behaviour; no `inert` attribute, D-03-08). A confirmation opens with the focus on Cancel. On close the focus returns to the
>   control that opened the dialog, or to the page title when the action removed that control;
>   Unsaved Changes opened over a dialog form returns it to that form. A dialog that holds a form
>   (owner, 2026-12-07; first used by Add / Edit Contribution) is wider (`max-w-lg`), has a close
>   control in the title row and opens with the focus on its first field that needs input; its
>   padding is 16 px below 360 px.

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

#### Foundations — Forms

> - **Forms.** Leaving a changed create or edit form by anything but Cancel opens the Unsaved
>   Changes dialog, Stay on Page / Discard Changes (BRD FR-050, D-02-23…25). Enter in a single-line
>   field or a group of options moves the focus to the next field and does not submit (from a
>   group of options it leaves the group; arrows choose inside it); with no field after it, the
>   focus moves to the submit button (D37); in a multi-line field it is a new line; the form is
>   submitted by its button or Ctrl/Cmd+Enter (BRD FR-051). Enter is left alone on a button and a
>   link, and while an input method is composing text; Enter on a closed select opens its list and
>   does not submit, in every browser (D-03-37). Sign in, registration and the password forms keep
>   Enter as submit. A choice from a list is the shared `Select`, a listbox on
>   `@radix-ui/react-select` (D-03-46), with the field surface.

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

#### App shell — no sidebar on onboarding

> - Auth pages and Welcome/onboarding have no sidebar (EPIC-01 UI-AC-06).

#### EPIC-02 — Create and Edit

> - **Create and Edit.** One form; no divider line above the actions. The page column is
>   left-aligned (`max-w-6xl`, card `max-w-3xl`), with a back link to Projects above the title
>   (Create was brought in line by US-02-06-web).

#### EPIC-02 — Archive dialog

> - **Archive dialog** (BRD D43, D45; owner, 2026-12-17): one dialog. Its list says how many Goals are
>   archived with the Project and restored with it, and names the weeks whose plans will need a
>   review; a line that does not apply is absent. The button opens the dialog at once; while the
>   data load, Archive Project is `aria-disabled`; when they cannot be read, the dialog shows an
>   error with Try again and the button stays `aria-disabled`.

#### EPIC-03 — Create and Edit

> - **Create and Edit.** One column in the form card, as the Project forms: Name, Project, Priority
>   (the cards of the Project form), Description with its counter, Deadline; Create ends with the
>   read-only Progress 0% (GF-01), Edit shows the Project as text that cannot be changed and has no
>   Progress. Errors appear on submit and the button is not disabled. The Unsaved Changes dialog
>   and Enter follow Foundations → Forms.

#### EPIC-03 — Goals List, archived Project

> - **A Goal of an archived Project** is archived with it (BRD D43), so it is in the Archived view,
>   with "Archived" next to its Project, and has no Edit.

#### EPIC-03 — Dialogs

> - **Dialogs.** Mark as Completed and Archive are confirmation dialogs with the consequences as a
>   list; a failure is shown inside the dialog. The list names the weeks whose plans will need a
>   review; Mark as Completed says separately, without a warning, that the Goal stays in this week's
>   plan as completed. A line that does not apply is absent; loading and a failed read are those of
>   the Archive Project dialog (EPIC-02; BRD D44, D45). Archive never looks like Delete (§6.1 correction
>   7). Reopen and Restore run at once, with no confirmation and no success notification: the
>   changed status is the confirmation (BRD FR-049).

#### EPIC-03 — Archived parent

> - **Archived parent.** Every Goal of an archived Project is archived (BRD D43). Archived together
>   with it: the banner "Project archived" names the Project, has the link "Go to the project" and
>   says that restoring the project restores the goal too; no actions. Archived before its Project:
>   the banner gives the order (Project first, then the Goal), and Restore Goal stays visible but
>   disabled. The banner texts of the mockups of EPIC-03, EPIC-04 and EPIC-05 predate this rule.

#### EPIC-04 — Restricted rows

> - **Restricted rows.** A row of a finalized week has a "Finalized" badge under the Goal and no
>   actions. A row of an archived Goal or Project has the badge and a **Restore Goal** / **Restore
>   Project** button in the row (Project first when both are archived; it also restores a Goal archived
>   together with it, BRD D43) that restores at once, with no confirmation; a failure is the error toast.

#### EPIC-06 — reference

> **Reference: the HTML mockups**, index [epic-06-weekly-focus/index.html](mockups/epic-06-weekly-focus/index.html).
> Approved by the owner on 2026-12-15; the earlier PNG boards were removed.

#### EPIC-06 — screen table

> | 01–07, 15, 16 | [01-plan-draft.html](mockups/epic-06-weekly-focus/01-plan-draft.html) | `/weekly-focus?week=<Monday>` | Empty, Week calendar, Create Draft (no goals, filling, reorder from the keyboard, five goals), Allocation 100%, Needs Review, Overallocation, Invalid value, Carry Forward Draft (+ started from empty, after Cancel), Ineligible carried Goals, Future week (+ draft), Unsaved Changes, Saving, Save failed, Loading, Load error |
> | 04, 08–10, 15 | [08-plan-confirmed.html](mockups/epic-06-weekly-focus/08-plan-confirmed.html) | `/weekly-focus?week=<Monday>` | Original Plan Confirmed, Needs Review after confirmation, Edit (unchanged, changed, retained inactive Goal), Save New Version, Goal later completed, Conflict, Future week confirmed |
> | 11–14 | [11-history-comparison.html](mockups/epic-06-weekly-focus/11-history-comparison.html) | `/weekly-focus?week=<Monday>&tab=…` | Version History, Read-only snapshot (v1, v2), Current vs Actual, Original vs Actual, Unplanned Attention (+ none), No Actual Data (current, future), Comparison and History without a plan, Past week (not finalized: Plan and Comparison; finalized; no confirmed plan) |
> | UI-05 | [ui-05-welcome.html](mockups/epic-06-weekly-focus/ui-05-welcome.html) | `/welcome` | Welcome with Create First Project |
> | UI-15 | [ui-15-create-first-project.html](mockups/epic-06-weekly-focus/ui-15-create-first-project.html) | `/onboarding/project` | Default, Validation, Saving, Save failed, Skip Setup with unsaved changes |
> | UI-16 | [ui-16-create-first-goal.html](mockups/epic-06-weekly-focus/ui-16-create-first-goal.html) | `/onboarding/goal` | Default, Validation, Deadline calendar, Saving, Save failed, Skip Setup with unsaved changes |
> | UI-17 | [ui-17-set-weekly-focus.html](mockups/epic-06-weekly-focus/ui-17-set-weekly-focus.html) | `/onboarding/weekly-focus` | Default, Allocation 100%, Needs Review, Invalid value, No goals, Saving, Save failed, Skip Setup with unsaved changes |


#### EPIC-06 — sample dates, D40–D42

> Numbers 01–16 follow EPIC-06 §7; UI-05 and UI-15…17 are the onboarding wizard EPIC-06 carries
> over from EPIC-01 (D-01-01), and these mockups replace `onboarding-journey.png` for them. The
> sample dates follow the "today" of the other mockups (Sat, Nov 28, 2026: the current week is
> Nov 23 – 29), not the Nov 9 of EPIC-06 §7; in every state the URL and the week control show the
> same week. Dates, percentages and plurals follow
> [ADR-020](../adr/ADR-020-locale-aware-formatting.md); a confirmation time is the server's, in
> the timezone of the week (ADR-014).
>
> Product rules decided at the review and written into the BRD (v1.9) and EPIC-06: plans at most
> 4 weeks ahead and no limit backwards (D40); the Focus Goals can be reordered and the order is
> not part of a version (D41); Back in the onboarding wizard opens the step before for editing
> (D42).

#### EPIC-06 — Tabs

> - **Tabs.** Plan, Comparison, History — links under the page header. Plan is the default;
>   `&tab=comparison` and `&tab=history` stand beside `?week=`, so refresh and browser Back keep
>   the tab. The tabs are always shown; without a confirmed plan Comparison and History show an
>   empty block. Leaving the Plan tab with a changed form opens Unsaved Changes. There is no
>   Version History button and no "⋯" menu in the header.

#### EPIC-06 — Week control

> - **Week control.** Previous week, the range of the week in the URL, Next week — navigation to
>   `?week=<Monday>` — and "Go to the current week" on any other week; a badge beside the title
>   names the kind of week. The range is a button that opens a week calendar built on the shared
>   DatePicker: a day chooses its whole week, the caption has the month and year Selects. On the
>   last plannable week Next week is `aria-disabled`; the calendar dims the later weeks and
>   states the limit. A later week opened by its URL shows "This week is not open for planning
>   yet", not the Not Found page.

#### EPIC-06 — Plan form

> - **Plan form** (Create, Carry Forward Draft, Edit, onboarding step 3 — one form): a table of
>   the chosen Goals with a drag handle, Expected and a Planned Attention text field ("%" suffix,
>   numeric keyboard); a Goal is added with the shared Select, which lists only eligible Goals not
>   yet in the plan; Remove is an icon button. At five Goals, or when no eligible Goal is left,
>   the Select gives way to a hint. Below `sm` a row stacks: handle, Goal and Remove on the first
>   line, the field with its label under the Goal.

#### EPIC-06 — Reordering

> - **Reordering.** The handle is a button named "Reorder: <goal>". Pointer and touch drag it;
>   from the keyboard Space or Enter picks the row up, the arrow keys move it, Space or Enter
>   drops it, Esc cancels; every step is announced in a live region and shown in a line under the
>   table. With one Goal the handle is disabled.

#### EPIC-06 — Where the order lives

> - **Where the order lives.** The order is saved with Confirm or Save Changes. An order-only
>   change enables Save Changes, a hint says that no version will be created, and none is; the
>   read view keeps its version badge and time. Every snapshot in History is listed in the
>   current order of the plan.

#### EPIC-06 — Validation

> - **Validation.** One field message, "Enter a whole number from 1 to 100.", while typing; the
>   Total is a live status; one line under the table says what blocks or qualifies the plan
>   (missing value, over 100%, ineligible Goals, Needs Review, fully allocated). Confirm and Save
>   are `aria-disabled` when blocked.

#### EPIC-06 — Carry Forward

> - **Carry Forward.** The page opens on the filled form with a banner naming the source week and
>   version. Start from Empty Plan (`outline`, in the heading row) removes every carried row.
>   Cancel shows the Empty state with Create Weekly Plan and Carry Forward Last Plan; opening the
>   week anew starts with the carried draft again (WF-AC-21). An untouched carried draft asks
>   nothing on leaving.

#### EPIC-06 — Confirmed view

> - **Confirmed view.** The plan as read-only rows with the total, the version badge (Original ·
>   Current v1, or Current vN), Needs Review beside it when the plan needs a review, and Edit Plan
>   as an `outline` button in the heading row; no Expected column.


#### EPIC-06 — Needs Review

> - **Needs Review** (BRD BR-019, D44; owner, 2026-12-17). The badge has up to two reasons, each one
>   line under the table: the share that is not allocated, and the inactive Goals ("Some goals are
>   no longer active. Edit the plan to remove them, or restore or reopen them."). The row of each
>   Goal that causes it is highlighted and keeps its state badge. A Goal completed during the plan's
>   own week has only its Completed badge. While editing, a retained inactive Goal does not block
>   Save Changes. A past week and an earlier version in History have the badge by their total only.

#### EPIC-06 — No success notification

> - **No success notification.** §7 state 10 asks for "confirmation feedback"; BRD FR-049 forbids a
>   success toast, so the feedback is the page itself with the focus on the page title.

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

#### EPIC-06 — History

> - **History.** A list, newest first, not paged; View opens the read-only snapshot under it (a
>   disclosure). Goal names are read live; allocations are the stored ones.

#### EPIC-06 — Past weeks

> - **Past weeks.** A banner above the tabs and the title badge tell Not finalized from Finalized;
>   a past week without a plan shows "No confirmed plan"; the link to Reflection is added by
>   EPIC-08.

#### EPIC-06 — Conflict

> - **Conflict.** `409 stale_write` shows one warning with Reload Current Plan and disables the
>   form; the unsaved numbers are lost.

#### EPIC-06 — Onboarding wizard

> - **Onboarding wizard.** No sidebar; a card wider than AuthFrame (`max-w-2xl`) with the logo,
>   Skip Setup, the progress indicator of three steps and the step heading around the form the
>   product uses elsewhere; no illustrations. Routes `/onboarding/project`, `/onboarding/goal`,
>   `/onboarding/weekly-focus`, with the ids of the saved records in the URL so that Back,
>   Forward and a reload keep the step. Back stands at the left of the actions in place of the
>   form's Cancel (to Welcome from step 1). A reopened step reads "Review your first …" with Save
>   and Continue, which only moves on when nothing changed. Back and Skip Setup with a changed
>   form ask Unsaved Changes first. Step 3 names the current week, has the Goal of step 2 as a
>   row with an empty field and the button Confirm and Finish, and is not reopened after Confirm.
>   A step opened outside a fresh registration redirects to the Dashboard (ONB-07).


### docs/epics/EPIC-01_Authentication_and_User_Onboarding.md

#### ONB-01…07

> **ONB-01.** After automatic login, open Welcome with **Create First Project** and **Skip for Now**.
>
> **ONB-02.** All onboarding steps are optional. **Skip Setup** from *any* step navigates immediately to Dashboard, not the next step. Successfully persisted Project, Goal, and Weekly Focus data remain intact; unfinished forms are not considered saved.
>
> **ONB-03.** Guided sequence: Welcome → Create First Project → Create First Goal → Set Weekly Focus → Dashboard. Each completed creation is an independent committed operation, not a single multi-step transaction.
>
> **ONB-04.** Project form: required Name and Priority (P1–P3); optional Description. Goal form: required Name, Project, Priority (P1–P3); optional Description and Deadline. Follow the authoritative EPIC-02/03 validation rules.
>
> **ONB-05.** Weekly Focus follows EPIC-06 rules. The illustrated **“up to 3”** limit is **not approved** and must not be implemented based on the mockup.
>
> **ONB-06.** Dashboard shows actual persisted state: empty if nothing was created, or the saved Project/Goal/Focus information. No fabricated 33% progress or unsupported overall Project Progress.
>
> **ONB-07.** Onboarding is offered only immediately after registration. Leaving it (Skip, navigation or sign-out) ends it; it is not resumed or re-offered on later sign-ins (D11).

#### ONB-AC-04…24

> - **ONB-AC-04:** Welcome has Create First Project and Skip for Now.
> - **ONB-AC-05:** Email verification is not a prerequisite.
> - **ONB-AC-06:** Welcome Skip for Now opens Dashboard immediately.
> - **ONB-AC-07:** Create First Project opens Project creation.
> - **ONB-AC-08:** Project form follows EPIC-02 validation.
> - **ONB-AC-09:** Successfully created Project persists independently of later onboarding actions.
> - **ONB-AC-10:** User can proceed to Goal creation.
> - **ONB-AC-11:** Goal is associated with selected Project.
> - **ONB-AC-12:** Goal form follows EPIC-03 validation.
> - **ONB-AC-13:** Successfully created Goal persists independently.
> - **ONB-AC-14:** User can proceed to Weekly Focus after Goal creation.
> - **ONB-AC-15:** Weekly Focus follows EPIC-06 business rules, without an invented item limit.
> - **ONB-AC-16:** Weekly Focus may be skipped.
> - **ONB-AC-17:** Successfully saved Weekly Focus persists after exit.
> - **ONB-AC-18:** Skip Setup is available at every onboarding step.
> - **ONB-AC-19:** Skip Setup navigates directly to Dashboard, not the next step.
> - **ONB-AC-20:** Skip does not auto-create Project, Goal, or Weekly Focus.
> - **ONB-AC-21:** Skip does not delete saved records.
> - **ONB-AC-22:** Skip does not roll back committed creations.
> - **ONB-AC-23:** Skipping does not restrict MVP access.
> - **ONB-AC-24:** Unsaved form drafts are not treated as created entities.

#### UI-AC-07, UI-AC-08

> - **UI-AC-07:** Welcome offers Create First Project and Skip for Now.
> - **UI-AC-08:** Onboarding screens use shared progress indicator and Skip Setup.

#### UI-05

> | UI-05 | Welcome | Create First Project, Skip for Now | Onboarding optional; no sidebar (root mockup with sidebar and "Go to Dashboard" superseded, C11) |

#### UI-15…17

> | UI-15 | Create First Project | Default, validation, saving, saved, Skip Setup | Required Name/Priority P1–P3; optional Description |
> | UI-16 | Create First Goal | Default, validation, saving, saved, Skip Setup | Required Name/Project/Priority P1–P3; optional Description/Deadline |
> | UI-17 | Set Weekly Focus | Select/configure, saving, finish, Skip Setup | EPIC-06 owns rules; no unapproved “up to 3” constraint |


### docs/epics/EPIC-02_Projects_Management.md

#### PRJ-BR-013, PRJ-BR-016…018

> | PRJ-BR-013 | Archiving a Project also archives every Goal of it that is not archived yet, Active or Completed, in the same operation; each Goal keeps its status and progress (BRD BR-009, D43). |

> | PRJ-BR-016 | Archive requires a confirmation dialog explaining consequences for Goals, Contributions and Weekly Focus: the number of Goals archived with the Project and the weeks whose plans will need a review (BRD D45). |
> | PRJ-BR-017 | Goals belonging to an archived Project remain in their weekly plans, marked as inactive with a warning; plans are not automatically changed, and those of the current and future weeks are marked Needs Review (BRD BR-019, D44). |
> | PRJ-BR-018 | Restoring a Project makes it Active and restores exactly the Goals archived together with it; a Goal archived on its own before stays archived. Saved plans are not modified (BRD D43). |


#### PRJ-BR-019, PRJ-BR-020

> | PRJ-BR-019 | Changing Project Priority affects current attention recommendations, but does not rewrite saved Weekly Plan versions. |
> | PRJ-BR-020 | Archiving/restoring does not delete Contributions, Progress Events or historical/finalized Weekly Reflections. |

#### PRJ-AC-023…028

> - **PRJ-AC-023:** Archive requires a confirmation dialog explaining impact on Goals, Contributions, Progress and Weekly Focus, with the number of Goals archived with the Project and the weeks whose plans will need a review; it cannot be confirmed while these data are unavailable.
> - **PRJ-AC-024:** Canceling confirmation does not change the Project or its Goals.
> - **PRJ-AC-025:** Archiving archives every Goal of the Project that is not archived yet, Active or Completed, in one atomic operation, and preserves Goal statuses and progress.
> - **PRJ-AC-026:** While archived, the Project cannot accept new Goals, new Contributions or Goal Progress updates.
> - **PRJ-AC-027:** Goals already in Weekly Focus remain in place and display Archived status/warning; plans of the current and future weeks follow the Needs Review rule of BRD BR-019.
> - **PRJ-AC-028:** Archive does not delete or rewrite Contributions, Progress Events, saved Weekly Plans or finalized Reflections.


#### PRJ-AC-032

> - **PRJ-AC-032:** Restore restores exactly the Goals archived together with the Project, leaves Goals archived before it archived, and does not change Goal status, progress or saved plans.


#### PRJ-AC-034

> - **PRJ-AC-034:** Restore does not rewrite finalized historical records.

#### §7 EPIC-06

> - Archiving a Project does not remove its Goals from an existing Weekly Focus or silently alter the current/saved plan.
> - Such entries display Archived state and a warning; the plan needs a review under BRD BR-019.
> - Priority changes may influence current attention recommendations, but Original Plan and other saved versions are not overwritten.
> - Restoring a Project does not automatically rebuild Weekly Focus.


#### §7 EPIC-03

> - Project archive/restore cascades to the Goal archived flag (PRJ-BR-013, PRJ-BR-018) and must **not** change Goal status or progress. Both run in one transaction across the two modules, and each Goal change is recorded in the Goal lifecycle history (EPIC-03 §7).

### docs/epics/EPIC-03_Goals_Management.md

#### §2.4 Project inheritance and Weekly Focus

> - An archived parent Project prevents editing Goal metadata, adding Contributions, updating progress, completing, reopening, archiving or restoring the Goal while the parent remains archived (archiving: owner decision D-03-07, `409 project_archived`). The child's own status is unchanged; its archive flag is set with the Project (§2.3 item 9).
> - The confirmation of Mark as Completed names the weeks whose plans will need a review, and says when the Goal stays in the plan of the current week as completed (BRD D45).
> - A Completed Goal already in the current Weekly Focus stays there until the user manually saves a changed plan in Weekly Focus; completion does not automatically remove it. Weekly Reflection never changes plans (C13).
> - An archived Goal already in Weekly Focus stays there with an Archived warning.
> - A plan of the current or a future week with an inactive Goal needs a review, except for a Goal completed during that same week (BRD BR-019, D44).
> - Goal Priority updates can affect current recommendations but must not rewrite saved Weekly Focus plan versions.
> - Historical records remain immutable after the relevant week has been finalized.


#### §2.3 items 9, 10

> 9. Archiving a Project archives its Goals that are not archived yet; restoring the Project restores exactly those Goals, and not Goals that were independently archived before (BRD BR-009, D43).
> 10. A Goal archived together with its Project comes back with **Restore Project**. A Goal archived on its own before its Project: **Restore Project → Restore Goal**.

#### GOAL-AC-31, GOAL-AC-32

> - **GOAL-AC-31:** Archive retains Goal in its current and future weekly plans with Archived warning; the plans need a review under BRD BR-019.
> - **GOAL-AC-32:** Completed Goals remain in current Weekly Focus until a manual plan change in Weekly Focus (Reflection does not modify plans).


#### GOAL-AC-23, GOAL-AC-28, GOAL-AC-35

> - **GOAL-AC-23:** Mark as Completed is available only to an eligible Active Goal at 100% and requires confirmation, which names the weeks whose plans will need a review (BRD BR-019, D45).

> - **GOAL-AC-28:** Archive requires confirmation with explicit Contributions/Progress/Weekly Focus consequences, naming the weeks whose plans will need a review (BRD BR-019, D45).

> - **GOAL-AC-35:** Restoring Project restores the Goals archived together with it and never the Goals archived independently before.


#### GOAL-AC-36

> - **GOAL-AC-36:** Archive, Restore, Complete and Reopen do not rewrite finalized Contributions, Progress Events, weekly plan versions or Reflections.


### docs/epics/EPIC-04_Contributions_Management.md

#### §3 Restoring archived entities, CON-AC-27

> - If both are Archived: Restore Project, which also restores a Goal archived together with it (BRD BR-009, D43); a Goal archived on its own before its Project then needs Restore Goal.

> - **CON-AC-27:** If both Project and Goal are Archived, Project must be restored first; a Goal archived together with it is restored with it (BRD D43).


### docs/epics/EPIC-07_Alignment_Dashboard.md

#### §4 rounding

> **Rounding:** Focus and Unplanned summaries are computed directly from precise minute totals; they are complementary before rounding. Independently rounded Goal rows may not sum to the displayed total. Explain with a tooltip: “Percentages are rounded for display; totals are calculated from exact tracked minutes.” Do not distort a Goal's percentage to force the displayed rows to sum to 100.0%.

### docs/stories/epic-01/decisions.md

#### D-01-01

> - **Decision:** Not in the EPIC-01 backlog. The EPIC-06 backlog carries them over: one web story per step (Project, Goal, Weekly Focus), each depending on the create API it calls (EPIC-02/03/06), plus the Welcome "Create First Project" button. Covers ONB-AC-04 (button), 07…22, 24, UI-AC-08. EPIC-01 becomes `DONE` without them and is not reopened for them. See D-01-09 for the forms.

#### D-01-09

> - **Decision:** The Project (EPIC-02), Goal (EPIC-03) and Weekly Focus (EPIC-06) create forms are built so the onboarding steps of D-01-01 reuse the same form inside the wizard: the step adds the shared progress indicator and Skip Setup around it, and a successful save continues to the next step instead of the form's own navigation (UI-AC-08, ONB-AC-10, 14, 18, 19). How this is achieved is decided in those stories' SPECIFICATION and PLANNING.

#### D-01-23

> - **Decision:** No onboarding state is stored. Welcome is offered only by the redirect after registration (US-01-03-web, REG-04) and after a Google sign-up that creates an account (US-01-11-web, GOOG-06); normal sign-in opens Dashboard (LOGIN-02) and no page, menu or link points to `/<locale>/welcome`. A direct visit to the URL still renders Welcome; it creates nothing and Skip for Now opens Dashboard.


### docs/stories/epic-02/decisions.md

#### D-02-03

> - **Decision:** In EPIC-02, Archive, Restore and Edit change only the Project's own record. The
>   Weekly Focus behavior — Goals of an Archived Project stay in the current Weekly Focus marked
>   Archived with a warning, Restore rebuilds nothing, a Priority change updates current
>   recommendations but never a saved plan version (PRJ-BR-017, PRJ-BR-019, PRJ-AC-021,
>   PRJ-AC-027, epic §7 EPIC-06, §13.5) — is delivered and tested by EPIC-06.

#### D-02-04

> - **Decision:** EPIC-02 tests that Archive, Restore and Edit change only the Project's own record.
>   The cross-epic tests the epic's Definition of Done asks for — Project operations never delete or
>   rewrite Contributions, Progress Events, saved Weekly Plan versions or finalized Reflections
>   (PRJ-BR-020, PRJ-AC-028, PRJ-AC-034, PRJ-AC-041) — are written by the epics that own that data,
>   once it exists.

#### D-02-23

> - **Decision:** A create or edit page form whose values differ from the ones it opened with asks
>   before an in-app exit (a link, the navigation, browser Back, the language toggle, Log out): the
>   Unsaved Changes dialog with **Stay on Page** (keeps the edits) and **Discard Changes** (leaves
>   and drops them), no Save action. Closing or reloading the tab shows the browser's own
>   confirmation. Cancel, an unchanged form and a just-saved form leave without a question. The
>   guard is one reusable piece outside any feature folder, built by US-02-07-web for Create
>   Project and reused by US-02-08-web (Edit Project) and the later create and edit page forms.
>   Forms in dialogs are not covered (BRD §14, open before EPIC-04).


### docs/stories/epic-03/decisions.md

#### D-03-05

> - **Decision:** EPIC-03 delivers the Goal's own record and its lifecycle history, and tests that
>   Create, Edit, Archive, Restore, Complete and Reopen change only them. The rest is delivered and
>   tested by the epics that own that data, once it exists:

>   - Weekly Focus keeps Archived and Completed Goals with a warning (GOAL-AC-31, 32) → EPIC-06.
