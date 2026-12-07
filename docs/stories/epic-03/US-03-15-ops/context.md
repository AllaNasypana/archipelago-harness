---
artifact_type: context
story: US-03-15-ops
layer: ops
version: 1
status: APPROVED
updated_at: 2026-12-06T22:08:58Z
produced_by: context-builder
inputs:
  - { path: docs/stories/epic-03/US-03-15-ops/story.md, version: 2 }
rules:
  - { path: AGENTS.md, commit: d9920eda5a3f }
  - { path: infra/AGENTS.md, commit: ab7923dc1e19 }
  - { path: apps/web/docs/patterns/09a-interactive-elements.md, commit: df58c4f11dba }
  - { path: apps/web/docs/patterns/10a-form-primitives.md, commit: dc66b6860204 }
  - { path: apps/web/docs/patterns/12-tests.md, commit: a520ad4a945a }
---

# US-03-15-ops — Context

## Story in one line

Rewrite the expected results of the keyboard runbook rows that two delivered web fixes changed:
the locked Project on Create Goal from a Project (D-03-36, US-03-14-web) and Enter on a closed
select (D-03-37 as amended for Safari by D-03-40, US-00-21-web). Then the owner re-runs only those
rows in Chrome, Firefox and Safari-on (plus GF-1 in Safari-default), recording results by
exception. Every other row keeps its earlier result. A `not met` becomes a web story; nothing is
fixed here.

## Sources

### docs/product/archipelago-business-requirements.md

#### NFR-005 — keyboard: forms

> - Forms: the Tab order follows the visual order; Enter follows FR-051.

#### NFR-005 — keyboard: browsers

> - Browsers: keyboard operation is verified in the current versions of Chrome, Safari and Firefox.

#### FR-051 — Enter moves to the next field

> - Given a create or edit form, on a page or in a dialog, when the user presses Enter in a single-line field or in a group of options, then the focus moves to the next field of the form and the form is not submitted.

#### FR-051 — Ctrl/Cmd+Enter submits

> - Given any field of the form, when the user presses Ctrl+Enter (Cmd+Enter on macOS) or activates the submit button, then the form is submitted.

#### FR-016 — Create Goal

> - **Acceptance criteria:** From `/goals/create` the Project is chosen manually; from Project Details `/goals/create?projectId=` preselects it; archived/foreign `projectId` never bypasses eligibility.

### docs/epics/EPIC-03_Goals_Management.md

#### GOAL-AC-10

> - **GOAL-AC-10:** Create from Project Details uses `/goals/create?projectId=<id>` and preselects that eligible Project; Create from Goals List requires manual Project selection.

#### Carried over: keyboard accessibility — Browsers

> - **Browsers:** an `ops` story records a keyboard-only pass of the EPIC-02 screens and the header menus in Chrome, Safari and Firefox; the Goal screens are added to it before the epic review. Automated browser tests are considered at EPIC-11.

### docs/stories/epic-03/decisions.md

#### D-03-01 item 6 — no automated browser tests

> Automated browser tests (Playwright) are **not** approved; they are considered at EPIC-11.

#### D-03-02 — keyboard pass as ops stories

> A defect either pass finds becomes a web story (infra/AGENTS.md → Manual verification).

#### D-03-09 (1) — who runs the pass and where

> (1) The implementor writes the runbook checklist and an empty results template; the owner runs the pass before REVIEW on the dev server over HTTPS (README); a Next.js dev-tools Tab stop is ignored and noted once.

#### D-03-09 (2) — columns

> (2) Chrome, Firefox and Safari with "Press Tab to highlight each item on a webpage" on run the full checklist. Default Safari (the setting off) runs six smoke rows with Option+Tab for links and buttons: reach a link, a button and a menu button, the Tab order of a form, the focus loop of a dialog, Escape returns the focus. Its other cells are `n/a`. A plain-Tab skip of a link or button there is browser behaviour; a control Option+Tab does not reach is a defect.

#### D-03-09 (3), (4) — header and recording by exception

