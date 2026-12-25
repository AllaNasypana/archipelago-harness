---
artifact_type: specification
story: US-07-01-ops
layer: ops
version: 2
status: APPROVED
updated_at: 2026-12-24T00:34:41Z
produced_by: spec-writer
risk: normal
inputs:
  - { path: docs/stories/epic-07/US-07-01-ops/story.md, version: 2 }
  - { path: docs/stories/epic-07/US-07-01-ops/context.md, version: 1 }
  - { path: docs/stories/epic-07/US-07-01-ops/clarification.md, version: 1 }
  - { path: docs/stories/epic-07/US-07-08-web/spec.md, version: 3 }
feedback:
  - { at: 2026-12-24T00:33:59Z, from: SPEC_REVIEW, key: changes_required }
---

# US-07-01-ops — Verify the Dashboard by keyboard in real Safari and at 320 px

## Summary

The keyboard runbook gets a Dashboard group (DB-1 to DB-22) with its data rows (P-25 to P-28). The
owner runs it in real Safari in two parts, because the Previous Week rows need a planned week that
has ended. The results are recorded in `implementation.md`; no app code changes.

"The runbook" is `docs/runbooks/keyboard-verification.md`. **S** is the Safari account of the
US-06-30-ops pass; **A** and **B** are new accounts (P-27, P-28).

## Acceptance criteria

- **AC-1** Given the runbook, then its group DB has rows for the period pills with browser Back
  (DB-1), the version pills (DB-2), the rounding info (DB-3), the links of the comparison, Focus
  Goals and insights (DB-4 to DB-6, DB-19), the actions of the empty states (DB-10, 11, 13, 14, 16 to
  18), the Updated notice with one VoiceOver step (DB-7), and Add Contribution opened from the
  Dashboard with the focus after closing (DB-20); every check deferred by a story of this epic maps
  to a row (Verification → Deferred rows). _(story AC-1; NFR-005; AD-AC-03, 07, 08, 20, 21, 44, 45,
  47, 51, 52; D56, D57, D58; C3, C5)_
- **AC-2** Given the runbook, then 320 px rows in `en` and `uk` cover the seven-Goal plan with long
  names (DB-8), the state that names one Project with a long name (DB-12), the Empty Dashboard with an
  eligible Goal (DB-15) and the Previous Week (DB-22). Expected in each: every figure and text is
  readable and the page has no horizontal scroll. _(story AC-2; NFR-006; BR-032; Mobile gate; C4)_
- **AC-3** Given the pass, then the owner runs in Safari-on every new row and CA-1, CA-7 to CA-10,
  CL-10, OB-9 and OB-10, and in Safari-default the smoke rows DB-1, DB-2, DB-3, DB-20, CA-1 and CA-7.
  Part 1 is every row but DB-21 and DB-22, while the week of the seven-Goal plan is current; part 2
  is DB-21 and DB-22, once that week is the previous one. `implementation.md` records the results by
  exception, and every `not met` goes on its list with the owning layer and becomes a web story.
  _(story AC-3; NFR-005; D65; C1, C2, C3)_
- **AC-4** Given the runbook, then P-25 to P-28 and the steps of the DB rows make their data through
  the application only: no SQL, no direct request. _(story AC-4; `infra/AGENTS.md` → Manual verification)_

## Out of scope

| Item | Why |
| --- | --- |
| The look of a finalized week (AD-AC-32, its Finalized half); Review Week | D-07-02: needs SQL or EPIC-08 |
| Chrome and Firefox columns | D65, ADR-021: the browser checks of the web stories cover the engines |
| `cross-tab-reread-verification.md`; no line after a save in another tab (D-07-05) | no Dashboard row there; US-07-08-web AC-3, browser check |
| Previous Week before the first week of use (D69, AD-AC-53) or without a plan (AD-AC-31) | no story AC asks for it; US-07-07-web AC-3, AC-4, browser checks |
| What counts as a difference for Updated (D-07-09, D-07-10); a failed background re-read that keeps the values (D-05-22) | US-07-08-web AC-2, AC-3, AC-6, automated; DB-7 uses a save that changes the time |
| Who is an eligible Goal (BR-014); planning rules (BR-020) | the api decides; the rows only use the result |
| The one line of an Insights section without an insight | `apps/web/e2e/no-horizontal-scroll.browser-spec.ts`, "Dashboard without an insight has no horizontal scroll at 320 px" |
| Other empty states at 320 px | C4; their scroll is measured in the same file |
| W-22, W-24 to W-29, the Edit, Delete and Update Progress rows | C2: recorded results stay |
| Fixing a defect found | becomes a web story (AC-3) |

