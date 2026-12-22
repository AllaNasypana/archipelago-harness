# EPIC-04 — Contributions Management

**Project:** Archipelago  
**Mockups:** [`docs/design/mockups/epic-04-contributions/`](../design/mockups/epic-04-contributions/) — index with sources and corrections: [design/README.md](../design/README.md#epic-04--contributions)  
**Language:** English  
**Status:** Final product specification — Discovery and Desktop Design approved  
**Scope:** MVP

## 1. Purpose

Enable users to record time actually spent working toward Goals. Contributions are dated time entries used to calculate actual attention for weekly planning, reflection, and alignment. They are **not** manual Goal progress updates.

### In scope
- Create, list, filter, edit, and delete Contributions.
- Historical entries and historical Goal-state eligibility.
- Immutable finalized weeks and controlled cross-week date changes.
- Duration aggregates, warnings, lifecycle restrictions, and clear feedback.
- Create Contribution from the Contributions List or Goal Details.

### Out of scope
- Automatic progress percentage changes based on time.
- Deleting or modifying Progress Events as a side effect of Contribution operations.
- Dedicated Contribution Details, Create, or Edit pages.
- Future-dated Contributions, bulk entry, timers, and automated time tracking.
- Moving an existing Contribution to a different Goal.

## 2. Approved Contribution Model

| Field | Requirement |
|---|---|
| `id` | Stable identifier, a UUID (ADR-005). |
| `goalId` | Required Goal reference; immutable after creation. |
| `date` | Required calendar date, interpreted under the relevant weekly timezone rules; cannot be in the future. |
| `durationMinutes` | Required integer, 1–1440 inclusive. |
| `note` | Optional, maximum 500 characters. |
| Audit metadata | Creation/update timestamps (ADR-006), `version` (ADR-012) and Workspace linkage through the Goal (ADR-011). |

Project is derived through the Goal; the UI displays it but a Contribution does not change Project independently. An individual Contribution is limited to 24 hours. Multiple Contributions for the same Goal on the same date are permitted. The total across Contributions on one calendar day may exceed 24 hours; display a warning, **do not block saving**.

### Duration UI
- Two numeric inputs: **Hours** (0–24) and **Minutes** (0–59).
- Convert to total minutes and validate `1 <= total <= 1440`.
- `24h 00m` is valid; `24h 01m` and `0h 00m` are invalid.
- Edit prepopulates both inputs from the stored duration.

## 3. Goal and Project Eligibility

All mutations are authorized and validated server-side; disabled UI actions are not sufficient enforcement.

### Create
- The current parent Project must be **Active** (not Archived).
- The current Goal must be **Active** (not Completed or Archived).
- A currently Completed Goal must first be **Reopened**, even when it was Active on the selected historical date.
- For a Contribution date **on or after Goal creation**, the Goal must have been **Active and not Archived** during at least part of the selected date.
- **Approved pre-creation backfill exception:** A Contribution date **before Goal creation** is permitted without requiring the Goal to have existed or been Active on that historical date. The current Goal and Project must both be Active, the target week must be unfinalized, the date must not be in the future, and all normal field/duration validation applies. Never reject solely because `date < goal.createdAt`.
- The target week must be unfinalized.

### Edit
- Goal ID is immutable; only Date, Duration, and Note may change.
- Current Archived Goal or Archived Project blocks editing until the appropriate Restore action.
- Block if its current Goal is Completed; Reopen first (D-05-16).
- Both the source week and destination week must be unfinalized (including when the edit crosses weeks).
- Date eligibility must be revalidated on Save using the same pre-creation exception and post-creation historical rules as Create, alongside current Goal/Project status.
- If a target week is finalized, reject the entire update; the original record stays unchanged.

### Delete
- Requires confirmation.
- Block if the Contribution week is finalized.
- Block if its current Goal or Project is Archived; Restore first.
- Block if its current Goal is Completed; Reopen first (D-05-16).
- On success, remove the Contribution and recalculate affected duration aggregates; **Progress Events remain unchanged**.

### Restoring archived entities
- If only Goal is Archived: show **Restore Goal**.
- If Project is Archived: show **Restore Project** first.
- If both are Archived: Restore Project, which also restores a Goal archived together with it (BRD BR-009, D43); a Goal archived on its own before its Project then needs Restore Goal.
- Restoration never makes a finalized Contribution mutable.

## 4. Historical Dates, Weekly Finalization, and Timezones

1. The default Create date is **Today** in the timezone of the current week (the profile timezone, except after a timezone change, which applies from the next week — BR-018); ADR-014.
2. Future dates are prohibited and show an inline validation error.
3. Historical entries may be added to earlier weeks only when those weeks are not finalized.
4. Weekly finalization is initiated by the user during Reflection; it is never automatic.
5. Once a week is finalized, all its Contributions are read-only: no Edit or Delete.
6. Cross-week Date changes require **both** source and destination weeks to be open.
7. Week boundaries are determined using the timezone fixed for each respective week; changing profile timezone affects future weeks only and never migrates historical Contributions between weeks.
8. For dates on/after Goal creation, historical Goal lifecycle eligibility applies alongside current-state restrictions. For dates before Goal creation, waive only the historical Active-on-date requirement; current Goal/Project Active status and all other checks remain mandatory.
9. The backend must handle concurrent finalization and mutations atomically so a finalized week cannot be modified by a race condition.

**Approved inline error messages / reasons** (copy may be polished without changing meaning):
- `Week finalized`
- `Goal was not active on this date`
- `Future dates are not allowed`

Other failures should give actionable messages without exposing internal details.

## 5. Routes and Filtering Contract

### Routes
- `/contributions` — Contributions List and its Create/Edit/Delete dialogs.
- `/goals/[id]` — Goal Details; **Add Contribution** opens a dialog with Goal preselected.
- No `/contributions/create`, `/contributions/[id]`, or `/contributions/[id]/edit` page in MVP.

### Proposed and design-aligned URL query parameters

| Parameter | Meaning | Example |
|---|---|---|
| `from` | Start date, inclusive | `2026-11-01` |
| `to` | End date, inclusive | `2026-11-09` |
| `projectId` | Project filter | `123` |
| `goalId` | Goal filter | `456` |

Example: `/contributions?from=2026-11-01&to=2026-11-09&projectId=123&goalId=456`

`123` and `456` are illustrative: real IDs are UUIDs (ADR-005). Routes are written without the locale prefix; every UI route lives under `/<locale>/` (`apps/web/docs/web-patterns.md` §10).

- Date Range, Project, and Goal filters are combinable.
- URL query parameters are the source of truth for filter state.
- Update filters client-side without a full reload; Refresh and Back/Forward restore them.
- **Clear Filters** removes filter parameters.
- Handle invalid or inconsistent parameters gracefully.
- TanStack Query keys include normalized filters.
- Default sort is Contribution Date descending (newest first). Contributions of the same date are ordered by ID descending (Pagination, below; ADR-013).
- Without date parameters the list shows the **current week** (Monday–Sunday in that week's fixed timezone, BR-018); 25 rows per page (D15). The mockup preset "Last 7 days" is superseded.

**Pagination:** cursor-based, 25 rows, then **Load More** — no page numbers (ADR-013; a mockup that draws numbered pages is superseded). The order is Date descending, then ID descending. ~~Implementation detail to finalize: exact normalization of invalid values~~ — resolved (D-04-25): the api refuses a malformed query value with `400 validation_failed`; the web parses the URL and never sends an invalid value.

## 6. List and Dialog UX

### Contributions List
Columns: **Date | Goal | Project | Duration | Note | Actions**. Show relevant Edit/Delete actions only when eligible. Provide Empty, Loading, and Server Error states, with retry on load error.

### Create Contribution dialog
- Required: Goal, Date, Duration (Hours and Minutes).
- Optional: Note, up to 500 characters.
- Date defaults to Today in the timezone of the current week (§4).
- From Goal Details, Goal is preselected.
- Save validates fields, date, week status, current Goal/Project status and applicable historical eligibility (with the pre-creation exception).
- If daily aggregate exceeds 24 hours, display a warning but permit Save.
- On success: close dialog, remain on originating page, refresh relevant data; no success notification (BRD FR-049).
- On server error: keep dialog open, preserve entered data, show an error message.
- Closing the dialog with changed values (Esc, an outside click, the close control) asks Stay on Page / Discard Changes; Cancel closes it without a question (BRD FR-050). Enter moves between the fields and does not save (BRD FR-051).

### Edit Contribution dialog
- Prepopulate existing Goal (read-only), Date, Hours, Minutes, Note.
- Validate source and target week finalization and historical date eligibility.
- Show explanatory state when changing Date crosses weeks.
- On failure, preserve original persisted record and dialog input; show error.

### Delete Contribution dialog
- Explicit confirmation before deletion.
- Explain that deleting the Contribution updates time aggregates **but does not alter Progress Events** (the mockup copy "This action cannot be undone" alone is insufficient).
- On server failure, keep dialog open and show error.

## 7. User Flows

### CF-01 — Create from Contributions List
1. Open `/contributions`.
2. Select **Add Contribution**.
3. Choose eligible Goal, Date, Hours/Minutes, and optional Note.
4. Validate all rules; display warnings or inline errors.
5. Save; remain on List; no success notification (BRD FR-049).

### CF-02 — Create from Goal Details
1. Open `/goals/[id]`.
2. Select **Add Contribution**.
3. Dialog opens with Goal preselected.
4. Enter remaining fields and Save.
5. Remain on Goal Details; refresh relevant aggregates.

### CF-03 — Browse and Filter
1. Open `/contributions`.
2. Apply Date Range, Project, and/or Goal.
3. Update URL and list without full reload.
4. Support browser history, refresh, and Clear Filters.

### CF-04 — Edit Contribution
1. Select an editable Contribution.
2. Open prefilled Edit dialog.
3. Change Date, Duration, or Note; Goal remains locked.
4. Validate both weeks, historical date, and entity restrictions.
5. Save atomically and update aggregates; otherwise retain data and show error.

### CF-05 — Delete Contribution
1. Select Delete on an eligible record.
2. Show confirmation explaining time aggregate and Progress Event effects.
3. Confirm; delete and recalculate aggregates.
4. Close the dialog and refresh the list (no success notification, BRD FR-049), or keep the dialog with the error.

### CF-06 — Add Historical Contribution
1. Choose an earlier date, including a prior week or a date before Goal creation.
2. Check that week is open and current Goal/Project are Active; for dates on/after Goal creation check historical Active-on-date eligibility, but for earlier dates apply the approved exception.
3. Save or show a specific validation reason.

### CF-07 — Change Date Across Weeks
1. Open Edit and choose a date in a different week.
2. Verify source and destination weeks are both unfinalized.
3. If eligible, save and refresh both weeks' aggregates.
4. If not, reject the update and preserve the original Contribution.

### CF-08 — View Finalized Contributions
1. Open a period containing finalized Contributions.
2. Show entries with **Finalized / Read-only** indication.
3. Disable or omit Edit/Delete; backend rejects any attempted mutation.

## 8. Acceptance Criteria

### Create and validation
- **CON-AC-01:** Authorized user can create a Contribution for an eligible Goal.
- **CON-AC-02:** Goal, Date, and Duration are required.
- **CON-AC-03:** Hours accepts 0–24 and Minutes 0–59.
- **CON-AC-04:** Total Duration must be 1–1440 minutes; `24h 00m` valid, `24h 01m` and `0h 00m` invalid.
- **CON-AC-05:** Note is optional, maximum 500 characters.
- **CON-AC-06:** Default Date is Today in the timezone of the current week (§4, BRD BR-013).
- **CON-AC-07:** Future dates are rejected with inline validation.
- **CON-AC-08:** Multiple Contributions for one Goal on one day are allowed.
- **CON-AC-09:** Daily aggregate over 24 hours triggers warning without blocking Save. It applies to Add and to Edit; in Edit the day's total counts the entry with its new values, not its stored ones (owner, 2026-12-08).
- **CON-AC-10:** Create server error preserves dialog and input and displays an error.
- **CON-AC-11:** Successful Create stays on the originating page; no success notification is shown (BRD FR-049). When the saved Contribution is not in the list as shown (its date or Goal is outside the current filters), an inline status on the page says it was saved and links to its week (owner, 2026-12-08).

### Historical entries and finalization
- **CON-AC-12:** Historical Contributions are allowed only in unfinalized weeks.
- **CON-AC-13:** A Contribution dated before Goal creation is allowed when the current Goal and Project are Active, the target week is unfinalized, the date is not future, and normal validation passes; historical Active-on-date is explicitly waived for this case.
- **CON-AC-14:** For dates on/after Goal creation, Goal must have been Active and not Archived during some part of the selected date; for pre-creation dates, CON-AC-13 takes precedence.
- **CON-AC-15:** Currently Completed Goal must be Reopened before new historical or current Contributions.
- **CON-AC-16:** Currently Archived Goal or Project blocks creation.
- **CON-AC-17:** Creation in a finalized week is rejected.
- **CON-AC-18:** Finalized Contributions are read-only and cannot be edited or deleted.
- **CON-AC-19:** Cross-week Date changes require both weeks to be unfinalized.
- **CON-AC-20:** A finalized destination week causes an atomic rejection; original record is unchanged.
- **CON-AC-21:** Each historical week retains its fixed timezone and boundaries.
- **CON-AC-22:** Profile timezone changes do not migrate historical Contributions.

### Edit, delete, and lifecycle
- **CON-AC-23:** Edit dialog is prefilled with stored values.
- **CON-AC-24:** Goal is immutable after Contribution creation.
- **CON-AC-25:** Eligible edits can modify Date, Duration, and Note.
- **CON-AC-26:** Current Archived Goal or Project blocks Edit and Delete until restored; a currently Completed Goal blocks them until Reopened (D-05-16).
- **CON-AC-27:** If both Project and Goal are Archived, Project must be restored first; a Goal archived together with it is restored with it (BRD D43).
- **CON-AC-28:** Restoring an entity never unlocks a finalized Contribution.
- **CON-AC-29:** Delete requires confirmation explaining effects on aggregates and Progress Events.
- **CON-AC-30:** Successful Delete updates affected time aggregates.
- **CON-AC-31:** Delete does not delete or modify manual Progress Events.
- **CON-AC-32:** Edit/Delete server failures preserve dialog context/input and show an error.

### List, filters, and security
- **CON-AC-33:** List shows Date, Goal, Project, Duration, Note, Actions.
- **CON-AC-33a** (D-05-17): The Contributions section of Goal Details gives each entry the list's Edit and Delete, with the list's restrictions; a read-only row shows its badge only (D-05-29).
- **CON-AC-34:** Default sorting is Date descending.
- **CON-AC-35:** Date Range, Project, and Goal filters are combinable.
- **CON-AC-36:** Filters are represented by URL query parameters.
- **CON-AC-37:** Refresh and Back/Forward restore filters.
- **CON-AC-38:** Clear Filters removes filtering parameters.
- **CON-AC-39:** TanStack Query cache keys include normalized filters.
- **CON-AC-40:** Backend validates Workspace access, lifecycle restrictions, dates, duration, and week finalization independently of UI.
- **CON-AC-41:** Concurrent finalization and Contribution mutations cannot alter finalized history.
- **CON-AC-42:** Empty, Loading, and Server Error list states are supported.

## 9. Approved Desktop UI States

Every desktop mockup uses Archipelago's **light white/gray theme with orange accents**, and displays **URL, Screen Name, and UI State**.

| # | Screen Name | URL | UI State |
|---|---|---|---|
| 1 | Contributions List | `/contributions` | Default |
| 2 | Contributions List | `/contributions?from=...&to=...&projectId=...` | Filtered |
| 3 | Contributions List | `/contributions` | Empty |
| 4 | Contributions List | `/contributions` | Loading |
| 5 | Contributions List | `/contributions` | Server Error |
| 6 | Create Contribution | `/contributions` | Dialog Default |
| 7 | Create Contribution from Goal | `/goals/[id]` | Goal Preselected |
| 8 | Create Contribution | `/contributions` | Validation Error |
| 9 | Create Contribution | `/contributions` | Daily Total >24h Warning |
| 10 | Edit Contribution | `/contributions` | Dialog Prefilled |
| 11 | Edit Contribution | `/contributions` | Cross-Week Change |
| 12 | Edit Contribution | `/contributions` | Finalized Target Week Error |
| 13 | Delete Contribution | `/contributions` | Confirmation Dialog |
| 14 | Contribution Row | `/contributions` | Finalized / Read-only |
| 15 | Contribution Row | `/contributions` | Archived Goal / Project Restriction |
| 16 | Contributions Feedback | `/contributions` | Server Error Notification (no success notification, BRD FR-049) |

**Approved design refinements:** numeric Hours/Minutes inputs and strict 24-hour boundary; specific historical-date errors; contextual Restore Goal/Restore Project action (Project first if both archived); Delete confirmation explicitly preserves Progress Events.

## 10. Cross-Epic Integration

### EPIC-02 — Projects Management
- Project archive blocks Contribution creation, editing, and deletion through its Goals.
- Restore Project restores the Goals archived together with it and does not change existing Contributions or independently archived Goals.

### EPIC-03 — Goals Management
- Goal status Active/Completed and independent archive flag govern eligibility.
- Completed Goal must be Reopened for new Contributions; Archived Goal must be Restored.
- Goal ID is fixed for each Contribution; Project is derived from Goal.

### EPIC-05 — Progress Tracking
- Contribution time and manual Goal percentage progress are separate.
- Contribution deletion or duration changes never automatically modify Progress Events.

### EPIC-06 — Weekly Focus Planning
- Contributions feed Actual Attention calculations.
- Changing Contributions in open weeks updates current aggregates, not stored Original Plan or plan versions.

### EPIC-08 — Weekly Reflection & Finalization
- Reflection finalization freezes Contributions for that week.
- Source and destination week checks protect cross-week edits.
- Fixed per-week timezone protects historical periods.

## 11. Architecture and Data Integrity Notes

- NestJS API is the authority for validation, authorization, lifecycle, and finalization rules; Next.js is a thin BFF.
- Persist duration in integer minutes, not floating-point hours.
- A Contribution has a `version` (ADR-012, amended 2026-12-07): Edit sends the version it read and a stale edit is refused with `409 stale_write`; the dialog reloads the saved values and shows the conflict. Delete sends no version.
- Scope Contribution access to the authorized Workspace and Goal/Project hierarchy.
- Perform mutations and affected aggregate updates consistently; choose transaction/recalculation strategy during implementation.
- Preserve auditability of historical Goal state and archive transitions so date-specific eligibility can be evaluated, including the approved pre-creation backdating exception.
- Ensure finalization checks and mutations are serialized or otherwise protected from races.
- Do not mutate finalized Reflection snapshots or plan versions when open-week Contributions change.
- Expose typed contracts for Contribution mutations, filter parameters, and validation errors.
- **Week contract (prerequisite).** This is the first epic that needs a week's identity, its fixed timezone and its finalized state (§4), and it is delivered before EPIC-08. ADR-014 gives them to a new `weeks` module, introduced no later than the first api story of this epic (earlier if EPIC-03's Overdue indicator takes its first slice): the timezone of a week is fixed when the week starts (BR-018, D22) and every mutation asserts "week open" through the module's contract inside its own transaction. Until EPIC-08 adds the Finalize action no week is finalized, but every Contribution mutation is written against that contract from the start, so EPIC-08 adds no check to this module.
- **Repeated save.** Create Contribution carries a client-generated `requestId`; a repeat after an unclear failure returns the Contribution already created and never adds a second one (BRD NFR-003, D30; ADR-016 §3). Two deliberate identical entries stay possible: each opened dialog has its own `requestId`. A repeated delete of an entry that is already gone is shown as done.
- **Goal lifecycle history** comes from the Goals module contract (EPIC-03 §7); this module does not read Goal tables. Only the Goal's own state is checked historically; the Project must be Active now and no Project archive history is needed (BR-014, D23).

## 12. QA Checklist

- [ ] Create with 1 minute and with exactly 24h 00m.
- [ ] Reject 0 minutes, 24h 01m, invalid Hours/Minutes, and Note >500 characters.
- [ ] Reject future date; Today resolves in the timezone of the current week.
- [ ] Allow multiple same-Goal, same-date entries.
- [ ] Warn but permit daily aggregate >24h.
- [ ] Allow pre-Goal-creation backfill with Active current Goal/Project and open week; do not require historical Active-on-date for pre-creation dates.
- [ ] For on/after-creation dates, reject historically inactive/archived Goal; honor active-any-part-of-day rule.
- [ ] Require Reopen for currently Completed Goal.
- [ ] Block Create for currently Archived Goal or Project.
- [ ] Block Edit/Delete for Archived Goal or Project; restore in correct order.
- [ ] Block all mutations in finalized weeks.
- [ ] Allow cross-week edit only when both weeks open; reject atomically otherwise.
- [ ] Preserve historical weeks when profile timezone changes.
- [ ] Confirm Delete, recalculate duration, retain Progress Events.
- [ ] Preserve form values on mutation failure.
- [ ] Verify URL filters, refresh, Back/Forward, Clear Filters, and query cache keys.
- [ ] Verify Empty/Loading/Error states and access isolation.
- [ ] Test mutation vs finalization concurrency.

## 13. Implementation Questions (Not New Product Decisions)

These details were not explicitly settled by Discovery and must not be presented as approved behavior:

1. ~~Date-filter default and page size~~ — resolved: current week, 25 rows (D15); the same-date tie-breaker is ID descending (§5, ADR-013).
2. ~~Exact handling/normalization of malformed query parameters~~ — resolved (D-04-25): the api answers `400 validation_failed`, the web never sends an invalid value. ~~`from > to`~~ — resolved (owner, 2026-12-07): `from` later than `to` is a validation error; the list does not apply it and shows the error at the date fields, and the API refuses the pair.
3. ~~Storage and query design for Goal lifecycle history and active-any-part-of-day semantics on/after Goal creation~~ — resolved (D-04-08): the `goals` contract answers whether a Goal can take a Contribution on a date, from the lifecycle history the Goals module keeps (EPIC-03 §7). The pre-creation exception is an approved business rule, not an open decision.
4. ~~Precise timezone resolution when a Contribution's Date is edited between weeks with different fixed timezones~~ — resolved: a Contribution Date is a local date; its week is the week of that date and each week has its own fixed timezone (ADR-014, D22).
5. ~~Aggregate update mechanism, indexing, and API error-code taxonomy~~ — error codes resolved: D-04-20 (Goal eligibility refusals and their order), in the ADR-008 format. Aggregates and indexes were engineering choices of the delivered stories, not product decisions.
6. ~~Whether existing Contribution edits of a Completed Goal have additional constraints~~ — resolved: a Completed Goal blocks Edit and Delete until Reopen (D-05-16, supersedes D24, below). Completed Goal metadata follows EPIC-03.

**Product questions — answered by the owner on 2026-11-25:**

- **Q-04-1 — Project archive periods in the historical check.** BR-014 and §3 require the *Goal* to have been Active and not Archived during part of the selected date. Does a day on which the Goal was Active but its parent *Project* was archived the whole day count as eligible? **Yes.** The historical check reads only the Goal's own state; the Project must be Active now (BRD BR-014, D23). Since 2026-12-17 archiving a Project archives its Goals too (BRD D43), so such a day falls in an archived period of the Goal itself and is refused.
- **Q-04-2 — Editing a Contribution of a currently Completed Goal.** §3 Edit and Delete block only Archived Goals/Projects and finalized weeks, while Create requires Reopen (CON-AC-15). **Not allowed (D-05-16, 2026-12-14; first answered "Allowed", D24).** An existing Contribution of a Completed Goal can be neither edited nor deleted until Reopen (BRD BR-014).

## 14. Definition of Done

EPIC-04 is complete when all approved User Flows and Acceptance Criteria are implemented and tested; all 16 approved desktop UI states and four refinements are represented; server-side lifecycle/finalization/security checks are enforced; cross-epic aggregate behavior is consistent; and no Contribution operation mutates manual Progress Events or finalized historical records.


## Shared MVP mobile release gate (BRD NFR-006, D9)

Responsive web, no native app. Add Contribution (dialog and save) must be fully usable at 320 px width; no screen has horizontal page scroll at 320 px. Desktop mockups stay the visual reference; no separate mobile mockups are required.

## Shared MVP localization release gate (approved 2026-11-09)

The **first MVP release** must support both **English (`en`) and Ukrainian (`uk`)** user-interface localization. English is the default language. Every UI string has its `en` and `uk` key from the start (`AGENTS.md` §1); the review of the Ukrainian text is EPIC-11 (REL-10…13), and the initial MVP cannot launch until both languages cover navigation, forms, validation, status and error messages, analytics, Weekly Focus, and Weekly Reflection. UI text must be externalized/localization-ready from initial implementation. User-authored Project/Goal names and Contribution descriptions are not translated automatically. This is a cross-epic release criterion, not a requirement to finish Ukrainian translation within each feature epic's initial development sprint.

## Revision log (2026-11-09, aligned with `archipelago-business-requirements.md` (BRD v0.4))

| Change | Decision / conflict |
|---|---|
| Default list range = current week, 25 rows per page; question 1 closed | D15 (Q16) |
| Delete dialog must mention Progress Events (mockup copy insufficient) | S14 review |
| 2026-11-10: mobile release gate for Add Contribution | D9 (NFR-006) |
| 2026-11-25: repeated Create Contribution is idempotent by `requestId` | BRD D30, ADR-016 |
| 2026-11-25: Q-04-1 and Q-04-2 answered (Goal-only historical check; edit/delete for a Completed Goal); `weeks` module, cursor pagination and week timezone referenced | BRD D22–D24, ADR-013, ADR-014 |
| 2026-11-25: UUID IDs and locale prefix noted; pagination ADR and Week contract named as prerequisites; Goal lifecycle history sourced from the Goals contract; product questions Q-04-1, Q-04-2 raised. No business rule changed | ADR-005, `api-patterns.md` §4, BR-014 |
| 2026-11-28: mobile gate width 360 → 320 px; unsaved changes and Enter in the Contribution dialog | BRD D33, D35, D36 (NFR-006) |
| 2026-12-07: `from` later than `to` is a validation error (§13 question 2); a Contribution has a `version` and a stale edit is `409 stale_write` (§11); every date field is the shared DatePicker | owner (design session), ADR-012, design README → Foundations → Dates |
| 2026-12-08: the daily-total warning applies to Edit Contribution as well as to Add (CON-AC-09) | owner (HUMAN_BACKLOG_APPROVAL) |
| 2026-12-08: CON-AC-11 and CF-05 step 4 aligned with FR-049 (no success notification); an inline status when the added Contribution is outside the list as shown | owner (HUMAN_BACKLOG_APPROVAL), BRD FR-049 D31 |
| 2026-12-08: "Today" and the current week are worded by the timezone of the current week, not the profile timezone (§4, §5, §6, CON-AC-06, QA). No behaviour changed | BRD BR-013 (v1.7), BR-018 D22, ADR-014 |
| 2026-12-15: a Completed Goal blocks Edit and Delete of its Contributions until Reopen (§3, CON-AC-26, §13 item 6, Q-04-2); CON-AC-33a names Edit and Delete | EPIC-05 D-05-16, D-05-17 (supersedes BRD D24) |
| 2026-12-17: a Goal archived together with its Project is restored with it (§3, CON-AC-27, §10); Q-04-1 noted accordingly | BRD D43 |
| 2026-12-21: the same-date tie-breaker is stated once, ID descending (§5, §13 item 1); stale open markers of §5 and §13 items 2, 3, 5 replaced by pointers to the decisions that closed them. No behaviour changed | ADR-013; D-04-08, D-04-20, D-04-25 |
| 2026-12-22: data table — `id` is a UUID; audit metadata named | ADR-005, 006, 011, 012 |
