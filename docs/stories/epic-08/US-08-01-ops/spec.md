---
artifact_type: specification
story: US-08-01-ops
layer: ops
version: 2
status: APPROVED
updated_at: 2026-12-28T22:08:29Z
produced_by: spec-writer
inputs:
  - { path: docs/stories/epic-08/US-08-01-ops/story.md, version: 2 }
  - { path: docs/stories/epic-08/US-08-01-ops/context.md, version: 1 }
  - { path: docs/stories/epic-08/US-08-01-ops/clarification.md, version: 1 }
  - { path: docs/stories/epic-08/US-08-15-web/spec.md, version: 3 }
feedback:
  - { at: 2026-12-28T22:07:40Z, from: SPEC_REVIEW, key: changes_required }
risk: normal
---

# US-08-01-ops — Verify Reflection by keyboard in real Safari and at 320 px

## Summary

The keyboard runbook gets a Reflection group (RF-1 to RF-17) with its data rows (P-29 to P-32). The owner runs it
once in real Safari, with six existing rows this epic changed. No app code changes.

"The runbook" is `docs/runbooks/keyboard-verification.md`. **S** is the Safari account of US-07-01-ops, **R** a new
account. Weeks of R: **M** the main week, **E** the week before it, **X** the week before E.

## Acceptance criteria

- **AC-1** Given the runbook, then its group RF has rows for the overview and Load more (RF-1), the version pills
  (RF-2), the chart (RF-3), the grid and its filter (RF-4), Goal progress (RF-5), writing (RF-6), a failed save (RF-7),
  both conflicts (RF-8, RF-10), the dialog with the focus before and after it (RF-9, RF-10), a failed finalization with
  Retry Finalization (RF-14) and the finalized page (RF-15); every check handed over by a story of this epic maps to a
  row (Verification → Hand-offs). RF-3, RF-6 and RF-10 have one VoiceOver step each. RF-1, RF-3, RF-4 and RF-9 are
  smoke rows in Safari-default; RF-9 records plain Tab and Option+Tab apart.
  _(story AC-1; NFR-005; WR-AC-24 to 28, 34, 43 to 45, 49, 50, 55 to 58; D-08-20; C3, C4, C6, C7)_
- **AC-2** Given the runbook, then 320 px rows in `en` and `uk` cover the overview (RF-11), the pending week M in its
  three views with a card of a day open, answers at the limit and the open dialog (RF-12), and M finalized in its three
  views with its answers (RF-17). M has 13 Goals with recorded time, long and repeated names among them. Expected:
  everything is readable and usable and the page has no horizontal scroll.
  _(story AC-2; NFR-006; BR-032; Mobile gate; D-08-22 item 5; C5)_
- **AC-3** Given M is pending, then the owner opens its review from the Dashboard and from Weekly Focus (RF-13) and
  finalizes it (RF-14), and it reads as Finalized on the Dashboard, in Weekly Focus, in Contributions and in Progress
  History (RF-14 (4), RF-16). _(story AC-3; WR-AC-06, 39, 40; FR-040; BR-029)_
- **AC-4** Given the pass, then the owner runs in Safari-on every RF row and DB-21, DB-22, DB-3, W-6, W-24 and DB-7 (1)
  with its new Log out step, and in Safari-default the four RF smoke rows and DB-3. `implementation.md` records the
  results by exception and names the changed rows not re-run with the reason; every `not met` is listed with its
  owning layer and becomes a web story. _(story AC-4; NFR-005; D65; D-08-21; C1, C2, C3)_

## Out of scope

| Item | Why |
|---|---|
| Fixing a defect found | becomes a web story (AC-4) |
| Chrome and Firefox | D65, ADR-021: `n/a`, the browser checks of the web stories cover them |
| Conflicts and failures at 320 px | C5 |
| The focus after a failed Retry Finalization (D-08-20) | C4: RF-14 runs a good Retry. Automated: `finalize-outcome.spec.tsx`, "shows a new banner and Retry again after another failure (AC-3)" |
| The review of the SQL-finalized weeks of older accounts | D-08-18: it answers 500, no defect. Nobody opens it |
| What refuses a finalization besides a Contribution (D-08-17); an offline finalization | US-08-10-web, automated |
| Finalizing in any order, a week without a plan or time (BR-028, BR-029) as rows of their own | RF-10 finalizes E, which has no plan, while others are pending |
| The current week and a week before the first one (D61) | US-08-02-web, US-08-11-web, US-08-12-web, automated |
| Eleven Goals named, more than ten planned (FR-041) | US-08-15-web, automated; M shows ten and Other goals |
| `cross-tab-reread-verification.md` (D-05-18, D-05-19) | not changed; the hold of a re-read is used by RF-8 to RF-10, RF-14 |
| Review of the Ukrainian texts | BR-032, D68: EPIC-11 |