## Design — ops

### Scope

One file: the runbook. Environment: local development only; no CI, no production.

| Where | Edit |
| --- | --- |
| Header | rules line: + FR-038, FR-039, BR-026, BR-032, D56, D57, D58, D-07-01, D-07-04, D-07-08; intro: + "US-07-01-ops adds the Dashboard and re-runs the Add Contribution and onboarding rows EPIC-07 changed." |
| §1 purpose | the list of screens: + the Dashboard |
| §1 | after the US-06-30-ops paragraph: "Scope of the US-07-01-ops pass": group DB and the table "Re-run (US-07-01-ops)"; Safari-on and Safari-default only; Chrome and Firefox `n/a` for this pass, whatever Columns and Marks say (D65); the two parts, by condition; every other row and run keeps its recorded result, W-22, W-24 to W-29 named |
| §1 Columns | "twenty-four" → "twenty-eight" smoke rows; + DB-1 (link), DB-2 (button), DB-3 (button with a Tooltip), DB-20 (dialog loop, Esc) |
| §1 If it differs | failed setup list: + P-25 to P-28 |
| §3 | new subsection "P-25 to P-28 (US-07-01-ops)" with its own table, the two parts and the failure lines (Failure below). The tables of P-1 to P-24 are not touched |
| §4 | "VoiceOver … runs W-11 only" → "W-11 and DB-7 only"; new bullet "US-07-01-ops rows" (Verification → Conventions) |
| §5 | group "DB - Dashboard" after OB; table "Re-run (US-07-01-ops)" after the one of US-06-30-ops; "Deferred rows": the rows below, and in its last line US-07-04-web, US-07-05-web, US-07-06-web and US-07-08-web have none |
| §6 | item 2: DB in the group list and a US-07-01-ops paragraph (Verification → Results); item 5: DB-8, DB-9, DB-12, DB-15, DB-22 run at 320 px |

All new rows have Mark `B`. Paragraphs, tables and results of earlier passes stay as they are.

### Steps

1. `IMPLEMENTATION` writes the runbook edits and an empty results template, then returns
   `NEEDS_HUMAN` for **part 1**, listing the observations of Verification → Results up front.
2. Owner, part 1, by Sunday 2026-12-27: S-1 to S-4 on `epic/07-alignment-dashboard` at `93270a2` or
   later; **first P-25 and P-26**, since only these cannot be made up later; then the rows on S, A and B.
3. The agent records the owner's words under "Owner attestation" and returns `NEEDS_HUMAN` for **part 2**.
4. Owner, part 2, from Monday 2026-12-28 to Sunday 2027-01-03: DB-21, DB-22 on S.
5. The agent records part 2 and completes the results. `REVIEW` follows only then.

Between the parts nobody changes the plan of that week or archives, completes or renames its Goals.
The runbook names the weeks by condition; the dates stand only here.

### Configuration

None: no new key, variable or secret. Versions of the apps per `README.md`; of Safari as found (S-2).

### Failure

| Case | What to do |
| --- | --- |
| A row differs | `not met` with its layer (AC-3); go on with the next row |
| S lacks WF-1 to WF-5, WF-7, G-Active or G-Search, or one is not Active | create or restore it (P-14, P-19) before P-25 |
| The current week of S has no confirmed plan | Create Weekly Plan with WF-1 and WF-2, Confirm; then P-25, so that Original and Current differ |
| P-25 or P-26 not made before the week ends | make both in the new current week; part 1 rows on S follow, part 2 waits for the Monday after |
| Part 2 not run in the week right after | make P-25 and P-26 again in the current week, run part 2 from the next Monday; part 1 results stay |
| P-25 fails | DB-1 to DB-9, DB-21, DB-22 are `not run`; P-26 fails: DB-3 to DB-6, DB-8, DB-21, DB-22 |
| P-27 fails | DB-10 to DB-18 are `not run`; P-28 fails: OB-9, OB-10, DB-19, DB-20 |
| A plan is confirmed on A by mistake, or its state is passed too early | a plan cannot be deleted: register another account and go through the states again |
| Time is saved on B before DB-19 | delete that entry in Contributions |
| DB-9: the page recovers before Try again is pressed | the return to the window re-read it: stop the api and repeat |

