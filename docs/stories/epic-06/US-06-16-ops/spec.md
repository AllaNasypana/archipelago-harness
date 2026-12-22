---
artifact_type: specification
story: US-06-16-ops
layer: ops
version: 4
status: APPROVED
updated_at: 2026-12-21T19:05:40Z
produced_by: spec-writer
risk: normal
inputs:
  - { path: docs/stories/epic-06/US-06-16-ops/story.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-16-ops/context.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-16-ops/clarification.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-15-web/spec.md, version: 2 }
feedback:
  - { at: 2026-12-21T09:03:56Z, from: SPEC_REVIEW, key: changes_required }
  - { at: 2026-12-21T09:06:29Z, from: SPEC_REVIEW, key: changes_required }
  - { at: 2026-12-21T19:05:07Z, from: REVIEW, key: specification_gap }
---

# US-06-16-ops — Verify Weekly Focus and the onboarding wizard by keyboard and at 320 px

## Summary

The keyboard runbook gets the groups W (Weekly Focus), OB (onboarding wizard), OF (offline
saves), SR (run once), GD-13, D-9, P-19 to P-24 and a Re-run table. The owner runs the pass in Chrome, Firefox and Safari. No app code changes.

## Acceptance criteria

- **AC-1** Given `docs/runbooks/keyboard-verification.md`, then §5 has the group W with rows W-1
  to W-29 of Verification, GD-13 in GD, D-9 in D, the group OF (Chrome, Firefox; Safari `n/a`)
  and the section SR (run once), and every deferred row of context.md maps to one of them
  (Verification → Deferred rows). _(story AC-1; NFR-005; FR-050, FR-051; C1, C5)_
- **AC-2** Given the runbook, then the group OB has OB-1 to OB-10: Welcome to step 3, Back to a
  saved step, Skip Setup, Unsaved Changes and the focus after each step, run on one fresh
  registration per full column. _(story AC-2; NFR-005; FR-050; FR-007, D42; D-06-05, D-06-35; A1)_
- **AC-3** Given the runbook, then W-24 to W-29, OB-4's 320 px step and OB-8 run at 320 px (W-24, W-28 also 360,
  W-25 also 640, OB-8 also 359), each in `en`, then `uk`: the plan form with seven Goals and a
  counter naming no upper limit, the Comparison with Unplanned Attention, an open History
  snapshot and each wizard step; expected: no horizontal page scroll. _(story AC-3; NFR-006;
  BR-032; BR-019; D-06-37, D-06-38; C2)_
- **AC-4** Given the pass, then the owner runs the new rows and the Re-run table in Chrome,
  Firefox and Safari-on and the smoke rows (W-1, W-3, W-8, W-18, OB-1 added) in Safari-default;
  `implementation.md` records the §6 header, one observed line per group and column and every
  `not met` / `not run` on its own line, screenshots described in words, not committed; every
  `not met` becomes a story of its owning layer. _(story AC-4; NFR-005 Browsers; infra/AGENTS.md
  → Recorded pass; C4, C6)_
- **AC-5** Given the runbook, then P-19 to P-24 make the data through the application only (a
  fresh registration per wizard column, Project "Focus" with WF-1 to WF-7, plans per week,
  Contributions for the Comparison); the finalized week is P-13's W3, no new SQL. _(story AC-5;
  D-06-02; C3; R3–R6)_

## Out of scope

| Item | Why |
| --- | --- |
| Fixing a `not met` | a web story (infra/AGENTS.md; story AC-4) |
| NVDA, a real touch device | C5: NVDA `not run` (no Windows machine), touch by Chrome emulation |
| README Onboarding wizard ONB-07 line | owner's edit (clarification Out of scope); rows follow A1 |
| ADR-021 | Proposed (story Notes) |
| The `maxGoals` hint in a browser | appears at 100 Goals only (D-06-37); W-23 is `C` |
| FR-049 toast countdown | no toast file in `git diff aa1628e..HEAD -- apps/web/src`; kept results stand |
| A long Project name (US-06-03-web row) | C3 names it "Focus": `n/a`; WF-7 covers the wrap |
| M rows | no header-menu file in the diff; the language menu as an exit is W-18 (Open points) |
| Rows EPIC-06 did not change | keep their results (infra/AGENTS.md → later pass) |

