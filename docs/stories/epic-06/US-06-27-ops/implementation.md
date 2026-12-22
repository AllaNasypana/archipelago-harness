---
artifact_type: implementation_report
story: US-06-27-ops
layer: ops
version: 2
status: APPROVED
updated_at: 2026-12-22T14:27:07Z
produced_by: ops-implementor
inputs:
  - { path: docs/stories/epic-06/US-06-27-ops/story.md, version: 3 }
  - { path: docs/stories/epic-06/US-06-27-ops/spec.md, version: 2 }
  - { path: docs/stories/epic-00/US-00-37-web/spec.md, version: 3 }
feedback:
  - { at: 2026-12-22T14:25:38Z, from: HUMAN_INPUT, comment: 'owner report of the four-run pass' }
---

# US-06-27-ops — Implementation

## Changes

| File                                     | Change                                                                                         | AC   |
| ---------------------------------------- | ---------------------------------------------------------------------------------------------- | ---- |
| `docs/runbooks/keyboard-verification.md` | every row of spec → Scope (header, §1, §2 S-5, §4, §5 OF-2 and OF-4, re-run and M1 tables, §6) | AC-1 |

Pass results (AC-2 to AC-4) below.

## Deviations from the plan

None (manual track: no plan).

## Green run

- `pnpm exec prettier --check docs/runbooks/keyboard-verification.md`: exit 0; OF-1 and OF-3 words unchanged (`git diff -w`).
- `node scripts/pattern-check.mjs --gate`: exit 0, nothing found.
- `pnpm format:check`: **exit 1**, one warning, `apps/web/test-results/.last-run.json`, a local Playwright output, not in `git status` and not made by this story.
- `git diff --stat`: no file under `apps/` or `packages/`.
- S-5, the web build and every browser step: not run by the agent.

## Check repairs

None.

## Manual checks

| AC   | Check                             | Result | Date / environment | Evidence       |
| ---- | --------------------------------- | ------ | ------------------ | -------------- |
| AC-2 | OF-2, OF-4: Chrome, `next dev`    | met    | 2026-12-22, local  | run line below |
| AC-2 | OF-2, OF-4: Chrome, `next start`  | met    | 2026-12-22, local  | run line below |
| AC-2 | OF-2, OF-4: Firefox, `next dev`   | met    | 2026-12-22, local  | run line below |
| AC-2 | OF-2, OF-4: Firefox, `next start` | met    | 2026-12-22, local  | run line below |
| AC-3 | "Re-run" section filled           | met    | 2026-12-22         | section below  |
| AC-4 | defects listed with their layer   | met    | 2026-12-22         | none reported  |

## Re-run (US-06-27-ops)

**Header:** check date: 2026-12-22; role: `owner`; Chrome version: 159.0.8154.110 (arm64); Firefox version: 162.0.1 (aarch64); build commit, `next dev`: `40e11f8`; `next start`: `40e11f8` (both owner-confirmed). Two accounts, one per browser. Project used in OF-2 (A): Alpha in Chrome, Focus in Firefox. Archived Goal row in OF-2 (B): G-Archived in Chrome, WF-6 in Firefox.

