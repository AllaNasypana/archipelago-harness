---
document: Business Requirements — Archipelago
slug: archipelago
status: approved-with-open-items        # in-progress | approved | approved-with-open-items
version: '1.19'
updated: 2026-12-28
interview_language: uk
---

# Archipelago — Business Requirements

## 1. Purpose and vision

Archipelago is a personal-first web application that helps an individual align the time they actually invest with the priorities they chose, through the loop **Choose Focus → Invest Time → Reflect → Adjust**. A user organises Projects (areas of importance) and Goals (outcomes), chooses one or more Focus Goals for a week (at most 100, BR-019) with planned attention shares, logs time manually as Contributions, tracks Goal progress independently of time, compares plan vs. actual on a dashboard, and closes each week with an optional written reflection and an irreversible finalization. It is explicitly **not** a task manager, automatic time tracker, or productivity-scoring tool (S10 §1–2). The product is also the **reference domain for an artifact-driven agentic SDLC harness** (derived from `ai/customer-portal`), so requirements must be precise enough to drive story → spec → design → plan → tests → code.

Success criteria:

- **SC-1** A user can confirm a weekly plan of at least 1 Goal with planned attention ≤100% (S6 §2.1; S10 §3).
- **SC-2** A user can log actual time, including work outside the weekly focus, and see it reflected in Actual Attention without page reload (S4; S7 §2 D4).
- **SC-3** A user can compare Original Plan and Current Plan against the same weekly actuals (S7 §2 D6, D23).
- **SC-4** A user can finalize any completed past week without being forced to write text (S8 D08, D28).
- **SC-5** The first MVP release ships with complete English and Ukrainian UI (S9).
- **SC-6** A returning user can log a Contribution in under 10 seconds (Q17/D16).

## 2. Sources and precedence

`docs/input/` and `docs/output/` (Q4) were the intake and output folders of the 2026-11-09 pass and are not in the repository; the corrected copies live in `docs/epics/` and `docs/product/` (D4, D27).

| ID | File (under `docs/input/`) | Date | Status | Kind | Precedence |
|----|------|------|--------|------|------------|
| S1 | `epic-01/EPIC-01_Authentication_and_User_Onboarding.md` | 2026-11-09 | Business rules + desktop UX approved; technical contracts proposed | epic spec | 1 |
| S2 | `epic-02/EPIC-02_Projects_Management.md` | 2026-11-09 | Business rules, flows, desktop design approved | epic spec | 1 |
| S3 | `epic-03/EPIC-03_Goals_Management.md` | 2026-11-09 | Business rules, flows, desktop design approved | epic spec | 1 |
| S4 | `epic-04/EPIC-04_Contributions_Management.md` | 2026-11-09 | Final product spec approved | epic spec | 1 |
| S5 | `epic-05/EPIC-05_Progress_Tracking.md` | 2026-11-09 | Discovery + desktop design approved | epic spec | 1 |
| S6 | `epic-06/EPIC-06_Weekly_Focus_Planning.md` | 2026-11-09 (v1.0) | Discovery + desktop design approved | epic spec | 1 |
| S7 | `epic-07/EPIC-07_Alignment_Dashboard.md` | 2026-11-09 | Discovery + desktop design approved | epic spec | 1 |
| S8 | `epic-08/EPIC-08_Weekly_Reflection.md` | 2026-11-09 | Design approved | epic spec | 1 |
| S9 | `LOCALIZATION_ALIGNMENT.md` | 2026-11-09 | Approved decision | decision log | 1 |
| S10 | `Archipelago_PRD_v1.1_Reconciled.docx` | 2026-11-09 (header still says "v1.0 · 8 Nov · Approved") | Reconciled **draft** — S9 states it is not formally approved | PRD | 2 |
| S11 | `AGENTS.md` | 2026-11-09 | Reconciled draft; architecture choices "still require ADR approval" | agent rules + architecture | 1 for stack/architecture as constraints; since 2026-11-10 it holds no product rules (they live only in this BRD and the epics) |
| S12 | `Archipelago_PRD_v1.0_EN (1).docx` | 2026-11-08 | Former approved baseline, partly superseded by S10/S1–S8 | PRD | 4 |
| S13 | Root mockups: `Archipelago Workspace Welcome Screen.png`, `Archipelago Alignment Dashboard.png`, `Alignment Dashboard Profile Menu.png` | n/a (mtime) | Visual reference, not tied to an epic | mockups | 5 |
| S14 | Epic mockups: 38 PNG files in `epic-01…epic-08/` (incl. 2 Google sign-in boards added 2026-11-10) (2 byte-identical duplicates: `Session Management Flow (1).png`, `Goals Dashboard-1.png`) | n/a | Approved "with corrections" per each epic's design-inventory section | mockups | 5 |

All 12 text sources were read in full; all 39 unique images were viewed (downscaled copies). Mockup discrepancies already listed in an epic's "approved corrections" are not repeated; only new ones are recorded in §11.

**Precedence rule applied:** approved epic specifications and the S9 decision win (text over images); where S10 (draft PRD v1.1) or S11 (agent rules) disagree with an epic, the epic wins; S12 (PRD v1.0) only fills gaps not covered by newer sources; mockups are illustrative only. Technical stack and architecture rules from S11 are recorded as constraints, not reopened.

## 3. Scope

### 3.1 In scope (MVP)

| Area | Epic | Source |
|---|---|---|
| Registration, login (email/password or Continue with Google), single session, email verification, password recovery, optional onboarding | EPIC-01 | S1; Q20–Q23 |
| Projects: create, list/filter, details, edit, archive, restore (no delete) | EPIC-02 | S2 |
| Goals: create, list/URL filters, edit metadata, complete, reopen, archive, restore (no delete, no move) | EPIC-03 | S3 |
| Contributions: manual time entries, historical entry, edit/delete in open weeks | EPIC-04 | S4 |
| Progress: manual absolute %, immutable Progress Events, history on Goal Details | EPIC-05 | S5 |
| Weekly Focus: at least 1 Goal, planned attention, versions, carry-forward, recommendations, plan vs actual | EPIC-06 | S6 |
| Alignment Dashboard: current/previous week, Original/Current vs Actual, rule-based insights | EPIC-07 | S7 |
| Weekly Reflection: optional answers, autosave, manual irreversible finalization, pending weeks | EPIC-08 | S8 |
| Settings & Localization: name, timezone, language, change password, email status, delete account | EPIC-09 (`docs/epics/EPIC-09_Settings_and_Localization.md`, written from §8.2; D27) | S1 §1, §9; S14; Q2/D2, Q5/D5, Q6/D6 |
| Authentication hardening: security headers, retention of expired authentication data, health checks, security notification emails, CI test levels, production runbook for authentication | EPIC-10 | Q26–Q27/D25–D26; EPIC-01 epic review |
| Release readiness: production infrastructure, backups, Ukrainian pass, bilingual QA, accessibility, mobile gate, security review | EPIC-11 | S9; S10 §17; Q8/D8, Q17/D16; D27 |
| English (default) + Ukrainian UI in the first MVP release | cross-cutting | S9 |

### 3.2 Out of scope / later phases

- Team collaboration, invitations, role-management UI (OWNER Membership exists internally only) — S10 §4; S11 §1; S1 §2.
- Social login other than Google; unlinking or managing connected accounts; MFA, Remember Me — S1 §2; Q20/D18.
- Interactive archipelago map, gamification — S10 §4.
- Automatic timer, integrations, bulk contribution entry — S10 §4; S4 §1.
- AI insights/recommendations — S10 §4; S7 D10.
- Advanced historical analytics beyond current/previous week on the Dashboard — S7 §13; S6 §1.
- Dark theme — S10 §13.
- Deleting Projects or Goals; moving a Goal between Projects; moving a Contribution to another Goal — S2 §1; S3 §1.2; S4 §1.
- Reopening finalized weeks; automatic finalization; retrospective plan creation — S8 §2; S6 §1.
- Synthetic Alignment Score / productivity score — S7 D7; S10 §10.
- Real-time (Socket.IO) features — planned only, requires ADR — S11 §2, §3.13.
- Automatic translation of user-authored content — S9.
- Avatar upload (initials only) — Q5/D5.
- Data export — Could, post-MVP — Q6/D6.
- Admin role / admin UI / administration module — Q7/D7.
- Audit trail of authentication events — post-MVP; structured logs are the only record in MVP — Q65/D64.
- AWS/Terraform production baseline — deferred to a future ADR — Q8/D8.

## 4. Actors and roles

| Actor | Description | Key goals | Business permissions |
|---|---|---|---|
| Visitor | Unauthenticated person | Register, sign in (email/password or Google), recover password, verify email | Public/auth pages only (S1) |
| User (Workspace Owner) | Registered individual; owns exactly one personal Workspace via an internal OWNER Membership | Plan weeks, log time, track progress, reflect | Full access to own Workspace data only; no access to any other Workspace (S1 REG-03; S2 PRJ-AC-036) |
| System — email dispatcher | Sends verification/reset emails after commit via transactional outbox | Reliable, non-duplicated delivery | No user data access beyond the message (S1 §7.10) |
| System — Google (external OIDC provider) | Authenticates the person for Continue with Google | Return a verified identity | Receives only the sign-in request; Archipelago keeps Google `sub`, email and name, no Google tokens (BR-033) |
| Operator (not a product role) | Person running the deployment; no in-app admin role, UI or module in MVP | Keep the service running | Operational runbooks only (Q7/D7) |

## 5. Glossary

| Term | Definition | Not to be confused with | Source |
|---|---|---|---|
| Workspace | Private container of a user's Projects and Goals; one personal Workspace per user in MVP | Team workspace (post-MVP) | S10 §5; S1 |
| Project | Strategic area of importance with Priority P1–P3 and an independent archive state | Goal | S2 |
| Goal | Desired outcome under exactly one Project; has Priority, Status, Archived flag, Progress, optional Deadline | Task | S3 |
| Priority | P1 (highest, "high focus"), P2 (medium), P3 (lower); required, no default | Weekly allocation | S2 PRJ-BR-011; S14 |
| Status (Goal) | Active or Completed | Archived (separate flag) | S3 §2.1 |
| Archived | Independent flag on Project or Goal; hides from active views, makes the entity read-only | Completed; Deleted | S2; S3 |
| Contribution | Manually recorded time (integer minutes) invested toward a Goal on an activity date | Progress Event | S4 |
| Progress | Manually set absolute integer % (0–100) of a Goal's completion; independent of time | Actual Attention | S5 |
| Progress Event | Immutable record of one successful Progress change (previous %, new %, server timestamp, note) | Contribution | S5 §2.2 |
| Week | Monday 00:00 (inclusive) to next Monday 00:00 (exclusive) in the timezone fixed for that week | ISO week number | S6 D1; S8 §4 |
| Weekly Plan | The set of confirmed versions for one week | Draft | S6 |
| Draft | Unsaved, client-only selection/allocation; never used for analytics | Plan Version | S6 §3; S7 AD-AC-50 |
| Carry Forward Draft | Draft prefilled from the immediately previous week's Current Plan | Confirmed plan | S6 D4, D17 |
| Plan Version | Immutable full snapshot of Focus Goals + Planned Attention + version number + server timestamp | Draft | S6 §3 |
| Original Plan | First confirmed version (v1) of a week | Current Plan | S6 D3 |
| Current Plan | Latest confirmed version of a week | Original Plan | S6 §3 |
| Focus Goal | Goal included in a confirmed plan version (at least 1 per version; at most 100, BR-019) | Goal in general | S6 |
| Planned Attention | User-entered integer % (1–100) per Focus Goal | Expected Attention | S6 D6–D7 |
| Expected Attention | Advisory recommendation computed from priorities (40% Project / 60% Goal), normalized over selected Focus Goals; never auto-fills | Planned Attention | S6 D10, D31 |
| Actual Attention | A Goal's Contribution minutes ÷ all Contribution minutes in the week × 100 | Progress | S6 D26; S7 §4 |
| Tracked Time | Sum of all Contribution minutes in the week | — | S7 D13 |
| Focus Attention | Share of Tracked Time spent on Goals in the selected plan version | — | S7 D14 |
| Unplanned Attention | Share of Tracked Time spent on Goals outside the selected plan version (canonical term; replaces "Outside Focus" in S10/S11) | Unallocated planned % | S6 D27; S7 §4; C9 |
| Unallocated (planned) | 100 − total Planned Attention of a version | Unplanned Attention | S7 §4 |
| Needs Review | Status of a confirmed plan that is valid but asks for the user's attention: its total Planned Attention is < 100%, or, in the current or a future week, it contains an inactive Goal (BR-019) | Ineligible carried Goal warning, which blocks the first confirmation | S6 D28; C6; Q45/D44 |
| Deviation | Actual % − Planned %, in percentage points (pp) | Relative % change | S7 D8 |
| Pending Reflection | A past, not-yet-finalized week | Current week | S8 D04 |
| Finalized Week | Past week explicitly and irreversibly finalized; its historical data are immutable | Calendar-ended week | S8 |
| No Confirmed Plan / No Weekly Plan | State: week has no confirmed version | No Actual Data | S6 D23; S7 D11 |
| No Actual Data | State: Tracked Time = 0; actual shares undefined (not 0%) | 0.0% Actual of one Goal | S6 D29; S7 D12 |

## 6. Domain concepts

```mermaid
erDiagram
  USER ||--|| WORKSPACE : "owns (OWNER membership)"
  WORKSPACE ||--o{ PROJECT : contains
  PROJECT ||--o{ GOAL : groups
  GOAL ||--o{ CONTRIBUTION : "receives time"
  GOAL ||--o{ PROGRESS_EVENT : "has history"
  WORKSPACE ||--o{ WEEK : "has (fixed TZ per week)"
  WEEK ||--o{ PLAN_VERSION : "v1 = Original, latest = Current"
  PLAN_VERSION ||--|{ FOCUS_ALLOCATION : "1..100"
  FOCUS_ALLOCATION }o--|| GOAL : references
  WEEK ||--o| REFLECTION : "draft → finalized"
```

- **User / Workspace** — created atomically together with OWNER Membership at registration (email or Google); a User has an optional password and at most one linked Google identity (BR-033); deleted only by self-service account deletion (FR-046, Q6/D6). Source S1 REG-03.
- **Project** — create, edit (Active only), archive (confirm), restore (no confirm); no delete. Archiving also archives its Goals, and restoring restores the Goals archived with it (BR-009). Source S2 §3; Q44/D43.
- **Goal** — belongs to one Project forever; Active → Completed (only at 100% + confirmation) → Active (Reopen); Archived flag independent; restore requires Active parent Project. Source S3 §2.
- **Contribution** — Goal fixed at creation; Date/Duration/Note editable only while week open and Goal/Project not archived; hard-deleted with confirmation; never touches Progress. Source S4.
- **Progress Event** — append-only; created only by Update Progress; never by Contributions, Reopen, or Reflection. Source S5.
- **Week** — identified by its local Monday (`YYYY-MM-DD`); timezone snapshotted per week; status: Current / Future / Past·Pending / Past·Finalized. Source S6 D32; S8 §4.
- **Plan Version** — immutable; created only by explicit Confirm/Save Changes for current/future weeks. Source S6.
- **Reflection** — one per week; server-autosaved draft (revisioned) → Finalized (irreversible), which locks the whole week. Source S8.

## 7. Business rules

### BR-001 — Atomic personal workspace provisioning
- **Rule:** Registration (email or Google) creates User, personal Workspace, OWNER Membership (plus the Google identity on the Google path) and an outbox event in one transaction; email is sent only after commit. A post-commit session failure must not re-create the account.
- **Source:** S1 REG-03, UF-01; S11 §3.9–3.10

### BR-002 — Password policy
- **Rule:** 8–128 characters; ≥1 uppercase, ≥1 lowercase, ≥1 digit, ≥1 special character; Confirm must match exactly. Applies to Registration, Reset, Change Password; not validated for strength at Login. Backend authoritative; frontend must accept/reject identically.
- **Example:** `Abcdef1!` valid; `abcdef1!` invalid (no uppercase).
- **Source:** S1 PWD-01–02 (mockup "6–15 chars, letter+number" superseded — S14)

### BR-003 — Session policy
- **Rule:** One active session per user (new login revokes others); absolute max 30 days; idle timeout 7 days; refresh rotation never extends the absolute deadline; password reset revokes all sessions.
- **Source:** S1 SES-01–05, RESET-03

### BR-004 — Email token lifetimes
- **Rule:** Verification link 24 h; reset link 30 min; both one-time, hashed, strictly before expiry; resend cooldown 60 s server-enforced; a new token invalidates prior unused ones. Verification consumed only by explicit POST.
- **Source:** S1 EV-02–04, RESET-02

### BR-005 — Account enumeration policy
- **Rule:** Login and Forgot Password responses never reveal whether an email exists. Exception (approved): registration shows "This email is already registered". Google linking (BR-033) reveals nothing extra: it needs control of the verified Google account for that email.
- **Source:** S1 REG-02, LOGIN-01, RESET-01

### BR-006 — Full Name
- **Rule:** Required; trimmed; 2–100 characters.
- **Source:** S1 REG-01; Q13/D12

### BR-007 — Project fields and uniqueness
- **Rule:** Name required, trimmed, 2–100 chars; unique per Workspace ignoring case and surrounding whitespace (concurrency-safe); Description optional ≤1,000; Priority P1/P2/P3 required with no preselection.
- **Example:** `Health` then ` health ` → second rejected.
- **Rule (cont., D29):** Repeated spaces inside a name are stored as one space (`Health  Plan` → `Health Plan`); the 2–100 length is counted on the stored name. Names that differ only by letter case, by Unicode composition (compared in NFC) or by the apostrophe character (`'`, `’`, `ʼ`) are the same name.
- **Rule (cont.):** Names of archived Projects stay reserved.
- **Source:** S2 PRJ-BR-008–011; Q11/D10

### BR-008 — Goal fields and uniqueness
- **Rule:** Project required and immutable; Name 2–100 trimmed, unique per Project (case-insensitive); Description ≤1,000; Priority required, no default; Deadline optional, not before today (the date in the timezone of the current week, BR-013; D47) when it is set or changed; an unchanged past Deadline stays on edit; initial state Active, not archived, 0%. Names of archived Goals stay reserved within their Project. The stored form and the comparison of names follow BR-007 (D29).
- **Source:** S3 §2.1; Q11/D10; Q48/D47

