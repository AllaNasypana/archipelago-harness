---
artifact_type: implementation_report
story: US-04-15-ops
layer: ops
version: 3
status: APPROVED
updated_at: 2026-12-11T10:36:54Z
produced_by: ops-implementor
inputs:
  - { path: docs/stories/epic-04/US-04-15-ops/story.md, version: 2 }
  - { path: docs/stories/epic-04/US-04-15-ops/context.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-15-ops/spec.md, version: 2 }
  - { path: docs/stories/epic-04/US-04-15-ops/plan.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-15-ops/tests.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-14-web/spec.md, version: 3 }
feedback:
  - { at: 2026-12-11T10:30:46Z, from: REVIEW, key: implementation_issues }
  - { at: 2026-12-11T10:36:15Z, from: REVIEW, key: implementation_issues }
---

# US-04-15-ops — Implementation

R = `docs/runbooks/keyboard-verification.md`, the only file changed outside the story folder.

## Changes

| R part                               | Change                                                                               | AC         |
| ------------------------------------ | ------------------------------------------------------------------------------------ | ---------- |
| header, §1                           | rules, purpose, US-04-15-ops scope, sixteen smoke rows, "P-3 to P-13"                | AC-1, AC-3 |
| §3                                   | P-3 past-Deadline clause dropped; P-9 to P-13 (P-13 owner-only SQL); D-04-18         | AC-6       |
| §4                                   | DatePicker, Contributions controls; "only CA-11 runs at 320 px"; CL-11 sticky header | AC-1, AC-5 |
| §5 GF-1, 2, 6, GL-6, GD-1..4, 10..12 | re-run texts                                                                         | AC-2       |
| §5 CL, CA, CE, CX, CG                | 35 rows; `C` rows cite specs; CL-6 cites CON-AC-37, CON-AC-38, D-04-15, D-03-48      | AC-1, AC-5 |
| §5 Re-run table, §6                  | re-run table; group list, landings, CA-11 line, item 5                               | AC-3 to 5  |

## Deviations from the plan

None. Packet labels (R8 to R14) are cited by their source IDs.

## Green run

`tests.md` check script, repository root: K-1 to K-9 all `exit=0`. `pnpm format:check` exit 0.
`pnpm lint`, `typecheck`, `test` not run: no code or workflow file changed.

## Check repairs

None.

## Manual checks

| AC         | Check | Result | Date / environment                                                  | Evidence                                    |
| ---------- | ----- | ------ | ------------------------------------------------------------------- | ------------------------------------------- |
| AC-1, AC-3 | M-1   | met    | 2026-12-11; macOS, Chrome 158.0.8127.91, Firefox 161.0, Safari 27.2 | Results 2: group lines, landings, smoke     |
| AC-4       | M-2   | met    | 2026-12-11; same                                                    | Results 3, 4: F-6 only; Not run none (GD-1) |
| AC-5       | M-3   | met    | 2026-12-11; same                                                    | Results 2: CA-11 line                       |

## Left for the human

None; the owner ran the pass.

## Notes for review

- **Owner attestation (2026-12-11):** versions unchanged; all groups met; Firefox CA-6 Ctrl+Enter miss (F-6); CA-11 usable, no horizontal scroll; dev-tools Tab stop "no". Asked row by row what the focus did for GF-1 (Deadline stop), GF-6, GL-6, CL-6, CL-7, CL-8, CL-10, CE-2 and CX-2, the owner answered (translated from Ukrainian): "everything is as in the runbook's expected text, the same in all browsers". On GD-1 the owner chose "Shown, not a Tab stop".
- **Owner, after the second review:** asked whether in Chrome, Firefox and Safari they saw R's CG-1 to CG-3 expected results (CG line below): "Yes, as expected".
- Kept results (not re-run): US-03-19-ops and US-03-15-ops 2026-12-07; US-03-13-ops 2026-12-04; EPIC-02 US-00-18-ops 2026-12-02.
- F-6 is known (GF-7 (3) / GF-8), layer `web`; no new story.

## Results (owner's results, 2026-12-11; per R §6)