Rollback: revert the runbook edit. The pass leaves plan versions, Contributions and two test accounts
in the local database; no expected text counts them.

### Security

No permission, secret or log changes. Recorded text says "account S / A / B", never an address,
hostname, session value or ID (runbook §1; AGENTS.md §7).

## Verification

Track `manual`: this is the checklist.

| AC | Proof |
| --- | --- |
| AC-1, AC-2 | each ID of the tables below is one row of the runbook; `pnpm exec prettier --check docs/runbooks/keyboard-verification.md` and `node scripts/pattern-check.mjs --gate` exit 0 |
| AC-3 | the results in `implementation.md`, by the owner; `git diff --stat -- apps packages` is empty |
| AC-4 | the added lines of `git diff -- docs/runbooks` hold no `psql`, SQL statement or request command |

### Data (runbook §3)

| ID | Account | Action | Expected |
| --- | --- | --- | --- |
| P-25 | S | In Project Focus create Goal WF-8 with a name of words, 90 to 100 characters. Current week, Edit Plan: exactly WF-1 20, WF-2 20, WF-3 15, WF-4 10, WF-5 10, WF-7 10, WF-8 5; remove every other Goal (WF-6, G-Search); Save Changes | seven Goals, total 90%, Needs Review; a newer Current than Original v1 |
| P-26 | S | Contributions dated in the current week, today or earlier: WF-1 30 min, WF-7 3 h, WF-8 3 h, G-Active 30 min, G-Search 20 min | all five listed in this week (names may carry the prefix "Goals ", as recorded by US-06-16-ops) |
| P-27 | A | As P-24, in a private window: Register, never verify the email; on Welcome, Skip for Now. No plan is ever confirmed; time is added only in DB-18 | the Dashboard, "Start with your first project" |
| P-28 | B | As P-24, another account: Create First Project, fill in steps 1 and 2; stop on step 3 | step 3, "Set your weekly focus" |

WF-7 (60 letters without a space) and WF-8 (many words) are the long names. A goes through its states
in the order DB-10 to DB-18, all in one week; each row says how the next state is made.

### Conventions (runbook §4)

- **Start of each DB row**, on S, A and B: Cmd+L, the address, Enter, then Tab (Safari-default: Option+Tab) through
  the sidebar into the page; no click. The address is `/en/dashboard` unless the row gives another. "Tab from X"
  counts the stops after X; those before it are only passed. Where the row before ended does not
  matter. A row that begins with setup (create, archive, restore) starts after it.
- Later steps of a row go on from the page they reached, with no new load: Tab or Shift+Tab to the control named;
  browser Back is Cmd+[, Forward Cmd+].
- Widths: 1280 px, except DB-8, DB-9, DB-12, DB-15 and DB-22 at 320 px, in `en`, then `uk` (the
  "Language: EN" menu, or the same address under `/uk/`). Expected names in `uk` come from
  `apps/web/src/features/i18n/messages/uk.json`.
- 320 px evidence: `document.documentElement.scrollWidth` and `clientWidth` in Safari's console; no
  page scroll means the first is not greater. "Readable" means no figure, name or text is cut off,
  covered or runs out of its card.
- Tab stops start after the sidebar. On A and B (email not verified), and on S if it shows there, the banner "Verify your email"
  comes first: Go to Account, then Dismiss reminder; do not press Dismiss.
- "Visible focus" as in §4. Where a row says "record the focus", it is noted, not judged.
- A return to the Dashboard in DB-7 and DB-18 is by link or Back: a reload or a typed address ends
  what the tab remembers, and then no Updated line is right.

### Part 1, account S

