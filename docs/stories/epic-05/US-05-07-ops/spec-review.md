---
artifact_type: specification_review
story: US-05-07-ops
layer: ops
version: 2
status: APPROVED
updated_at: 2026-12-12T20:55:46Z
produced_by: spec-reviewer
inputs:
  - { path: docs/stories/epic-05/US-05-07-ops/story.md, version: 2 }
  - { path: docs/stories/epic-05/US-05-07-ops/context.md, version: 1 }
  - { path: docs/stories/epic-05/US-05-07-ops/clarification.md, version: 1 }
  - { path: docs/stories/epic-05/US-05-07-ops/spec.md, version: 2 }
  - { path: docs/stories/epic-05/US-05-03-web/spec.md, version: 4 }
verdict: PASS
---

# US-05-07-ops — Spec review

## Verdict

PASS — the four blocking findings of version 1 are fixed and the fixes break nothing next to
them. The remaining points need the owner's judgement and are listed as non-blocking.

## Previous findings

| # | Status | Check |
| --- | --- | --- |
| F1 | resolved | PR-13: "changed" is now one step from the opening value. Runs (1) to (3) each start at 70, and every saving run saves 70 back. The no-send run (3) uses Ctrl+Enter and Cmd+Enter at the opening value. The code bears this out: `isBlocked` includes `isSameValue`, and `onSubmit` returns early (`use-update-progress-form.ts` l.99–104, 194). A Firefox Ctrl+Enter miss is routed to F-6. |
| F2 | resolved | PR-20 is split into (1) to (4), each with its own setup (throttle on only for the timed step, a new tab B value 76). The expected results now match US-05-03-web: after the Reload case comes reloaded (focus on the slider) or locked, and after the save re-read comes stale with 76% or locked. The row ends with a save-back and closes tab B. |
| F3 | resolved | PR-21 is `n/a` in Safari, with the reason in the §4 Offline line. The §6 template and the Deferred rows table match it. The deviation from C3 is put to the owner under Open points (see F7). |
| F4 | resolved | Failure now names exactly the rows that use G-Progress. PR-2 (G-Full), PR-3 and PR-4 (G-Empty) and the `C` rows PR-7 and PR-18 are left out, which is correct. |

## Findings

| # | Severity | Area | Spec location | Finding | Fix |
| --- | --- | --- | --- | --- | --- |
| F5 | non-blocking | Faithfulness | Open points (G-Progress, G-Empty) | Carried over and now raised to the owner. The extra Goals in Alpha lengthen the Goal lists and selects behind kept results (GP-1, CL-5, CA-4 (b), GL rows). | Owner: accept at approval, or name the rows to re-check. |
| F6 | non-blocking | Faithfulness | §5 GD-1, CG-1; Open points | Carried over. The re-stated rows make the Details card's Project link a Tab stop (`GuardedLink`), which corrects GD-1's "not a Tab stop". | Owner: accept the correction, or keep the old wording and let the pass decide. |
| F7 | non-blocking | Coverage | PR-21; §4 Offline; Open points | Safari's PR-21 `n/a` departs from approved C3 ("in Safari, stop the api process"). The code supports the departure: a failed page re-read unmounts the dialog (US-05-03-web → UI states). As a result, "Back after Cancel following a `saveFailed`" is checked only in Chrome and Firefox. | Owner: confirm at approval, as the Open point asks. |

## Checked

- Coverage: OK, plus F7. Story AC-1 to AC-4, C1 to C6, A1 and every Spec-checklist item are
  present. All four deferred sets map to PR rows.
- Testability: OK. Every PR row gives its start value, its steps and an observable expected
  result. I checked these claims against the code:
  - the error is checked while typing, and the slider stays at the last valid value (PR-11);
  - the X, fieldset, Note, Banner and actions order produces the PR-9, PR-17 and PR-19 loops;
  - the focus targets for stale, locked and reloaded (`use-update-progress-form.ts` l.128–134).
- Context: OK. I opened the following against their sources, and the quotes match with nothing
  binding beside them:
  - BRD FR-050, the dialog bullet (l.657);
  - FR-051 Ctrl/Cmd+Enter (l.667) and D37 (l.1180);
  - EPIC-05 §3.3 (l.94–99);
  - D-05-09 (decisions.md l.146).
- Faithfulness: OK, except F5 and F6. No requirement is invented. The screenshot asks are turned
  into words, per C6.
- Boundaries: n/a (ops). Only the runbook changes; there is no app code.
- Security: OK. There is no SQL in the new rows, and P-4 loses its SQL. Nothing from the §1
  never-record list is recorded.
- Contract: OK. The cited spec case names are unchanged since version 1, which checked them.
- Design: n/a (ops). The 320 px rows in `en` and `uk` match C4 and FR-045.
- Ops: OK. There is no secret and no pinned version is needed. Rollback is revert, with Events
  kept. Every AC has a named check, and nothing reserved for §7 or §9 is touched.
- Conventions: OK. Marks, columns and `n/a` reasons follow runbook §1 (D-03-09).
- Size and quality: OK. One file, one pass, tables first.
- Risk: OK. `normal` in both the story and the spec.
