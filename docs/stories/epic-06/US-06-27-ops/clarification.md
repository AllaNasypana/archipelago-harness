---
artifact_type: clarification
story: US-06-27-ops
layer: ops
version: 1
status: APPROVED
interview: done
updated_at: 2026-12-22T12:38:45Z
produced_by: story-clarifier
inputs:
  - { path: docs/stories/epic-06/US-06-27-ops/story.md, version: 3 }
---

# US-06-27-ops — Clarification

## Questions

### Q1 [acceptance] — OF-4 restated and re-run with OF-2

- **Status:** answered
- **Question:** Is OF-4 (offline, focus the window, no action) restated to "no page load" and
  re-run with OF-2?
- **Why it matters:** Story AC-3 says every row but OF-2 keeps its result, but M1 of US-00-37-web
  expects OF-4 to show no page load, AC-1 makes every deferred check a row, and `infra/AGENTS.md`
  re-runs every row a fix changed. The runbook still accepts a page load there.
- **Recommended:** Yes. Restate OF-4, make a page load `not met`, run it in the same four runs
  (it is the first step of OF-2), and change AC-3 to "every row but OF-2 and OF-4".
- **Answer:** "Yes, restate and re-run (Recommended)"
- **Decision:** OF-4 is restated to expect no page load (a page load is `not met`) and is run in
  the same four runs as OF-2; AC-3 keeps every row but OF-2 and OF-4.

### Q2 [verification] — OF-1, OF-3, RR-5 and RR-7 keep their results

- **Status:** answered
- **Question:** Do the other rows that pass through the changed listener keep their results: OF-1
  and OF-3 here, RR-5 and RR-7 in `cross-tab-reread-verification.md`?
- **Why it matters:** The fix changed when the re-read refreshes offline and on `online`. All four
  rows were `met` before it, in dev mode, and their expected texts do not change.
- **Recommended:** Keep them, named in the kept results. B3 and the after-Online step of OF-2
  already show the reconnect. Cautious alternative: re-run RR-5 in Chrome and Firefox.
- **Answer:** "Keep all four (Recommended)"
- **Decision:** OF-1, OF-3, RR-5 and RR-7 are not re-run; `implementation.md` names them among the
  rows that keep their earlier results.

## Decisions

- C1 (Q1): OF-4 is restated ("no page load"; a page load is `not met`) and re-run with OF-2 in
  Chrome and Firefox under `next dev` and `next start`.
- C2 (Q2): OF-1, OF-3, RR-5 and RR-7 keep their results and are named as kept.

## Assumptions

- None.

## Out of scope

- Re-running OF-1, OF-3, RR-5, RR-7 or any row other than OF-2 and OF-4 (C2).
- Fixing a defect the pass finds (AC-4); any app code.

## Needs an ADR

- None.

## Spec checklist

Files: `docs/runbooks/keyboard-verification.md` (OF-2 and OF-4 restated with server modes, the
header, scope, Offline bullet, Re-run and Deferred rows tables, the per-pass paragraph) and the
recorded pass in `implementation.md`; the `next start` step for a signed-in run (R3: build from
`40e11f8` or later, `APP_ORIGIN` equal to the opened origin, api running); the four runs (R4)
and their steps, with Archive Project's dialog opened before Offline and closed before counting
(R5); what fails a row (R6, R7; OF-4: any page load); the evidence in words, per browser, mode
and action (R8); the observations asked of the owner up front (R9); kept rows named, with OF-1,
OF-3, RR-5, RR-7 (C2); defect handling (AC-4); rollback: revert the runbook edit.

## Story changes

Edits to story.md, applied after confirmation:

- AC-1 changed to: Given `docs/runbooks/keyboard-verification.md`, then OF-2 states the server
  mode it runs under (`next start`, and `next dev` as the earlier pass), OF-4 is restated to
  expect no page load on an offline focus (a page load is `not met`), and every deferred check
  of US-00-37-web is one of their rows.
- AC-2 changed to: Given OF-2 and OF-4, then the owner runs them in Chrome and Firefox (Safari
  `n/a` as for the other offline rows), under `next dev` and `next start`: Offline and focus the
  window with no action (no page load); Archive Project, Restore Goal from a Contribution row and
  Log out offline, then Online; each fails at once with no page load, can be run again, and no
  write request appears after Online.
- AC-3 changed to: Given the results, then `implementation.md` records them by exception, in
  words, under a "Re-run (US-06-27-ops)" heading, and names the rows that keep the results
  US-06-16-ops recorded (every row but OF-2 and OF-4; OF-1, OF-3, RR-5 and RR-7 named).