> (3) The results header has the check date, the role "owner", the exact versions of the three browsers and dev-tools Tab stop yes / no; no macOS version or Keyboard navigation state. (4) Results are recorded by exception, not per cell: one line per checklist group and column with the result and what was observed; every `not met` (defect, owning layer) and `not run` (reason, who can run it) on its own line; the rows that ask for an observation answered in words. No screenshots. A group line without an observation is not evidence.

#### D-03-09 (5), (6) — `n/a` and marks

> (5) `n/a` joins the vocabulary: the row does not apply to the build or the column, with the reason in the runbook row (F-7). (6) Every row is marked `browser-only` (visible focus, real Tab order, browser Back, key repeat, typeahead, the accessibility panel) or `covered` (a spec proves the logic). `browser-only` rows run in every full column; a `covered` row runs in at least one and may be `n/a` in the others.

#### D-03-13 — visible focus

> Its visible-focus rows expect the ring of D-03-11 / D-03-12 (2px, `#cf6a36`, 1px offset) on buttons, links, pills, the toggle, menu items and the Priority option card, and the `field-focus` border (no ring) on text fields;

#### D-03-36 — Create Goal from a Project locks the Project

> - **Decision:** When Create Goal is opened with a usable `?projectId=` (from the Create Goal button of Project Details or by loading `goals/create?projectId=` directly), that Project is preselected and locked: it is shown as text, the same way Edit Goal shows the Project, and cannot be changed. Replaces "preselected and changeable" (US-03-03-web AC-1, design README → EPIC-03 "Create from a Project", runbook GF-1 and GP-2). An unusable `projectId` and "No active project" stay as delivered (US-03-03-web AC-2, AC-3). GOAL-AC-10 ("preselects") is met either way; the epic is not changed.

#### D-03-37 — Enter on a closed select opens its list

> - **Decision:** Enter on a closed select opens its list and never submits the form, in Chrome, Firefox and Safari, for every select (today the Project select of Create Goal and the Status, Project and Priority filters of the Goals List). Arrow Up, Arrow Down and Space keep working.

#### D-03-37 — runbook GF-7

> runbook GF-7 goes back to "does not submit".

#### D-03-38 — a locked Project archived while Create Goal is open

> - **Decision:** (a). When the submit is refused with `409 project_archived`, the error is shown at the Project, the other values are kept and the Project field becomes the select of the remaining Active Projects with none selected; with none left the select is empty and the error stays.

#### D-03-40 — Safari: Enter on a closed select does not open it

> - **Decision:** Amends D-03-37 for Safari. Safari does not open a native `select` by script (`showPicker()`), so there Enter, Shift+Enter and Alt+Enter on a closed select are prevented — the form is not submitted and the focus does not move — but the list stays closed; Space and Arrow Up / Arrow Down open it. Chrome and Firefox open the list on Enter as D-03-37 says. US-00-21-web is accepted with this limitation.

#### D-03-40 — Affects

> - **Affects:** US-00-21-web, US-03-15-ops (GF-7, GL-4 expect the Safari limitation), the new non-native `Select` story

## Existing code

No ADR decision binds this story (none covers runbooks or manual passes; Playwright stays
unapproved, D-03-01). `dependency_spec` (US-00-21-web spec) is read whole by later stages.