| ID | Width | Action | Expected |
| --- | --- | --- | --- |
| DB-1 | 1280 | Tab to the pills; Enter on Previous Week; browser Back; Forward; Cmd+R; Back. Then Enter on Edit Plan. **Smoke** | stops: Edit Plan, Current Week, Previous Week, visible focus each. Enter: `?period=previous`, Previous Week selected, the focus stays on it, another date range. Back: the Current Week; Forward and Cmd+R: the Previous Week; record the focus after each. Edit Plan opens Weekly Focus on the current week _(AD-AC-03, 08)_ |
| DB-2 | 1280 | Tab from Previous Week to the version pills; Space on Original Plan v1; Shift+Tab, Enter on Current Plan. **Smoke** | stops: Current Plan v<n>, Original Plan v1, visible focus. Each press switches: Planned values, rows, Focus and Unplanned Attention, Focus Goals "(v…)" and insights follow the version; Tracked Time does not change; the focus stays on the pressed pill. On Original Plan v1 WF-6, when that version holds it, is listed with its Archived badge _(AD-AC-20, 21, 22)_ |
| DB-3 | 1280 | Tab from the last link of the comparison to About rounding; Esc. **Smoke** | visible focus; the Tooltip opens on focus: "Percentages are rounded for display; totals are calculated from exact tracked minutes."; Esc closes it, the focus stays _(BR-026; AD-AC-44)_ |
| DB-4 | 1280 | Current Plan: Tab from Original Plan v1 through the comparison; Enter on WF-7; browser Back | stops: the seven Goals in row order, then under Unplanned Attention G-Active and G-Search (and any other unplanned Goal with time), then About rounding. Total Planned 90% with Needs Review. Enter opens WF-7's Goal Details; record the focus after Back _(D-07-08)_ |
| DB-5 | 1280 | Tab from About rounding through Focus Goals; Enter on WF-8; browser Back | stops: the seven Goal links only; each row shows This week, All time and Progress; Enter opens WF-8's Goal Details _(AD-AC-07, 54)_ |
| DB-6 | 1280 | Tab from the last Focus Goals link; Enter | four insights: Underallocated plan (10%), Unplanned attention, then two deviations, larger first (record the Goals named). The only link is Edit Plan of Underallocated plan; it opens Weekly Focus on the current week _(AD-AC-45)_ |
| DB-7 | 1280 | (1) Tab to sidebar Contributions, Enter, Add Contribution, 1 min on WF-1 today, save; sidebar Dashboard. (2) The same, but return by browser Back. (3) VoiceOver on (VO = Control+Option): the same as (1), with a save of its own | (1), (2): new Tracked Time; under the period pills "Updated. The values include your latest changes."; it goes by itself after about 5 seconds, has no control, and the focus is not in it (record where it is); no toast. (3): the line is spoken once; record the words _(FR-039; FR-049; D56; AD-AC-47)_ |
| DB-8 | 320 | `/en/dashboard`, scroll to the end; Original Plan v1, again; then `uk` | no page scroll. Readable: date range; the three cards; per Goal Planned, Δ, Actual and its duration; Unplanned Attention with its Goals; Total with Needs Review; per Focus Goal This week, All time and Progress; the insights with the long names whole; the Archived badge of WF-6, when Original v1 holds it _(NFR-006; BR-032)_ |
| DB-9 | 320 | Stop `pnpm dev`; start the apps in two terminals: `pnpm --filter @archipelago/api dev` and `pnpm --filter @archipelago/web dev`. (1) Stop the api only; load `/en/dashboard`; Tab to Try again. (2) Enter. (3) In the api terminal `sleep 30; pnpm --filter @archipelago/api dev`; return to Safari at once with Cmd+Tab, do not click the page, and stay there; when the api log, left in view, says it started, Enter on Try again. Repeat in `uk` | (1) "The dashboard could not be loaded" with its text and Try again; period pills stay; no date range, plan link, version pill, table or value; no toast; no page scroll. (2) The same block, the focus stays on Try again. (3) Cards, comparison, Focus Goals and Insights are back; the focus is on the page title _(epic §5; FR-049)_ |

### Part 1, account A

At 1280 px the stops count from Previous Week unless the row says otherwise; visible focus on each stop.
Tracked Time is 0 min until DB-18; the other two cards show "—" with "No confirmed plan"; there is no plan link.

