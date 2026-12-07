---
artifact_type: context
story: US-03-19-ops
layer: ops
version: 1
status: APPROVED
updated_at: 2026-12-07T20:02:58Z
produced_by: context-builder
inputs:
  - { path: docs/stories/epic-03/US-03-19-ops/story.md, version: 2 }
rules:
  - { path: AGENTS.md, commit: d9920eda5a3f }
  - { path: infra/AGENTS.md, commit: ab7923dc1e19 }
  - { path: apps/web/docs/patterns/12-tests.md, commit: 1b09685ddeec }
  - { path: apps/web/docs/patterns/10a-form-primitives.md, commit: 1b09685ddeec }
---

# US-03-19-ops — Context

## Story in one line

US-03-18-web replaced the native `select` with the Radix `Select` (D-03-46), so the shared keyboard
runbook must drop the Safari exception of D-03-40, state the new select behaviour in every row it
changes (GF-7, GL-4, GL-5 and the Tab / focus rows), and the owner re-runs those rows in Chrome,
Firefox, Safari-on (and the touched smoke rows in Safari-default), recorded by exception
(D-03-09); a `not met` becomes a web story, never a fix here.

## Sources

### docs/product/archipelago-business-requirements.md

#### NFR-005 — Keyboard operation: Forms

> - Forms: the Tab order follows the visual order; Enter follows FR-051.

#### NFR-005 — Keyboard operation: Browsers

> - Browsers: keyboard operation is verified in the current versions of Chrome, Safari and Firefox.

#### NFR-005 — Requirement

> - **Requirement:** WCAG 2.2 AA target; keyboard operation, visible focus, status not conveyed by color alone, accessible charts/tables.

#### FR-051 — Enter moves, not submits

> - Given a create or edit form, on a page or in a dialog, when the user presses Enter in a single-line field or in a group of options, then the focus moves to the next field of the form and the form is not submitted.

#### FR-051 — Ctrl/Cmd+Enter submits

> - Given any field of the form, when the user presses Ctrl+Enter (Cmd+Enter on macOS) or activates the submit button, then the form is submitted.

#### FR-017 — Goals list with URL filters

> - **Acceptance criteria:** Filters `view`, `status`, `projectId`, `priority` combinable, in URL, survive refresh/Back/Forward, Clear removes them, invalid values handled gracefully; absent `view` = active.

#### D39

> - **Decision:** D39 — NFR-005 lists the keyboard rules for forms, menus, dialogs and tables and names Chrome, Safari and Firefox. Affects EPIC-10 (HARD-11, HARD-09), EPIC-03 (foundation stories), EPIC-11 (accessibility gate), every later epic.

### docs/epics/EPIC-03_Goals_Management.md

#### Carried over: keyboard accessibility — Browsers

> - **Browsers:** an `ops` story records a keyboard-only pass of the EPIC-02 screens and the header menus in Chrome, Safari and Firefox; the Goal screens are added to it before the epic review. Automated browser tests are considered at EPIC-11.

#### GOAL-AC-16

> - **GOAL-AC-16:** Changing filters updates the URL without a full page reload.

### docs/stories/epic-03/decisions.md

#### D-03-02 — The keyboard pass as two ops stories

> A defect either pass finds becomes a web story (infra/AGENTS.md → Manual verification).

#### D-03-09 (1) — Who writes and runs the pass

> (1) The implementor writes the runbook checklist and an empty results template; the owner runs the pass before REVIEW on the dev server over HTTPS (README); a Next.js dev-tools Tab stop is ignored and noted once.

#### D-03-09 (2) — Columns and smoke rows

> (2) Chrome, Firefox and Safari with "Press Tab to highlight each item on a webpage" on run the full checklist. Default Safari (the setting off) runs six smoke rows with Option+Tab for links and buttons: reach a link, a button and a menu button, the Tab order of a form, the focus loop of a dialog, Escape returns the focus. Its other cells are `n/a`. A plain-Tab skip of a link or button there is browser behaviour; a control Option+Tab does not reach is a defect.

#### D-03-09 (3) — Results header