## Design — ops

### Scope

One file: `docs/runbooks/keyboard-verification.md` (local dev only; no CI, no production).

| Where | Edit |
| --- | --- |
| Header | rules line + NFR-006, FR-007, BR-019, D-06-01, D-06-05, D-06-35, D-06-37, D-06-38; intro + "US-06-16-ops adds Weekly Focus, the onboarding wizard, the offline saves and the server redirects and re-checks the rows EPIC-06 changed" |
| §1 Purpose | + Weekly Focus, the onboarding wizard |
| §1 | paragraph "Scope of the US-06-16-ops pass": new groups and rows, table "Re-run (US-06-16-ops)"; Safari-default: the smoke rows of both; SR once; every other row keeps the results §1 names |
| §1 Columns | nineteen → twenty-four smoke rows: + W-1 (link), W-3 (button), W-8 (form Tab order), W-18 (dialog loop, Esc return), OB-1 (form Tab order) |
| §1 If it differs | failed setup "P-1, P-3 to P-16, P-19 to P-24" |
| §3 | P-19 to P-24 and their failure line |
| §4 | 320 px line + W-24 to W-29, OB-4, OB-8, D-9 (`en`, then `uk`; switch on an untouched page, FR-050); VoiceOver (Safari, VO = Control+Option); touch = Chrome DevTools device toolbar; Offline + OF rows; impact blocking (GD-13, D-9): Chrome, Firefox DevTools request blocking of `/api/focus/impact/*`; Safari `n/a` (stopping the api fails the focus re-read too, as PR-21); control names W and OB from `en.json` (`focus.*`, `onboarding.*`, `auth.welcome.*`) |
| §5 | groups W, OB, OF, section SR (after the groups, "run once"); GD-13, D-9; table "Re-run (US-06-16-ops)" |
| §6 | item 2 group list + W, OB, OF, SR and a US-06-16-ops paragraph; item 4 standing entry NVDA (W-11); item 5 sentence + the 320 px rows above |

### Steps

1. `IMPLEMENTATION` writes the edits and the empty §6 template into `implementation.md`, then
   returns `NEEDS_HUMAN` asking for the pass and the observations up front.
2. Owner: S-1 to S-4; P-19 to P-22 once; per full column P-23's week, then W, GD-13, D-9, the
   Re-run rows, OF-1, OF-2, OF-4; then P-24, OB and OF-3 in a private window; Safari-default the smoke rows (OB-1 on
   the main account: step 1 renders, D-06-05 (c); nothing saved).
3. After the last column, dev server stopped: SR once.
4. The agent records the owner's words under "Owner attestation" (stage-contract → Manual checks).

Versions: browsers as found (S-2); app per `README.md`.

### Configuration