### BR-009 — Project lifecycle
- **Rule:** Active ⇄ Archived; no Delete. Archived Project is read-only; blocks new Goals, new/edited/deleted Contributions and Progress updates for its Goals; does not change Goal status, progress or Weekly Focus; restore is immediate.
- **Rule (cont., D43):** Archiving a Project also archives, in the same operation, every Goal of it that is not archived yet, Active or Completed. Restoring the Project restores exactly the Goals archived together with it; a Goal archived on its own before that stays archived. Goals of Projects archived before this rule are archived as if together with their Project.
- **Rule (cont., D45):** The confirmation states how many Goals will be archived with the Project and names the weeks whose plans will need a review (BR-019). Nothing is archived before the user confirms.
- **Source:** S2 §2–3; S4 §3; S5 §2.1.8; Q44/D43, Q46/D45

### BR-010 — Goal lifecycle and completion
- **Rule:** Status (Active/Completed) and Archived are independent. **Mark as Completed** only for an Active, non-archived Goal at 100% with confirmation; reaching 100% never completes automatically. Completed locks progress and blocks new Contributions until **Reopen**, which keeps progress and creates no Progress Event. Completed Goals may still have metadata edited.
- **Rule (cont., D45):** The confirmations of Mark as Completed and of Archive name every current or future week whose plan will need a review for the affected Goal after the action, also when it already needed one for that Goal (BR-019, D-06-31). Mark as Completed also says, without a warning, when the Goal stays in the plan of the current week as completed. Nothing changes before the user confirms.
- **Source:** S3 §2.2; S5 §2.1; S10 §6.2 (C1); Q46/D45

### BR-011 — Archive inheritance and restore order
- **Rule:** A Goal under an archived Project cannot be edited, completed, reopened, restored, progressed or receive Contributions. A Goal archived together with its Project comes back with Restore Project (BR-009, D43). A Goal archived on its own before its Project: Restore Project, then Restore Goal.
- **Source:** S3 §2.3–2.4; S4 §3; S5 §2.1.8; Q44/D43

### BR-012 — Contribution duration and note
- **Rule:** Integer minutes 1–1440 per entry (UI: Hours 0–24 + Minutes 0–59); Note optional ≤500; multiple entries per Goal per day allowed; daily total >24 h shows a non-blocking warning.
- **Example:** `24h 00m` valid; `24h 01m`, `0h 00m` invalid.
- **Source:** S4 §2

### BR-013 — Contribution date
- **Rule:** Not in the future; defaults to Today in the timezone of the current week (the profile timezone, except after a timezone change, which applies from the next week — BR-018); "not in the future" is judged by the same Today; week membership uses that week's fixed timezone.
- **Source:** S4 §4; Q48/D47

### BR-014 — Contribution eligibility (create/edit)
- **Rule:** Current Goal Active (not Completed, not Archived) and current Project Active; target week unfinalized; for dates on/after Goal creation the Goal must have been Active and not archived during part of that date; for dates before Goal creation the historical check is waived (approved exception).
- **Rule (cont., D23):** The historical check reads only the Goal's own state. The Project must be Active now; periods in which the Project was archived in the past are not checked and no Project archive history is kept for this rule. A Goal archived together with its Project (D43) is itself archived for that period, so after Restore a date that lies wholly inside the period is refused.
- **Rule (cont., D24):** "Current Goal Active" applies to creating a Contribution. An existing Contribution of a Completed Goal can be neither edited nor deleted until Reopen (D-05-16, 2026-12-14, supersedes D24); an Archived Goal or Project blocks both (BR-011).
- **Source:** S4 §3; S10 §6.3 (C2); Q24/D23, Q25/D24

### BR-015 — Finalized-week immutability for Contributions
- **Rule:** No create/edit/delete in a finalized week; cross-week date change requires both weeks unfinalized, else the whole update is rejected atomically. Restoring an entity never unlocks a finalized Contribution.
- **Source:** S4 §3–4

### BR-016 — Progress value
- **Rule:** Absolute integer 0–100; may increase or decrease without confirmation; unchanged value cannot be saved; independent of Contributions in both directions.
- **Source:** S5 §2.1

### BR-017 — Progress Event
- **Rule:** Exactly one immutable event per successful change with previous %, new %, server timestamp, optional note ≤500. Events cannot be edited, deleted or backdated (no Effective Date); Contributions never create events; corrections append a new event. Event week = week containing its server timestamp.
- **Source:** S5 §2.2–2.3; Q1/D1

### BR-018 — Week definition and timezone
- **Rule:** Week = [Monday 00:00, next Monday 00:00) in the week's snapshotted IANA timezone; profile timezone change applies from the next calendar week and never re-buckets history. Week ID = local Monday date.
- **Rule (cont.):** The profile timezone is auto-detected from the browser at registration (fallback UTC) and editable in Settings.
- **Rule (cont., D22):** A week's timezone is fixed when the week starts (its Monday 00:00). Until then a future week follows the profile timezone, also when a plan for it is already confirmed; the plan stays attached to the same Monday date. A week without any record has the timezone that was in effect when it started.
- **Rule (cont., D48):** After a timezone change the current week is the latest week that has started, and "today" is the date in its timezone, so the date never goes back. The new timezone takes over at Monday 00:00 in the new timezone, and every instant around the change belongs to exactly one week (D-03-33, D-05-07): after a move east the week of the change is some hours shorter; after a move west the hours up to the new timezone's Monday already belong to the week of that Monday, read in the old timezone, so the week after the change is some hours longer. Past weeks are unchanged.
- **Source:** S6 D1, D32; S10 §12; S8 D25; Q2/D2; Q23a/D22; Q49/D48

### BR-019 — Weekly plan composition
- **Rule:** At least 1 unique Focus Goal; each Planned Attention integer 1–100; total ≤100 (above blocks confirm/save), so the upper limit follows from the total: at most 100 Goals, and no other limit on their number (D46); total <100 is valid and marked **Needs Review** with the unallocated % shown.
- **Rule (cont., D44):** The Current Plan of the current or a future week is also marked **Needs Review** while it contains an inactive Goal: one that is archived, belongs to an archived Project, or is Completed. Exception: a Goal completed during the plan's own week does not mark the plan of that week, even if it is archived afterwards; the latest completion counts, in the timezone of that week. The exception holds only while that completion stands: a Goal completed in the week, then reopened and archived afterwards (itself or with its Project), marks the plan (D-06-30). The plan names its reason or reasons and highlights the inactive Goals. The mark is derived when the plan is read: no plan version is written or changed, and the mark disappears when the Goal is removed from the plan, restored or reopened. Plans of past weeks and earlier versions in Version History are marked by their total only.
- **Example:** 40+30+20 = 90 → Needs Review, 10% unallocated.
- **Example:** A Goal of the plans of this week and the next is completed on Wednesday → this week's plan shows it as Completed without Needs Review; the next week's plan is marked Needs Review, also after that week becomes the current one.
- **Source:** S6 D6–D8, D28; S10 §9 (C3); Q45/D44; Q47/D46

### BR-020 — Plan timing and versioning
- **Rule:** Plans only for current and future weeks; past weeks read-only even if not finalized; no retrospective Original Plan. First Confirm = Original v1 = Current v1; each substantive Save Changes = new immutable version (unchanged save disabled). Stale concurrent saves rejected.
- **Rule (cont., D40):** A plan can be created or changed for the current week and for at most the 4 weeks after it; a later week cannot be planned until it comes within that range. The range moves with the current week (BR-018). Past weeks can be opened without a limit.
- **Rule (cont., D41):** The user sets the order of the Focus Goals. The order belongs to the plan of the week, not to a version: a substantive change is a change of the Focus Goals or of a Planned Attention, and a new order alone is saved without a new version.
- **Source:** S6 D2–D3, D12–D16, D21–D24; Q41/D40; Q42/D41

### BR-021 — Carry forward
- **Rule:** Entering an unplanned current/future week prefills a client-only draft from the **immediately preceding** week's Current Plan (Goals + allocations); if that week has no confirmed plan, the draft is empty (older weeks not searched). Ineligible carried Goals stay visible with a warning and must be removed/replaced before first confirmation. Nothing is persisted or auto-confirmed.
- **Source:** S6 D4, D17–D20; supersedes S10 §9.2 (C7)

### BR-022 — Focus Goal eligibility
- **Rule:** Newly added Goals must be Active in an Active Project; Goals already in a confirmed plan that later become Completed/Archived may be retained in later versions with a warning; the plan stays marked Needs Review under BR-019 (D44).
- **Source:** S6 D5, D30; Q45/D44

### BR-023 — Expected Attention recommendation
- **Rule:** Weight(i) = 0.4 × ProjectPriorityWeight(i) + 0.6 × GoalPriorityWeight(i); Expected(i) = Weight(i) / Σ Weight × 100%, over the currently selected Focus Goals; PriorityWeight P1=3, P2=2, P3=1; integer % by largest-remainder method summing to exactly 100, ties broken by Goal order in the plan; uses current priorities; advisory only, never auto-fills.
- **Example:** Goal A (Project P1, Goal P1) → 0.4·3+0.6·3 = 3.0; Goal B (P2, P3) → 0.4·2+0.6·1 = 1.4; Goal C (P3, P2) → 0.4·1+0.6·2 = 1.6; Σ = 6.0 → 50.0 / 23.33 / 26.67 → 50 / 23 / 27.
- **Clarification (D72, no rule change):** the exact share Weight(i) / Σ Weight does not depend on the order of the Goals; only its whole-percent form does. Each Goal gets the whole part of its share, and the points still missing to 100 go one each to the largest remainders; among equal remainders the earlier Goal in the plan gets the point, also when the Goals differ in weight. In a plan of many Goals a recommendation can therefore be 0%: with 50 Goals of (P1, P1) and 50 of (P3, P3) the exact shares are 1.5% and 0.5%, every remainder is equal, and the result is 2% and 0% when the (P1, P1) Goals come first, 1% for every Goal when the (P3, P3) Goals come first. In a plan of up to 5 Goals no recommendation is 0% and a Goal of a higher weight never gets less than one of a lower weight.
- **Source:** S6 §3, D25, D31; S10 §9.1; S12 §9.1; Q3/D3

### BR-024 — Actual, Focus and Unplanned Attention
- **Rule:** trackedMinutes = Σ minutes of all Contributions in week W. With a confirmed version V and trackedMinutes > 0: Actual(G) = 100·minutes(G)/tracked; Focus = 100·minutes(Goals ∈ V)/tracked; Unplanned = 100 − Focus. Classification is relative to the selected version (Original or Current). Progress never affects these values.
- **Source:** S6 §4.5; S7 §4; S8 §5.1

### BR-025 — Missing-data semantics
- **Rule:** No confirmed version → Focus/Unplanned/Deviation unavailable ("—"), never "100% Unplanned". trackedMinutes = 0 → "No Actual Data", never 0%. A planned Goal shows 0.0% Actual only when trackedMinutes > 0. Unplanned row Δ is "—".
- **Source:** S7 §4, D12, D16–D19; S8 §5.1

### BR-026 — Calculation precision
- **Rule:** Compute from exact integer minutes; display % and pp to one decimal; never adjust a row to force 100.0%; explain rounding differences in a tooltip. A share that is not zero and rounds to 0.0% reads "<0.1%" (owner, 2026-12-15; EPIC-06 §12).
- **Source:** S7 D15, D30

### BR-027 — Deviation and insights
- **Rule:** Deviation = Actual − Planned (pp). Insights are deterministic, rule-based, max 4, ordered: Missing Activity → Underallocated Plan → Unplanned Attention → deviations with |Δ| ≥ 10.0 pp (unrounded) by descending absolute deviation, ties by Goal ID ascending (D55). No synthetic Alignment Score; no AI.
- **Example:** Planned 50%, Actual 40% → −10.0 pp → qualifies.
- **Source:** S7 D7–D8, D25–D27, D31, §5 Insights Rules; Q56/D55

### BR-028 — Reflection eligibility
- **Rule:** Only weeks whose calendar end has passed; all past weeks from the user's first week of use; any order; never automatic; pending weeks never block current work.
- **Rule (cont., D61):** Contributions dated before the first week of use (BR-014 accepts such dates) stay outside Reflection: they exist and are listed, and their weeks are never reviewed or finalized.
- **Source:** S8 D01, D03–D04, D28. "First week of use": A2; Q62/D61

### BR-029 — Finalization effects
- **Rule:** Manual, confirmed, atomic, idempotent, irreversible. Locks the week's Contributions, Progress Events, Original/Current plan versions and Reflection answers. The only exception to immutability is self-service account deletion (FR-046), which removes all of the user's data. Allowed without a plan and/or without Contributions. A change of the data under review — the week's Contributions, its historical Progress or plan state, the Reflection draft revision or the week status — made after the user confirmed and before the finalization is committed invalidates that confirmation and requires re-review (EPIC-08 D32, §7.2, WR-AC-44).
- **Source:** S8 D09–D12, D21–D24, D27, D32; Q6/D6

### BR-030 — Historical weekly progress
- **Rule:** Start = latest Progress Event strictly before week start (else 0%); End = latest event strictly before week end (else Start); Change = End − Start (pp, may be negative). Goal set: the Focus Goals of the Current Plan and the Goals with Contributions or Progress Events in the week (D77; until 2026-12-28 the deduplicated union of Original and Current Focus Goals); without a plan, Goals with Contributions or Progress Events in the week.
- **Source:** S8 D13–D16, D29–D30; S5 §2.3.5

### BR-031 — Reflection answers
- **Rule:** Three optional prompts ("What went well?", "What didn't go as planned?", "What will I change next week?"), ≤2,000 characters each incl. newlines; server autosave with revision check; Finalize disabled while unsaved.
- **Source:** S8 D07–D08, D17–D20, D31

### BR-032 — Localization
- **Rule:** UI available in English (default) and Ukrainian at first MVP launch; all strings externalized from the start, each with its `en` and `uk` key (`AGENTS.md` §1), and the Ukrainian text is reviewed before launch (EPIC-11 REL-10…13, D68); user-authored content never auto-translated; localization never changes calculations or stored values.
- **Source:** S9; S10 §12

### BR-033 — Google sign-in and account linking
- **Rule:** Continue with Google registers or signs in through one flow (OIDC, PKCE, `state`, `nonce`; scopes `openid email profile`). Google must report `email_verified = true` for creating or linking. Resolution order: known Google `sub` → sign in; else an account with the same email (case-insensitive) → link and sign in; else → create (BR-001). Linking marks the email Verified and invalidates pending verification tokens; if the target account was Unverified, its password is removed and its sessions are revoked first (pre-account takeover protection). After linking, `sub` identifies the account. A Google-registered account is Verified, has no password, and gets its Full Name from Google (A10). Google sign-in follows BR-003. Google tokens are never stored.
- **Example:** Ann registered with email + password and never verified; she clicks Continue with Google with the same verified Gmail → Google is linked, the email becomes Verified, the old password stops working and she is signed in.
- **Source:** Q20/D18, Q21/D19

## 8. Functional requirements

> Each FR lists its key acceptance criteria; the full acceptance lists in the referenced epic (e.g. `S4 CON-AC-01…42`) are part of the requirement by reference.

### 8.1 Identity and onboarding (EPIC-01)

#### FR-001 — Register
- **Priority:** Must · **Phase:** EPIC-01 · **Actor:** Visitor
- **Description:** Create an account and personal Workspace; be signed in immediately and land on Welcome.
- **Acceptance criteria:**
  - Given valid Full Name, Email, Password, Confirm and consent, when submitted, then User + Workspace + OWNER Membership exist and the user sees Welcome while Unverified.
  - Given an already registered email (any case), when submitted, then "This email is already registered" with a Login link is shown and nothing is created.
  - Given registration committed but session creation fails, when the user retries, then they are offered Login and no duplicate account is created.
  - Given the Google path, then FR-047 applies: consent is given by the button text, no password is set and the email is Verified.
- **Related rules:** BR-001, BR-002, BR-005, BR-006, BR-033 · **Source:** S1 §3.1, REG-AC-01–10

#### FR-002 — Sign in
- **Priority:** Must · **Phase:** EPIC-01 · **Actor:** Visitor
- **Acceptance criteria:**
  - Given wrong email or password, when submitted, then the same "Invalid email or password" message appears.
  - Given valid credentials, when submitted, then previous sessions are revoked and the user lands on `/dashboard`.
  - Given repeated failures, then server-side rate limiting/slowdown applies without permanent lockout.
  - Given a Google-only account (no password), when email + any password is submitted, then "Invalid email or password" appears.
- **Related rules:** BR-003, BR-005, BR-033 · **Source:** S1 §3.3, LOGIN-AC-01–08

#### FR-003 — Session expiry and recovery
- **Priority:** Must · **Phase:** EPIC-01
- **Acceptance criteria:**
  - Given an idle (7 d), expired (30 d) or replaced session, when a protected page/API is used, then access is denied and "Session Expired" is shown without a Dashboard bypass.
  - Given re-authentication after expiry, then the user returns to the previous internal, still-authorized URL, else `/dashboard`.
- **Related rules:** BR-003 · **Source:** S1 SES-AC-01–12

#### FR-004 — Sign out
- **Priority:** Must · **Phase:** EPIC-01
- **Acceptance criteria:** Given a signed-in user, when Log out is selected in the header profile menu (FR-045), then the server session is revoked, other tabs lose access, and Login shows "You have been signed out".
- **Source:** S1 SES-03, UF-04

#### FR-005 — Verify email (non-blocking)
- **Priority:** Must · **Phase:** EPIC-01
- **Acceptance criteria:**
  - Given an unverified user, then all MVP features are available and a dismissible (per session) Dashboard banner is shown.
  - Given a valid link, when opened, then nothing changes until the user presses Verify Email (POST).
  - Given resend within 60 s, then it is refused; a new link invalidates the old one.
- **Related rules:** BR-004 · **Source:** S1 EV-01–07, EV-AC-01–12