> (3) The results header has the check date, the role "owner", the exact versions of the three browsers and dev-tools Tab stop yes / no; no macOS version or Keyboard navigation state.

#### D-03-09 (4) — Recording by exception

> (4) Results are recorded by exception, not per cell: one line per checklist group and column with the result and what was observed; every `not met` (defect, owning layer) and `not run` (reason, who can run it) on its own line; the rows that ask for an observation answered in words. No screenshots. A group line without an observation is not evidence.

#### D-03-09 (6) — Row marks

> (6) Every row is marked `browser-only` (visible focus, real Tab order, browser Back, key repeat, typeahead, the accessibility panel) or `covered` (a spec proves the logic). `browser-only` rows run in every full column; a `covered` row runs in at least one and may be `n/a` in the others.

#### D-03-13 — What the keyboard pass records about the focus ring

> The keyboard pass checks only what a keyboard shows. Its visible-focus rows expect the ring of D-03-11 / D-03-12 (2px, `#cf6a36`, 1px offset) on buttons, links, pills, the toggle, menu items and the Priority option card, and the `field-focus` border (no ring) on text fields; the rows that land the focus on a page title record in words what the title shows.

#### D-03-37 — Enter on a closed select opens its list

> Enter on a closed select opens its list and never submits the form, in Chrome, Firefox and Safari, for every select (today the Project select of Create Goal and the Status, Project and Priority filters of the Goals List). Arrow Up, Arrow Down and Space keep working.

#### D-03-40 — Safari: Enter on a closed select does not open it

> Amends D-03-37 for Safari. Safari does not open a native `select` by script (`showPicker()`), so there Enter, Shift+Enter and Alt+Enter on a closed select are prevented — the form is not submitted and the focus does not move — but the list stays closed; Space and Arrow Up / Arrow Down open it.

#### D-03-40 — The non-native listbox

> A new EPIC-03 web story replaces the native `select` with a non-native listbox so that Enter opens the list in every browser;

#### D-03-40 — Sliced

> - **Sliced (backlog v9, 2026-12-07, EPIC_REVIEW F1):** US-03-18-web (the non-native `Select`) and US-03-19-ops (re-run of GF-7, GL-4, GL-5 and every other row it changes).

#### D-03-46 — The shared `Select` is built on `@radix-ui/react-select`

> The owner approves `@radix-ui/react-select` as a new `apps/web` dependency, pinned exactly, for the shared `Select` primitive (`components/ui/select.tsx`) that replaces the native `select` (D-03-40). Every select of this and later epics uses that primitive.

## Rule files (front matter `rules`)

| File                                            | Why it binds                                                                                                                                                                       |
| ----------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `AGENTS.md`                                     | project rules                                                                                                                                                                      |
| `infra/AGENTS.md`                               | ops index: Scope (no app code), Runbooks, Manual verification (Recorded pass, "a later pass … re-runs every row a fix changed … and the rows of its new groups", failures → story) |
| `apps/web/docs/patterns/12-tests.md`            | keyboard bullet: "the epic's keyboard-pass story checks every new focusable control" (the search field, Q1)                                                                        |
| `apps/web/docs/patterns/10a-form-primitives.md` | lines on `Select` (threshold, search field, look) and the Enter rule (keys, Tab closes the list, hidden `select` never a stop): the expected texts must match them                 |

The runbook itself is not pinned: this story edits it.

## Existing code