1. **Header:** 2026-12-11; role `owner`; Chrome 158.0.8127.91; Firefox 161.0; Safari 27.2 (unchanged, owner); dev-tools Tab stop seen: no (owner).
2. **Group lines** (Chrome, Firefox, Safari-on unless stated; Safari-default per its column):

| Group  | Chrome, Firefox, Safari-on                                      | Safari-default       |
| ------ | --------------------------------------------------------------- | -------------------- |
| CL     | met; landings CL-6, CL-7, CL-8, CL-10 below; CL-12 `C` (Chrome) | CL-1 smoke met       |
| CA     | met; Firefox met except CA-6 (F-6); CA-5, CA-12 `C` (Chrome)    | CA-1 to 3, CA-7 met  |
| CE     | met; landing CE-2 below; CE-4 `C` (Chrome)                      | `n/a`                |
| CX     | met; landing CX-2 below; CX-3 `C` (Chrome)                      | `n/a`                |
| CG     | met; CG line below; CG-4 `C` (Chrome)                           | `n/a`                |
| GF     | met; landings GF-1, GF-6 below                                  | GF-1 smoke met       |
| GL     | met; landing GL-6 below                                         | `n/a`                |
| GD     | met; GD-1 Overdue below                                         | GD-1 smoke met       |
| Re-run | met                                                             | GF-1, GD-1 smoke met |

Landings: R's expected texts the owner confirmed, same in Chrome, Firefox, Safari-on; not the owner's wording (as US-03-19-ops):

- GF-1: Deadline is one Tab stop, a button with the field border and no ring, between Description and Cancel.
- GF-6: Enter on Deadline opens the calendar on the chosen day if today or later, else on today, focus on today; never moves on or submits; days before today dimmed, not choosable on Create and on a changed Edit (D-04-18); a stored past Deadline stays shown on Edit, dimmed; Clear removes it; Enter on a day chooses and closes, focus on Deadline; Ctrl+Enter submits once.
- GL-6: Clear filters (bar, then "No goals match these filters") removes itself; focus on the Status select.
- CL-6: (1), (2) filters removed, Clear gone, focus on From; (3) Back, Forward, Cmd+R show the URL's filters, focus never moves to From.
- CL-7: busy label kept, focus stays; after the last page focus on the first new row's Goal link.
- CL-8: at once, no dialog, no toast; the busy button keeps focus, then the page title; the row gains Edit and Delete; G-Both's row before: Restore Project only.
- CL-10: saved line under the filters; Show that week removes it, focus on From; Close: focus on Add Contribution.
- CE-2: cross-week line names both weeks, not a stop; closed, no toast; focus on the page title.
- CX-2: row gone, no toast, focus on the page title.
- CG: CG-1 on G-Active, after the page actions Tab reaches Add Contribution, then View all; Enter on View all opens the Contributions list filtered on G-Active. CG-2 on the Completed Goal G-Full: no Add Contribution, the section has no Tab stop. CG-3 on G-Archived, G-Gamma, G-Both: View all only.
- GD-1 Overdue: reused account with a stored past Deadline on G-Active; the badge was shown and Tab skipped it (owner).
- CA-6: Chrome and Safari-on submit once on Ctrl+Enter and on Cmd+Enter; Firefox on Cmd+Enter only (F-6).
- CA-11 at 320 px (M-3), each column, from the list and from G-Active's Goal Details: usable yes; horizontal page scroll no.

3. **Not met list:** F-6 (CA-6), Firefox, Add Contribution dialog from the Contributions list, 1280 px: Ctrl+Enter does not submit; Cmd+Enter submits once. Layer `web`.
4. **Not run list:** none (GD-1 Overdue was shown, item 2).
5. No credential, email, hostname, UUID or screenshot recorded.

## Feedback addressed

- **F1 (narrowed):** Results 2 has a CG line (CG-1, CG-2, CG-3), R's expected texts the owner confirmed for Chrome, Firefox and Safari ("Yes, as expected", Notes); the CG cell points to it.
- **F4:** no change; the review names none.