- **Chrome, `next dev`:** met (by the owner's "no difference" statement). OF-4: page stayed as it was, no document request. A, Archive: error shown, page and dialog kept; second press changed nothing; Cancel closed the dialog. Restore Goal and Log out, each: toast, page kept, second press the same (Log out closed its menu). After Online, A and B each: document requests 0, writes 0, soft refreshes 1. After the reload: G-Archived row "Goal archived", signed in yes, Alpha Active.
- **Chrome, `next start`:** met. OF-4: page stayed as it was, no document request. A, Archive: error shown, page and dialog kept; second press changed nothing; Cancel closed the dialog. Restore Goal and Log out, each: toast, page kept, second press the same (Log out closed its menu). After Online, A and B each: document requests 0, writes 0, soft refreshes 1. After the reload: G-Archived row "Goal archived", signed in yes, Alpha Active.
- **Firefox, `next dev`:** met (by the owner's "no difference" statement). OF-4: page stayed as it was, no document request. A, Archive: error shown, page and dialog kept; second press changed nothing; Cancel closed the dialog. Restore Goal and Log out, each: toast, page kept, second press the same (Log out closed its menu). After Online, A and B each: document requests 0, writes 0, soft refreshes 1. After the reload: WF-6 row "Goal archived", signed in yes, Focus Active.
- **Firefox, `next start`:** met. OF-4: page stayed as it was, no document request. A, Archive: error shown, page and dialog kept; second press changed nothing; Cancel closed the dialog. Restore Goal and Log out, each: toast, page kept, second press the same (Log out closed its menu). After Online, A and B each: document requests 0, writes 0, soft refreshes 1. After the reload: WF-6 row "Goal archived", signed in yes, Focus Active.

Safari-on, Safari-default: `n/a` (no DevTools Offline, runbook §4; owner: not tested).

**Closing rule** (per action): in all four runs each action failed in place, could be pressed again, and left no write and no document request after Online.

- OF-2, Restore Goal (US-06-16-ops): **closed**.
- OF-2, Log out (US-06-16-ops): **closed**.

**Not met list:** none.

**Not run list:** none.

**Kept results:** every row but OF-2 and OF-4. OF-1, OF-3: US-06-16-ops, 2026-12-21, build `881c645`. RR-5, RR-7 (`cross-tab-reread-verification.md`): US-05-20-ops, 2026-12-15, build `7d58358`. Every other row and run: US-06-16-ops and the earlier results runbook §1 names.

## Owner attestation

The agent made no check. Source: the owner's interview in chat, recorded by the harness as the re-entry comment. The run lines are the owner's statements (translated; those that only repeat the expected result are owner-confirmed).

**Owner's words** (paraphrased from Ukrainian; what the run lines do not already say):

- One answer covers every browser and mode; any difference would be written.
- OF-4, Restore Goal, Log out: "no difference between 3000 and 3100".
- A: nothing else appeared in the browser; after Cancel a request appeared in Network. After Online: `_rsc` 1. B: `_rsc` on Contributions 1.
- After the reload also: Chrome's G-Archived is still archived and its Goal Details has Restore Goal. Safari not tested.

**Screenshot readings** (the orchestrator's, stated back to the owner, not objected to; those with a port are from `next start`):

- A: dialog open with "Couldn't archive the project. Try again."; two failed `archive` fetches, no document request; after Cancel Project Details stayed, and the new request was a failed link prefetch of a Goal page (`next-router-prefetch`).
- OF-4 (Chrome): Contributions, Offline, Keep log on, Network panel empty.
- Restore Goal (Chrome, Firefox): toast "Something went wrong. Please try again."; page and badge kept, button enabled; one failed `restore` fetch, no document request.
- Log out (Chrome, Firefox): the same toast; Contributions kept, user still in the header; failed `sign-out` POST, no document request; some failed link prefetches.
- B after Online: Chrome one Contributions `_rsc` GET (about 30 kB) plus sidebar prefetches; Firefox one of about 30 kB plus two small ones, a later screenshot showing `next-router-prefetch` on a small one.

## Left for the human

None.

## Notes for review

- The `next dev` lines rest on the owner's general statement, not on a screenshot. For A she named no 3000/3100 comparison; "a difference would be written" covers it.
- Firefox used the archived Goal WF-6 (Focus), not G-Archived (spec allows another Project; it names no other Goal). The Chrome screenshot shows Contributions from Dec 14 to Dec 27, 2026, wider than one week. Neither changes the test.
- Firefox showed two small `_rsc` GETs; the prefetch header was shown for only one. The count of 1 is the owner's.
- Goal Details offering Restore Goal was reported for Chrome only. Browser versions differ from the earlier passes.
- Of `spec.md` → Failure only the port 3100 sign-in recovery is in the runbook (S-5); Scope names no place for the rest.

## Feedback addressed

- Owner report (HUMAN_INPUT): header, four run lines, closing rule, lists and attestation filled; the four runs, AC-3 and AC-4 moved from `not met` to `met`.