| What                             | Where                                                                                                   | Use                                                                                                                                                                                                                                                                                                                                                                              |
| -------------------------------- | ------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Keyboard runbook                 | `docs/runbooks/keyboard-verification.md`                                                                | the one file this story edits                                                                                                                                                                                                                                                                                                                                                    |
| Header rule list                 | runbook line 3                                                                                          | lists D-03-37, D-03-40; add D-03-46 (and US-03-19-ops in line 5)                                                                                                                                                                                                                                                                                                                 |
| §1 scope paragraphs              | lines 13–21 ("Scope of the US-03-13-ops / US-03-15-ops pass")                                           | add "Scope of the US-03-19-ops pass" naming re-run rows and kept results                                                                                                                                                                                                                                                                                                         |
| §1 smoke rows                    | lines 23–28 (eleven smoke rows incl. GF-1, GL-1)                                                        | GF-1 and GL-1 Tab through a select: the smoke rows the change touches (AC-3)                                                                                                                                                                                                                                                                                                     |
| §3 data                          | P-1…P-7 (lines 63–77)                                                                                   | gives Active Alpha, Delta (Beta, Gamma archived): Create Goal select 2 options, Project filter 5 ("All" + 4): **no search field is reachable** (Q1)                                                                                                                                                                                                                              |
| §4 Visible focus                 | lines 95–99                                                                                             | "the field border also applies to … the three selects": no word on the option rows of an open list (P-13) — a changed passage (AC-2)                                                                                                                                                                                                                                             |
| GF-1, GF-2, GF-3, GF-11, GF-13   | lines 211–213, 221, 223                                                                                 | Tab order / visible focus / Enter in Name to the Project select (Create from the Goals List)                                                                                                                                                                                                                                                                                     |
| GF-7                             | line 217                                                                                                | Safari exception "(Enter in Chrome and Firefox; Space or Arrow Down in Safari)", "Safari keeps it closed", "not opened on Enter in Chrome or Firefox" → removed (AC-1); F-6 Firefox Ctrl+Enter note                                                                                                                                                                              |
| GL-1, GL-4, GL-5, GL-10          | lines 231, 234–235, 240                                                                                 | GL-4 same Safari exception; GL-5 "record in words whether the list opens or the filter changes … Windows is `not run`"                                                                                                                                                                                                                                                           |
| Re-run tables                    | lines 270–292                                                                                           | pattern for a new "Re-run (US-03-19-ops)" table with columns and `n/a` reasons                                                                                                                                                                                                                                                                                                   |
| §6 Results template              | lines 294–310 (line 304 per-pass paragraph; line 307 GL-5 Windows `not run`)                            | add the US-03-19-ops paragraph; the GL-5 line per Q3                                                                                                                                                                                                                                                                                                                             |
| Previous pass (US-03-15-ops)     | `docs/stories/epic-03/US-03-15-ops/implementation.md` → Results template                                | 2026-12-07, owner; Chrome 158.0.8127.91, Firefox 161.0, Safari 27.2; all re-run rows met except F-6 (GF-7 run 1 and GF-8, Firefox Ctrl+Enter, no new story); kept Not run GL-5 on Windows. Kept results otherwise: US-03-13-ops 2026-12-04, EPIC-02 US-00-18-ops 2026-12-02                                                                                                      |
| Previous checks                  | same file, K-1…K-12                                                                                     | grep / `diff` / `prettier --check` checks on the runbook text plus the owner's pass (K-11) and the Not met routing (K-12): a reusable verification shape                                                                                                                                                                                                                         |
| `Select` (US-03-18-web, spec v5) | `apps/web/src/components/ui/select.tsx`, `hooks/use-select.ts`, `components/ui/select-search-field.tsx` | consumed contract: spec AC-1 (Enter / Shift / Alt / Space / ↑ ↓ open, held Enter once, printable key prevented), AC-2 (filters: open changes nothing), AC-3 (choose, Escape, Tab / Shift+Tab close and move on, Home / End, typeahead), AC-4 (Enter in Name → select; Ctrl/Cmd+Enter submits), AC-5 (`field-focus`, no ring on the trigger), AC-7 (search field), P-1, P-6, P-13 |
| Search threshold                 | `apps/web/src/lib/utils/select-search.ts` (`SELECT_SEARCH_THRESHOLD = 8`, `options.length > 8`)         | Project filter searchable from 8 Projects ("All" and archived count); Create Goal Project select from 9 Active Projects; Status (3) and Priority (4) never                                                                                                                                                                                                                       |
| Callers                          | `features/goals/components/goal-fields.tsx`, `goal-filter-bar.tsx`                                      | the only two `Select` users: Create Goal Project and the three Goals List filters; search field named "Search projects…" on both Project selects                                                                                                                                                                                                                                 |
| US-03-18-web MC-1                | its `tests.md`, `review.md` F12                                                                         | real-browser check (≥ 9 Projects) recorded `not met`, not made; this pass is the recorded browser evidence for the keyboard part                                                                                                                                                                                                                                                 |