#### FR-006 — Recover password
- **Priority:** Must · **Phase:** EPIC-01
- **Acceptance criteria:**
  - Given any email, when Forgot Password is submitted, then the same neutral confirmation appears.
  - Given a valid reset link (<30 min), when a compliant new password is set, then all sessions are revoked and the user is sent to Login (no auto sign-in).
  - Given a Google-only account, then the response is the same and the reset link sets its first password; Google stays linked (D20).
- **Related rules:** BR-002, BR-004, BR-005 · **Source:** S1 RESET-01–04, RESET-AC-01–11

#### FR-007 — Optional guided onboarding
- **Priority:** Should · **Phase:** EPIC-01 (Welcome, Skip for Now); EPIC-06 (the wizard steps); EPIC-07 (the Dashboard after onboarding)
- **Description:** Welcome → Create First Project → Create First Goal → Set Weekly Focus → Dashboard; every step skippable.
- **Acceptance criteria:**
  - Given any onboarding step, when Skip Setup is chosen, then the user lands on Dashboard and already-saved records remain.
  - Given onboarding is skipped entirely, then Dashboard shows the empty state with Create First Project.
  - Weekly Focus step follows EPIC-06 (at least 1 Goal, BR-019); no "up to 3" limit.
  - Given the user leaves onboarding, then it is not offered again on later sign-ins.
  - Given a step whose record is already saved, when the user goes Back to it, then the step shows that record for editing and saving it updates the record; no second Project or Goal is created (D42).
- **Source:** S1 ONB-01–06, ONB-AC-01–29; Q12/D11; Q43/D42

#### FR-047 — Continue with Google
- **Priority:** Must · **Phase:** EPIC-01 · **Actor:** Visitor, System — Google
- **Description:** Register or sign in with a Google account from Registration, Login or Session Expired.
- **Acceptance criteria:**
  - Given a new Google identity with a verified email, when the flow completes, then User + Workspace + OWNER Membership are created atomically, the email is Verified, no verification email is sent and Welcome opens.
  - Given a known Google identity, then previous sessions are revoked and the user lands on `/dashboard` (or the safe return URL after Session Expired).
  - Given a verified Google email that matches an existing account, then Google is linked and the user is signed in; an Unverified target loses its password and sessions first.
  - Given the user cancels, Google fails or the email is not verified at Google, then nothing is created or linked and the starting page shows "Couldn't sign in with Google. Try again or use your email."
  - Given the rate limit refuses the start of a Google sign-in (NFR-008), then the user returns to the sign-in page with the same rate-limit message as the other limits, not the message above (D63).
  - Given Login, Registration or Session Expired, then Continue with Google is shown at the top, above an "or" divider and the email form.
  - Given Registration, then the line "By continuing with Google, you agree to the Terms of Service and Privacy Policy" is shown directly under the Google button, above the divider.
- **Related rules:** BR-001, BR-003, BR-033 · **Source:** S1 §3.8, GOOG-AC-01–12; Q20–Q23; Q64/D63

#### FR-048 — Security notification emails
- **Priority:** Must · **Phase:** EPIC-10 (password changed by reset, Google linked); EPIC-09 (password changed on the Account page)
- **Description:** The account holder is told by email when the way to sign in to the account changes, so that a takeover is noticed.
- **Acceptance criteria:**
  - Given a password is set or changed through a reset link (FR-006), then an email "Your password was changed" is sent to the account email.
  - Given a Google identity is linked to an existing account (FR-047), then an email "Google sign-in was added to your account" is sent; when the link removed the account's password (Unverified target, D18), the email says so and points to Forgot Password.
  - Given the password is changed on the Account page (FR-010), then the same "Your password was changed" email is sent.
  - Given any of these emails, then it contains no password, token or link that signs the user in or changes the account; it is written in `en` or `uk` — the language saved on the account when there is one (FR-009), otherwise the interface language of the request that caused the change (D54) — and sent after the change is committed.
  - Given a sign-in that replaces a session on another device, a new Google registration or an ordinary sign-in, then no notification email is sent.
- **Related rules:** BR-003, BR-005, BR-032, BR-033 · **Source:** Q26/D25; Q55/D54

### 8.2 Settings and localization (EPIC-09 — these requirements are the source of `docs/epics/EPIC-09_Settings_and_Localization.md`, D27)

#### FR-008 — Profile and timezone
- **Priority:** Must · **Phase:** EPIC-09
- **Description:** View/edit Full Name and Timezone; timezone drives week boundaries and "today" (the date in the timezone of the current week, BR-013).
- **Acceptance criteria:**
  - Given a new registration, then the timezone is pre-set from the browser (UTC if unavailable).
  - Given a timezone change, when saved, then it applies from the next calendar week; past and current weeks keep their timezone.
  - Given a saved timezone change, then the new timezone takes over at Monday 00:00 in the new timezone, the week of the change is some hours shorter after a move east and the week after it some hours longer after a move west, and "today" stays the date in the timezone of the current week (BR-018, D48).
  - Given a timezone change that does not apply yet, then Settings shows the Monday from which the new timezone applies and that timezone; choosing the previous timezone again cancels it (a later change replaces an earlier one), and there is no separate Cancel action (D49).
  - Given the timezone field, then it offers every IANA timezone the platform knows — the same set the server validates against — with search, and each option reads like "(UTC+02:00) Europe/Kyiv" with the current offset (D50).
  - Given Full Name outside BR-006 limits, then an inline error appears.
- **Related rules:** BR-006, BR-013, BR-018 · **Source:** S10 §12; S14; Q2/D2, Q5/D5; Q49–Q51/D48–D50

#### FR-009 — Switch interface language
- **Priority:** Must · **Phase:** EPIC-09
- **Acceptance criteria:**
  - Given the language toggle in the header or Settings, when changed, then all UI text switches without data changes; user content is not translated.
  - Given the user signs in on another device, then the saved language preference is applied.
  - Given an account with no saved language (created before EPIC-09), when it first signs in after EPIC-09, then the current interface language is saved on it (D53).
- **Source:** S9; S10 §12; S13; Q5/D5; Q54/D53

#### FR-010 — Change password
- **Priority:** Must · **Phase:** EPIC-09
- **Acceptance criteria:**
  - Given current password + a BR-002-compliant new password, when saved, then the password changes, the current session stays active and all other sessions are revoked.
  - Given a wrong current password, then the change is rejected without revealing details.
  - Given a Google-only account (no password), then Change Password is not shown; a first password is set via Forgot Password (FR-006, D20).
- **Source:** S1 §2; Q5/D5; Q22/D20

#### FR-011 — Email verification status and resend on the Account page
- **Priority:** Must · **Phase:** EPIC-01 (delivered on `/account`, D-01-06); kept by EPIC-09 (SET-12, SET-13)
- **Acceptance criteria:** The Account page (A9) always shows Verified/Unverified; resend follows BR-004 cooldown. Accounts registered or linked with Google show Verified and "Signed in with Google".
- **Source:** S1 EV-05, EV-AC-09, UI-13

#### FR-046 — Delete account
- **Priority:** Must · **Phase:** EPIC-09
- **Description:** A user can permanently delete their account and all their data.
- **Acceptance criteria:**
  - Given the user re-enters their password and explicitly confirms, when Delete Account is submitted, then the User, Workspace and all Projects, Goals, Contributions, Progress Events, plans and Reflections are permanently deleted and all sessions are revoked; the account's pending outbox messages are deleted with it, so no queued email is sent afterwards (EPIC-09 SET-20).
  - Given deletion succeeded, then the browser lands on Login with the confirmation "Your account was deleted"; there is no separate page for it (D51).
  - Given deletion succeeded, then the same email can register again as a new account.
  - Given a wrong password or cancelled confirmation, then nothing is deleted.
  - Given a Google-only account, then a fresh Google sign-in (at most 5 minutes old) replaces password re-entry; a cancelled or stale re-authentication deletes nothing.
  - Given an Unverified account, then it can delete itself with its password (D52).
- **Source:** Q6/D6; Q23/D21; Q52/D51, Q53/D52

### 8.3 Projects (EPIC-02)

#### FR-012 — Create Project
- **Priority:** Must · **Phase:** EPIC-02
- **Acceptance criteria:** Given valid Name/Priority, when created, then the Project is Active and the user lands on `/projects/[id]`; given a duplicate normalized name, then an inline error appears and values are kept.
- **Related rules:** BR-007 · **Source:** S2 UF-01, PRJ-AC-001–008

#### FR-013 — List and filter Projects
- **Priority:** Must · **Phase:** EPIC-02
- **Acceptance criteria:** Table Name/Priority/Goals Count/Actions; filters Active/Archived/All; order P1→P3 then Name A–Z; Goals Count includes archived Goals; default view Active.
- **Source (default):** Q15/D14
- **Source:** S2 PRJ-AC-009–015

#### FR-014 — Edit Project
- **Priority:** Must · **Phase:** EPIC-02
- **Acceptance criteria:** Only Active Projects; Priority change updates recommendations but not saved plan versions; archived-meanwhile update is rejected.
- **Source:** S2 PRJ-AC-016–021

#### FR-015 — Archive and restore Project
- **Priority:** Must · **Phase:** EPIC-02
- **Acceptance criteria:** Archive requires confirmation explaining effects; Cancel changes nothing; restore is immediate, without a confirmation or a success notification (FR-049); Goals keep their status and progress.
  - Given a Project with Goals that are not archived, when Archive is chosen, then the confirmation states how many Goals will be archived with it and, if any of them is in a plan that will need a review, names those weeks; on confirmation the Project and these Goals are archived together.
  - Given a Project is restored, then the Goals archived together with it are restored and the Goals archived before it stay archived.
  - Given the affected Goals and plans cannot be read, then Archive cannot be confirmed and the user can try again.
- **Related rules:** BR-009, BR-019 · **Source:** S2 PRJ-AC-022–034; Q44/D43, Q46/D45

### 8.4 Goals (EPIC-03)

#### FR-016 — Create Goal
- **Priority:** Must · **Phase:** EPIC-03
- **Acceptance criteria:** From `/goals/create` the Project is chosen manually; from Project Details `/goals/create?projectId=` preselects it; archived/foreign `projectId` never bypasses eligibility.
- **Related rules:** BR-008 · **Source:** S3 GF-01–02, GOAL-AC-01–11

#### FR-017 — Goals list with URL filters
- **Priority:** Must · **Phase:** EPIC-03
- **Acceptance criteria:** Filters `view`, `status`, `projectId`, `priority` combinable, in URL, survive refresh/Back/Forward, Clear removes them, invalid values handled gracefully; absent `view` = active.
- **Source (default):** Q15/D14
- **Source:** S3 §3.1, GOAL-AC-12–19

#### FR-018 — Edit Goal metadata
- **Priority:** Must · **Phase:** EPIC-03
- **Acceptance criteria:** Active or Completed Goal; Name/Description/Priority/Deadline only; Project read-only; no progress control on this page.
- **Source:** S3 GF-04, GOAL-AC-20–21

#### FR-019 — Complete and reopen Goal
- **Priority:** Must · **Phase:** EPIC-03
- **Acceptance criteria:** Mark as Completed visible only at 100% for an eligible Active Goal and requires confirmation; Reopen keeps progress and creates no event.
  - Given the Goal is in a plan that will need a review after the completion, then the confirmation names those weeks; given it is in the plan of the current week, then the confirmation says that it stays there as completed (D45).
  - Given the affected plans cannot be read, then the completion cannot be confirmed and the user can try again.
- **Related rules:** BR-010, BR-019 · **Source:** S3 GF-05–06, GOAL-AC-22–26

#### FR-020 — Archive and restore Goal
- **Priority:** Must · **Phase:** EPIC-03
- **Acceptance criteria:** Archive Active or Completed Goal with confirmation; Goal stays in its Weekly Focus plans with an Archived warning; Restore blocked while Project archived.
  - Given the Goal is in plans that will need a review after the archiving, then the confirmation names those weeks (D45).
  - Given the affected plans cannot be read, then Archive cannot be confirmed and the user can try again.
- **Related rules:** BR-010, BR-011, BR-019 · **Source:** S3 GF-07–08, GOAL-AC-27–37

#### FR-021 — Overdue indicator
- **Priority:** Could · **Phase:** EPIC-03
- **Acceptance criteria:** Given an Active, non-archived Goal with Deadline before today (the date in the timezone of the current week, BR-013; D47), then "Overdue" is shown without changing status; Completed or Archived Goals never show it.
- **Source:** S3 §2.5; Q14/D13; Q48/D47

### 8.5 Contributions (EPIC-04)

#### FR-022 — Add Contribution
- **Priority:** Must · **Phase:** EPIC-04
- **Acceptance criteria:**
  - Given an eligible Goal, when Goal/Date/Duration are entered in the dialog (from `/contributions` or Goal Details), then it is saved, the dialog closes, and aggregates refresh; no success notification (FR-049).
  - Given the day total would exceed 24 h, then a warning is shown and saving is still allowed.
  - Given a finalized week, a future date, or a historically inactive Goal, then specific errors appear ("Week finalized", "Future dates are not allowed", "Goal was not active on this date").
- **Related rules:** BR-012–BR-015 · **Source:** S4 CF-01–02, CF-06, CON-AC-01–17

#### FR-023 — Browse and filter Contributions
- **Priority:** Must · **Phase:** EPIC-04
- **Acceptance criteria:** Columns Date/Goal/Project/Duration/Note/Actions; URL filters `from`,`to`,`projectId`,`goalId`; newest first; finalized rows marked read-only; default range = current week; 25 rows per page.
- **Source (defaults):** Q16/D15
- **Source:** S4 §5, CON-AC-33–39

#### FR-024 — Edit Contribution
- **Priority:** Must · **Phase:** EPIC-04
- **Acceptance criteria:** Goal locked; Date/Duration/Note editable; cross-week move only if both weeks open, else whole update rejected; blocked for an archived Goal/Project or for a Completed Goal (D-05-16).
- **Source:** S4 CF-04, CF-07, CON-AC-19–26

#### FR-025 — Delete Contribution
- **Priority:** Must · **Phase:** EPIC-04
- **Acceptance criteria:** Confirmation states that Progress Events are not affected; blocked in finalized weeks, for archived Goal/Project or for a Completed Goal (D-05-16).
- **Source:** S4 CF-05, CON-AC-29–31

### 8.6 Progress (EPIC-05)

#### FR-026 — Update Goal progress
- **Priority:** Must · **Phase:** EPIC-05
- **Acceptance criteria:** Dialog with synced slider + integer input (0–100) and optional note; unchanged value cannot be saved; save atomically updates progress and appends one event; stale save rejected with "Reload Current Progress".
- **Related rules:** BR-016, BR-017 · **Source:** S5 PF-01–06, PRG-AC-01–17, 35–40

#### FR-027 — Progress history
- **Priority:** Must · **Phase:** EPIC-05
- **Acceptance criteria:** Section on Goal Details (not a tab/page); newest first; 10 per page with Load More; signed change; per-event Finalized marker.
- **Source:** S5 §2.2, PF-04, PRG-AC-18–20, 29–33

### 8.7 Weekly Focus (EPIC-06)

#### FR-028 — Create and confirm weekly plan
- **Priority:** Must · **Phase:** EPIC-06
- **Acceptance criteria:** Given at least 1 eligible Goal with valid allocations, when Confirm is pressed for a current/future week, then Original v1 = Current v1 is stored; total >100 disables confirmation; total <100 confirms as Needs Review.
  - Given a confirmed plan of the current or a future week contains an inactive Goal, then the plan is marked Needs Review with that reason and the Goal is highlighted, except for a Goal completed during that same week (BR-019, D44).
  - Given a week more than 4 weeks after the current week, then no plan can be created for it (D40).
  - Given two or more Focus Goals, then the user can change their order by dragging and from the keyboard (D41).
- **Related rules:** BR-019, BR-020, BR-022 · **Source:** S6 WF-01, WF-06–07, WF-AC-01–11

#### FR-029 — Carry forward previous focus
- **Priority:** Must · **Phase:** EPIC-06
- **Acceptance criteria:**
  - Given the previous week has a Current Plan, when an unplanned current/future week is opened, then its Goals and allocations prefill an unsaved draft labelled with the source week/version.
  - Given a carried Goal is now Completed/Archived, then it shows a warning and Confirm stays disabled until it is removed or replaced.
  - Given the previous week has no confirmed plan, then the draft is empty.
- **Related rules:** BR-021 · **Source:** S6 WF-02–03, WF-AC-21–26

#### FR-030 — Revise plan and view version history
- **Priority:** Must · **Phase:** EPIC-06
- **Acceptance criteria:** Save Changes is enabled only on a valid change: a substantive one (BR-020) → vN+1, a new order alone → no version (below); Version History shows number, server timestamp, read-only snapshot; unsaved navigation prompts Stay/Discard.
  - Given only the order of the Focus Goals was changed, then Save Changes is enabled and a hint says that no version will be created; when it is pressed, the new order is kept and no version is created (D41; `docs/design/README.md` → EPIC-06, "Where the order lives").
- **Source:** S6 WF-04–05, WF-10, WF-AC-12–20

#### FR-031 — Expected Attention recommendations
- **Priority:** Must · **Phase:** EPIC-06
- **Acceptance criteria:**
  - Given selected Goals with (Project, Goal) priorities (P1,P1), (P2,P3), (P3,P2), then Expected shows 50 / 23 / 27 and Planned inputs are not changed.
  - Given a priority changes after confirmation, then recommendations update and saved versions do not.
- **Related rules:** BR-023 · **Source:** S6 WF-AC-33–35

#### FR-032 — Week navigation and past/future weeks
- **Priority:** Must · **Phase:** EPIC-06
- **Acceptance criteria:** `/weekly-focus?week=YYYY-MM-DD` (Monday) is the source of truth; past weeks read-only with "Past Week · Not Finalized/Finalized"; future weeks plannable up to 4 weeks ahead (D40); any week can be reached from a calendar, with no limit backwards. A `week` that is a valid date but not a Monday opens the week that contains it and the URL is corrected to its Monday; a value that is not a date opens the current week (D-06-06). Reflection differs on purpose (FR-040, D60).
- **Source:** S6 WF-09, WF-11–12, WF-AC-27–32