## Design — ops

### Scope

One file: the runbook. Environment: local development only.

| Where | Edit |
|---|---|
| Header | rules line: + FR-040 to FR-043, BR-028, BR-029, BR-031, D-08-01, D-08-03, D-08-04, D-08-18, D-08-20 to D-08-22; intro: + "US-08-01-ops adds Reflection and re-runs the Dashboard and Weekly Focus rows EPIC-08 changed." |
| §1 purpose | the list of screens: + Reflection |
| §1 | after the US-07-01-ops paragraph: "Scope of the US-08-01-ops pass": group RF and the table "Re-run (US-08-01-ops)"; Safari-on and Safari-default only, Chrome and Firefox `n/a` for this pass whatever Columns and Marks say (D65); every other row and run keeps its recorded result |
| §1 Columns | "twenty-eight" → "thirty-two" smoke rows; + RF-1 (link), RF-3 (button with a card), RF-4 (chip), RF-9 (dialog) |
| §1 If it differs | failed setup list: + P-29 to P-32 |
| §3, intro after P-2 | "The data are made through the application only" gets the exception: the move command (D-08-04). New sentence: a new account that will use P-9 to P-18 is moved back with that command right after P-1, far enough that the overview of Reflection lists W1 to W5; a week before the first week of use has no review and cannot be finalized on its page |
| §3 P-13, P-18 | the SQL and "one row updated … the id is not recorded" are replaced: open `/en/reflection?week=<Monday of W3 / W5>`, Finalize Week, confirm; expected: Finalized beside the title, and in that week the row shows "Finalized" and no actions. Added: accounts whose weeks were finalized by SQL keep them, and nobody opens their review (D-08-18). After P-24: "P-13's W3 (no new SQL)" → "P-13's W3" |
| §3 | new subsection "P-29 to P-32 (US-08-01-ops)": its table, the order of the pass and the failure lines |
| §4 | "VoiceOver … runs W-11 and DB-7 only" → + RF-3, RF-6, RF-10; new bullet "US-08-01-ops rows" (Conventions below) |
| §5 | group "RF - Reflection" after DB; the changed rows (Re-run below); table "Re-run (US-08-01-ops)" after the one of US-07-01-ops; "Deferred rows": the hand-offs |
| §6 | item 2: RF in the group list and a US-08-01-ops paragraph (Results); item 5: RF-11, RF-12, RF-17 run at 320 px |

New rows have Mark `B`. Everything not named above stays.

### Steps

1. `IMPLEMENTATION` writes the runbook edits and an empty results template, then returns `NEEDS_HUMAN` with the
   observations of Results listed up front.
2. Owner, on `epic/08-weekly-reflection` at `b849a336` or later: S-1 to S-4, with the apps in two terminals as DB-9
   states. First the rows on S, then Log out and R in this order: P-29 to P-32; RF-1 to RF-9; the smoke rows in
   Safari-default; RF-10 to RF-17; W-6, W-24; DB-7.
3. The agent records the owner's words under "Owner attestation".

**Dates.** The rows on S need its week Dec 21 – 27 as the Previous Week: until Sunday 2027-01-03. P-31 to RF-16 are made
in one calendar week, because M is the Dashboard's Previous Week only until the next Monday. The runbook states both
by condition; the dates stand only here.

### Configuration

No new key, variable or secret. Versions per `README.md`; Safari as found (S-2). The move command is
that of `apps/api/README.md` → Past weeks for a local test account; it reads `DATABASE_URL` of `apps/api/.env`.

### Failure

