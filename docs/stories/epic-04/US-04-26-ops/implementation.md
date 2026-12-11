---
artifact_type: implementation_report
story: US-04-26-ops
layer: ops
version: 3
status: APPROVED
updated_at: 2026-12-11T21:30:00Z
produced_by: ops-implementor
inputs:
  - { path: docs/stories/epic-04/US-04-26-ops/story.md, version: 2 }
  - { path: docs/stories/epic-04/US-04-26-ops/context.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-26-ops/spec.md, version: 2 }
  - { path: docs/stories/epic-04/US-04-26-ops/plan.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-26-ops/tests.md, version: 2 }
---

# US-04-26-ops: Implementation

## Changes

| File                                     | Change                                                                                                                                            | AC               |
| ---------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------- |
| `docs/runbooks/keyboard-verification.md` | Rules, history, §1; P-14; CA-1, 2, 4, 6, 7, 10, 11, CE-1, CG-1 amended; CL-13 added; five citations re-pointed; "Re-run (US-04-26-ops)" table; §6 | AC-1, AC-2, AC-3 |

## Deviations from the plan

None. CL-13 is one table row with steps (1) to (6) inline, as the plan requires. The script now runs from tests.md → "Check script", not `infra/checks/`.

## Green run

- Check script from `tests.md` v2 (run with `bash` from the repository root): exit 0, 77 PASS, 0 FAIL, ALL PASS.
- `pnpm format:check`: exit 0. `prettier --write` ran on the runbook only.
- Re-run after the owner's answers were recorded: script exit 0, ALL PASS; `pnpm format:check` exit 0.

## Check repairs

None.

## Manual checks

The owner answered in chat; see Notes and Results.

| AC   | Check                                                        | Result | Date / environment                                      | Evidence                             |
| ---- | ------------------------------------------------------------ | ------ | ------------------------------------------------------- | ------------------------------------ |
| AC-4 | M-1: re-run table, three browsers; Safari-default CA-1, CA-2 | met    | 2026-12-11; macOS, Chrome 158, Firefox 161, Safari 27.2 | Results 2, 3                         |
| AC-5 | M-2: CA-11 at 320 px, both entry points, per column          | met    | 2026-12-11; same                                        | Results 3: Q1, Q2                    |
| AC-6 | M-3: Not met list, or "none"                                 | met    | 2026-12-11; same                                        | Results 4: none; CA-6 Firefox is F-6 |

## Left for the human

None; the owner ran the pass.

## Notes for review

Runbook text only. CA-3 and CE-3 are not re-run (spec Open points).

- **Owner attestation (2026-12-11, chat, translated from Ukrainian):** browser versions unchanged since the US-04-15-ops pass of 2026-12-11; build commit 688cf5c; dev-tools Tab stop seen: no. S-1 to S-4 done as described; P-14 done, Project select as the runbook expects, owner-confirmed (runbook text). CA-11 at 320 px was asked separately per entry point (Results 3); only the owner's answers are recorded.

## Results (owner's results, 2026-12-11; per runbook §6)

1. **Header:** 2026-12-11; role `owner`; Chrome 158.0.8127.91; Firefox 161.0; Safari 27.2 (unchanged, owner); build commit 688cf5c; dev-tools Tab stop seen: no.
2. **Group lines** (Chrome, Firefox, Safari-on; Safari-default per its column):

| Group | Chrome, Firefox, Safari-on                                    | Safari-default                     |
| ----- | ------------------------------------------------------------- | ---------------------------------- |
| CL    | met (CL-13, owner-confirmed runbook text; landings below)     | `n/a`                              |
| CA    | met; Firefox met except CA-6 Ctrl+Enter (F-6); landings below | CA-1 met, CA-2 met with Option+Tab |
| CE    | met (CE-1, owner-confirmed runbook text)                      | `n/a`                              |
| CG    | met (CG-1, owner's words below)                               | `n/a`                              |

Observations (owner's words unless marked "owner-confirmed (runbook text)"):

- CA-1: opening Add Contribution by keyboard puts the focus on the Project select.
- CA-2: met; the whole form can be filled by keyboard.
- CA-4 (dialog Add Contribution from the list), same in all three browsers: (a) Enter opens the Project list and saves nothing: yes. Item 1: with no Project chosen, choosing a Goal pulls the right Project into the Project select. Item 2: with a Project chosen, the Goal list holds only that Project's Goals. Item 3: with a Goal chosen, choosing another Project resets the Goal ("Select a goal"); after the Project is chosen the focus is on the Project select. Date: Enter on the field opens the calendar, arrows move through it, Enter picks the date and closes it, focus back on the Date field; the calendar panel has no Clear button. Over-24 h warning: the message appears; Tab does not stop on it.
- CA-6: Ctrl+Enter submits once in Chrome and Safari-on; in Firefox it does not submit (F-6, EPIC-11). Cmd+Enter submits once in all three. Holding Enter on Add Contribution creates exactly one entry in all three.
- CA-7, owner-confirmed (runbook text): untouched Esc closes, focus on Add Contribution; with only Search-1 chosen, Esc shows Unsaved Changes with focus on Stay on Page; Stay returns to the form with the value kept; Discard Changes closes, focus on Add Contribution.
- CA-10 (from G-Active's Goal Details): focus on the Hours field after opening; Project and Goal are plain text and Tab does not pass through them; after a save the focus is on the Add Contribution button.
- CE-1, owner-confirmed (runbook text): "Edit Contribution", focus on Date; Project and Goal are text, Tab order Close, Date, Hours, Minutes, Note, Cancel, Save Changes; Esc untouched returns the focus to that Edit.
- CG-1: on Goal Details Tab goes Edit, Archive, the link to the Project, Add Contribution, View all; Enter on View all opens the list with the matching Project in the Project filter and the matching Goal in the Goal filter.
- CL-13: (1) Tab order and filter values as the runbook: yes; (2) the Goal filter lists Alpha's Goals only, archived ones "(archived)": yes; (3) to (5) Back returns to Goal Details, Forward and Cmd+R keep the filters, focus not moved to From: yes (all owner-confirmed, runbook text); (6) after View all from G-Gamma the Project filter shows the Project's name with "(archived)" in brackets, and the Goal filter shows the name of the matching Goal (owner's words).
- Safari-default: CA-1 met; CA-2 met with Option+Tab. Pressing Tab without Option does nothing.

3. **CA-11 at 320 px** (locale `en` per S-4), asked separately per entry point; the owner answered "yes" to each question:
   - From the Contributions list: dialog usable (the entry saved), every field reached by Tab, no horizontal page scroll: yes, in Chrome, Firefox and Safari (Tab highlighting on).
   - From G-Active's Goal Details: the same: yes, in Chrome, Firefox and Safari.
   - Additional owner observation, unprompted, outside the CA-11 result cells: at 320 px there is no horizontal scroll in all browsers (Contributions, Goal Details) in both uk and en. The runbook requires locale `en`, so the `uk` part is a note only.
   - After filling the form by keyboard and saving, the focus is on the Add Contribution button (owner's words).
4. **Not met list:** none. The Firefox Ctrl+Enter miss on CA-6 is listed under F-6 only (layer `web`, EPIC-11).
5. **Not run list:** none stated; rows outside the Re-run table keep their earlier results (runbook §1).
6. No credential, email, session value or hostname recorded.
