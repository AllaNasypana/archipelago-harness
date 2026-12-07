---
artifact_type: implementation_report
story: US-03-13-ops
layer: ops
version: 3
status: APPROVED
updated_at: 2026-12-05T10:32:32Z
produced_by: ops-implementor
inputs:
  - { path: docs/stories/epic-03/US-03-13-ops/story.md, version: 2 }
  - { path: docs/stories/epic-03/US-03-13-ops/context.md, version: 1 }
  - { path: docs/stories/epic-03/US-03-13-ops/spec.md, version: 1 }
  - { path: docs/stories/epic-03/US-03-13-ops/plan.md, version: 1 }
  - { path: docs/stories/epic-03/US-03-13-ops/tests.md, version: 1 }
  - { path: docs/stories/epic-03/US-03-12-web/spec.md, version: 3 }
feedback:
  - { at: 2026-12-04T15:19:21Z, from: IMPLEMENTATION, key: partial }
  - { at: 2026-12-05T10:24:42Z, from: REVIEW, key: implementation_issues }
---

# US-03-13-ops: Implementation

## Changes

| File                                     | Change                                                                                  | AC      |
| ---------------------------------------- | --------------------------------------------------------------------------------------- | ------- |
| `docs/runbooks/keyboard-verification.md` | Rules line, §1 smoke rows, §3 P-3..P-7, §4, §5 GF/GL/GD/GP + Re-run, §6; GF-7 text (v3) | AC-1..5 |
| this file                                | Results template; owner's results; GP observation, GF-7 reclassified (v3)               | AC-1..4 |

## Deviations from the plan

- GF-7 expected text: "does not submit" (spec) → a submit is the browser's implicit submission. Owner, after REVIEW: "fix the runbook text, this is browser behaviour" (spec → Failure, ops amend). No app change.
- P-4: `app.goals.progress` is a column (plan A2).

## Green run

Re-run 2026-12-05, repository root, all as expected: K1a 6, K1b 2, K1c 1 / 0, K1d 1 / 2, K2a 15, K2b 1 / 1, K2c 1 each, K3a 10 / 12 / 4, K3b 1 / 1, K3c no output, K4a 2, K5a 5, K5b 1 / 1, K5c `prettier --check` (runbook, this file) exit 0. `pnpm lint` / `typecheck` / `test` not run: no code or tooling file changed.

## Check repairs

None.

## Manual checks

Owner's pass, 2026-12-04, macOS local dev; versions in the results header below.

| AC   | Check | Result | Evidence                                                                                                          |
| ---- | ----- | ------ | ----------------------------------------------------------------------------------------------------------------- |
| AC-1 | K1m   | met    | Header (3 versions, dev-tools no); group lines in 4 columns; Re-run beside 2026-12-02; no column wholly `not run` |
| AC-2 | K2m   | met    | GF line per column covers the (F) runs; GF-1 date parts, GF-7 in words; Firefox Ctrl+Enter under F-6              |
| AC-3 | K3m   | met    | GL, GD, GP lines with observations (GP bullet); GL-5 on Windows `not run` with reason and who                     |
| AC-4 | K4m   | met    | Not met list: F-6 (GF-8) with defect and layer; owner: no new story                                               |
| AC-5 | K5m   | met    | Setup note "done as written, G-Full shows 100%"; G-Gamma / G-Both corroborated by GD-10, GD-11 `met`              |

## Left for the human

- F-6 stays the open Ctrl+Enter rule decision (owner: "leave as is, no new story").
- `HUMAN_ACCEPTANCE`: promote the §4 convention and the re-run rule to `infra/AGENTS.md` (review P1, P2).

## Notes for review

- GP bullet is the owner's words only: it does not name Delta or the empty block's primary style. Cancel back to the Project is GF-10 (from a Project), reported met.

## Feedback addressed

- R1: GP bullet from the owner's words (GP-2..GP-4); K3m cites it.
- R2: Safari-default GF reads `met`.
- R3: owner chose the runbook fix; GF-7 row amended, off the Not met list; no web story.