| Case | What to do |
|---|---|
| A row differs | `not met` with its layer; go on |
| Option+Tab in the dialog reaches the page behind | `not met`, layer `web`: one story for the shared dialog; the owner then decides whether the epic waits (C3) |
| The move command exits 1 | it changed nothing and prints why; mend that, run it again. After a success never repeat it: it moves again |
| P-29 or P-30 fails | every row on R is `not run`. P-31 or P-32 fails: RF-1 to RF-9, RF-12 to RF-17, W-6 and W-24 |
| M is finalized too early, or a Monday passes between P-31 and RF-16 | another new account and P-29 to P-32 again; results already recorded stay |
| S after its week stopped being the Previous Week | DB-21, DB-22, DB-3 run on R after RF-12, while M is pending |
| RF-14 (2): the page recovers before Try again is pressed | the return to the window re-read it: Retry Finalization is there, no Finalize Week. Do not press it, do not reload: stop only the api, return to Safari ("Couldn't load the week" again) and repeat (2) |
| RF-8: no conflict after Retry | tab B saved nothing, or before tab A failed; repeat from the stop of the api |

Rollback: revert the runbook edit. The pass leaves one account with finalized weeks in the local database, which cannot
be undone (BR-029).

### Security

No permission or log changes. The command runs on the local database only, by the owner, with `--silent`; the
email is never recorded. Recorded text says "account S / R" (runbook §1; AGENTS.md §7).

## Verification

Track `manual`: this is the checklist.

| AC | Proof |
|---|---|
| AC-1, AC-2 | each ID below is one row of the runbook; `pnpm exec prettier --check docs/runbooks/keyboard-verification.md` and `node scripts/pattern-check.mjs --gate` exit 0 |
| AC-3, AC-4 | the owner's results in `implementation.md`; `git diff --stat -- apps packages` is empty |

### Data (runbook §3), account R

| ID | Action | Expected |
|---|---|---|
| P-29 | In a normal window (tab B must share the session): Register, never verify the email; Skip for Now. Close every page of the app. Terminal: `pnpm --silent --filter @archipelago/api test-account:move-back <email> 25` | one line of JSON, exit 0; `/en/reflection` lists 25 weeks, all Pending Reflection |
| P-30 | Projects "Reflect One" and "Reflect Two " + 80 letters without a space. In One: Goals R-1 to R-10, "R-Long-" + 60 letters without a space, "R-Words" + words up to 90 to 100 characters, "Same name". In Two: Goal "Same name". R-1: Update Progress to 40. Close every page; the command with `1` | 14 Active Goals; E is the Previous Week |
| P-31 | Current week: Create Weekly Plan R-1 50, R-2 50, Confirm; Edit Plan: R-1 30, R-2 20, R-Long 20, R-Words 20, "Same name" of One 10, Save Changes. Update Progress: R-1 to 25, R-2 to 30, R-10 to 10. Close every page; the command with `1` | M, with two plan versions, is the Previous Week; 27 past weeks |
| P-32 | Contributions dated in M. Monday: 10 min on each Goal but R-10 (13 entries). Tuesday: R-1 1 h, "Same name" of Two 1 h. Friday: R-2 30 min | M: Tracked Time 4 h 40 min |

So M has 13 Goals with time, five of them planned: ten are named and three are Other goals. R-1 falls, R-2 rises, R-10
has progress only. Plans and progress are made while a week is current (BR-017, BR-020), time after the
move (BR-013, BR-014). The three moves precede every finalization: the command refuses an account with a finalized week.

### Conventions (runbook §4)

- Start of a row: Cmd+L, the address, Enter, then Tab (Safari-default: Option+Tab) through the sidebar; no click. The
  address is `/en/reflection?week=<Monday of M>` unless the row gives another. Later steps go on from where the page is.
- Stops count after the sidebar and after the banner "Verify your email" (Go to Account, Dismiss reminder; do not press
  the second). "Visible focus" as in §4. "Record" means noted, not judged.
- Widths: 1280 px, except RF-11, RF-12 and RF-17 at 320 px, in `en`, then `uk` (the same address under `/uk/`). Names
  come from `apps/web/src/features/i18n/messages/{en,uk}.json` → `reflections`.
- 320 px evidence as for the DB rows: `scrollWidth` and `clientWidth`. A name cut with an ellipsis in a chip or in a
  row of By goal or Goal progress is right; in the card of a day a name wraps and is whole.
- "Stop only the api", "start the api": the api terminal of DB-9. A return to Safari re-reads the page, except while a
  dialog is open or a save has failed.