## Answered by the repository

| #   | Question                                             | Answer                                                                                                                                                                                                         | Source                                          |
| --- | ---------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------- |
| R1  | Does Enter now open the list in Safari?              | Yes, all three; the Safari exception goes and "not opened on Enter" in any of the three is `not met`, layer `web`                                                                                              | D-03-40 slice, D-03-46, US-03-18-web AC-1       |
| R2  | What do Arrow keys / Space do on a closed select?    | Open the list, never change the value; so GL-5 gets a definite expected result and a filter change on ↑ / ↓ becomes `not met`, layer `web`                                                                     | US-03-18-web AC-1, D-03-37, 10a                 |
| R3  | Where is the focus while the list is open?           | Inside the list (the option, or the search field when searchable), not on the trigger; "focus stays on the select" in GF-7 (1) / GL-4 (1) holds only after Escape or a choice — the expected text must say so  | US-03-18-web AC-3, AC-7, Keyboard               |
| R4  | Is the closed trigger reached by Tab as before?      | One Tab stop, a `<button type="button" role="combobox">`; Radix's hidden `select` is never a stop. In Safari-default it is a button, so plain Tab may skip it (browser behaviour) and Option+Tab must reach it | 10a Enter rule, spec Accessibility, D-03-09 (2) |
| R5  | Visible focus of the closed select?                  | `field-focus` border, no ring (unchanged look); GF-2 / §4 keep "field border"                                                                                                                                  | US-03-18-web AC-5, D-03-13                      |
| R6  | Visible focus inside the open list?                  | highlighted option `bg-muted` + focus ring; chosen `bg-primary-soft` + trailing check, also with the ring when highlighted; search field `field-focus`                                                         | US-03-18-web P-13, P-12; D-03-13                |
| R7  | Does Tab leave an open list?                         | Tab / Shift+Tab close it without a change and move to the next / previous control (real Tab order → `B`)                                                                                                       | US-03-18-web AC-3; D-03-09 (6)                  |
| R8  | Does a printable key on a closed select change it?   | No (prevented); typeahead works only in the open list                                                                                                                                                          | US-03-18-web AC-1, AC-3                         |
| R9  | Which mark do GF-3 and the new key rows take?        | GF-3 stays `C` (spec-proven: Enter in Name → select, `create-goal-form.spec.tsx`), Chrome only, other columns `n/a`; rows with real Tab order, visible focus, key repeat or typeahead are `B`                  | D-03-09 (6); runbook §1 Marks                   |
| R10 | What happens to a `not met`?                         | names defect and owning layer; becomes a web story by a backlog amend; never fixed here                                                                                                                        | infra/AGENTS.md → Manual verification, D-03-02  |
| R11 | Who runs it, where, how recorded?                    | owner, dev server over HTTPS, before REVIEW; implementor writes the empty template; by exception with header (date, owner, exact versions, dev-tools stop)                                                     | D-03-09 (1), (3), (4); infra/AGENTS.md          |
| R12 | Do unchanged rows run again?                         | No: they keep US-03-15-ops / US-03-13-ops / US-00-18-ops results, named in the results                                                                                                                         | infra/AGENTS.md; story AC-3                     |
| R13 | Can the story touch app code or `docs/design/`?      | No (ops scope); the story writes only the runbook and its artifacts                                                                                                                                            | infra/AGENTS.md → Scope                         |
| R14 | Does the From-a-Project and Edit path have a select? | No (locked text, D-03-36; Edit shows text): their GF-7 runs stay `n/a`, their GF-1 / GF-11 runs keep earlier results                                                                                           | runbook GF-7; D-03-36 via runbook               |

## Questions for the human

### Q1 [scope] — blocking

- **Question:** The search field (shown with more than 8 options) is a new focusable control. Does
  this pass check it, with a new data-prep row that creates enough Projects to reach the threshold?
