---
artifact_type: implementation_report
story: US-03-19-ops
layer: ops
version: 3
status: APPROVED
updated_at: 2026-12-07T20:41:41Z
produced_by: ops-implementor
inputs:
  - { path: docs/stories/epic-03/US-03-19-ops/story.md, version: 2 }
  - { path: docs/stories/epic-03/US-03-19-ops/context.md, version: 1 }
  - { path: docs/stories/epic-03/US-03-19-ops/spec.md, version: 3 }
  - { path: docs/stories/epic-03/US-03-19-ops/plan.md, version: 1 }
  - { path: docs/stories/epic-03/US-03-19-ops/tests.md, version: 1 }
  - { path: docs/stories/epic-03/US-03-18-web/spec.md, version: 5 }
feedback:
  - { at: 2026-12-07T20:27:57Z, from: IMPLEMENTATION, key: partial }
  - { at: 2026-12-07T20:41:21Z, from: REVIEW, key: implementation_issues }
---

# US-03-19-ops: Implementation

## Changes

| File                                     | Change                                                                                                                                                                                  | AC           |
| ---------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------ |
| `docs/runbooks/keyboard-verification.md` | Rules line, intro (D-03-46); §1 pass scope, "P-3 to P-8"; §3 P-8; §4 Visible focus; GF note; GF-1/2/3/7/11, GL-1/4/5 rewritten; new GF-16, GL-11; "Re-run (US-03-19-ops)"; §6 items 2–4 | AC-1–3, AC-5 |

## Deviations from the plan

- §6 item 2 list of landings: GL-5 removed, and GF-16, GL-4, GL-11 added (GL-4 because it now carries the GL-5 answer).
- §3: one sentence after P-3 to P-7 for the failed-P-8 rule.

## Green run

Re-run 2026-12-07 (v3) against the runbook `R`; same results as v1 and v2.

- K-1: both phrases 0. K-2: GF-7 and GL-4 hold "in any of the three", "Tab closes the list"; GF-7 holds "a letter".
- K-3: all eight phrases found (1 each). K-4: `grep -c Windows` = 0.
- K-5: GF-13 and GL-10 equal to 1b09685 (spaces squeezed). K-6, K-7: found. K-8: P-8 "9 options", "12 options"; 2 `B` rows GF-16 / GL-11; "Search projects…"; "P-3 to P-8".
- K-11: all eight kept phrases found (1 each). K-9: `pnpm exec prettier --check R` exit 0.
- K-10: diff only `R` and this story's files. Not run: `pnpm lint/typecheck/test` (docs only).

## Check repairs

None.

## Manual checks

| AC   | Check | Result | Date / environment                                                  | Evidence                                                               |
| ---- | ----- | ------ | ------------------------------------------------------------------- | ---------------------------------------------------------------------- |
| AC-1 | M-1   | met    | 2026-12-07; macOS, Chrome 158.0.8127.91, Firefox 161.0, Safari 27.2 | Results: GF-7 and GL-4 lines (three observations and focus while open) |
| AC-3 | M-2   | met    | 2026-12-07; same                                                    | Results: header (owner-stated dev-tools), kept results, smoke lines    |
| AC-4 | M-3   | met    | 2026-12-07; same                                                    | Not met list: F-6 only (known)                                         |
| AC-5 | M-4   | met    | 2026-12-07; same                                                    | Results: GF-16 and GL-11 line, steps (1) to (5)                        |

## Left for the human

Nothing: the owner ran the pass on 2026-12-07 and the results are below.

## Notes for review

- Prettier re-padded runbook tables (K-5 squeezes spaces); GF-1/2/3/11 keep from-a-Project and Edit text (K-11).
- **Owner attestation:** the owner reported "all met in all three" (every step of GF-16 and GL-11 included), corrected Firefox Ctrl+Enter (F-6), and, shown the lines and the dev-tools "no", replied "all correct, continue" (2026-12-07). The lines restate the runbook's expected texts the owner confirmed (as US-03-15-ops F3).