- Tab B: Cmd+T, then the address.

### RF - Reflection

| ID | Width | Action | Expected |
|---|---|---|---|
| RF-1 | 1280 | `/en/reflection`: Tab through the table; Enter on Load more; Enter on the week that then has the focus. **Smoke: a week link, Enter** | table Week, Status, Finalized, newest first, each week Pending Reflection; stops: 25 week links, Load more. Then 27 weeks, no Load more, the focus on the 26th link. Enter opens that week _(WR-AC-49)_ |
| RF-2 | 1280 | Tab from the back link to the end; Space on Original Plan v1; Shift+Tab, Enter on Current Plan v2 | stops: Weekly Reflection; By day, By goal, Goal progress; seven days; Select all (a stop also while disabled); eleven chips; both version pills; the Goal links of the comparison; About rounding; three fields; Finalize Week; visible focus each. A press switches the cards and the comparison; Tracked Time and Weekly Attention stay; the focus stays on the pill _(NFR-005)_ |
| RF-3 | 1280 | (1) By day: Tab to Monday; Enter, Enter; Space, Esc; Enter, Tab. (2) VoiceOver on: Tuesday, Enter. **Smoke: (1)** | (1) the focus alone opens nothing; each key opens or closes the card (day, Goals with times, Total); the focus stays on Monday; Tab closes the card and goes to Tuesday. (2) the day, its total and its Goals with times are spoken; record the words _(WR-AC-55)_ |
| RF-4 | 1280 | By goal; Tab to the chips; Space on R-1; Enter on Other goals; Shift+Tab to Select all, Enter. **Smoke: a chip, Space twice** | a table of eleven rows and seven days, "–" for a day without time, no day stops. A chip off: struck through, its row gone; the cards and the comparison do not change; the focus stays on the chip. Select all: every row is back, the focus stays on it _(WR-AC-56, 57)_ |
| RF-5 | 1280 | Enter on Goal progress; Tab | 14 Goals, all by name, no Other goals, no chips, no Select all. R-1 40% to 25%, −15 pp in red; R-2 0% to 30%, +30 pp; R-10 is there. The next stop is a version pill _(WR-AC-58)_ |
| RF-6 | 1280 | (1) Tab to "What went well?"; type two lines with Enter between them; wait. (2) VoiceOver on: type a word, wait. (3) Cmd+R | (1) Enter adds a line; "Saving…", then "Saved" in the heading; the caret stays; Finalize Week is unavailable while saving. (2) the two states are spoken; record the words and how often. (3) the text is there _(WR-AC-24, 26; FR-042)_ |
| RF-7 | 1280 | (1) Stop only the api; return to Safari; Tab through the page. (2) Type in the first field; wait; Tab from the back link. (3) Start the api; when its log says so, return to Safari; Enter on Retry | (1) "Couldn't load the week" with Try again replaces the review, no Finalize row; the fields and their text stay. (2) "Save Failed" and Retry; stops: Weekly Reflection, Try again, Retry, three fields. (3) "Saved"; the focus on "Your Reflection"; the review and Finalize Week come back by themselves; the text is kept _(WR-AC-25, 26)_ |
| RF-8 | 1280 | RF-7 (1), (2) in tab A; start the api. Tab B: M, change the second answer, wait for "Saved". Tab A: Enter on Retry; Tab; Enter on Load the latest answers | "These answers were changed somewhere else"; the fields are read-only; the focus on "Your Reflection"; next stops: Load the latest answers, the fields, Finalize Week (unavailable, "Load the latest answers to finalize the week."). After Enter: the answers of tab B, no banner, the fields take text, the focus on "Your Reflection" _(WR-AC-43)_ |
| RF-9 | 1280 | (1) Tab (Safari-default: Option+Tab) to Finalize Week, Enter; plain Tab four times, Shift+Tab; Esc. (2) Enter; Enter on Cancel. (3) Enter; Option+Tab four times; Esc. **Smoke: all** | (1) the dialog names the week and what is locked: contributions, progress updates, plan and versions, answers. The focus opens on Cancel. Safari-on: plain Tab goes round Cancel and Finalize Week. In Safari-default plain Tab, in Safari-on Option+Tab may skip the buttons: browser behaviour. In both columns, for both keys: a control of the page behind gets the focus, or the focus leaves the dialog and the next presses do not bring it back: `not met`. Esc and (2): on the Finalize Week of the page. Record (1) and (3) apart, each with where the focus went. The week is still pending _(WR-AC-27, 28; NFR-005; C3)_ |
| RF-10 | 1280 | Week E. (1) Tab A: open the dialog. Tab B: Contributions, Add Contribution, 5 min on R-1 dated in E. Tab A: VoiceOver on, Enter on the Finalize Week of the dialog. (2) VoiceOver off: Tab to Finalize Week, Enter; confirm | (1) the dialog closes; "The week was not finalized: its data changed" under the title, the focus on the title; the banner is spoken once, record the words; Tracked Time 5 min. (2) a new dialog; after it the focus on the title, Finalized beside it, no toast _(WR-AC-44, 45, 50; D-08-20)_ |
| RF-11 | 320 | `/en/reflection`; to the end; Load more; then `uk` | weeks, both statuses and the time of finalization of E readable; Load more usable; no page scroll _(NFR-006)_ |
| RF-12 | 320 x 640 | Before `en`: fill the first field from the clipboard with words, the second with one unbroken run of letters, each more than 2,000 characters (for example `printf 'word %.0s' {1..500} \| pbcopy`, `printf 'a%.0s' {1..2100} \| pbcopy`); leave the third empty; wait for "Saved". Then per locale: By day; Monday in the middle of the screen, Enter; scroll the card to its end, Esc; By goal; Goal progress; the fields; the dialog, Esc | both fields stop at 2,000 with "The limit is reached." The card is inside the screen; at its end the day and the total are whole, with no scrollbar over them. Cards, chips, grid, tracks, comparison, fields, counts and dialog readable, both its buttons reachable; no page scroll in any of these states _(NFR-006; WR-AC-21)_ |
| RF-13 | 1280 | (1) `/en/weekly-focus?week=<Monday of M>`: Tab to "Review and finalize this week", Enter. (2) `/en/dashboard?period=previous`: Tab to Review Week, Enter | (1), (2): the review of M, with its dates in the title and Pending Reflection _(WR-AC-06; FR-040)_ |
| RF-14 | 1280 | Go on from RF-13 (2), with no new load: (1) open the dialog; stop only the api; return to Safari; confirm. (2) In the api terminal `sleep 30; pnpm --filter @archipelago/api dev`; return at once, do not click; when the log says it started, Tab to Try again, Enter. (3) Tab to Retry Finalization, Enter. (4) Sidebar Dashboard, Previous Week | (1) the dialog closes; "Couldn't load the week"; the focus on the title. (2) the review is back; the focus on the title; "The week could not be finalized" under it; Retry Finalization is there and no Finalize Week. (3) no second dialog; Finalized beside the title, the focus on the title, no banner of a failure, no toast. (4) "Past week · Finalized", "That week is finalized", no Review Week, no Updated line _(FR-043, FR-049; WR-AC-50; D-08-03, D-08-20; C4)_ |
| RF-15 | 1280 | Tab from the back link to the end | "This week is finalized" with the time. Stops as RF-2 up to About rounding, then none: no field, no Finalize Week. The answers are text; the third reads "No answer." _(WR-AC-34)_ |
| RF-16 | 1280 | (1) `/en/weekly-focus?week=<Monday of M>`. (2) Contributions, From and To = M. (3) Goal Details of R-1. (4) `/en/reflection` | (1) "Past week · Finalized", "This week is finalized", no link to the review, no Edit Plan. (2) every row "Finalized", no Edit or Delete. (3) in Progress History both events, to 40% (E) and to 25% (M), have "Finalized". (4) M Finalized with its time _(WR-AC-39, 40; BR-015)_ |
| RF-17 | 320 | M, per locale: By day; By goal; Goal progress; to the end | banner with its time, badge, cards, the three views, comparison and answers readable, the unbroken answer wraps; no page scroll _(NFR-006; BR-032)_ |