- **Why it matters:** 12-tests: "the epic's keyboard-pass story checks every new focusable
  control"; infra/AGENTS.md re-runs "the rows of its new groups". Today's P rows give 2 Active
  Projects (Create Goal) and 5 filter options, so no search field appears and the Project selects
  are only checked as short lists. With the extra Projects, GF-7 (2) / GL-4 (2) on a Project select
  change: the open list puts the focus in the field first (Arrow Down to the options, P-6 Enter).
- **Recommended:** yes. A row P-8, after P-7: create 7 Active Projects (e.g. "Search-1"…"Search-7";
  Create Goal 9, filter 12 options). Status and Priority remain the short-list reference; the
  Project selects run searchable. One new row per page (or new steps in GF-7 / GL-4): typing
  narrows and keeps the caret, "No matches", ↓ to the first option and ↑ back, Enter picks the
  first match, Escape / Tab close without a change, the field shows `field-focus`. Extra Projects
  leave every kept row's result valid (T rows are not re-run).

### Q2 [verification] — blocking

- **Question:** Which rows form the final re-run set, and do the new behaviours go into existing
  rows or a new row?
- **Why it matters:** AC-2 says "at least" GF-2, GF-3, GF-11, the Goals List Tab order and visible
  focus; the spec must list the set once.
- **Recommended:** re-run (Create from the Goals List runs only) GF-1, GF-2, GF-3 (`C`, Chrome),
  GF-7, GF-11; GL-1, GL-4, GL-5; §4 Visible focus gains the option rows (R6). Keep GF-13 and GL-10
  results (closed trigger size and place unchanged, US-03-18-web AC-5). Add to GF-7 and GL-4: a
  printable key on a closed select changes nothing (R8); Tab and Shift+Tab on an open list close
  it and move on (R7); the highlighted / chosen option look (R6). Safari-default: GF-1 and GL-1
  smoke runs with Option+Tab reaching the select (R4).

### Q3 [manual]

- **Question:** GL-5 had "Windows is `not run` (the pass runs on macOS)" because a native select
  behaves per OS. Does that line stay now that the select is not native?
- **Why it matters:** the §6 Not run list carries it; it is the only standing `not run`.
- **Recommended:** drop it: Radix handles the keys the same on every OS (R2); the expected result
  becomes "the list opens, the filter does not change, focus in the list".

### Q4 [manual]

- **Question:** F-6 (Firefox Ctrl+Enter does not submit; owner: no new story) now also covered
  GF-7 run 1. With Ctrl+Enter on the Radix trigger bubbling to the form, how is GF-7 (3) Firefox
  recorded?
- **Why it matters:** decides whether a Firefox miss there is a known `not met` under F-6 or a new
  defect.
- **Recommended:** unchanged rule: a miss is listed under F-6, no new story; a submit is `met` and
  noted in words.

### Q5 [scope]

- **Question:** Add the Load More keyboard, throttled and 320 px checks (EPIC_REVIEW F8) to this
  pass?
- **Why it matters:** the backlog leaves them to the human before merging unless the owner adds
  them here; adding them widens the story beyond the select.
- **Recommended:** no, out of scope as the story notes say; they stay with the human at
  EPIC_REVIEW.

## Needs an ADR

None. No ADR Decision binds a runbook-only ops story: ADR-001…020 decide web testing, auth,
IDs, dates, logging, errors, scoping, concurrency, pagination, weeks, names, idempotency, list
reads and formatting; none governs a manual keyboard pass or `docs/runbooks/`.

## Drift

- `docs/design/README.md` lines 105–106 ("A choice from a list is a native `select`") and 334
  ("three native selects") still describe the native select; D-03-40 / D-03-46 and pattern 10a
  supersede them (D-03-40 Promote at US-03-18-web HUMAN_ACCEPTANCE). The runbook follows the
  decisions; stories never write `docs/design/`. Not blocking.
- D-03-09 (2) names six smoke rows; the runbook has eleven (US-03-13-ops added the Goal ones). The
  runbook's list governs the pass; not a conflict of product sources.