## Results template (owner fills; by exception)

**Header:** check date: 2026-12-04; role: owner; Chrome: 158.0.8127.91; Firefox: 161.0; Safari: 27.2; dev-tools Tab stop seen (yes / no): no; setup note (P-3..P-7 done once before archiving Gamma; G-Full 100%; no id recorded): done as written, G-Full shows 100%.

| Group  | Chrome | Firefox         | Safari-on | Safari-default |
| ------ | ------ | --------------- | --------- | -------------- |
| GF     | met    | met except GF-8 | met       | met            |
| GL     | met    | met             | met       | met            |
| GD     | met    | met             | met       | met            |
| GP     | met    | met             | met       | n/a            |
| Re-run | met    | met             | met       | V-1 met        |

Observations in words (the same in Chrome, Firefox and Safari-on unless a browser is named):

- GF-1: the Tab order is as expected; the Deadline stops are dd, mm, yyyy, then the calendar icon.
- GF-7: the Project select opens only with Arrow Up / Arrow Down and Space. Enter on it does not open it: the form is submitted (a Goal is created when the required fields are filled, validation errors are shown otherwise); browser behaviour.
- GF-8: Chrome, Safari-on and Safari-default submit once on Ctrl+Enter and once on Cmd+Enter. Firefox submits only on Cmd+Enter.
- GL-2: the accessibility panel of each browser, Safari included, shows the table name, the `th scope="col"` headers and the Goal name as the row header.
- GL-4, GL-5: the Status, Project and Priority selects open only with Arrow Up / Arrow Down and Space; an arrow key on a closed select opens the list. Focus stays on the select.
- GL-6: after Enter on Clear filters the control is removed and the focus leaves the page (no element holds it).
- GD-8, GD-9: after the confirmation, and after Reopen Goal and Restore Goal, the focus is on the page title (`h1`), which shows a frame around it in every column, Safari-default included.
- GD-1: the form accepted a past Deadline for G-Active, so the Overdue part of the row ran.
- GP: on Project Details of an archived Project there is no Create Goal button; on active Projects it is there and reached by keyboard. Create Goal opens the Create Goal page with that Project preselected, and the Project can still be changed. GP-4: every focused element is visible, the page scrolls to it.
- Re-run M-4, M-5: on the language menu button Enter, Space and Arrow Down open the panel; the arrows and Enter choose a language; the panel closes, the focus is on the menu button and the UI language has changed.
- Re-run M-9: the EN / УКР toggle switches by keyboard and the focus stays on the chosen option.
- Re-run D-7c: on a changed Create or Edit form of a Project or a Goal, switching the language by keyboard opens Unsaved Changes with the focus on Stay on Page; pressing it closes the dialog and the focus returns to the language control.
- Re-run V-1: Tab stops on Edit, Archive, Create Goal, then the Goal Name links of the Goals section (the first column); Safari-default does the same with Option+Tab.
- Re-run V-2: Tab stops on Restore, then the Goal Name links of the Goals section; no Edit.
- Safari-default: plain Tab stops on Name, Project (Create only), Description and Deadline in the forms and on no control of Goal Details; Option+Tab reaches every control in the expected order in GF, GL and GD.

The Re-run line sits beside the unchanged 2026-12-02 results of US-00-18-ops.

**Not met list:** ID, row, column, page and width, defect, owning layer (a Firefox Ctrl+Enter miss is listed under F-6).

- F-6 (GF-8), Firefox, Create Goal and Edit Goal at 1280 px: Ctrl+Enter does not submit; Cmd+Enter submits once. Layer `web`, no new story.

**Not run list:** ID, row, column, reason, who can run it.

- GL-5 on Windows: not run, the pass runs on macOS (AC-1); anyone with a Windows machine can run it.

No Goal row runs at 320 px; the US-03-04-web 320 px hand-off is not checked by this pass. No screenshot, credential, hostname or UUID.