### Re-run (US-08-01-ops)

| Row | Account | Safari-on | Safari-default | Edit of the row, substitute |
|---|---|---|---|---|
| DB-21 | S | run | `n/a` | expected: + Review Week after View Plan, before Current Week. It is not pressed (RF-13) |
| DB-22 | S | run | `n/a` | expected: + Review Week readable |
| DB-3 | S | run | run | no edit; from `/en/dashboard?period=previous`, where S has a plan |
| W-6 | R | past weeks only | `n/a` | expected: + on an unfinalized past week the banner has the link "Review and finalize this week", a stop before the tabs. C-1 = X (no plan, not finalized), W3 = M |
| W-24 | R | past weeks only | `n/a` | expected: + that link is whole. C-1 = X, W3 = M (its plan has R-Long for G) |
| DB-7 | R | (1), (4) | `n/a` | new step (4): save as in (1), do not open the Dashboard; Log out; sign in with the form; Dashboard. Expected: no Updated line, the new Tracked Time (D-08-21; FR-039). WF-1 = R-1. Before (1): save 10 min on R-1 today and open the Dashboard, so that it does not start empty |

CL-9 is covered by RF-16 (2). **Not re-run**, named in the results with the reason (C2):

| Rows | Reason |
|---|---|
| DB-1, DB-2, DB-4 to DB-6, DB-8 | components moved; only their "that week" input changed |
| DB-9, W-4 | the retry hook, the schema moved |
| W-22 | shares the hook of DB-3 |
| M-13 | covered by DB-7 (4) |
| OB-1 | the registration of P-29 lands on Welcome |