| What                                                                                   | Where                                                                                     | Use                                                                                                                                                                                                                                                                                                                                                 |
| -------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| The shared keyboard runbook (commit `ab7923dc1e19`)                                    | `docs/runbooks/keyboard-verification.md`                                                  | The only file this story edits besides its own artifacts. Touch: Rules line (add D-03-36, D-03-37, D-03-40); §1 "Scope of the … pass" paragraph; rows GF-1, GF-2, GF-3, GF-7, GF-11 (§5 GF), GL-4 (§5 GL), GP-2 (§5 GP); a new "Re-run (US-03-15-ops)" section after the US-03-13-ops one, same table form; §6 template (group lines for this pass) |
| Rows that keep their text                                                              | same file                                                                                 | GF-4…GF-6, GF-8…GF-10, GF-12…GF-15, GL-1…GL-3, GL-5…GL-10, GD-*, GP-1, GP-3, GP-4, P/S rows, every EPIC-02 group                                                                                                                                                                                                                                    |
| Last results of the Goal groups                                                        | `docs/stories/epic-03/US-03-13-ops/implementation.md` → Results template                  | Header: 2026-12-04, owner, Chrome 158.0.8127.91, Firefox 161.0, Safari 27.2, dev-tools Tab stop no. These are the kept results the new results must name (AC-3). Kept Not met: F-6 (GF-8) Firefox Ctrl+Enter. Kept Not run: GL-5 on Windows                                                                                                         |
| What the 2026-12-04 pass saw (the defect now fixed)                                    | same, Observations GF-7, GL-4/GL-5, GP                                                    | GF-7: Enter on the Project select submits the form; GL-4/5: selects open only with arrows and Space; GP: Project "preselected … can still be changed"                                                                                                                                                                                               |
| Precedent for a partial re-run                                                         | runbook §5 "Re-run (US-03-13-ops)", §1 scope paragraph                                    | Same shape for this pass: which rows, which columns, Safari-default cell                                                                                                                                                                                                                                                                            |
| `Select` + `openSelectOnEnter`                                                         | `apps/web/src/components/ui/select.tsx`, `apps/web/src/lib/utils/select-enter-keydown.ts` | One rule for every select (Create Goal Project, Goals List Status / Project / Priority). It is still a native select (10a line 70)                                                                                                                                                                                                                  |
| Locked Project text                                                                    | `apps/web/src/features/goals/components/goal-project-text.tsx`, used by `goal-fields.tsx` | From a Project: the Edit Goal text, not focusable                                                                                                                                                                                                                                                                                                   |
| US-03-14-web spec AC-1, AC-2, AC-4                                                     | `docs/stories/epic-03/US-03-14-web/spec.md`                                               | From a Project: no Project Tab stop, Tab goes Name → Priority; Enter in Name → Priority group; back link and Cancel go to the origin Project; after `409 project_archived` the field becomes a focused select (D-03-38)                                                                                                                             |
| US-00-21-web spec AC-1…AC-4 and "Manual check (A1; re-run by US-03-15-ops GF-7, GL-4)" | `docs/stories/epic-00/US-00-21-web/spec.md`                                               | The steps and expected results this pass must give real-browser evidence for (see Q1)                                                                                                                                                                                                                                                               |
| US-00-21-web implementation → Notes for review                                         | `docs/stories/epic-00/US-00-21-web/implementation.md`                                     | Manual check left `not met` (no real browser; the owner's 2026-12-06 check is not instrumented evidence). Open point: an Enter that chooses in an open list may reopen it ("Chrome sends it to the popup, Firefox unproven. Manual step 2 decides")                                                                                                 |

## Answered by the repository

| #   | Question                                                      | Answer                                                                                                                                                                                                                                                                                                                                                     | Source                                                                                     |
| --- | ------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------ |
| R1  | What do GF-7 and GL-4 expect in Safari?                       | Enter, Shift+Enter, Alt+Enter: no submit, URL and list unchanged, focus stays, and the **list stays closed**; Space / Arrow Up / Arrow Down open it. That is `met`. Opening on Enter is expected only in Chrome and Firefox. A submit or a URL change in any browser is `not met`, layer `web`                                                             | D-03-40 (amends D-03-37; names this story); US-00-21-web AC-1, AC-2                        |
| R2  | Did US-00-21-web end with a non-native listbox (story Notes)? | No. The select is still native, so GL-5 keeps its text and result and does not join AC-2. GF-2 joins only for its from-Project run (no Project select there)                                                                                                                                                                                               | US-00-21-web spec Summary, C1; 10a line 70; D-03-40 (non-native `Select` is a later story) |
| R3  | GF-7 vocabulary                                               | The 2026-12-04 text ("a submit is the browser's implicit submission; browser behaviour is never `not met`") is superseded. A submit on Enter is `not met`, layer `web`                                                                                                                                                                                     | story AC-1; D-03-37 "runbook GF-7 goes back to 'does not submit'"                          |
| R4  | GF-7 scope                                                    | Create from the Goals List only. From a Project it is `n/a` (no select, D-03-36). Edit stays `n/a` (no select)                                                                                                                                                                                                                                             | story AC-2; runbook GF-7                                                                   |
| R5  | GF-1 / GF-11 from a Project                                   | Name → Priority (one stop) → Description → Deadline → Cancel → Create Goal. The Project text is not a Tab stop. GF-11 is the exact reverse. Create from the list and Edit are unchanged                                                                                                                                                                    | US-03-14-web AC-1; D-03-36                                                                 |
| R6  | GF-3 from a Project                                           | Enter in Name (Shift+, Alt+) moves the focus to the Priority group, no submit. From the list it is still Project; from Edit it is still Priority                                                                                                                                                                                                           | US-03-14-web AC-2; FR-051                                                                  |
| R7  | GP-2                                                          | Enter on Delta's empty-block Create Goal opens Create Goal with Delta shown as text, not changeable. Cancel returns to Delta                                                                                                                                                                                                                               | D-03-36; US-03-14-web AC-1                                                                 |
| R8  | GL-4 expected result                                          | Enter on each closed filter select (Status, Project, Priority) opens its list in Chrome and Firefox (Safari: R1). The URL and the list do not change and the focus stays. Choosing an option by keyboard changes the filter and the URL, the list closes, the focus stays, and the field border is visible                                                 | US-00-21-web AC-2, AC-3; D-03-13                                                           |
| R9  | Enter that chooses inside an open list reopens it             | The expected result is "the list closes, the focus stays". A reopen is `not met`, layer `web` (fixed by a web story, not here)                                                                                                                                                                                                                             | US-00-21-web AC-3 and Open points; AC-4; infra/AGENTS.md → Manual verification             |
| R10 | Safari-default                                                | It runs GF-1 only (smoke row, Option+Tab; from a Project the plain-Tab stops lose Project). GF-2, GF-3, GF-7, GF-11, GL-4 and GP-2 are `n/a` there (not smoke rows; GP is `n/a` in Safari-default)                                                                                                                                                         | story AC-3; D-03-09 (2); runbook §1 smoke rows                                             |
| R11 | Where results go and how                                      | In this story's `implementation.md`, by exception. Header with today's date, role owner, the exact current versions and the dev-tools Tab stop. One line per re-run group and column, with observations. Every `not met` / `not run` on its own line. Kept rows are named with "US-03-13-ops, 2026-12-04" (and EPIC-02 rows with US-00-18-ops, 2026-12-02) | infra/AGENTS.md → Recorded pass, later pass; D-03-09 (3), (4); runbook §6                  |
| R12 | Marks of the changed rows                                     | GF-1, GF-2, GF-7, GF-11, GL-4 and GP-2 stay `B`. GF-3 stays `C`; its from-Project case is proved by `features/goals/components/create-goal-form.spec.tsx` ("Enter in Name moves to the Priority group on a locked Project…"), which the row also cites. So it runs in Chrome at least and may be `n/a` elsewhere                                           | D-03-09 (6); runbook §1 Marks                                                              |
| R13 | A `not met`                                                   | Name the defect and the layer `web`. It becomes a web story by backlog amend and is never fixed here. A known Firefox Ctrl+Enter miss stays under F-6                                                                                                                                                                                                      | story AC-4; D-03-02; infra/AGENTS.md                                                       |
| R14 | Load More rows; the future non-native `Select`                | Neither is part of this story. Load More gets a manual check at US-03-16-web / US-03-17-web acceptance (backlog Open questions, option (a), as written). The non-native `Select` story will change GF-7 / GL-4 again                                                                                                                                       | backlog.md Notes "Load More"; D-03-40                                                      |
| R15 | Where the owner runs it                                       | On the dev server over HTTPS, macOS, locale `en`, zoom 100%. Reach each page by keyboard and never click before a Tab row                                                                                                                                                                                                                                  | D-03-09 (1); infra/AGENTS.md; runbook §2, §4                                               |

## Questions for the human

### Q1 [verification] — blocking

- **Question:** US-00-21-web's manual check (its spec says "re-run by US-03-15-ops GF-7, GL-4") has
  three steps: (1) Enter, Shift+Enter, Alt+Enter and a held Enter; (2) choosing an option with
  Enter in the open list does not reopen it; (3) Ctrl/Cmd+Enter on the Create Goal select submits.
  Do GF-7 and GL-4 carry all of these, or only the plain Enter the story ACs name?
- **Why it matters:** That check stayed `not met` (no instrumented evidence). This pass is the only
  real-browser evidence D-03-37 / D-03-40 will get. The open point on step 2 (Firefox unproven)
  is decided only here. It changes the GF-7 and GL-4 action and expected text and the observations
  the results ask for.
- **Recommended:** Yes, all three. GF-7 gets steps 1–3. GL-4 gets steps 1 and 2 (no form to
  submit). Each records in words, per browser, whether the list opened. A reopen in step 2 is
  `not met`, layer `web` (R9).

### Q2 [environments] — non-blocking

- **Question:** Does the pass reuse the local data of the 2026-12-04 pass (Alpha, Beta archived,
  Gamma archived with G-Gamma / G-Both, Delta without Goals, G-Active, G-Full), or re-run S-1 and
  P-1…P-7 on fresh data?
- **Why it matters:** GP-2 needs Delta with no Goals. Under Q1, a Ctrl/Cmd+Enter submit creates a
  Goal in Alpha, and Goal names are unique per Project (epic §2.1), so a reused
  `Run-<browser>-<n>` name from the earlier pass would answer "name taken" instead of submitting.
- **Recommended:** Reuse the data if a quick check shows the P-row states still hold, otherwise
  re-run S-1 and P-1…P-7. Submits of this pass use a new name pattern (e.g.
  `Rerun-<browser>-<n>`) in Alpha, never in Delta or Gamma.

### Q3 [scope] — non-blocking

- **Question:** Beyond the story's minimum (GF-1, GF-2, GF-3, GF-7, GF-11, GP-2, GL-4), should any
  other row be re-run? The candidates are GF-13 (sticky-header Tab path is shorter from a Project,
  expected text unchanged) and GF-6 / GF-10 from a Project (expected text unchanged).
- **Why it matters:** infra/AGENTS.md re-runs every row a fix _changed_. A row whose expected text
  does not change keeps its result (AC-3).
- **Recommended:** No. Exactly the seven rows above plus GF-1 in Safari-default. The others keep
  their US-03-13-ops results, named in the results.

### Q4 [manual] — non-blocking

- **Question:** D-03-38 makes a new state: after `409 project_archived` the locked text becomes a
  focused Project select. 12-tests says "the epic's keyboard-pass story checks every new focusable
  control". Does this pass add a row for it?
- **Why it matters:** Producing it means archiving Delta in a second tab while the form is open,
  then restoring Delta for GP-2. No story AC names it.
- **Recommended:** No new row. It is the same `Select` primitive that GF-7 checks, and its focus
  landing is covered by US-03-14-web specs (AC-4). If the owner wants it, add it as a `B` row run
  last, with Delta restored after.

## Needs an ADR

None.

## Drift

- **story.md AC-1, AC-2 vs D-03-40:** the story (v1) says GF-7 and GL-4 expect Enter "to open its
  list". D-03-40 (decided after, it names this story) wins: in Safari the list stays closed, and
  only Chrome and Firefox open it (R1). The spec writes the Safari limitation into GF-7 and GL-4.
- **Design README (commit `4acc679544fe`) not yet promoted:** EPIC-03 "Create from a Project"
  still says the Project "stays changeable". Foundations → Forms still says Enter is left alone on
  "a native `select`". D-03-36 and D-03-37/40 supersede both. Their promotes were due at
  US-03-14-web and US-00-21-web HUMAN_ACCEPTANCE; pattern 10a was updated (`dc66b68`), the README
  was not. This is not for this story (stories never write `docs/design/`). It is noted for the
  orchestrator / owner before EPIC_REVIEW. The runbook follows the decisions.
