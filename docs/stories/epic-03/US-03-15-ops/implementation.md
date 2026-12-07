---
artifact_type: implementation_report
story: US-03-15-ops
layer: ops
version: 2
status: APPROVED
updated_at: 2026-12-07T10:55:09Z
produced_by: ops-implementor
inputs:
  - { path: docs/stories/epic-03/US-03-15-ops/story.md, version: 2 }
  - { path: docs/stories/epic-03/US-03-15-ops/context.md, version: 1 }
  - { path: docs/stories/epic-03/US-03-15-ops/spec.md, version: 2 }
  - { path: docs/stories/epic-03/US-03-15-ops/plan.md, version: 1 }
  - { path: docs/stories/epic-03/US-03-15-ops/tests.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-21-web/spec.md, version: 2 }
feedback:
  - { at: 2026-12-07T09:48:16Z, from: IMPLEMENTATION, key: partial }
---

# US-03-15-ops: Implementation

## Changes

| File                                     | Change                                                                                                                                                | AC         |
| ---------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- | ---------- |
| `docs/runbooks/keyboard-verification.md` | Rules line (D-03-36, D-03-37, D-03-40); intro; §1 scope; GF note; rows GF-1, GF-2, GF-3, GF-7, GF-11, GL-4, GP-2; section "Re-run (US-03-15-ops)"; §6 | AC-1..AC-3 |
| this file                                | Results template (owner fills)                                                                                                                        | AC-3, AC-4 |

## Deviations from the plan

- GF-11 text adds "(the Project text is not a Tab stop)": test K-6 greps it, the spec text had no such phrase; same meaning as GF-1.
- Prettier re-padded the pipes of the GF, GL and GP tables (whitespace only; plan Decisions). GL-5 content is identical to HEAD.

## Green run

Re-run at the repository root, 2026-12-07, after the owner's results: K-1..K-8 each exit 0; K-9 `diff` of GL-5 (whitespace-normalised, see Check repairs) exit 0; K-10 `prettier --check` on the runbook exit 0; `prettier --check` on this file: "All matched files use Prettier code style!". `pnpm lint` / `typecheck` / `test` not run: no workflow, tooling or app file changed.

## Check repairs

| Check file | What changed                            | Why it is technical                                          |
| ---------- | --------------------------------------- | ------------------------------------------------------------ |
| K-9        | `tr -s ' '` on both sides before `diff` | Prettier re-pads table pipes; a GL-5 text change still fails |

## Manual checks

| AC   | Check | Result | Date / environment                    | Evidence                                                                         |
| ---- | ----- | ------ | ------------------------------------- | -------------------------------------------------------------------------------- |
| AC-3 | K-11  | met    | 2026-12-07, owner, versions in header | Results template below; all re-run rows met except F-6                           |
| AC-4 | K-12  | met    | 2026-12-07, repository                | F-6 on its own line, layer `web`; diff: runbook, story files, orchestrator files |

## Left for the human

- Owner: `docs/design/README.md` still says "changeable" and "Enter left alone" (spec Out of scope).

## Notes for review

- Wording refines the spec per spec-review F6, F7: "options list", and "options list not opened on Enter in Chrome or Firefox" is `not met`.
- The results were entered on the owner's dictation, given per group ("A" GF-1/2/3/11 project, "B-1..B-3" GF-7 steps, "C" GL-4, "D" GP-2) as met / not met; the observation lines state the expected texts the owner confirmed. GF-7 / GL-4 Safari-on "list opened on Enter: no" is the expected result (D-03-40), so met.
- Dev-tools Tab stop is recorded "no": the owner did not report one, and GF-1 / GF-11 Tab order met.
- F-6 now also covers GF-7 run 1 (Ctrl+Enter on the Project select, Firefox); Cmd+Enter submits. The owner decides at acceptance whether the F-6 story amend needs this row named.

## Feedback addressed

- K-11 not run → met: the owner's 2026-12-07 results are in the template below; Manual checks updated.
- K-12 not run → met: the one `not met` is the known F-6 (spec Out of scope; runbook GF-7, GF-8), defect and layer `web`, no new story; `git diff --stat` shows the runbook, this story's files and `backlog.md`, `story.md`, `docs/workflow/*`, already modified at session start (before this run).
- K-1..K-10 re-run: all exit 0 (Green run); K-9 normalisation recorded under Check repairs.

## Results template (owner fills; by exception)

**Header:** check date: 2026-12-07; role: owner; Chrome: 158.0.8127.91; Firefox: 161.0; Safari: 27.2 (versions unchanged since US-03-13-ops); dev-tools Tab stop seen (yes / no): no.

| Group | Chrome | Firefox                          | Safari-on | Safari-default |
| ----- | ------ | -------------------------------- | --------- | -------------- |
| GF    | met    | met except GF-7 Ctrl+Enter (F-6) | met       | GF-1 smoke met |
| GL    | met    | met                              | met       | n/a            |
| GP    | met    | met                              | met       | n/a            |

Observations in words (the same in Chrome, Firefox and Safari-on unless a browser is named):

- GF-1 (from a Project, Tab order): Name, Priority (one stop), Description, Deadline, Cancel, Create Goal; the Project is text, not a Tab stop. Safari-default reaches the same order with Option+Tab.
- GF-2, GF-3, GF-11: focus visible on every control, the Project text takes no focus; GF-3 (Chrome) Enter in Name moves to the Priority group, no submit; GF-11 the reverse of GF-1 in every browser.
- GF-7 per browser (options list opened on Enter / held Enter reopened / choice reopened): Chrome yes / no / no; Firefox yes / no / no; Safari-on no (stays closed by design; Space or Arrow Down opens it) / no / no. No submit, URL unchanged, focus stays. Run 3: Chrome and Safari-on submit once on Ctrl+Enter and once on Cmd+Enter; Firefox submits once on Cmd+Enter only (Ctrl+Enter miss, F-6).
- GL-4 per browser (same three, for Status, Project and Priority): Chrome yes / no / no; Firefox yes / no / no; Safari-on no (by design) / no / no. Step 1 changes neither URL, filter nor Goals shown; step 2 changes filter and URL, focus stays with its border visible.
- GP-2: Delta's empty block has Create Goal; Enter opens Create Goal with Delta as text, not changeable, not a Tab stop; Cancel returns to Delta.

**Kept results:** every other row and run: US-03-13-ops, 2026-12-04; EPIC-02 groups: US-00-18-ops, 2026-12-02; kept Not met F-6 (GF-8, Firefox Ctrl+Enter); kept Not run GL-5 on Windows.

**Not met list:** ID, row, column, page, one-line defect, owning layer.

- F-6 (GF-7 run 1), Firefox, Create Goal from the Goals List at 1280 px: Ctrl+Enter on the Project select does not submit; Cmd+Enter submits once. Same known defect as GF-8, layer `web`, no new story.

**Not run list:** ID, row, column, reason, who can run it.

- None new; GL-5 on Windows stays as kept above.

No screenshot, credential, hostname or UUID.