### Hand-offs (runbook §5, Deferred rows)

No `tests.md` of this epic defers a check.

| Source | Rows |
|---|---|
| US-08-09-web: Option+Tab in the dialog | RF-9 (3) |
| US-08-09-web: screen reader output of the finalization | RF-10 (1), a refusal only (C6) |
| US-08-11-web: Review Week in DB-21 | DB-21 |
| US-08-02-web, US-08-03-web: a finalized week at 320 px | RF-17 |
| US-08-15-web: a tall card at 320 px | RF-12 |

### Results (runbook §6)

- **Header:** check date; role `owner`; exact Safari version; build commit; dev-tools Tab stop seen yes / no; the
  dates of M; the account of DB-21, DB-22 and DB-3.
- **Lines:** by group and column, with what was observed; a restated expected text is marked owner-confirmed. A bare
  "met" is not evidence. No screenshot is needed. The owner is asked for:

| Rows | Observation |
|---|---|
| P-29 to P-32 | the number of past weeks; Tracked Time of M |
| RF-1, RF-2 | the stops in order; the focus after Load more; what a version pill changed and what not |
| RF-3, RF-6, RF-10 | the words VoiceOver spoke and how often |
| RF-3 to RF-5 | what each key did; where the focus was; rows gone and back; the values of R-1, R-2, R-10 |
| RF-6 to RF-8 | the states seen; the stops while the review is missing; the focus after Retry and after Load; whose text stayed |
| RF-9, per column | plain Tab: where the focus went; Option+Tab: where the focus went; the focus after Esc and Cancel |
| RF-10, RF-14 | the banner; the focus after each close, Try again and Retry; the buttons shown; toast yes / no |
| RF-11, RF-12, RF-17, per locale and state | `scrollWidth`, `clientWidth`; what was readable, what not; RF-12: the counts, the ends of the card |
| RF-13, RF-15, RF-16 | where each link led; the stops of the finalized page; what each of the five places shows |
| DB-21, DB-22, DB-3 | the stops; per locale the two widths and what was readable; the Tooltip open / closed |
| W-6, W-24, DB-7 | badges and banner per week; per width and locale the two widths; Updated line after (1) and after (4) |
| Safari-default: RF-1, RF-3, RF-4, RF-9, DB-3 | whether Option+Tab reached each control; what the key did |

- **Not met list:** `X-<n>`, row, column, locale, page and width, one-line defect, owning layer.
  **Not run list:** row, reason, who can run it.
- **Kept:** every other row and run, by the results runbook §1 names. DB-21, DB-22 replace the off-condition part 2 of
  US-07-01-ops with its two `not run` parts; DB-3 is replaced; of W-6, W-24 and DB-7 only the Safari parts run here.

## Feedback addressed

SPEC_REVIEW, 2026-12-28T22:07:40Z:

- F1: Failure says where RF-14 resumes, with no dialog and no reload; RF-7 is out of that row.
- F2: Out of scope names the failed Retry Finalization with its test.

## Open points

None.