| ID | Width | Action | Expected |
| --- | --- | --- | --- |
| DB-10 | 1280 | No Project: Tab from the sidebar to the end; Enter. Create a Project named "LP-" + 60 letters, no space | stops: Go to Account, Dismiss reminder, Current Week, Previous Week, Create First Project; Enter opens Create Project _(AD-AC-29)_ |
| DB-11 | 1280 | One Project: Tab, Enter; browser Back | "“LP-…” has no goals yet"; one action, Create First Goal; it opens Create Goal with that Project chosen _(D58; AD-AC-52)_ |
| DB-12 | 320 | The same state, `en` then `uk` | the title with the whole Project name, the text and the button readable; no page scroll _(NFR-006)_ |
| DB-13 | 1280 | Create a second Project "A-Two"; Tab, Enter; create Goal "A-Goal" in LP-… | "Your 2 projects have no goals yet"; Create First Goal opens Create Goal; no Projects panel _(AD-AC-52)_ |
| DB-14 | 1280 | Eligible Goal: Tab through; Enter on Create Weekly Plan; browser Back, without Confirm; Enter on Add Contribution; Esc | "Nothing is planned or recorded this week"; stops: Create Weekly Plan, Add Contribution. The first opens Weekly Focus on the current week; the second opens Contributions with the dialog, focus on Project; Esc: the focus is on the title of Contributions _(AD-AC-27, 28, 29, 51)_ |
| DB-15 | 320 | The same state, `en` then `uk` | title, text, cards and both actions, stacked, readable; no page scroll _(NFR-006)_ |
| DB-16 | 1280 | Archive A-Goal; Tab, Enter | "No active goals"; one action, Go to Goals; it opens the Goals List with all Goals _(epic §5)_ |
| DB-17 | 1280 | Archive both Projects; Tab, Enter | "No active projects"; one action, Go to Projects; it opens the Projects List with all Projects _(D-07-04)_ |
| DB-18 | 1280 | Restore LP-…, then A-Goal; on the Dashboard Enter on Add Contribution, 30 min today, save; sidebar Dashboard; Tab from Previous Week; Enter on the second stop | save: dialog closed, the focus on the title of Contributions. Dashboard: Tracked Time 30 min, "No weekly plan"; both version pills disabled and skipped; stops: Create Weekly Plan, "View the contributions of this week", which opens Contributions. The Updated line may show; it is judged in DB-7 _(AD-AC-25, 26; BR-025)_ |

### Part 1, account B

OB-9 and OB-10 run first (Re-run below); then:

| ID | Width | Action | Expected |
| --- | --- | --- | --- |
| DB-19 | 1280 | Tab from the sidebar to the end; Enter on the last stop | Focus and Unplanned Attention show "—" with "No actual data" under it; in the table Actual and Δ show "—" (its reason is for screen readers only); Planned 60%. Stops: Go to Account, Dismiss reminder, Edit Plan, Current Week, Previous Week, the Goal in the comparison, the Goal in Focus Goals, Add Contribution (Missing activity), Edit Plan (Underallocated plan); no version pill, no About rounding. Enter opens Weekly Focus on the current week _(AD-AC-30; BR-025)_ |
| DB-20 | 1280 | (1) Tab to and Enter on Add Contribution of Missing activity; Tab and Shift+Tab repeatedly; Esc untouched. (2) Browser Back, then Forward. (3) Back; Enter on the link again; choose the Project; Esc, Stay on Page; Esc, Discard Changes. **Smoke: (1)** | (1) Contributions with the dialog open, focus on Project, nothing chosen, no `dialog` in the address; the focus loops inside; Esc: closed, the focus on the **title of Contributions**. (2) The Dashboard; then the list with no dialog. (3) The dialog opens again; Unsaved Changes; Stay keeps the choice; Discard: closed, the focus on the title of Contributions _(D57; AD-AC-51; FR-050; NFR-005)_ |

### Part 2, account S

Condition: the week of P-25 and P-26 is the previous week, not finalized.

| ID | Width | Action | Expected |
| --- | --- | --- | --- |
| DB-21 | 1280 | Load `/en/dashboard?period=previous`; Tab from the sidebar to the end; Enter on View Plan | "Past week · Not finalized" beside the title; "That week is not finalized" above the cards. Stops: View Plan, Current Week, Previous Week, both version pills, the comparison links as DB-4, About rounding, the Focus Goals links; no link in Insights. View Plan opens Weekly Focus on that week, with no Edit Plan _(AD-AC-08, 32; BR-020)_ |
| DB-22 | 320 | `/en/dashboard?period=previous`, then `/uk/dashboard?period=previous`; scroll to the end | the badge ("Past week · Not finalized" / «Минулий тиждень · Не фіналізовано»), the banner and every figure listed in DB-8 readable; no page scroll _(NFR-006; BR-032)_ |