#### FR-033 — Plan vs actual on Weekly Focus page
- **Priority:** Must · **Phase:** EPIC-06
- **Acceptance criteria:**
  - Given a confirmed plan and logged time, then Original vs Actual and Current vs Actual are shown, with Unplanned Attention as a separate row.
  - Given no Contributions in the week, then "No Actual Data" is shown instead of 0%.
- **Related rules:** BR-024, BR-025 · **Source:** S6 WF-08, WF-AC-36–40

### 8.8 Alignment Dashboard (EPIC-07)

#### FR-034 — Dashboard landing and period
- **Priority:** Must · **Phase:** EPIC-07
- **Acceptance criteria:** Login lands on `/dashboard`; `period=current|previous` in URL (default current); sections Summary → Comparison → Focus Goals → Insights.
- **Source:** S7 D1–D3, D32, AD-AC-01–09

#### FR-035 — Summary and attention comparison
- **Priority:** Must · **Phase:** EPIC-07
- **Acceptance criteria:** Tracked Time / Focus / Unplanned cards; Current Plan vs Actual default, Original toggle reclassifies Focus/Unplanned without changing Tracked Time.
- **Related rules:** BR-024–BR-026 · **Source:** S7 AD-AC-10–24, 43–44

#### FR-036 — Focus Goals panel
- **Priority:** Must · **Phase:** EPIC-07
- **Acceptance criteria:** All Goals of the selected snapshot incl. Completed/Archived, with Project, status, optional Progress, link to Goal Details. Planned and Actual of a Goal are shown in the attention comparison (FR-035) and are not repeated in this panel (D74). Each Goal also shows the time recorded on it in the selected week and in all weeks (D73).
- **Source:** S7 D9, AD-05, AD-AC-22, AD-AC-54

#### FR-037 — Rule-based insights
- **Priority:** Must · **Phase:** EPIC-07
- **Acceptance criteria:**
  - Given a Goal with Planned 50% and Actual 40.0%, then a deviation insight "−10.0 pp" appears; at 9.99 pp it does not.
  - Given more than four applicable insights, then only four are shown in the order Missing Activity → Underallocated → Unplanned → deviations.
  - Given two deviation insights, then the one with the larger absolute deviation comes first, and of two equal ones the Goal with the smaller ID (D55).
- **Related rules:** BR-027 · **Source:** S7 AD-AC-35–42, 45–46; Q56/D55

#### FR-038 — Empty and historical dashboard states
- **Priority:** Must · **Phase:** EPIC-07
- **Acceptance criteria:** Distinct states for No Weekly Plan, No Actual Data, Empty, Previous·Not Finalized, Previous·Finalized; Add Contribution only when an eligible Goal exists.
  - Given Add Contribution is chosen on the Dashboard, then `/contributions` opens with the Add Contribution dialog open; the Dashboard has no dialog of its own (D57).
  - Given a Workspace with a Project and no Goal, then the empty state names the Project (when there is one) or the number of Projects and offers Create First Goal; there is no Projects panel (A7) (D58).
- **Source:** S7 §5 table, AD-AC-25–34; S1 ONB-AC-26; Q58/D57, Q59/D58

#### FR-039 — Auto-refresh with transient "Updated" notice
- **Priority:** Should · **Phase:** EPIC-07
- **Acceptance criteria:** Given the user saved a Contribution, a plan or progress, when they return to the Dashboard in the same tab and what it shows for the selected week differs from what it showed before the save, then a transient "Updated" notice appears and dismisses itself after a few seconds; the first open, a reload and a save made in another tab never show it (D56, D75).
- **Source:** S7 D4, §5, AD-AC-47; Q57/D56, Q79/D75

### 8.9 Weekly Reflection (EPIC-08)

#### FR-040 — Reflection overview and pending weeks
- **Priority:** Must · **Phase:** EPIC-08
- **Acceptance criteria:** `/reflection` lists past weeks with Pending/Finalized; `?week=YYYY-MM-DD` opens a week; Dashboard "Review Week" preserves week context.
  - Given past weeks exist, then the overview lists all of them newest first, each with Pending Reflection or Finalized, and loads more as the other lists do (ADR-013) (D62).
  - Given no past week exists yet (every account in its first week), then an empty state gives the date the first week ends and says that its reflection appears then; it offers no action (D59).
  - Given a `week` value that is the current week, a future week, a week before the first week of use, a date that is not a Monday or not a date at all, then the overview is shown and the parameter is dropped from the URL; a non-Monday date is not rounded to its Monday (D60).
- **Related rules:** BR-028 · **Source:** S8 WR-01–02, WR-14, WR-AC-01–07; Q60/D59, Q61/D60, Q63/D62

#### FR-041 — Weekly review (attention + progress)
- **Priority:** Must · **Phase:** EPIC-08
- **Acceptance criteria:**
  - Given a pending week, then attention uses the same formulas as the Dashboard with an Original/Current toggle.
  - Given a Goal with last event 20% before the week and 35% inside it, then Start 20%, End 35%, Change +15 pp; with no event inside the week, Change 0 pp.
  - Given the toggle is switched, then the Progress Review Goal set does not change.
  - Given a past week with recorded time, then the week page shows Weekly Attention: the time recorded on each day of the week by Goal, as a stacked bar per day (By day) or as a grid of Goals and days (By goal), with a filter of the Goals shown; it changes no share, deviation or progress value, and it is not shown for a week with no recorded time (D76).
  - Given a past week with recorded time, then Weekly Attention names every Goal while they are at most 11, and ten and "Other goals" from 12 on, never a Goal of the Current Plan among "Other goals"; its third view, Goal progress, shows Start, End and Change of every Goal of the Current Plan and of every Goal with a Contribution or a Progress Event in the week, and the week page has no Goal Progress table (D77).
- **Related rules:** BR-024–BR-026, BR-030 · **Source:** S8 WR-03–04, WR-AC-08–18, 41–42

#### FR-042 — Reflection answers with autosave
- **Priority:** Must · **Phase:** EPIC-08
- **Acceptance criteria:** Saving…/Saved/Save Failed + Retry; stale revision rejected with reload option; no Discard Changes action.
- **Related rules:** BR-031 · **Source:** S8 WR-05–08, WR-15, WR-AC-19–26, 43

#### FR-043 — Finalize week
- **Priority:** Must · **Phase:** EPIC-08
- **Acceptance criteria:** Confirmation lists locked data; success shown only after server commit; on conflict, refreshed review + reconfirmation; on server error only "Retry Finalization"; allowed without plan/activity.
- **Related rules:** BR-029 · **Source:** S8 WR-09–12, WR-16, WR-AC-27–40, 44–45

### 8.10 Cross-cutting

#### FR-044 — Bilingual UI (en/uk)
- **Priority:** Must · **Phase:** all epics; release gate
- **Acceptance criteria:** Before first launch, navigation, forms, validation, errors, analytics, Weekly Focus and Reflection are complete in en and uk; en default; layouts don't clip in either language. The Ukrainian texts are reviewed by the product owner (D68).
- **Related rules:** BR-032 · **Source:** S9; S10 §12–13; label wording: A4; Q69/D68

#### FR-045 — Global navigation
- **Priority:** Must · **Phase:** cross-cutting
- **Description:** Authenticated app shell (reference mockups: `docs/design/mockups/general/alignment-dashboard*.png`): a top header with the logo, the EN / УКР language toggle and the profile menu; a collapsible left sidebar with the main destinations Dashboard, Projects, Goals, Contributions, Weekly Focus, Reflection, and a separate **Workspace** group with Settings and Account. Auth pages and Welcome use a centered layout without sidebar.
- **Acceptance criteria:**
  - Given a menu of the header (the profile menu, the languages menu at 320–359 px) is opened from the keyboard, then the focus moves to its first option; the Up and Down arrows move between the options, Home and End go to the first and the last one, Enter or Space chooses, Escape closes the menu and returns the focus to its button, and Tab closes it and moves on (D38).
  - Given a signed-in user, then the sidebar shows the six main destinations in this order, followed by the Workspace group (Settings, Account), and a Collapse control.
  - Given a signed-in user clicks the logo or product name in the header, then the Dashboard opens (D28).
  - Given the user clicks the avatar/name in the header, then a dropdown opens with the user's name and "Personal Workspace" and a **Log out** action (FR-004) — the only logout entry point; it also offers shortcuts Account Settings, Security, Email (→ Account) and Preferences (→ Settings) per A9.
  - Given the viewport is narrower than 360 px (320–359 px), then the header offers the languages as a dropdown menu; from 360 px it shows the EN / УКР toggle (D34).
  - Given a Visitor or the Welcome/onboarding screens, then no sidebar is shown.
- **Source:** S1 §8; S10 §13; S11 §5.1; C11, C12; A3, A9; Q19/D17; Q35/D34; Q39/D38

#### FR-049 — Notifications of action results
- **Priority:** Must · **Phase:** cross-cutting (from EPIC-02)
- **Acceptance criteria:**
  - Given an action fails (a form-level, server or unexpected error), then a toast notification states the error; field errors stay under their fields.
  - Given an error notification is shown, then it disappears by itself after 10 seconds; the countdown pauses while the pointer or the keyboard focus is on it, and Close dismisses it earlier.
  - Given an action succeeds, then no notification is shown: the result itself is the confirmation (the page opened after a save, the closed dialog with refreshed data, the changed status).
  - The inline status of a page is not a notification and is not changed by this rule: banners, Saving… / Saved / Save Failed (FR-042), the "Updated" notice (FR-039).
- **Related rules:** NFR-005 · **Source:** Q32/D31

#### FR-050 — Unsaved changes in create and edit forms
- **Priority:** Must · **Phase:** cross-cutting (from EPIC-02)
- **Acceptance criteria:**
  - Given a create or edit form whose values differ from the ones it opened with, when the user starts to leave the page inside the application (a link, the navigation, the browser Back button, the language toggle, Log out), then an Unsaved Changes dialog offers **Stay on Page** and **Discard Changes**; Stay keeps the edits, Discard leaves and drops them. The dialog has no Save action.
  - Given the same form, when the user closes or reloads the tab or leaves the application, then the browser's own confirmation is shown.
  - Given the user presses **Cancel** on the form, then the form is left without a question.
  - Given the values equal the ones the form opened with, or the form has just been saved, then no question is asked.
  - Given a create or edit form in a dialog (Add / Edit Contribution, Update Progress) whose values differ from the ones it opened with, when the user closes the dialog by Esc, a click outside it or its close control, or starts to leave the page, then the same Unsaved Changes dialog is shown; the **Cancel** button of the form closes the dialog without a question (D35).
- **Not covered:** Weekly Focus has the same dialog by FR-030; Reflection answers are autosaved (FR-042).
- **Source:** Q33/D32; Q36/D35

#### FR-051 — Enter in create and edit forms
- **Priority:** Must · **Phase:** cross-cutting (from EPIC-03; the Project forms of EPIC-02 are brought in line)
- **Acceptance criteria:**
  - Given a create or edit form, on a page or in a dialog, when the user presses Enter in a single-line field or in a group of options, then the focus moves to the next field of the form and the form is not submitted.
  - Given the last single-line field or group of options of the form with no field after it, when the user presses Enter, then the focus moves to the submit button and the form is not submitted; Enter on the button submits it (D37).
  - Given a multi-line text field, then Enter adds a new line.
  - Given any field of the form, when the user presses Ctrl+Enter (Cmd+Enter on macOS) or activates the submit button, then the form is submitted.
  - Sign in, registration and the password forms are not changed: Enter submits them.
- **Related rules:** NFR-005 · **Source:** Q37/D36; Q38/D37

## 9. Non-functional requirements (business-facing)

### NFR-001 — Credential isolation
- **Requirement:** The browser only ever holds an opaque HttpOnly Secure session cookie (plus a short-lived HttpOnly cookie during the Google flow); access/refresh tokens, Google codes and ID tokens never reach client code, storage or responses.
- **Source:** S1 SES-05; S11 §3.3

### NFR-002 — Workspace isolation
- **Requirement:** Every read and write is authorized server-side against the user's Workspace; guessing IDs grants nothing; UI visibility is not authorization.
- **Source:** S2 PRJ-AC-036; S3 GOAL-AC-39; S11 §7

### NFR-003 — Integrity under concurrency
- **Requirement:** Name uniqueness, progress updates, plan versions, reflection drafts and finalization are safe under concurrent requests; stale writes are rejected, never silently overwritten; finalized history cannot be modified by a race.
- **Requirement (cont., D30):** Repeating an action after an unclear failure never applies it twice: a repeated save creates no duplicate Contribution, and repeating Archive, Restore, Complete, Reopen or Finalize on an item already in that state succeeds without any further effect. The application never repeats a change on its own; the user sees the current state and decides.
- **Source:** S2 PRJ-AC-038; S4 CON-AC-41; S5 PRG-AC-36; S6 §4.3; S8 §7.2; Q31/D30

### NFR-004 — Privacy in diagnostics
- **Requirement:** Passwords, tokens (including Google codes and ID tokens), session IDs and reflection text never appear in logs or analytics.
- **Requirement (cont., D66):** The logs of the BFF use the same structured format and the same never-logged list as those of the api (ADR-007).
- **Source:** S10 §16; S11 §7; Q67/D66