No new key. SR names `APP_ORIGIN` (value `https://app.example.test`, the placeholder of
US-00-35-web's rows) and `GOOGLE_*` by name only; their values stay in `apps/web/.env`.

### Failure

- A differing row is `not met` with its layer; nothing else stops.
- P-19 failed: W, GD-13, D-9 `not run`; P-20 to P-22: W-2 to W-7, W-20, W-22, W-24, W-28, W-29;
  P-23 (the column's week has a plan): W-8, W-9, W-14, W-16, W-17, W-26 in that column; P-24: OB
  and OF-3 in that column.
- SR-3 needs `GOOGLE_*`; without them `not run`, the owner with credentials can run it.
  `pnpm db:down` keeps the volume (no `-v`); `pnpm db:up` follows in the row.
- Plans cannot be deleted (`app/api/focus/plans/[week]/route.ts` has POST and PUT only):
  versions grow, no expected text counts them. A repeat pass picks C+1 to C+4 from its own
  current week and skips a week that already has a plan.
- Rollback: revert the runbook commit; data stay in the local database.

### Security

Local dev only. No SQL, credential, email, session value, hostname, UUID or screenshot recorded;
SR records status lines and header names/values of `location`, `cache-control`,
`referrer-policy` only (no cookie). No §7 / §9
review needed.

## Verification

Track `manual`: this is the checklist. Every new row is `B` except W-23. Evidence: the owner's
words, one line per group and column; screenshots stay with the owner (C6).

### §3 Data (P rows)

Weeks: C = the current week, C-1 the week before, C+1 to C+4 the plannable weeks after it.

| ID | Action | Expected |
| --- | --- | --- |
| P-19 | After P-14: Project "Focus" (P1); on its Project Details, Create Goal WF-1 to WF-6, and WF-7 named "WF-7-" + 60 letters, no space | seven Active Goals in Focus |
| P-20 | C: Create Weekly Plan WF-1 40, WF-2 30, WF-6 10, WF-7 20, Confirm; Edit Plan, WF-7 10, Save Changes | Original and a newer Current, no version number; Needs Review 10% |
| P-21 | Archive WF-6 | C's plan shows WF-6 "Needs review" and the review reason |
| P-22 | Contributions in C: WF-1 30 min, WF-7 20 min, G-Active 10 min, G-Search 5 min | Comparison lists G-Active and G-Search under Unplanned Attention |
| P-23 | Column week K: Chrome C+4, Firefox C+3, Safari-on C+2; C+1 is never confirmed | K opens on the Empty state when its column starts; C+1 on the carried draft of C |
| P-24 | Per full column, private window: Register a new test account; never verify it | Welcome ("Welcome to Archipelago") |

### W - Weekly Focus (1280 px unless named; G = WF-7's long name)

| ID | Action | Expected |
| --- | --- | --- |
| W-1 | Tab the sidebar to Weekly Focus, Enter | `/en/weekly-focus`, current week, Plan tab; ring on the link. Smoke |
| W-2 | C: Previous twice, a tab, browser Back ×3, Forward, refresh | URL, range button, badge and tab agree each step; Back / Forward move no focus |
| W-3 | Enter on the range button; arrows, Page Up / Down, the month and year Selects; to a dimmed week; Esc; reopen, Enter on a Wednesday | focus on a day of the week; dimmed days unreachable and the limit stated; Esc: focus on the range button, ring; Wednesday: `?week=` its Monday (Foundations Dates). Smoke: Option+Tab reaches it, Enter opens |
| W-4 | Load `?week=<a Wednesday>&tab=history`; Back | URL shows the Monday, History selected; Back leaves the page |
| W-5 | Next to C+4, Previous, a tab, a calendar Wednesday, Go to the current week | C+4: Next `aria-disabled`; during: frame, tabs, skeletons, focus on the control used, else the document; after: title, Previous, tab, range button, title |
| W-6 | Badges: C, C+1, C-1 (if W3 or W5, an earlier unfinalized week), W3 (P-13), C+5 by URL | Current week; Future week; Past week · Not finalized with "No confirmed plan"; Past week · Finalized; "This week is not open for planning yet", no Not Found |
| W-7 | C, Plan: Tab from the tabs; K: the same | C: Edit Plan, then each Goal link in plan order, ring; K: Create Weekly Plan |
| W-8 | K: Enter on Create Weekly Plan; Add a goal (Enter opens, arrows, Enter) ×3; Tab through; leave a field empty, Tab to Confirm, Enter, Space, Ctrl/Cmd+Enter. Repeat in `/uk` on C+1 (Cancel the draft first), then Cancel | focus on the new field after each Add; visual order (NFR-005 Forms): per row the handle (2+ rows), Planned, Remove, then Add a goal, Cancel, Confirm; ring on each; Confirm `aria-disabled` with its ring, the three keys send nothing. Smoke |
| W-9 | K: Enter in each Planned field; Enter on a Remove; on the last row's Remove | focus to the next field; after the last, to Add a goal when shown, else Confirm; never submits (FR-051, `nextFormField`); Remove: row gone, record the focus; last row: focus on Add a goal |
| W-10 | C+1 draft (3+ rows): Space on a handle, Arrow Down, Space; again, Esc; one row left | lines "Moving …", "Dropped …", "Move cancelled …"; ring and muted surface on the handle while picked and after the drop; row tint `bg-primary-soft` and shadow; with one row the handle is disabled |
| W-11 | Safari + VoiceOver: VO+Space on a handle, arrows, drop; again, Esc | each step announced once from the line; no second announcer. NVDA `not run` (C5); Chrome, Firefox `n/a` |
| W-12 | Mouse: drag a handle over rows, release on a row; drag, release off the handle, click the handle | follows the pointer, others make room, line empty while dragging; release: order kept, "Dropped …", no `aria-pressed`; the click picks up ("Moving …", `aria-pressed="true"`) |
| W-13 | Chrome device emulation: drag a handle; drag another part of a row; tap the handle after a touch drag | no scroll on the handle; the other part scrolls; the tap picks up. Firefox, Safari `n/a` (C5) |
| W-14 | Pick a row up, Arrow Down, hold the mouse on a button, release: C+1 draft on Cancel; K (valid numbers) on Remove of another row; again after Space drops it ("Dropped …"), on Remove; then on Confirm | while held nothing moves and the line keeps its text ("Dropped …" after the drop); release: Cancel closes, Remove removes, Confirm posts; then focus on the page title, no toast (FR-049) |
| W-15 | Safari: click a handle, Arrow Down, click it again | drops: "Dropped …", order kept, no `aria-pressed`. Chrome, Firefox `n/a` |
| W-16 | K: Edit Plan, Tab through; unchanged, then a field emptied: Enter, Space, Ctrl/Cmd+Enter on Save Changes; then change a number, Ctrl/Cmd+Enter | blocked: ring on Save Changes, nothing sent ("Nothing has changed yet." when unchanged); changed: saves once, focus on the page title. A Firefox Ctrl+Enter miss → F-6 |
| W-17 | K: tab A Edit Plan; tab B (Cmd+T, same URL) Edit Plan, change, Save Changes; tab A change, Save Changes; Enter on Reload Current Plan | one warning with Reload Current Plan, the form disabled, numbers lost; record the focus; Reload shows B's plan |
| W-18 | C+1 draft, change a number; one at a time: Next week, Comparison tab, browser Back, the language toggle, Cmd+R; Stay each; then Esc in the dialog; Discard once | Unsaved Changes (Stay on Page focused, Tab loops) on every in-app exit; browser confirmation on Cmd+R; Stay keeps the draft, focus back on the control used (page title after Back); Esc as Stay; Discard leaves. Smoke: loop and Esc return |
| W-19 | C+1: Tab from the title; untouched, Next week; back, Cancel, Tab; Enter on Carry Forward Last Plan | Start from Empty Plan, then the form; untouched draft leaves with no question; Empty: Create Weekly Plan, Carry Forward Last Plan, ring each; the carried draft again |
| W-20 | C, History: Tab to View, Enter; Tab, Shift+Tab; Space on Hide; View on another row | focus on the snapshot heading; Goal links in order; Hide keeps the focus; the new heading focused, one snapshot open |
| W-21 | C+1, History: Go to Plan by keyboard | Plan tab, its tab focused (`aria-current="page"`) |
| W-22 | C, Comparison: Tab the pills, outside-Goal links, About rounding; Space on Original v1; focus About rounding, Esc; Chrome emulation: tap it twice | ring each; Space switches the table, focus stays; focus opens the Tooltip, Esc closes it, focus kept; tap opens, tap closes; Unplanned Attention lists G-Active, G-Search |
| W-23 | C (100 Goals) | `plan-form/index.spec.tsx` "replaces Add a goal by the limit hint at the 100th Goal and focuses its field in %s (AC-1)" |
| W-24 | 320, 360: C (plan view), C-1, W3, C+5 | no page scroll; week control stacks; range icon hidden at 320, shown at 360; G wraps; WF-6's badge wraps; Planned readable |
| W-25 | 320: C+1, Start from Empty Plan; by keyboard add WF-1 to WF-5, WF-7, G-Search; at 640 again | Add a goal reached by Tab after the fifth; counter "Goals selected: 7. Only active goals of active projects are listed." / "Обрано цілей: 7. У списку лише активні цілі активних проєктів." (no upper limit, D-06-38); no page scroll; handle, Goal with Project and "Expected: N%", Planned, Remove; Total under Add a goal; 640: Expected column, no line |
| W-26 | 320: K, Edit Plan, add Goals to seven, force W-17's conflict | no page scroll in the form, the warning and Reload Current Plan; every control reached |
| W-27 | 320: C+1 draft; Cancel (Empty) | no page scroll; Start from Empty Plan and the two Empty buttons full width, stacked |
| W-28 | 320, 360: C, History; View | only Version and the action column; time and counts under the name; open snapshot: no page scroll |
| W-29 | 320: C, Comparison, Current, then Original v1 | `document.documentElement.scrollWidth` ≤ 320 (record it); "Planned: N%" under each Goal and the Total; bar hidden; G wraps; Unplanned Attention row |

### Other new rows

| ID | Action | Expected |
| --- | --- | --- |
| GD-13 | WF-1's Goal Details; block the impact read (§4); Enter on Archive; Tab to Try again; unblock, Enter. Repeat with Mark as Completed; Cancel each | focus on Cancel; alert and Try again, Enter does not confirm; ring on Try again; after the retry the alert goes, focus on Cancel, the weeks lines show |
| D-9 | 320, `en` then `uk`: Focus's Project Details; block the read; Enter on Archive; Tab through; unblock, Try again; Cancel | alert, Try again below the list; Tab: Try again, Cancel, Archive Project (`aria-disabled`); ring each; no page scroll; after retry lines show, focus on Cancel |
| OF-1 | Chrome, Firefox: K Edit Plan, change; Offline; Save Changes. Same for Add Contribution and Update Progress (G-Progress) dialogs; Online | each fails at once (toast or in-dialog banner), no page load, values kept; Cancel leaves, another exit asks; after Online no write request (Network, Fetch/XHR) |
| OF-2 | Open Delta's Archive dialog (lines shown), then Offline, Archive Project; Offline: Restore Goal from a CL row (P-9), Log out; Online | each fails at once, no reload, can run again; no write after Online |
| OF-3 | P-24 account, Offline: Verify email page; dismiss the unverified-email banner | both end at once in their failure state; nothing sent later |
| OF-4 | US-00-36-web Pre-existing row as written | record apart, no defect |
| SR-1 to SR-3 | context.md → US-00-35-web rows as written (setup; `session/clear`; `google/callback`; `google/start` with `pnpm db:down` then `pnpm db:up`), `APP_ORIGIN=https://app.example.test` | their expected status lines and headers |

OF, GD-13, D-9: Safari `n/a` (§4). SR: one result, no browser column.

### OB - onboarding wizard (1280 px; P-24's account; ids in the URL kept)

| ID | Action | Expected |
| --- | --- | --- |
| OB-1 | Welcome: Tab; Enter on Create First Project; Tab from the page start | Create First Project, then Skip for Now; step 1, focus in Project name; order: language toggle, Skip Setup, Project name, Priority, Description, Back, Continue; ring each. Smoke |
| OB-2 | Step 1, type a Name: browser Back; Skip Setup; Back; Stay each; then Esc; then browser Back, Discard Changes; Enter on Create First Project | Unsaved Changes each, Stay on Page focused, Tab loops; Stay keeps the values, focus on the link used; Esc as Stay; Discard: Welcome, nothing saved; step 1 opens with empty fields |
| OB-3 | Fill step 1, Continue; browser Back; reload; change Name, Save and Continue; Back; change, Save and Continue | step 2 "Set your first goal", focus in Goal name; Back: "Review your first project" with the saved values, also after reload, no focus on open; Back after the save shows the new Name; no conflict Banner |
| OB-4 | Step 2 ("Set your first goal"): Tab from Goal name to the end; Enter in a field; untouched, 320 px, `en` then `uk` (FR-050), back to `en` and 1280; type a Goal name; Continue | fields, Back, Continue; Enter moves on, never submits; 320: no page scroll, actions stacked, logo mark only; step 3 |
| OB-5 | Step 3: read; Tab through; Enter in the field; Confirm and Finish with the field empty | "This week: <range>" of C; one row, empty field focused; handle disabled; the hint "This is your only goal so far…"; Tab in visual order (record it); Enter → Confirm, no submit; Confirm `aria-disabled`, nothing sent |
| OB-6 | Step 3, type 50: browser Back, Skip Setup, Stay each; Cmd+R, Cmd+W | Unsaved Changes, Stay keeps 50; browser confirmation on Cmd+R and Cmd+W |
| OB-7 | Empty the field; Back (step 2); Save and Continue unchanged; Back (step 2), Back (step 1), Back (Welcome); Create First Project; Save and Continue | reopened step 2 "Review your first goal", Project as text, Back first, Save and Continue last, record the focus; step 3 with no PATCH (Network); Welcome and step 1 keep `goal`; forward reaches "Review your first goal", no second Goal |
| OB-8 | 320, `en` then `uk`: Welcome, step 1 (and 359), reopened step 1 and 2, step 3 (step 2 create: OB-4) | no page scroll; actions stacked; logo mark only below 360; Tab: fields, Back, Save and Continue; the plan row stacks |
| OB-9 | Step 3: 60, Ctrl/Cmd+Enter; on the Dashboard browser Back | Dashboard, no toast, record the focus; Back: "Review your first goal" with the saved Goal, never step 3 |
| OB-10 | Load `/en/onboarding/project`; Skip Setup untouched | Dashboard, no dialog; Projects one Project, Goals one Goal (FR-007 Skip Setup) |

### Re-run (US-06-16-ops)

| Rows | Why (diff since `aa1628e`) | Chrome, Firefox, Safari-on | Safari-default |
| --- | --- | --- | --- |
| GD-5 to GD-8 | Archive / Mark as Completed read impact lines (US-06-21-web) | run | GD-6, GD-7 smoke: run |
| D-1 to D-5 | Archive Project dialog names Goals and weeks (US-06-22-web); D-5 restores D-4's archive | run | D-2, D-3 smoke: run |
| F-1 | `CreateProjectForm` / `EditProjectForm` options (US-06-13-web) | run | smoke: run |
| GF-1 | `CreateGoalForm` / `EditGoalForm` options (US-06-14-web, US-06-15-web) | run | smoke: run |
| N-1, N-4 | the Weekly Focus link now opens a page (US-06-19-web); follow it, its current cue | run | `n/a` (N rows) |

D-4 archives Alpha with its Goals (D43); D-5 restores them.

### Deferred rows (context.md → Sources; each to a row)

| Source | Rows |
| --- | --- |
| US-06-19-web AC-1…7 | W-2, W-4, W-3, W-5, W-24 |
| US-06-03-web AC-1, 3, 5 | W-24 (long Project name `n/a`), W-7 |
| US-06-02-web AC-1…6 | W-8 (`en`, `uk`; visual order, NFR-005), W-14 (title after Confirm); 320 "at most 5" restated as W-25 (C2) |
| US-06-04-web AC-2, 3 | W-25, W-8 |
| US-06-05-web AC-1, 6 | W-25 (320, 640, `en`, `uk`) |
| US-06-06-web AC-1, 2, 4 | W-12, W-13, W-11, W-10, W-14 (also after a drop), W-15; AC-4 five → seven Goals: W-25 |
| US-06-07-web AC-1, 5 | W-26 (5 → seven Goals) |
| US-06-08-web AC-1, 2, 4 | W-18 |
| US-06-09-web NFR-005, 006 | W-19, W-27 |
| US-06-10-web AC-1…4 | W-20, W-21, W-28 |
| US-06-11-web AC-2, 4, 7 | W-22, W-29 |
| US-06-26-web AC-1 | W-25 |
| US-06-21-web AC-3, 4 | GD-13 |
| US-06-22-web AC-4 | D-9 |
| US-06-13-web AC-2, 4, 5 | OB-1, OB-2 (Stay, Discard), OB-8 |
| US-06-14-web AC-3, 4, 6 | OB-3, OB-4 (320 create), OB-8 |
| US-06-15-web AC-1, 2, 4, 5 | OB-9, OB-6, OB-8 |
| US-00-36-web AC-1…4, R7, Pre-existing | OF-1, OF-2, OF-3, OF-4 |
| US-00-35-web AC-1…3 | SR-1, SR-2, SR-3 |

US-06-20-web and US-06-07-api have none.

### §6 template (US-06-16-ops paragraph)

One line per full column for W, OB, GD-13, D-9, OF (Chrome, Firefox) and the Re-run rows: what
was seen and where the focus landed (W-5, W-9, W-14, W-16, W-17, W-18, OB-3, OB-7, OB-9 ask);
the W-11 line the VoiceOver speech; a line per column and locale for W-24 to W-29, D-9, OB-4 (step 2 create), OB-8:
horizontal scroll yes / no, plus W-29's `scrollWidth` and W-25's counter text; Safari-default a
smoke line; one SR line (status lines, headers). Header gains the build commit (`881c645` or
later).

### Per AC

| AC | Proof | Evidence |
| --- | --- | --- |
| AC-1 | the W, OF, SR headings and GD-13, D-9 in the runbook; Deferred rows all mapped | reviewer reads the diff |
| AC-2 | OB-1 to OB-10 as above | reviewer; owner's OB lines |
| AC-3 | W-24 to W-29, OB-4 (step 2 create), OB-8, D-9 and the §4 / §6 item 5 lines present | owner's lines per column and locale |
| AC-4 | the pass in four columns; Re-run table | `implementation.md` header, group lines, Not met / Not run lists |
| AC-5 | P-19 to P-24 present; no `db:psql` in a new row | reviewer reads the diff |


## Feedback addressed

| Finding | Change |
| --- | --- |
| F1 | W-9 per FR-051. IMPLEMENTATION: runbook; W-9 met from the owner's words, no re-run |
| F2 | W-8 in visual order (NFR-005 Forms). IMPLEMENTATION: runbook, W-8 line |
| F3 | P-20 counts no versions. IMPLEMENTATION: runbook |
| F4, F5 | non-blocking, not the spec's |

## Open points

- C4 named "the sidebar rows of N and M": no `sidebar-nav/nav-items.ts` or header-menu file in
  `git diff --name-only aa1628e..HEAD -- apps/web/src`: M not re-run, N only N-1, N-4; GF-1 added
  from the diff. Owner: confirm at approval.
- Focus no spec states (W-9 after Remove, W-17, OB-7, OB-9): in words, not judged.
- Focus (P1, seven Goals) changes P-8's option counts and P-14's order for later passes.