### Re-run (US-07-01-ops)

Steps and expected results as the rows state. On S some names of the first passes may not exist, so the
table of the runbook gives substitutes. All in part 1.

| Rows | Account | Safari-on | Safari-default | Substitute |
| --- | --- | --- | --- | --- |
| CA-1 | S | run | run | - |
| CA-7 | S | run | run, the untouched Esc | "Search-1" = any one Project |
| CA-8, CA-9 | S | run | `n/a` | - |
| CA-10 | S | run | `n/a` | "Alpha" = the Project of G-Active |
| CL-10 | S | run | `n/a` | W1 = any past week; the saved entry is dated outside it |
| OB-9, OB-10 | B | run | `n/a` | step 3 of P-28 |

### Deferred rows (runbook §5)

| Source | Rows |
| --- | --- |
| US-07-01-web AC-6, US-07-02-web AC-7, US-07-03-web AC-6 | DB-9: one Load error block, run once per locale; "cards" there now means every section |
| US-07-07-web AC-1 | DB-22 |

Their "screenshot" is replaced by the words-only rule of runbook §1.

### Results (runbook §6)

- **Header, per part:** check date; role `owner`; exact Safari version; build commit; dev-tools Tab stop
  seen yes / no; which week was the current one.
- **Lines:** one per group and column, with what was observed; a restated expected text is marked
  owner-confirmed. A bare "met" is not evidence. The owner is asked for:

| Rows | Observation |
| --- | --- |
| DB-1 | the stops; the focus after Enter, Back, Forward, Cmd+R |
| DB-2, DB-3 | what changed and what did not; where the focus was; the Tooltip open / closed |
| DB-4 to DB-6 | the stops in order; where each Enter led; the insights and links seen |
| DB-7 | per return: line seen, gone by itself, where the focus was; the words VoiceOver spoke and how often |
| DB-8, 12, 15, 22, per locale | `scrollWidth`, `clientWidth`; which figures and names were readable, what was not |
| DB-9, per locale | what was shown; the focus after the failed and the good Try again; `scrollWidth`, `clientWidth` |
| DB-10, 11, 13, 14, 16 to 18 | per state: the title, the stops, where each action led; the focus after the save of DB-18 |
| DB-19, DB-20 | the stops; the focus on open, in the loop, after Esc and after Discard; dialog after Forward yes / no |
| DB-21 | badge, banner, the stops; what View Plan opened |
| Re-run | the focus after each close or save (CA-7, CA-9, CA-10, CL-10); what the browser asked (CA-8); OB-9 the landing and Back; OB-10 what opened |
| Safari-default | DB-1, DB-2, DB-3, DB-20 (1), CA-1, CA-7: whether Option+Tab reached each control; the focus after Esc |

- **Not met list:** `X-<n>`, row, column, locale, page and width, one-line defect, owning layer.
  **Not run list:** row, reason, who can run it.
- **Kept, named in the results:** W-25 to W-27 and OB-8 step 3 (US-06-30-ops, 2026-12-22); OF-2 and OF-4
  (US-06-27-ops, 2026-12-22); W-22, W-24, W-28, W-29, the Edit, Delete and Update Progress rows and
  every other row and run (US-06-16-ops and the earlier results runbook §1 names). CA-1, CA-7 to CA-10, CL-10, OB-9 and OB-10 in Safari are replaced;
  their Chrome and Firefox results stay.

## Feedback addressed

| Finding | Change |
| --- | --- |
| F2 | Conventions: the start page and the way to the first stop, for every DB row; DB-1, 3, 6, 7, 9, 19, 20 and the line above account A follow it |

## Open points

- WF-8 is new, and G-Search leaves the plan (context R7 counted it as the seventh Goal): AC-2 asks for
  long names in the plural, and two unplanned Goals with time are then on the page.
- The owner may keep screenshots; none is committed.