### NFR-005 — Accessibility
- **Requirement:** WCAG 2.2 AA target; keyboard operation, visible focus, status not conveyed by color alone, accessible charts/tables.
- **Keyboard operation (D38, D39):**
  - Forms: the Tab order follows the visual order; Enter follows FR-051. Exception (D-06-41): in a Weekly Focus plan form row stacked below 400 px the Tab order stays handle, Planned Attention, Remove, as at every other width.
  - Menus: arrow-key navigation as in FR-045.
  - Dialogs: while a dialog is open the focus stays inside it and the page behind it cannot be reached; when it closes, the focus returns to the control that opened it, or to the page title when that control no longer exists.
  - Tables: a data table is a semantic table with a name, column headers and a row header (the name of the row's item); its links and actions are reached with Tab. Cells are not navigated with arrow keys.
  - Browsers: keyboard operation is verified in the current versions of Chrome, Safari and Firefox.
  - How it is verified (D65, ADR-021): stories started after the foundation story of ADR-021 verify it with browser checks in Playwright (Chromium, Firefox, WebKit), run locally and not in CI; the WebKit pass replaces the manual check of each story, and the manual pass in real Safari (`docs/runbooks/keyboard-verification.md`) is made once per epic, before the epic is accepted. Pages delivered before that story are not backfilled.
- **Source:** S10 §13; Q39/D38; Q40/D39; Q66/D65

### NFR-006 — Devices
- **Requirement:** Responsive web. Login, Add Contribution, Dashboard and Reflection fully usable at 320 px width; no screen has horizontal page scroll at 320 px.
- **Source:** S10 §13; Q9/D9; Q34/D33

### NFR-007 — Visual direction
- **Requirement:** Light theme only; white/gray surfaces with orange accent; compact Grafana-inspired hierarchy; orange is not an error color.
- **Source:** S10 §13; S3 §6.1

### NFR-008 — Abuse protection
- **Requirement:** Server-side rate limiting and progressive slowdown on login, verification resend and reset; no permanent lockout.
- **Requirement (cont., D63):** The start of a Google sign-in is limited as well (10 free starts per client, then a wait from 30 s up to 900 s); a refused start shows the same rate-limit message as the other limits (FR-047).
- **Source:** S1 LOGIN-04, §7.5; Q64/D63

### NFR-009 — Scale
- **Requirement:** Designed for ~20–100 users in the initial release.
- **Source:** S11 §1

### NFR-010 — Performance and availability targets
- **Requirement:** p95 API latency < 300 ms at 100 users; Dashboard first meaningful render < 2 s; Add Contribution completable in < 10 s by a returning user; availability best-effort; daily DB backup kept 30 days.
- **Requirement (cont., D67):** The latency and render targets are measured on a fixed data profile: 100 accounts, each with 10 Projects, 50 Goals and 52 weeks of history with 20 Contributions a week. "First meaningful render" of the Dashboard is measured as Largest Contentful Paint.
- **Requirement (cont., D68):** The external health check alerts the owner by email. Where the backups are stored off the host is open (Q72).
- **Source:** Q17/D16; Q68/D67; Q69/D68

### NFR-011 — Data retention, export and deletion
- **Requirement:** User data is kept until the user deletes the account (FR-046); deletion is permanent in the live database; backups containing deleted data expire per the backup retention policy (A8). Export is post-MVP.
- **Requirement (cont., D26):** Authentication records that can no longer be used — expired or revoked sessions, consumed, invalidated or expired verification and reset tokens, delivered outbox messages — are deleted 30 days after they stop being usable.
- **Source:** Q6/D6; Q27/D26

## 10. Constraints

- **Stack (S11 §2):** pnpm + Turborepo monorepo, TypeScript strict; Next.js App Router + React + Tailwind + shadcn/ui + TanStack Query (+ Zustand only for UI state) + React Hook Form + Zod; NestJS modular monolith, REST `/api/v1`, OpenAPI, Prisma, PostgreSQL, `class-validator`.
- **Architecture (S11 §3; S1 §6):** Next.js is a thin BFF; NestJS is the sole authority for auth, authorization and business rules; separate PostgreSQL schemas `app` / `bff` with separate credentials; OpenAPI-generated client is server-only; transactional outbox for email; DDD-lite modules without cycles or `forwardRef()`.
- **Infrastructure (Q8/D8, supersedes S11 §2 for MVP):** local Docker Compose (PostgreSQL + Mailpit); production on a single VPS with Docker Compose + Caddy; email via SMTP provider behind an email port; GitHub Actions CI. AWS (EC2/ECR/S3/SES/CloudWatch/SSM), Terraform and OIDC deferred to a future ADR.
- **Operations of the first release (Q69/D68):** no staging environment — the deploy, restore and rollback rehearsals run on the production host before launch; production images are built on the host from the release tag, with no image registry and no image build in CI. Open: the hosting provider, the SMTP provider and the off-host backup storage (§14, Q70–Q72).
- **No admin surface (Q7/D7):** no `app/admin/` routes or `administration` module in MVP.
- **Documentation language:** English; agent conversation language: Ukrainian (S11; skill convention).
- **Localization:** en default + uk mandatory at first launch (S9).
- **Harness:** delivery follows the artifact-driven workflow defined in `docs/workflow/` (`stages.md`; root `AGENTS.md` §8).

## 11. Conflicts between sources

### C1 — Goal completion below 100%
- **Sources:** S12 §6.2 allows completion below 100%; S10 §6.2, S3 §2.2, S5 §2.1 require 100% + confirmation.
- **Resolution:** S3/S5 win (precedence). Answered-from-source (Q18).
- **Business impact:** BR-010.

### C2 — New Contributions to a Completed Goal
- **Sources:** S12 §6.3 allows late contributions to a Completed Goal; S10 §6.3, S4 §3 require Reopen first.
- **Resolution:** S4 wins. Answered-from-source (Q18).
- **Business impact:** BR-014.

### C3 — Weekly allocation must total exactly 100%
- **Sources:** S12 §9, §15 "exactly 100%"; S6 D8, D28 and S10 §9 "≤100%, <100% = Needs Review"; S10 §3 still says "allocate 100% of planned attention" (stale line).
- **Resolution:** S6 wins; S10 §3 corrected in PRD v1.2.
- **Business impact:** BR-019, SC-1.

### C4 — Priority weights and rounding for Expected Attention
- **Sources:** S12 §9.1: P1=3, P2=2, P3=1, largest-remainder rounding, plan-order tie-break; S10 §9.1, S6 §3, S11 §5.1: mapping and rounding "not yet approved".
- **Resolution:** Q3/D3 — adopt S12's mapping and rounding.
- **Business impact:** BR-023, FR-031.

### C5 — Backdated Progress Events (Effective Date)
- **Sources:** S10 §8 and §15, S11 §5.1, S12 §8: events have Recorded At + Effective Date, past effective dates allowed in unfinalized weeks, "a contribution may optionally initiate" a Progress Event; S5 §1, §2.2, PRG-AC-14–15 and S8 D13–D14: no backdating, server timestamp only; S4/S5: Contributions never create Progress Events.
- **Resolution:** Q1/D1 — S5 wins: no backdating, no Effective Date, Contributions never create events.
- **Business impact:** BR-017, BR-030, FR-026; what users can record.

### C6 — Meaning of "Needs Review"
- **Sources:** S10 §9.2: a carried-forward draft whose sum ≠ 100%; S6 D28, S7: a confirmed plan totalling <100%.
- **Resolution:** S6 wins; ineligible carried Goals use a separate blocking warning (S6 D18). Extended on 2026-12-17 (Q45/D44): a confirmed plan of the current or a future week is also marked while it contains an inactive Goal.
- **Business impact:** glossary; BR-019, BR-021.

### C7 — Automatic carry-forward of a plan
- **Sources:** S10 §9.2 "If no new plan is created, eligible goals and their percentages are carried from the prior week unchanged"; S6 D4, D20, D23, WF-AC-23: UI-only draft, never auto-confirmed; a week without confirmation has No Confirmed Plan.
- **Resolution:** S6 wins.
- **Business impact:** BR-021; analytics never use unconfirmed plans (S7 AD-AC-50).

### C8 — Replacement offer when 5 Goals already selected
- **Sources:** S10 §9 "if five goals already exist, the UI offers replacement"; S6 only blocks the 6th.
- **Resolution:** keep as a UX hint (Could), no business rule change — A5. Superseded on 2026-12-20 (Q47/D46): a plan has no limit of 5 Goals, so there is no replacement to offer.
- **Business impact:** none.

### C9 — "Outside Focus" vs "Unplanned Attention"
- **Sources:** S10 §9–10, S11 §5.1 use "Outside Focus"; S6, S7, S8 use "Unplanned Attention".
- **Resolution:** canonical term **Unplanned Attention**.
- **Business impact:** terminology only.

### C10 — Editing/deleting Contributions of archived Goals/Projects
- **Sources:** S10 CT-05 restricts only finalized weeks; S4 §3, CON-AC-26 also block edit/delete while Goal or Project is archived.
- **Resolution:** S4 wins.
- **Business impact:** BR-009, FR-024–025.

### C11 — Welcome screen layout and CTA
- **Sources:** S13 Welcome mockup shows the authenticated sidebar and "Go to Dashboard"; S1 UI-05, UI-AC-06/07 require no sidebar and "Skip for Now".
- **Resolution:** S1 wins (text over image).
- **Business impact:** FR-007, FR-045.

### C12 — Navigation labels and order
- **Sources:** S11 §5.1 and S1 §8: Dashboard, Weekly Focus, Projects, Goals, Contributions, Reflections, Settings; S7 §5: Dashboard, Projects, Goals, Contributions, Weekly Focus, Reflection; S13/S14 mockups mix "Reflection"/"Reflections", "Home", and add a separate "Account" item; route is `/reflection` (S8).
- **Resolution:** D17 (user-approved reference mockups), A3 label rule, A9.
- **Business impact:** FR-045.

### C13 — Removing a Goal from Weekly Focus "in Reflection"
- **Sources:** S3 §2.4 and GOAL-AC-32 ("until manual plan change or Reflection"), S14 archived-Goal mockup ("remove it … in Reflection"); S8 §1/§11 and S6 D21: Reflection never changes plans; past plans are read-only.
- **Resolution:** S8/S6 win; drop "or Reflection" wording.
- **Business impact:** none beyond wording; prevents a false requirement.

### C14 — "Finalized current week" in EPIC-05
- **Sources:** S5 §2.3 rule 4 and QA "Current finalized week prevents creation of a new Event"; S8 D01: the current week can never be finalized.
- **Resolution:** S8 wins; rule 4 is unreachable and should be reworded as a defensive server check.
- **Business impact:** none.

### C15 — EPIC-01 stale localization wording
- **Sources:** S1 UI-AC-05 "messages are provided in English for the initial release … support later Ukrainian"; S9 requires both languages at first MVP release.
- **Resolution:** S9 wins.
- **Business impact:** FR-044.

### C16 — PRD v1.1 header and approval status
- **Sources:** S10 header "Version 1.0 · 8 November 2026 · Approved"; S9 "does not assert … the PRD draft has been formally approved".
- **Resolution:** treat S10 as draft v1.1; header corrected in PRD v1.2.
- **Business impact:** documentation only.

### C17 — AGENTS.md references
- **Sources:** S11 §5.1 titled "(PRD v1.0)" but contains v1.1 rules; §10 cites "approved PRD v1.0" and ADR-011/015/016, which are not in the inputs.
- **Resolution:** titles corrected; the ADRs exist (ADR-001…021 in `docs/adr/`).
- **Business impact:** none (agent guidance accuracy).

### C18 — Description length in onboarding mockup
- **Sources:** S14 onboarding mockup counter "0/300"; S2 PRJ-BR-010 ≤1,000.
- **Resolution:** S2 wins (S1 ONB-04 defers to EPIC-02).
- **Business impact:** none.

### C19 — Dashboard week arrows vs two-period scope
- **Sources:** S13/S14 dashboard mockups show ‹ › arrows around the date range; S7 D2, §13: only Current and Previous Week in MVP.
- **Resolution:** S7 wins; arrows (if kept) only toggle between the two periods — A6.
- **Business impact:** FR-034.

### C20 — Unspecified UI elements in mockups
- **Sources:** S14/S13 show a notification bell, help icon, avatar upload (Account Settings), "Your Projects" and "Next Steps" dashboard panels, Goal "Activity" feed, Reflection "History" tab; no text source specifies them.
- **Resolution:** not requirements unless approved — A7; avatar upload folded into Q5.
- **Business impact:** scope control.

## 12. Assumptions

- `A1 (S11 §2):` The user's own stack equals the S11 stack (Next.js + NestJS + Prisma + PostgreSQL); the harness skills will be adapted from Spring Boot to it.
- `A2 (S8 D03):` "User's first week of app use" = the calendar week (in the registration timezone) containing account creation.
- `A3 (C12, superseded by D17):` ~~Canonical sidebar: Dashboard, Weekly Focus, Projects, Goals, Contributions, Reflection, Settings; no separate "Account" nav item.~~ Kept: label `Reflection` (`/reflection`), not "Reflections" or "Home".
- `A9 (D17):` Content split between the two Workspace pages: **Account** = Full Name, email status/resend, Change Password, account deletion (FR-008 name part, FR-010, FR-011, FR-046); **Settings** = timezone and interface language (FR-008 timezone part, FR-009). Profile menu: Account Settings / Security / Email → sections of Account; Preferences → Settings.
- `A4 (S13):` The language toggle shows "EN" / "УКР" (not "UK", which reads as United Kingdom); the locale code stays `uk`.
- `A5 (C8, superseded by D46):` ~~"Offer replacement when 5 Goals selected" is a Could-level UX hint.~~
- `A6 (C19):` Dashboard period navigation is limited to Current/Previous Week.
- `A8 (Q6, D16):` Database backups are retained for 30 days, after which deleted accounts' data no longer exists anywhere.
- `A7 (C20):` Notifications, help center, Activity feed, Dashboard "Your Projects/Next Steps" panels and Reflection "History" tab are out of MVP scope unless approved later.
- `A10 (Q21):` Full Name for a Google-registered account = Google `name`, else given + family name, else the email local part, else the whole email; trimmed and cut to 100 characters so BR-006 holds.

## 13. Risks and dependencies

| Risk / dependency | Impact | Mitigation / owner |
|---|---|---|
| EPIC-09 Settings & Localization spec is missing but referenced by EPIC-01 and needed for timezone/language | Week boundaries and language switching undefined | Resolved: FR-008–011, FR-046 (D2, D5, D6) |
| PRD v1.1 not formally approved; AGENTS.md carries stale PRD rules | Agents may implement backdating or exact-100% rules | Resolved: corrected PRD v1.2 in `docs/product/` and the root `AGENTS.md` (D4) |
| Referenced ADR-011/015/016 and `docs/architecture/` do not exist | Agents cannot verify architectural decisions | Resolved: ADR-001…021 in `docs/adr/`, `docs/architecture/module-map.md` |
| Terms of Service / Privacy Policy documents required by registration consent don't exist | Registration can't link to real content | Release condition (D68): the owner writes the real texts in en and uk, EPIC-11 REL-25 publishes them; placeholder pages until then |
| SMTP provider needed in production for verification/reset | Auth emails not delivered | Open (Q71) — owner: user; the provider and the sender domain are chosen before EPIC-10 starts (HARD-09 item 6 needs them); Mailpit locally (Q8/D8) |
| Account hard delete vs. outbox/backups | Deleted data may linger in backups or queued emails | A8; FR-046 deletes the account's pending outbox messages (EPIC-09 SET-20) |
| Hosting provider, VPS size, domain and DNS are not chosen | Production cannot be built or rehearsed | Open (Q70) — owner: user; before EPIC-11 starts |
| Off-host backup storage, and who can read it, is not chosen | Backups (NFR-010) are lost with the host | Open (Q72) — owner: user; before EPIC-11 starts |
| Harness skills in `start/docs/.claude/skills` are Spring Boot/IntelliJ-specific | Downstream automation won't fit the stack | Resolved: the harness skills in `.claude/skills/` are written for this stack |
| Google OAuth client (Google Cloud project, consent screen, redirect URIs per environment) must exist | Continue with Google unavailable | Owner: user; Continue with Google was delivered with EPIC-01; the production client and the redirect URIs per environment before EPIC-10 (HARD-08) |
| Google outage or changed OIDC behavior | Users who only have Google cannot sign in | Forgot Password sets a password (D20); email sign-in stays available |

## 14. Open and deferred questions

Questions Q1–Q69 are answered (Q10 unused; Q23a–Q31 are the 2026-11-25 revision, Q32–Q37 the 2026-11-28 ones, Q38–Q40 the 2026-11-29 ones, Q41–Q43 the 2026-12-15 ones, Q44–Q46 the 2026-12-17 ones, Q47 the 2026-12-20 one, Q48–Q69 the documentation review of 2026-12-21).

Open by the owner's choice (2026-12-21); none of them blocks a requirement of this document:

| Question | Open item | Owner | Deadline |
|---|---|---|---|
| Q70 | Hosting provider, VPS size, domain and DNS | user | before EPIC-11 starts |
| Q71 | SMTP provider and sender domain | user | before EPIC-10 starts (HARD-09 item 6 needs it) |
| Q72 | Off-host backup storage and who can read it | user | before EPIC-11 starts |

Terms of Service / Privacy Policy: the real texts in en and uk are a release condition (D68) — the owner writes them and EPIC-11 REL-25 publishes them; placeholder pages serve until then. See Appendix A and §13.

## Appendix A. Interview log

### Q1 [rules] — Can progress be recorded for a past date?
- **Status:** answered
- **Round:** 1
- **Question:** S10 §8 / S11 §5.1 allow Progress Events with a past Effective Date (and a Contribution may initiate one); S5 forbids backdating — events use only the server save time. Which rule holds?
- **Why it matters:** changes the Progress Event model, weekly start/end progress (S8 D13–D14) and the Update Progress UI.
- **Recommended:** S5 — no backdating; server timestamp only; Contributions never create events. Reason: simpler, consistent with approved EPIC-05/08, avoids rewriting historical baselines.
- **Answer:** No backdating (recommended option accepted).
- **Decision:** D1 — Progress Events carry only the server save timestamp; no Effective Date; Contributions never create Progress Events. Affects BR-017, BR-030, FR-026; resolves C5; PRD/AGENTS.md copies to be corrected.

### Q2 [domain] — Where does a user's timezone come from?
- **Status:** answered
- **Round:** 1
- **Question:** Week boundaries depend on the profile timezone (S10 §12), but registration (S1 REG-01) captures none; only the Account Settings mockup (S14) shows a required Timezone field.
- **Why it matters:** determines the first week, "today" for Contributions, and the Reflection list start.
- **Recommended:** auto-detect from the browser at registration (fallback UTC), editable in Settings, change applies from next week. Reason: zero friction, correct by default.
- **Answer:** Auto-detect (recommended option accepted).
- **Decision:** D2 — Timezone is auto-detected from the browser at registration (fallback UTC), stored on the profile, editable in Settings; a change applies from the next calendar week. Affects BR-018, FR-001, FR-008.

### Q3 [rules] — Numeric priority weights and rounding for Expected Attention
- **Status:** answered
- **Round:** 1
- **Question:** S12 defined P1=3, P2=2, P3=1 with largest-remainder rounding to an exact 100% and plan-order tie-break; S10/S6 left it "to approve".
- **Why it matters:** blocks FR-031 tests; recommendations visible on every plan.
- **Recommended:** adopt S12's mapping and rounding (tie-break: order of Goals in the plan). Reason: already drafted, simple, deterministic.
- **Answer:** P1=3 / P2=2 / P3=1 (recommended option accepted).
- **Decision:** D3 — PriorityWeight: P1=3, P2=2, P3=1; Weight = 0.4·Project + 0.6·Goal; normalized over selected Focus Goals; integer % via largest-remainder summing to exactly 100; ties broken by Goal order in the plan. Affects BR-023, FR-031; resolves C4.

### Q4 [scope] — Shape of the updated documents in `docs/output/`
- **Status:** answered
- **Round:** 1
- **Question:** Besides this BRD, which corrected documents should be produced?
- **Why it matters:** downstream harness skills read `docs/product/*` and `docs/stories/*` (customer-portal layout).
- **Recommended:** BRD + corrected Markdown copies (PRD v1.2, EPIC-01…08, AGENTS.md, each with a change log) + harness-ready `product/` set (vision, epic-map, glossary, business-rules, personas, NFR). Reason: keeps originals traceable and gives the harness its expected inputs.
- **Answer:** Corrected Markdown copies only (no `docs/product/*` set, no separate EPIC-09 file, no .docx).
- **Decision:** D4 — Output = this BRD + corrected `.md` copies of PRD (as v1.2), EPIC-01…08 and AGENTS.md, each with a change log citing D#/C#. Settings requirements live in this BRD (FR-008–011) and in the EPIC-01 copy's cross-reference. Inputs untouched.

### Q5 [scope] — EPIC-09 Settings & Localization scope
- **Status:** answered
- **Round:** 2
- **Question:** Which of: profile name, timezone, language preference (per account vs per device), change password (+ session effect), email status/resend, avatar upload — are MVP? (S1 §1, §9 reference a missing EPIC-09; S14 Account Settings mockup.)
- **Recommended:** all except avatar upload; language stored per account; change password keeps current session and revokes others.
- **Answer:** Recommended option accepted.
- **Decision:** D5 — Settings MVP = Full Name, Timezone, Language (persisted on the account), Change Password (current session stays, all other sessions revoked), Email status + resend. Avatar upload is out of scope (initials avatar only). Affects FR-008–FR-011, §3.



### Q6 [nfr] — Account deletion and data export
- **Status:** answered
- **Round:** 2
- **Question:** Reflection text is personal; no source defines deletion/export/retention (S10 §16 defers it).
- **Recommended:** MVP: user can delete account (hard delete of all workspace data after confirmation); export as JSON/CSV = Could.
- **Answer:** Recommended option accepted.
- **Decision:** D6 — Self-service account deletion is Must (password re-entry + explicit confirmation; hard delete of User, Workspace and all its data; all sessions revoked). Data export is Could (post-MVP). Adds FR-046; fills NFR-011.



### Q7 [actors] — Is there an admin/operator in MVP?
- **Status:** answered
- **Round:** 2
- **Question:** S11 lists `app/admin/` and `administration` module, but no capabilities.
- **Recommended:** no admin UI in MVP; operations via runbooks.
- **Answer:** Recommended option accepted.
- **Decision:** D7 — No admin role, admin UI or `administration` module in MVP; operational tasks via runbooks. AGENTS.md copy drops `app/admin/` and `administration/` from the target structure. Affects §4.



### Q8 [constraints] — Infrastructure for a pet project
- **Status:** answered
- **Round:** 2
- **Question:** Keep S11's AWS EC2/ECR/SES/Terraform baseline or simplify (single VPS + Docker Compose + Caddy, SMTP provider, local Mailpit for dev)?
- **Recommended:** simplify for MVP; keep AWS as a later ADR.
- **Answer:** Recommended option accepted.
- **Decision:** D8 — Local: Docker Compose (PostgreSQL + Mailpit). Production: single VPS with Docker Compose + Caddy; email through a generic SMTP provider behind an email port (SES optional later). AWS/Terraform/OIDC deferred to a future ADR. Affects §10, §13, AGENTS.md copy.



### Q9 [nfr] — Mobile in MVP
- **Status:** answered
- **Round:** 3
- **Question:** S10 §13 requires desktop and mobile usability; all approved mockups are desktop-only.
- **Recommended:** responsive web; mobile gate covers Login, Add Contribution, Dashboard, Reflection at 360 px.
- **Answer:** Recommended option accepted.
- **Decision:** D9 — Responsive web only (no native app). Release gate: Login, Add Contribution, Dashboard and Reflection fully usable at 360 px width; all other screens must have no horizontal page scroll. No separate mobile mockups required. Affects NFR-006.

### Q10 — unused (ID reserved, never asked)

### Q11 [rules] — Do archived Projects/Goals keep their names reserved?
- **Status:** answered
- **Round:** 3
- **Question:** S2 §13.1 leaves open whether archived names block reuse.
- **Recommended:** yes.
- **Answer:** Accepted.
- **Decision:** D10 — Uniqueness of Project names (per Workspace) and Goal names (per Project) includes archived items. Affects BR-007, BR-008.

### Q12 [workflow] — Onboarding resume
- **Status:** answered
- **Round:** 3
- **Question:** S1 §9.6: resume/completion state after leaving onboarding is not approved.
- **Recommended:** Welcome only right after registration; no resume.
- **Answer:** Accepted.
- **Decision:** D11 — Onboarding is shown only immediately after registration; leaving it ends it; no resume prompt later. Missing entities are created from normal sections/empty states. Affects FR-007.

### Q13 [rules] — Confirm Full Name 2–100
- **Status:** answered
- **Round:** 3
- **Question:** S1 REG-01 marks 2–100 as "previously proposed; confirm".
- **Recommended:** yes.
- **Answer:** Accepted.
- **Decision:** D12 — Full Name required, trimmed, 2–100 characters. Affects BR-006.

### Q14 [rules] — Overdue for Completed/Archived Goals
- **Status:** answered
- **Round:** 3
- **Question:** S3 §9.2 leaves Overdue presentation for Completed/Archived Goals open.
- **Recommended:** hide for Completed and Archived.
- **Answer:** Accepted.
- **Decision:** D13 — "Overdue" is shown only for Active, non-archived Goals whose Deadline is before today (profile timezone). Affects FR-021. "Profile timezone" is superseded by D47 (2026-12-21): today is the date in the timezone of the current week.

### Q15 [workflow] — Default list filters
- **Status:** answered
- **Round:** 3
- **Question:** S2 §13.6 and S3 §9.1 leave the default archive filter open.
- **Recommended:** Active by default.
- **Answer:** Accepted.
- **Decision:** D14 — `/projects` and `/goals` default to the Active (non-archived) view when no filter parameter is present. Affects FR-013, FR-017.

### Q16 [workflow] — Contributions default date range and pagination
- **Status:** answered
- **Round:** 3
- **Question:** S4 §13.1; mockup shows "Last 7 days".
- **Recommended:** current week; 25 rows per page.
- **Answer:** Accepted.
- **Decision:** D15 — `/contributions` without date parameters shows the current week (Mon–Sun, profile timezone); 25 rows per page. Affects FR-023. "Profile timezone" is superseded by D47 (2026-12-21): the current week is the latest week that has started, in its own timezone (BR-018).

### Q17 [nfr] — Quantitative targets
- **Status:** answered
- **Round:** 3
- **Question:** S10 §16 defers quantitative targets.
- **Recommended:** modest targets for ≤100 users.
- **Answer:** Accepted.
- **Decision:** D16 — p95 API latency < 300 ms at 100 users; Dashboard first meaningful render < 2 s; Add Contribution completable in < 10 s by a returning user; availability best-effort (no SLA); daily database backup retained 30 days. Affects NFR-010, A8, SC.

### Q18 [rules] — Settled by newer sources (veto only)
- **Status:** answered-from-source
- **Question:** Completion requires 100% (C1); Completed Goal must be reopened before new Contributions (C2); allocation ≤100% with Needs Review (C3); carry-forward never auto-confirms (C7); Welcome without sidebar (C11).
- **Answer:** recorded per precedence; user may veto.

### Q19 [ui] — App shell: the reference mockups vs. A3 (post-approval)
- **Status:** answered
- **Round:** 4 (post-approval revision)
- **Question:** The user named `alignment-dashboard.png` and `alignment-dashboard-profile-menu.png` as the only correct app-shell layout; other mockups' headers and sidebars are wrong. The reference differs from A3 in sidebar order, a separate Workspace group (Settings + Account), and the toggle label "EN | UK".
- **Recommended:** follow the mockup for order and the Workspace group; keep "EN / УКР" (A4).
- **Answer:** Accepted all three recommendations.
- **Decision:** D17 — Sidebar: Dashboard, Projects, Goals, Contributions, Weekly Focus, Reflection; then a Workspace group with Settings and Account; collapsible. Header: logo, EN / УКР toggle, profile menu. Header and sidebar in all other mockups are not authoritative. Affects FR-045, A3, A9, C12.

### Q20 [scope] — Sign in with Google and account linking (post-approval)
- **Status:** answered
- **Round:** 5 (post-approval revision, 2026-11-10)
- **Question:** The user added registration/login with Google. What happens when the Google email already belongs to an email/password account?
- **Recommended:** link automatically when Google reports `email_verified = true`.
- **Answer:** Recommended option accepted.
- **Decision:** D18 — Google sign-in is in MVP (only provider). Auto-link by verified email; identity keyed by Google `sub` afterwards; an Unverified target account loses its password and sessions on link (pre-account takeover protection, added during documentation — user may veto). Affects §3, BR-001, BR-005, BR-033, FR-047.

### Q21 [rules] — Terms/Privacy consent on the Google path
- **Status:** answered
- **Round:** 5
- **Question:** REG-01 requires explicit consent; how is it given with Continue with Google?
- **Recommended:** by the text under the button ("By continuing with Google, you agree to …").
- **Answer:** Recommended option accepted.
- **Decision:** D19 — Consent by button text; consent time stored as for email registration. Affects FR-001, FR-047, A10.

### Q22 [rules] — Password for Google-only accounts
- **Status:** answered
- **Round:** 5
- **Question:** Can a Google-only account get a password?
- **Recommended:** yes, through Forgot Password; Change Password hidden until a password exists.
- **Answer:** Recommended option accepted.
- **Decision:** D20 — Forgot Password sends a reset link to Google-only accounts (neutral response unchanged); completing it sets the first password. Affects FR-002, FR-006, FR-010.

### Q23 [rules] — Account deletion proof for Google-only accounts
- **Status:** answered
- **Round:** 5
- **Question:** FR-046 requires password re-entry; Google-only accounts have none.
- **Recommended:** fresh Google re-authentication plus the explicit confirmation.
- **Answer:** Recommended option accepted.
- **Decision:** D21 — Google re-authentication not older than 5 minutes replaces password re-entry for Google-only accounts. Affects FR-046.

### Q23a [rules] — When a week's timezone is fixed
- **Status:** answered
- **Round:** 6 (post-delivery revision of EPIC-01, 2026-11-25)
- **Question:** BR-018 applies a timezone change from the next calendar week, and EPIC-06 lets a plan be confirmed for a future week. Which timezone does a future week get when the profile timezone changes before it starts?
- **Recommended:** the week's timezone is fixed when the week starts.
- **Answer:** Recommended option accepted.
- **Decision:** D22 — A week's timezone is fixed at its Monday 00:00; a future week follows the profile timezone until then, a confirmed plan stays keyed by its Monday date. Affects BR-018, FR-008, EPIC-04, EPIC-06.

### Q24 [rules] — Project archive periods in the historical Contribution check
- **Status:** answered
- **Round:** 6
- **Question:** Does a day on which the Goal was Active but its Project was archived count as eligible for a historical Contribution?
- **Recommended:** yes — check only the Goal's own state; the Project must be Active now.
- **Answer:** Recommended option accepted.
- **Decision:** D23 — The historical check reads only the Goal's state; no Project archive history. Affects BR-014, EPIC-04.

### Q25 [rules] — Editing a Contribution of a Completed Goal
- **Status:** answered
- **Round:** 6
- **Question:** Can an existing Contribution of a Completed, non-archived Goal be edited or deleted in an unfinalized week?
- **Recommended:** yes; only creating needs Reopen.
- **Answer:** Recommended option accepted.
- **Decision:** D24 — superseded by D-05-16 (owner, 2026-12-14): an existing Contribution of a Completed Goal can be neither edited nor deleted until Reopen; Archived Goal or Project and a finalized week block them. Affects BR-014, EPIC-04.

### Q26 [rules] — Security notification emails
- **Status:** answered
- **Round:** 6
- **Question:** Should the user get an email when the password is changed by a reset, when Google is linked, and when a sign-in replaces a session on another device?
- **Recommended:** password change and Google link; not session replacement.
- **Answer:** "Password and Google".
- **Decision:** D25 — Notification emails for a password change and a Google link; none for a replaced session. Adds FR-048 (EPIC-10; the Account-page case in EPIC-09).

### Q27 [nfr] — Retention of expired authentication records
- **Status:** answered
- **Round:** 6
- **Question:** How long are expired sessions, used tokens and delivered outbox messages kept?
- **Recommended:** 30 days, matching backup retention (A8).
- **Answer:** 30 days.
- **Decision:** D26 — 30 days. Affects NFR-011, EPIC-10.

### Q28 [scope] — Epic documents for Settings and for release readiness
- **Status:** answered
- **Round:** 6
- **Question:** EPIC-09 has no epic file (D4) and no epic owns release readiness; the delivery workflow activates an epic only from a file.
- **Answer:** Write an epic file for EPIC-09 and a release-readiness epic; follow-ups of the delivered EPIC-01 go to their own epic.
- **Decision:** D27 — EPIC-09 gets `docs/epics/EPIC-09_Settings_and_Localization.md`, written from §8.2 (supersedes the "no separate document" part of D4; the requirements do not change). EPIC-10 Authentication Hardening and EPIC-11 Release Readiness are added. Affects §3.1, §8.2.

### Q29 [ux] — Header logo
- **Status:** answered
- **Round:** 6
- **Question:** The delivered header logo and name link to the Dashboard; no document asks for it. Keep?
- **Answer:** Yes, record it.
- **Decision:** D28 — The header logo and product name link to the Dashboard for a signed-in user. Affects FR-045.

### Q30 [rules] — Comparing Project and Goal names
- **Status:** answered
- **Round:** 6
- **Question:** What does "unique ignoring case and surrounding whitespace" mean for repeated inner spaces, Unicode forms and the three apostrophe characters used in Ukrainian text?
- **Recommended:** store repeated spaces as one; compare ignoring case, Unicode composition and the apostrophe variant.
- **Answer:** Recommended options accepted.
- **Decision:** D29 — Inner whitespace is collapsed in the stored name; names equal up to case, Unicode composition (NFC) and apostrophe variant are duplicates. Mechanism: ADR-015. Affects BR-007, BR-008, EPIC-02, EPIC-03.

### Q31 [nfr] — Repeated actions after an unclear failure
- **Status:** answered
- **Round:** 6
- **Question:** A save can succeed while the user sees a timeout and presses the button again. What must a repeat do, and may the application repeat by itself?
- **Recommended:** a repeat never applies twice; a repeated state change is a success; no automatic repeat.
- **Answer:** Recommended options accepted.
- **Decision:** D30 — No duplicate Contribution on a repeated save; a repeated Archive / Restore / Complete / Reopen / Finalize succeeds without further effect; no automatic repeat of a change. Mechanism: ADR-016. Affects NFR-003, BR-029, EPIC-02…EPIC-08.

### Q32 [ux] — Notifications of action results
- **Status:** answered
- **Round:** 7
- **Question:** Toasts stayed until closed and a success toast followed Save and Restore. Which results get a notification, and for how long?
- **Recommended:** keep success toasts, 5 seconds; errors 10 seconds; pause on hover and focus.
- **Answer:** "Variant B, 10 s": notifications for errors only.
- **Decision:** D31 — A toast is shown only for an error and disappears after 10 seconds (pause on hover/focus, Close stays); a success shows no notification. Adds FR-049. Affects FR-015, FR-022, EPIC-02…EPIC-05, design README.

### Q33 [ux] — Leaving a create or edit form with unsaved changes
- **Status:** answered
- **Round:** 7
- **Question:** A changed form was lost silently on any navigation. What must happen, and does Cancel ask too?
- **Recommended:** the Stay on Page / Discard Changes dialog already used by Weekly Focus (FR-030).
- **Answer:** Two-button dialog; Cancel without a dialog.
- **Decision:** D32 — Leaving a changed create or edit form asks Stay on Page / Discard Changes; Cancel leaves without a question. Adds FR-050. Affects EPIC-02, EPIC-03.

### Q34 [nfr] — Smallest supported width
- **Status:** answered
- **Round:** 8
- **Question:** The mobile gate of D9 names 360 px. From which width must the design work?
- **Recommended:** keep the wording of NFR-006 and change only the width.
- **Answer:** The design is supported from 320 px; the wording stays, with 320 in place of 360.
- **Decision:** D33 — NFR-006 reads 320 px: Login, Add Contribution, Dashboard and Reflection fully usable, no screen with horizontal page scroll. Supersedes the width of D9. Affects every epic's mobile gate, EPIC-10, EPIC-11, the design README; the pages delivered by EPIC-01 and EPIC-02 are checked at 320 px by a story of EPIC-03.

### Q35 [ux] — Language control in a narrow header
- **Status:** answered
- **Round:** 8
- **Question:** At 320 px the logo, the EN / УКР toggle and the profile button do not fit the header comfortably. How are the languages offered?
- **Answer:** Up to 359 px a dropdown list of the languages; from 360 px the toggle as it is.
- **Decision:** D34 — 320–359 px: the languages are a dropdown menu; from 360 px: the EN / УКР toggle. Affects FR-045, the app shell mockup; delivered by a story of EPIC-03.

### Q36 [ux] — Unsaved changes in a dialog form
- **Status:** answered
- **Round:** 8
- **Question:** FR-050 covers forms on a page. Does closing a dialog form with changed values (Contribution, Progress) ask too?
- **Recommended:** the FR-050 rule: ask on Esc, an outside click, the close control and navigation; Cancel without a question.
- **Answer:** Recommended option accepted.
- **Decision:** D35 — A dialog form with changed values asks Stay on Page / Discard Changes when it is closed by Esc, an outside click or the close control, or when the user leaves the page; Cancel closes it without a question. Extends FR-050. Affects EPIC-04, EPIC-05.

### Q37 [ux] — Enter in create and edit forms
- **Status:** answered
- **Round:** 8
- **Question:** In the Project form Enter in Name or in Priority submits the form (the browser default), which the owner did not expect. What does Enter do, and in which forms?
- **Recommended:** Enter moves to the next field; submit by the button or Ctrl/Cmd+Enter; only create and edit forms.
- **Answer:** Recommended options accepted.
- **Decision:** D36 — In create and edit forms Enter in a single-line field or a group of options moves the focus to the next field; in a multi-line field it is a new line; the form is submitted by its button or Ctrl/Cmd+Enter. Sign in, registration and the password forms keep Enter as submit. Adds FR-051. Affects EPIC-02 (delivered Project forms), EPIC-03 and every later form.

### Q38 [ux] — Enter in the last single-line field
- **Status:** answered
- **Round:** 9
- **Question:** D36 moves the focus to the next field. Where does it go when no field follows?
- **Recommended:** to the submit button; the next Enter submits.
- **Answer:** Recommended option accepted. Enter in a group of options stays as D36 (the focus leaves the group for the next field).
- **Decision:** D37 — Enter in the last single-line field or group of options moves the focus to the submit button and does not submit. Extends FR-051.

### Q39 [ux] — Keyboard navigation in menus
- **Status:** answered
- **Round:** 9
- **Question:** The profile menu keeps the focus on its button and its options are reached with Tab. How are menus operated from the keyboard?
- **Recommended:** a menu button: the focus moves into the menu, arrow keys, Home / End, Escape returns the focus, Tab closes.
- **Answer:** Recommended option accepted; the profile menu and the languages menu are changed together at the start of EPIC-03.
- **Decision:** D38 — Header menus are navigated with the arrow keys (FR-045). Supersedes the "Tab goes through the options" behaviour of the delivered profile menu and of D34's languages menu. Affects FR-045, NFR-005, the design README; delivered by a foundation story of EPIC-03.

### Q40 [ux] — Keyboard accessibility of forms, tables and dialogs; browsers
- **Status:** answered
- **Round:** 9
- **Question:** What does NFR-005 require of forms, tables and dialogs, and in which browsers is it checked?
- **Recommended:** semantic tables without arrow-key cell navigation; dialogs keep the focus inside and return it on close; a manual pass in Chrome, Safari and Firefox now, automated browser tests considered at EPIC-11.
- **Answer:** Recommended options accepted. The changes to the screens of EPIC-01 go to EPIC-10, those of EPIC-02 to the start of EPIC-03.
- **Decision:** D39 — NFR-005 lists the keyboard rules for forms, menus, dialogs and tables and names Chrome, Safari and Firefox. Affects EPIC-10 (HARD-11, HARD-09), EPIC-03 (foundation stories), EPIC-11 (accessibility gate), every later epic. The recommendation's "automated browser tests considered at EPIC-11" is superseded by D65 (2026-12-21): ADR-021 is accepted.

### Q41 [rules] — How far ahead a week can be planned
- **Status:** answered
- **Round:** 10
- **Question:** EPIC-06 allows plans for future weeks and names no limit; the week calendar of the mockups can open any week. How far ahead can a plan be made, and is there a limit backwards?
- **Recommended:** the current week and 4 weeks ahead, enforced by the server; no limit backwards.
- **Answer:** 4 weeks ahead; no limit backwards.
- **Decision:** D40 — A plan can be created or changed for the current week and at most 4 weeks after it; past weeks open without a limit. Affects BR-020, FR-028, FR-032, EPIC-06.

### Q42 [rules] — Order of the Focus Goals
- **Status:** answered
- **Round:** 10
- **Question:** The PNG boards draw a drag handle. Can the Focus Goals be reordered, and is a new order alone a new plan version?
- **Answer:** Reordering is needed, by dragging and from the keyboard. A new order does not create a new version (the owner's final answer; an earlier answer of the same day said it does).
- **Decision:** D41 — The user orders the Focus Goals; the order belongs to the plan of the week, not to a version, and a new order alone is saved without a new version. Affects BR-020, BR-023 (the tie-break order), FR-028, FR-030, EPIC-06.

### Q43 [workflow] — Going back in the onboarding wizard
- **Status:** answered
- **Round:** 10
- **Question:** Each onboarding step is its own committed save (ONB-03), and the PNG board draws Back and Cancel. What does going back do?
- **Recommended:** no Back on steps 2 and 3 (the record is edited later in the product).
- **Answer:** Back opens the step before in edit mode.
- **Decision:** D42 — Every onboarding step has Back; a step whose record is saved is shown as the edit form of that record, and saving it updates the record. Affects FR-007, EPIC-01 (ONB-03), EPIC-06 (the carried-over wizard stories), EPIC-02 and EPIC-03 (their edit forms are reused).

### Q44 [rules] — Goals of an archived Project
- **Status:** answered
- **Round:** 11
- **Question:** The owner asks that archiving a Project archives its Goals too; until now each Goal kept its own flag. What happens to these Goals when the Project is restored?
- **Recommended:** restore the Goals archived together with the Project; a Goal archived on its own before stays archived.
- **Answer:** Recommended option accepted.
- **Decision:** D43 — Archiving a Project archives every Goal of it that is not archived yet, Active or Completed, in one operation; restoring it restores exactly those Goals. Goals of Projects archived before this rule are archived as if together with their Project. Supersedes "archiving does not cascade". Accepted consequence: the Goal is archived for that period in the historical check of BR-014. Affects BR-009, BR-011, BR-014, FR-015, EPIC-02, EPIC-03, EPIC-04.

### Q45 [rules] — Needs Review for a plan with an inactive Goal
- **Status:** answered
- **Round:** 11
- **Question:** Which plans need a review when one of their Goals is archived or completed, and how does a Goal completed in its own week not look like a problem?
- **Recommended:** the current and future weeks; a Goal completed during the plan's own week does not mark that plan.
- **Answer:** Recommended option accepted.
- **Decision:** D44 — The Current Plan of the current or a future week is marked Needs Review while it contains an archived Goal, a Goal of an archived Project or a Completed Goal, except a Goal completed during that same week, even if archived afterwards. The mark is derived; versions are not changed. Extends C6. Affects BR-019, BR-022, FR-028, EPIC-06.

### Q46 [ux] — Warning before archiving or completing
- **Status:** answered
- **Round:** 11
- **Question:** Is the warning about Goals and plans a second dialog or a part of the existing confirmation?
- **Recommended:** one dialog with the number of Goals and the affected weeks.
- **Answer:** Recommended option accepted.
- **Decision:** D45 — The existing confirmations of Archive Project, Archive Goal and Mark as Completed show the consequences that apply: the number of Goals archived with the Project and the weeks whose plans will need a review. A consequence that does not apply is not shown. When these data cannot be read, the action cannot be confirmed. The list is information: a plan changed elsewhere while the dialog is open does not block the action. Affects BR-009, BR-010, FR-015, FR-019, FR-020, EPIC-02, EPIC-03.

### Q47 [rules] — Number of Goals in a weekly plan
- **Status:** answered
- **Round:** 12
- **Question:** Does a weekly plan keep the limit of 5 Focus Goals?
- **Recommended:** no limit of its own; state the bound that follows from the total, so that the server check and the test vectors have a source.
- **Answer:** Recommended option accepted.
- **Decision:** D46 — A weekly plan contains at least 1 unique Focus Goal. The limit of 5 is removed; the upper limit follows from the total ≤100 with at least 1 per Goal: at most 100 Goals. The server keeps checking it. Supersedes A5 (C8). Affects SC-1, BR-019, FR-007, FR-028, EPIC-06.

### Q48 [rules] — One "today"
- **Status:** answered
- **Round:** 13 (documentation review, 2026-12-21)
- **Question:** BR-008, D13, D15, EPIC-03 and PRD CT-02 say "today (profile timezone)"; BR-013, ADR-014 and the delivered code use the date in the timezone of the current week. Which one is "today"?
- **Why it matters:** two readings of "today" give two answers between a timezone change and the end of that week.
- **Answer:** One "today": the date in the timezone of the current week.
- **Decision:** D47 — "Today" everywhere (the Goal Deadline "not before today", Overdue, the default and the limit of a Contribution date, the `/contributions` default) is the date in the timezone of the current week, as BR-013, ADR-014 and the delivered code already have it (D-04-14, D-04-18). It differs from the profile timezone only between a timezone change and the end of that week. No code changes. Affects BR-008, BR-013, FR-021, D13, D15, EPIC-03, PRD CT-02.

### Q49 [rules] — Week boundary after a timezone change
- **Status:** answered
- **Round:** 13 (documentation review, 2026-12-21)
- **Question:** A timezone change applies from the next week (BR-018). Where does the current week end, and what is "today" until then?
- **Answer:** The rule suggested in EPIC-09 §10 item 6 and D-04-14 is confirmed.
- **Decision:** D48 — The current week is the latest week that has started, and "today" is the date in its timezone, so the date never goes back. The new timezone takes over at Monday 00:00 in the new timezone, and every instant around the change belongs to exactly one week (D-03-33, D-05-07): after a move east the week of the change is some hours shorter; after a move west the hours up to the new timezone's Monday already belong to the week of that Monday, read in the old timezone, so the week after the change is some hours longer. Past weeks are unchanged. (Worded on 2026-12-21 as the delivered `weeks` module and the ADR-014 amendment have it; the interview said "the current week is longer after a move west", which D-05-07 does not give.) The story that writes the timezone entry never writes one whose start has already passed (D-05-08). Written into ADR-014 (Amendment of 2026-12-21). Affects BR-018, FR-008, EPIC-09 (SET-05, SET-AC-05), ADR-014.

### Q50 [ux] — A pending timezone change
- **Status:** answered
- **Round:** 13 (documentation review, 2026-12-21)
- **Question:** What does Settings show between a timezone change and the Monday it applies from, and can the change be cancelled?
- **Answer:** Show the Monday and the new timezone; cancel by choosing the previous timezone again.
- **Decision:** D49 — Settings shows the Monday from which the new timezone applies and that timezone. The change is cancelled by choosing the previous timezone again (a later change replaces an earlier one, EPIC-09 SET-05); there is no separate Cancel action. Affects FR-008, EPIC-09.

### Q51 [ux] — Timezone picker
- **Status:** answered
- **Round:** 13 (documentation review, 2026-12-21)
- **Question:** Which timezones does the picker offer, and how does a row read?
- **Answer:** All IANA timezones, with search and the current offset.
- **Decision:** D50 — All IANA timezones the platform knows (the same set the server validates against, EPIC-09 SET-07), with search; each row reads like "(UTC+02:00) Europe/Kyiv" with the current offset. Affects FR-008, EPIC-09.

### Q52 [ux] — Where the browser lands after account deletion
- **Status:** answered
- **Round:** 13 (documentation review, 2026-12-21)
- **Question:** FR-046 revokes all sessions; which page does the user see after a successful deletion?
- **Answer:** Login with a confirmation message.
- **Decision:** D51 — After account deletion the browser lands on Login with a confirmation message ("Your account was deleted"); no new page. Affects FR-046, EPIC-09.

### Q53 [rules] — Deleting an Unverified account
- **Status:** answered
- **Round:** 13 (documentation review, 2026-12-21)
- **Question:** FR-046 does not say whether an Unverified account can delete itself.
- **Answer:** Yes, with its password.
- **Decision:** D52 — An Unverified account can delete itself with its password. Affects FR-046, EPIC-09.

### Q54 [rules] — Language of an account created before EPIC-09
- **Status:** answered
- **Round:** 13 (documentation review, 2026-12-21)
- **Question:** FR-009 saves the language on the account; accounts created before EPIC-09 have none. Which language do they get?
- **Answer:** The current interface language, saved at the first sign-in.
- **Decision:** D53 — The first sign-in after EPIC-09 saves the current interface language on an account that has none. Affects FR-009, EPIC-09.

### Q55 [rules] — Language of security emails
- **Status:** answered
- **Round:** 13 (documentation review, 2026-12-21)
- **Question:** FR-048 names both the interface language of the request and the language saved on the account; EPIC-09 (SET-11) and EPIC-10 (HARD-10, HARD-AC-17) word it differently. Which language is used?
- **Answer:** The saved language first, the language of the request otherwise.
- **Decision:** D54 — The language saved on the account when there is one; otherwise the interface language of the request that caused the change. One rule for EPIC-09 (SET-11) and EPIC-10 (HARD-10, HARD-AC-17), whichever is delivered first. Affects FR-048, EPIC-09, EPIC-10.

### Q56 [rules] — Tie-break of deviation insights
- **Status:** answered
- **Round:** 13 (documentation review, 2026-12-21)
- **Question:** BR-027 gave the tie-break of deviation insights only as a recommendation ("Goal ID ascending — technical").
- **Answer:** Approved.
- **Decision:** D55 — The insight tie-break is approved, no longer a recommendation: absolute deviation descending, then Goal ID ascending. Affects BR-027, FR-037, EPIC-07, PRD §10.

### Q57 [ux] — When the Dashboard shows "Updated"
- **Status:** answered
- **Round:** 13 (documentation review, 2026-12-21)
- **Question:** FR-039 shows a transient "Updated" notice "when the Dashboard is shown" after a save; when exactly, and how long?
- **Answer:** On the return to the Dashboard after a save in the same browser session; it dismisses itself.
- **Decision:** D56 — The "Updated" notice is shown when the user returns to the Dashboard after saving a Contribution, a plan or progress in the same browser session and the values were recalculated. Not on the first open and not on a reload. It dismisses itself after a few seconds. Affects FR-039, EPIC-07.

### Q58 [ux] — Add Contribution on the Dashboard
- **Status:** answered
- **Round:** 13 (documentation review, 2026-12-21)
- **Question:** Does Add Contribution on the Dashboard open a dialog there?
- **Answer:** No; it opens the dialog on `/contributions`.
- **Decision:** D57 — Add Contribution on the Dashboard navigates to `/contributions` with the Add Contribution dialog open. No dialog on the Dashboard. Affects FR-038, FR-022, EPIC-07.

### Q59 [ux] — Dashboard with a Project and no Goal
- **Status:** answered
- **Round:** 13 (documentation review, 2026-12-21)
- **Question:** EPIC-01 ONB-AC-26 (carried to EPIC-07) asks for a Dashboard state for a Workspace with a Project and no Goal; what does it show?
- **Answer:** The empty state names the Project or their number and offers Create First Goal.
- **Decision:** D58 — Dashboard with a Project and no Goal: the empty state (EPIC-07 screen 06) names the Project (when there is one) or the number of Projects and offers Create First Goal. No Projects panel (A7 stays). Affects FR-038, FR-007, EPIC-07.

### Q60 [ux] — Reflection with no past week
- **Status:** answered
- **Round:** 13 (documentation review, 2026-12-21)
- **Question:** Every account in its first week has no past week; what does `/reflection` show?
- **Answer:** An empty state with the date the first week ends.
- **Decision:** D59 — Reflection with no past week: an empty state that gives the date the first week ends and says its reflection appears then. No action. Affects FR-040, EPIC-08.

### Q61 [rules] — Invalid `/reflection?week=` value
- **Status:** answered
- **Round:** 13 (documentation review, 2026-12-21)
- **Question:** What happens for the current week, a future week, a week before the first week, a date that is not a Monday, or anything unparsable?
- **Answer:** The api refuses it as the lists do; the web shows the overview.
- **Decision:** D60 — An invalid `/reflection?week=` value: the api answers 400 `validation_failed` as the lists do (D-03-20, D-04-25); the web normalizes the URL, drops the parameter and shows the overview. A non-Monday date is invalid; it is not rounded to its Monday. Affects FR-040, EPIC-08.

### Q62 [rules] — Contributions dated before the first week of use
- **Status:** answered
- **Round:** 13 (documentation review, 2026-12-21)
- **Question:** BR-014 accepts a Contribution dated before the user's first week, and BR-028 starts Reflection at the first week of use. Are those earlier weeks reviewed?
- **Answer:** No; they stay outside Reflection.
- **Decision:** D61 — Contributions dated before the first week of use stay outside Reflection: they exist and are listed, their weeks are never reviewed or finalized. EPIC-08 D03 is unchanged; Create keeps accepting such dates. Affects BR-028, EPIC-08.

### Q63 [ux] — Order of the Reflection overview
- **Status:** answered
- **Round:** 13 (documentation review, 2026-12-21)
- **Question:** In which order does `/reflection` list the weeks, and how many?
- **Answer:** All past weeks, newest first.
- **Decision:** D62 — The Reflection overview lists all past weeks newest first, each with Pending Reflection or Finalized, loading more by ADR-013. Affects FR-040, EPIC-08.

### Q64 [nfr] — A refused Google sign-in start (EPIC-10 HARD-04)
- **Status:** answered
- **Round:** 13 (documentation review, 2026-12-21)
- **Question:** What does the user see when the rate limit refuses the start of a Google sign-in, and which limit applies?
- **Answer:** The rate-limit message of the other limits; the existing values.
- **Decision:** D63 — A refused Google sign-in start returns to the sign-in page with the same rate-limit message as the other limits (not the generic GOOG-07 message); the limit uses the existing `GOOGLE_SIGN_IN_*` values (10 free starts per client, wait from 30 s up to 900 s). Affects FR-047, NFR-008, EPIC-10 (HARD-04).

### Q65 [scope] — Audit trail of authentication events (EPIC-10 PD-5)
- **Status:** answered
- **Round:** 13 (documentation review, 2026-12-21)
- **Question:** Does MVP keep an audit trail of authentication events?
- **Answer:** No; post-MVP.
- **Decision:** D64 — An audit trail of authentication events is post-MVP; structured logs (ADR-007) are the only record in MVP. Affects §3.2, EPIC-10 (PD-5).

### Q66 [nfr] — Browser checks for web stories (ADR-021)
- **Status:** answered
- **Round:** 13 (documentation review, 2026-12-21)
- **Question:** D39 left automated browser tests to be "considered at EPIC-11"; ADR-021 proposes them now and asks three questions (what replaces the manual check, where the checks run, what the first story delivers).
- **Answer:** ADR-021 is accepted with option A.
- **Decision:** D65 — ADR-021 is Accepted (option A, Playwright with Chromium, Firefox, WebKit). A WebKit pass replaces the manual check of each story, and `docs/runbooks/keyboard-verification.md` stays for real Safari once per epic, before the epic is accepted; the checks run locally only, not in CI; the foundation story delivers the tool and one sample check, and only stories started after it write browser checks (delivered pages are not backfilled). Replaces "automated browser tests are considered at EPIC-11" (D39, the decisions of EPIC-03). Affects NFR-005, ADR-021, ADR-001, EPIC-11.

### Q67 [nfr] — Log format of the BFF
- **Status:** answered
- **Round:** 13 (documentation review, 2026-12-21)
- **Question:** ADR-007 fixes the log format of the api and leaves the BFF format "decided when the BFF first logs".
- **Answer:** The same format and the same never-logged list.
- **Decision:** D66 — BFF logs use the same structured format and the same never-logged list as the api (ADR-007). Recorded as an amendment of ADR-007; no code change now. Affects NFR-004, ADR-007.

### Q68 [nfr] — How the performance targets are measured
- **Status:** answered
- **Round:** 13 (documentation review, 2026-12-21)
- **Question:** NFR-010 and EPIC-11 REL-19 name targets "at 100 users" without the data behind them, and "first meaningful render" without a metric.
- **Answer:** A fixed data profile; Largest Contentful Paint.
- **Decision:** D67 — NFR-010 / EPIC-11 REL-19 are measured on a fixed data profile: 100 accounts, each with 10 Projects, 50 Goals and 52 weeks of history with 20 Contributions a week; "first meaningful render" of the Dashboard is measured as Largest Contentful Paint. Affects NFR-010, EPIC-11 (REL-19).

### Q69 [constraints] — Operations of the first release (EPIC-11)
- **Status:** answered
- **Round:** 13 (documentation review, 2026-12-21)
- **Question:** EPIC-11 §8 items 4–8: the alert channel, a staging environment, who reviews the Ukrainian texts, the legal pages, an image registry.
- **Answer:** Decided as below.
- **Decision:** D68 — The external health check alerts the owner by email; there is no staging environment, and the deploy, restore and rollback rehearsals run on the production host before launch; the Ukrainian interface texts (REL-11) are reviewed by the product owner; real Terms of Service and Privacy Policy texts in en and uk are a release condition (the owner writes them, REL-25 publishes them); production images are built on the host from the release tag, with no registry and no image build in CI (so no new ADR). Affects §10, §13, §14, FR-044, EPIC-11.

### Q70 [constraints] — Hosting provider, VPS size, domain and DNS
- **Status:** open
- **Round:** 13 (documentation review, 2026-12-21)
- **Question:** Which provider hosts the production VPS, of which size, and under which domain and DNS (D8, EPIC-11 §8 item 1)?
- **Owner:** user (project owner)
- **Deadline:** before EPIC-11 starts
- **Answer:** Left open by the owner's choice on 2026-12-21; not decided here.

### Q71 [constraints] — SMTP provider and sender domain
- **Status:** open
- **Round:** 13 (documentation review, 2026-12-21)
- **Question:** Which SMTP provider and sender domain deliver the production email (D8, §13)?
- **Owner:** user (project owner)
- **Deadline:** before EPIC-10 starts (HARD-09 item 6 needs it)
- **Answer:** Left open by the owner's choice on 2026-12-21; not decided here.

### Q72 [constraints] — Off-host backup storage
- **Status:** open
- **Round:** 13 (documentation review, 2026-12-21)
- **Question:** Where are the daily backups (NFR-010) stored off the host, and who can read them?
- **Owner:** user (project owner)
- **Deadline:** before EPIC-11 starts
- **Answer:** Left open by the owner's choice on 2026-12-21; not decided here.

### Q73 [ux] — Dashboard: a Previous Week before the first week of use
- **Status:** answered
- **Round:** 14 (documentation review, 2026-12-22)
- **Question:** EPIC-07 offers Review Week for a Previous Week that is not finalized, but a week before the first week of use is outside Reflection (D61). What does the Dashboard show for it?
- **Answer:** Tracked Time, no finalization status, no Review Week.
- **Decision:** D69 — When the Previous Week is before the first week of use, the Dashboard shows its Tracked Time and neither a finalization status nor Review Week. Affects FR-038, EPIC-07 (§5, AD-AC-09, AD-AC-53).

### Q74 [ux] — Format of Tracked Time
- **Status:** answered
- **Round:** 14 (documentation review, 2026-12-22)
- **Question:** EPIC-07 writes Tracked Time as "20h 30m" / "0h 0m"; ADR-020 and the delivered web format durations as "20 h 30 min" / "20 год 30 хв", zero as "0 min". Which one?
- **Answer:** The ADR-020 format.
- **Decision:** D70 — Tracked Time is shown in the shared locale-aware duration format of ADR-020. Affects FR-038, EPIC-07 §4–§5.

### Q75 [rules] — Invalid `/dashboard?period=` value
- **Status:** answered
- **Round:** 14 (documentation review, 2026-12-22)
- **Question:** EPIC-07 only recommended a fallback for an invalid `period`.
- **Answer:** Current Week, parameter dropped.
- **Decision:** D71 — An invalid `period` shows Current Week and the parameter is dropped from the URL, as for other page URLs (D-03-20, D60). Affects FR-038, EPIC-07 §3.

### Q76 [rules] — Expected Attention of 0% and the order of the Goals
- **Status:** answered
- **Round:** 15 (harness audit before EPIC-07, 2026-12-22)
- **Question:** Since a plan may hold up to 100 Goals (D46), the whole-percent Expected Attention of a Goal can be 0%, and with equal remainders the order of the Goals decides which Goals get the leftover points, also between Goals of different weight. Keep, break an equal remainder by the higher weight first, show one decimal, or give every Goal at least 1%?
- **Answer:** Keep the rule and the algorithm; describe the behaviour in BR-023.
- **Decision:** D72 — BR-023 is unchanged: largest remainder, an equal remainder to the earlier Goal in the plan, 0% possible in a plan of many Goals. Breaking an equal remainder by the higher weight first is reconsidered only if real use shows the need. Affects BR-023 (clarification only).

### Q77 [scope] — Time of a Goal on the Dashboard
- **Status:** answered
- **Round:** 16 (review of the EPIC-07 mockups, 2026-12-23)
- **Question:** The Focus Goals section shows Project, status and Progress. Should it also show how much time went to each Goal?
- **Answer:** Yes: the time of the week and the time in all.
- **Decision:** D73 — Each Goal of the Focus Goals section shows two durations in the format of D70: the time recorded on it in the selected week (the minutes its Actual share is calculated from) and the time recorded on it in all weeks. The all-time value is the sum of all Contributions of the Goal as it is now, also when the selected week is the Previous Week or is finalized; it is a display value and changes no share, deviation or insight, and the Original/Current choice does not change it. Affects FR-036, EPIC-07 (§5, AD-AC-54).

### Q78 [scope] — Planned and Actual in the Focus Goals panel
- **Status:** answered
- **Round:** 16 (review of the EPIC-07 mockups, 2026-12-23)
- **Question:** FR-036 listed Planned/Actual among the fields of the Focus Goals panel; EPIC-07 §5 does not, and the attention comparison directly above the panel already shows both for the same Goals. Repeat them in the panel?
- **Answer:** No: they stay only in the comparison table.
- **Decision:** D74 — The Focus Goals panel does not repeat Planned and Actual; they are shown in the attention comparison of FR-035. Affects FR-036, EPIC-07 §5 (no change there).

### Q79 [scope] — "The same browser session" and "the values were recalculated" of the Updated notice
- **Status:** answered
- **Round:** 17 (EPIC-07 delivery, 2026-12-23; recorded 2026-12-25)
- **Question:** D56 shows the "Updated" notice after a save "in the same browser session" when "the values were recalculated". Does a save in another tab count, and what counts as recalculated?
- **Answer:** Only a save made in the same tab counts. The notice is shown only when what the Dashboard shows for the selected week really differs from what it showed before the save; that includes each Goal's time in all weeks, its progress, name, state and the order of the rows.
- **Decision:** D75 — D56 is read as follows. "The same browser session" is the same tab: a save in another tab does not show the notice, although the values are re-read. "The values were recalculated" means that the data the Dashboard shows for the selected week differ from those shown before the save: its time, plan and attention, and each Goal's time in all weeks, progress, name, state and row order. A save that changes none of them shows no notice. Affects FR-039, EPIC-07 (§5, AD-10, AD-AC-47; its decisions D-07-05, D-07-09, D-07-10).

### Q80 [scope] — Weekly Attention on the Reflection week page
- **Status:** answered
- **Round:** 18 (review of the EPIC-08 mockups, 2026-12-25)
- **Question:** The week page of Reflection compares the plan with the recorded time for the whole week. Should it also show how the recorded time fell on the days of the week?
- **Answer:** Yes: a Weekly Attention section before the attention comparison, with two views, By day and By goal, and a filter of the Goals.
- **Decision:** D76 — The week page of Reflection shows **Weekly Attention** between the summary and the attention comparison, for a pending and for a finalized week: the time recorded in the week by day and Goal. A day is the date of the Contribution; the Goals are those with recorded time in the week. **By day** is a stacked bar per day with a segment per Goal and the times of a day on demand; **By goal** is a grid of Goals and days with the minutes of each cell. A filter chooses the Goals shown and acts on this section only, with Select all. A Goal keeps its colour whatever is filtered; at most eight Goals have their own colour, the rest are shown together as "Other goals". The chosen view is not kept in the URL. The section is not shown for a week with no recorded time. It is a display of recorded time and changes no share, deviation, progress value or insight. Affects FR-041, EPIC-08 (§5.3, WR-AC-54…57).

### Q81 [scope] — Weekly Attention: the Goals shown and the progress of the week
- **Status:** answered
- **Round:** 19 (owner, 2026-12-28, after the delivery of Weekly Attention)
- **Question:** Eight Goals with a colour of their own are too few, and the Goal Progress table repeats the list of Goals below the chart. How many Goals does Weekly Attention show by name, and where is the progress of the week shown?
- **Answer:** Every Goal by name up to 11; from 12 on, ten and "Other goals", never a Goal of the Current Plan among them. The progress of the week becomes a third view of Weekly Attention and the table is removed.
- **Decision:** D77 — It changes D76 and BR-030. (1) **Goals shown by name.** With at most 11 Goals with recorded time in the week, each has its own entry and colour. With 12 or more, ten have and the others are shown together as "Other goals". The Goals of the Current Plan come first and are never part of "Other goals": each of them keeps its own entry, also when they are more than ten; the places left up to ten go to the Goals outside the plan with the most time in the week, so "Other goals" holds the Goals with the least time. This replaces "at most eight Goals have their own colour". (2) **Goal progress** is a third view of the section, next to By day and By goal, and the Goal Progress table of the week page is removed: a line per Goal from its Start to its End with the Change in percentage points; a fall is drawn in red and keeps its minus sign. Start, End and Change are those of BR-030. (3) **Its Goal set** is the Goals of the Current Plan and the Goals with a Contribution or a Progress Event in the week; a Goal that is only in the Original Plan and has neither is no longer reviewed. The view shows every Goal of the set by name, with no "Other goals", and the filter of the Goals does not act on it. (4) A week with no recorded time shows no Weekly Attention, as before, and therefore no progress of the week either. Affects BR-030, FR-041, EPIC-08 (§5.2, §5.3, D16, D29, WR-AC-15, WR-AC-41, WR-AC-57, WR-AC-58).

Also confirmed in round 6 without a rule change: the password policy of BR-002 stays as approved (no move to a length-and-breach-list rule in MVP).

## Appendix B. Change log

| Version | Date | Change |
|---|---|---|
| 1.19 | 2026-12-28 | Q81/D77 recorded: Weekly Attention names up to 11 Goals, ten and "Other goals" from 12 on, never a Goal of the Current Plan among them; the progress of the week is its third view in place of the Goal Progress table, for the Goals of the Current Plan and those with activity in the week (BR-030, FR-041). |
| 1.18 | 2026-12-25 | Q80/D76 recorded at the review of the EPIC-08 mockups: the week page of Reflection shows Weekly Attention, the recorded time by day and Goal in two views with a filter of the Goals (FR-041). |
| 1.17 | 2026-12-25 | Q79/D75 recorded: the "Updated" notice of D56 follows a save in the same tab and only a real difference in what the Dashboard shows for the selected week (FR-039), as EPIC-07 delivered it. No behaviour change. |
| 1.16 | 2026-12-23 | Q78/D74 recorded: the Focus Goals panel does not repeat Planned and Actual, which the attention comparison shows (FR-036 corrected to match EPIC-07 §5). |
| 1.15 | 2026-12-23 | Q77/D73 recorded at the review of the EPIC-07 mockups: each Goal of the Focus Goals section of the Dashboard shows the time recorded on it in the selected week and in all weeks (FR-036). |
| 1.14 | 2026-12-22 | Q76/D72 recorded: BR-023 gets a clarification of its existing behaviour (the exact share against its whole-percent form, the order as the tie-break of equal remainders, 0% possible in a plan of many Goals). No rule change, no code change. |
| 1.13 | 2026-12-22 | Documentation review after EPIC-06. Q73–Q75/D69–D71 recorded for the Dashboard (a Previous Week before the first week of use, the Tracked Time format, an invalid `period`). Owner decisions of EPIC-06 written back: a non-Monday `week` on Weekly Focus (FR-032, D-06-06); reopening ends the own-week exception of Needs Review (BR-019, D-06-30); a confirmation names every week that will need a review (BR-010, D-06-31); the Tab order of a stacked plan form row (NFR-005, D-06-41); "<0.1%" for a non-zero share that rounds to 0.0% (BR-026, owner 2026-12-15). Stale markers closed: C3, C16, C17, D48 → ADR-014, the Google OAuth client row of §13; §2 says where `docs/input/` and `docs/output/` went |
| 1.12 | 2026-12-21 | Documentation review. Q48–Q69/D47–D68 recorded; Q70–Q72 open with owner and deadline (hosting, SMTP provider, backup storage). One "today" (BR-008, BR-013, FR-021, D13, D15); the week after a timezone change, the pending change and the picker (BR-018, FR-008); language of an older account and of security emails (FR-009, FR-048); account deletion: landing page, Unverified account, pending outbox messages (FR-046); insight tie-break approved (BR-027, FR-037); Dashboard "Updated", Add Contribution and the Project-without-Goal state (FR-038, FR-039); Reflection overview, empty state, invalid `week`, weeks before the first week of use (BR-028, FR-040); Google sign-in limit (FR-047, NFR-008); no audit trail in MVP (§3.2); browser checks by ADR-021 (NFR-005, D39); BFF logs (NFR-004); measurement profile and alerting (NFR-010); operations of the first release (§10); Ukrainian review (FR-044); §13 and §14 rewritten for the open items and the Terms / Privacy release condition |
| 1.12 | 2026-12-21 | Corrections without a new decision: BR-032 says every string has its `en` and `uk` key from the start (`AGENTS.md` §1); §1 and the §6 diagram no longer say 1–5 Focus Goals (D46); §6 User is deleted by FR-046 (D6); BR-007 names Unicode composition (D29); BR-009 carries the D43 sentence on Projects archived before the rule; BR-029 names the confirmation and the changes that invalidate it (EPIC-08 D32); FR-030: an order-only change enables Save Changes (D41, design README); phases of FR-007, FR-009 and FR-011; §13: PRD location, ADR range; the 1.8 row below cited "§8.6 D24" for Appendix A Q25/D24 |
| 1.11 | 2026-12-20 | Q47/D46: a weekly plan has at least 1 Focus Goal and no limit of 5; at most 100 follows from the total ≤100 (SC-1, §3, glossary, BR-019, FR-007, FR-028, C8, A5) |
| 1.10 | 2026-12-17 | Archiving and plans. Q44/D43: archiving a Project archives its Goals and Restore brings them back (BR-009, BR-011, BR-014, FR-015). Q45/D44: Needs Review also for a plan of the current or a future week with an inactive Goal (BR-019, BR-022, FR-028, C6). Q46/D45: the confirmations name the affected Goals and weeks (BR-009, BR-010, FR-015, FR-019, FR-020) |
| 1.9 | 2026-12-15 | Review of the EPIC-06 mockups. Q41/D40: plans at most 4 weeks ahead, no limit backwards (BR-020, FR-028, FR-032). Q42/D41: the Focus Goals can be reordered and the order is not part of a version (BR-020, FR-028, FR-030). Q43/D42: Back in the onboarding wizard opens the step before for editing (FR-007) |
| 1.8 | 2026-12-15 | EPIC-05 D-05-16 (owner, 2026-12-14) supersedes D24: an existing Contribution of a Completed Goal can be neither edited nor deleted until Reopen (BR-014, Appendix A Q25/D24, FR-024, FR-025) |
| 1.7 | 2026-12-08 | BR-008: a Goal Deadline is not before today when it is set or changed; an unchanged past Deadline stays on edit (owner, 2026-12-08, D-04-18; EPIC-03 GOAL-AC-06; commit 20d137a). Row added on 2026-12-21: the change had none |
| 1.7 | 2026-12-08 | Wording only, no behaviour changed: BR-013 "Today" is the date in the timezone of the current week, as BR-018 (D22), FR-008 and ADR-014 already say; it differs from the profile timezone only between a timezone change and the end of that week |
| 1.6 | 2026-11-29 | Q38/D37: Enter in the last single-line field goes to the submit button (FR-051). Q39/D38: arrow-key navigation in the header menus (FR-045). Q40/D39: keyboard rules for forms, menus, dialogs and tables, verified in Chrome, Safari and Firefox (NFR-005) |
| 1.5 | 2026-11-28 | Q34/D33: design supported from 320 px (NFR-006). Q35/D34: languages as a dropdown menu in the header at 320–359 px (FR-045). Q36/D35: unsaved changes in dialog forms (FR-050). Q37/D36: Enter in create and edit forms (FR-051) |
| 1.4 | 2026-11-28 | Q32/D31: notifications only for errors, 10 s (FR-049; FR-015, FR-022). Q33/D32: unsaved changes in create and edit forms (FR-050) |
| 1.4 | 2026-11-28 | Documentation only, no requirement changed: §10 Harness points to `docs/workflow/`; §13 two risks marked resolved (the ADRs and the harness skills exist) |
| 1.3 | 2026-11-25 | Q31/D30: repeated actions after an unclear failure (NFR-003; ADR-016) |
| 1.3 | 2026-11-25 | Q30/D29: stored form and comparison of Project and Goal names (BR-007, BR-008; ADR-015) |
| 1.3 | 2026-11-25 | Post-delivery revision Q23a–Q29/D22–D28: week timezone fixed at week start (BR-018); historical check reads only the Goal, edit/delete for a Completed Goal (BR-014); FR-048 security notification emails; 30-day retention of expired authentication records (NFR-011); EPIC-09 epic document, EPIC-10, EPIC-11 (§3.1, §8.2); header logo links to the Dashboard (FR-045) |
| 0.1 | 2026-11-09 | Skeleton: source register (S1–S14), 32 candidate BRs, 45 candidate FRs, 11 NFRs, 20 conflicts, 7 assumptions, 18 questions |
| 1.2 | 2026-11-10 | Epic consistency pass: FR-011 located on the Account page per A9; EPIC-01/04/05/06/07/08 aligned (D17, A9, D6/BR-029, D9, C9) |
| 1.2 | 2026-11-10 | S11: product rules removed from `AGENTS.md`; this BRD and the epics are their only home |
| 1.2 | 2026-11-10 | Post-approval revision Q20–Q23/D18–D21: Continue with Google (FR-047, BR-033, A10); deltas to §3, §4, §6, BR-001, BR-005, FR-001, FR-002, FR-006, FR-010, FR-011, FR-046, NFR-001, NFR-004, §13 risks |
| 1.1 | 2026-11-09 | Post-approval revision Q19/D17: reference app shell; Log out lives in the header profile dropdown (FR-004, FR-045); sidebar order and Workspace group (FR-045), A3 superseded, A9 added; A4 (EN / УКР) kept |
| 1.0 | 2026-11-09 | Approved by the user ("так, затверджую") with open item: Terms of Service / Privacy Policy content (owner: user). Assumptions A1–A8 accepted as recorded. |
| 0.6 | 2026-11-09 | Close-out sweep: §8.2 heading, §13 risks resolved, BR-029 deletion exception; EPIC-01 copy SES → email provider; PRD/AGENTS deletion exception |
| 0.5 | 2026-11-09 | Consistency pass: acceptance criteria added to FR-029, 031, 033, 037, 039, 041, 045; corrected copies produced (PRD v1.2, EPIC-01…08, AGENTS.md) |
| 0.4 | 2026-11-09 | Round 3: D9 (mobile gate), D10 (archived names reserved), D11 (no onboarding resume), D12 (Full Name 2–100), D13 (Overdue only for Active), D14 (Active default filter), D15 (contributions: current week, 25/page), D16 (NFR targets) |
| 0.3 | 2026-11-09 | Round 2: D5 (Settings scope), D6 (account deletion Must, export Could), D7 (no admin), D8 (simplified infra); FR-008–011 finalized, FR-046 added, NFR-011, §3, §4, §10, §13, A8 |
| 0.2 | 2026-11-09 | Round 1: D1 (no progress backdating), D2 (timezone auto-detect), D3 (P1=3/P2=2/P3=1 + largest remainder), D4 (output = BRD + corrected .md copies); BR-017, BR-018, BR-023, C4, C5 updated |