## Feedback addressed

Re-entry 2026-12-07T20:41:21Z (REVIEW, `implementation_issues`).

- **F1** (M-4, AC-5): GF-16 / GL-11 line now states step (2) (one option, caret stays, "No matches", value unchanged) and GF-16 step (4) (Search-2, focus on the select, no submit), owner-confirmed; no deviation, Not met list unchanged.
- **F2** (M-2, AC-3): header dev-tools Tab stop "no" is stated / confirmed by the owner, not inferred.
- **F3** (non-blocking): the owner confirmed the GF-1/11, GF-7, GL-4 and §4 lines ("all correct, continue").
- **F4:** none needed.

## Results template (owner's results, 2026-12-07)

The owner ran the re-run table in real browsers: all met in all three except Firefox GF-7 Ctrl+Enter (F-6); the lines state the expected texts the owner confirmed.

1. **Header:** check date: 2026-12-07; role `owner`; Chrome: 158.0.8127.91; Firefox: 161.0; Safari: 27.2 (versions unchanged since US-03-15-ops); dev-tools Tab stop seen (yes / no): no (stated by the owner, 2026-12-07).
2. **Group lines:**

| Group | Chrome                     | Firefox                          | Safari-on | Safari-default |
| ----- | -------------------------- | -------------------------------- | --------- | -------------- |
| GF    | met (GF-3 `C`, unit tests) | met except GF-7 Ctrl+Enter (F-6) | met       | GF-1 smoke met |
| GL    | met                        | met                              | met       | GL-1 smoke met |

- P-8: Create Goal Project select 9 options, Project filter 12 options; both lists show the search field.
- GF-1, GF-11: the Project select is one Tab stop each way, no hidden control; from a Project and Edit the Project is text, not a Tab stop. Safari-default reaches the Project select with Option+Tab.
- GF-7 per browser (list opened on Enter / held Enter reopened / choice reopened / focus while open): Chrome, Firefox, Safari-on: yes / no / no / inside the list (search field). No submit, URL and value unchanged; a letter changes nothing; Tab moves to Priority, Shift+Tab to Name. Run 3: Chrome and Safari-on submit once on Ctrl+Enter and once on Cmd+Enter; Firefox submits once on Cmd+Enter only (Ctrl+Enter miss, F-6).
- GL-4 per browser (Status, Project, Priority; same four): Chrome, Firefox, Safari-on: yes / no / no / on an option (Status, Priority), in the search field (Project). Step (1) changes neither URL, filter nor Goals shown; step (2) changes filter and URL once. GL-5 answered here: met.
- GF-16 and GL-11: (1) focus in "Search projects…", caret in the field, field border, no ring; (2) "Search-1": one option, the caret stays and typing continues in the field; "zzz": "No matches", value unchanged; (3) Arrow Down to the first option, Arrow Up back to the field; (4) GF-16: the list closes, the select shows Search-2, focus on the select, no submit; GL-11: one navigation; (5) Escape and Tab close with the value kept, focus on the select / Priority (GL-11: next Tab stop, URL unchanged); reopened field empty.
- §4 Visible focus: Chrome, Firefox, Safari-on: closed select shows the field border, the open list the option looks of §4, buttons and Priority card the ring.
- Safari-default GF-1 and GL-1 smoke: met (Option+Tab reaches each select).
- Kept results: US-03-15-ops 2026-12-07; US-03-13-ops 2026-12-04; EPIC-02 US-00-18-ops 2026-12-02; kept F-6 (GF-8, Firefox Ctrl+Enter, not re-run).

3. **Not met list:** F-6 (GF-7 run 1), Firefox, Create Goal from the Goals List at 1280 px: Ctrl+Enter on the Project select does not submit; Cmd+Enter submits once. Same known defect as GF-8, layer `web`, no new story.
4. **Not run list:** none new.

No screenshot, credential, hostname or UUID.
