---
artifact_type: review
story: US-05-07-ops
layer: ops
version: 2
status: APPROVED
updated_at: 2026-12-12T23:23:28Z
produced_by: story-reviewer
inputs:
  - { path: docs/stories/epic-05/US-05-07-ops/story.md, version: 2 }
  - { path: docs/stories/epic-05/US-05-07-ops/context.md, version: 1 }
  - { path: docs/stories/epic-05/US-05-07-ops/spec.md, version: 2 }
  - { path: docs/stories/epic-05/US-05-07-ops/implementation.md, version: 5 }
  - { path: docs/stories/epic-05/US-05-03-web/spec.md, version: 4 }
verdict: PASS
---

# US-05-07-ops — Review

## Verdict

PASS. The runbook edits match spec v2. Every check passes. The recorded pass now gives an observation
in words for every row the earlier review raised. The two `not met` (D-2, D-3) are recorded as web
defects, as AC-3 requires.

## Previous findings (v1)

| #   | Status   | Where it is resolved                                                                                                                                                            |
| --- | -------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| F1  | resolved | implementation.md:66: PR-20 (2) and (3) are recorded per Chrome and Firefox: the question on Back, the state after Stay, the focus target. Safari (2) and (3) are `n/a` per §4. |
| F2  | resolved | implementation.md:68-69: PR-22 and PR-23 are recorded with an explicit "all three, en and uk", plus the PR-22 layout facts and the five PR-23 states.                           |
| F3  | resolved | implementation.md:70-72: G-Active's history has rows, so there is no empty block, and the order of GD-1, GD-2 and CG-1 matches the re-stated §5 text in all three browsers.     |
| F4  | resolved | Not run list: none. NR-1 to NR-11 are closed by owner answers.                                                                                                                  |
| F5  | resolved | The slider look is moved to "Left for the human" as an owner request. It is no longer a `not met`.                                                                              |
| F6  | resolved | PR-6, P-16 and PR-21 are recorded per column. PR-21 names the focus target and the Back result.                                                                                 |
| F7  | resolved | A heading "Owner attestation" now exists and states the "yes" convention.                                                                                                       |

## Checks

| Command                                           | Exit | Result                                                                                                                                  |
| ------------------------------------------------- | ---- | --------------------------------------------------------------------------------------------------------------------------------------- |
| `pnpm db:up`                                      | 0    | containers up                                                                                                                           |
| `pnpm --filter @archipelago/api prisma:generate`  | 0    | generated                                                                                                                               |
| `pnpm --filter @archipelago/web prisma:generate`  | 0    | generated                                                                                                                               |
| `pnpm format:check`                               | 0    | all files use Prettier style                                                                                                            |
| `pnpm turbo run lint typecheck test build`        | 0    | 12/12 tasks, replayed from the cache: api 3053 passed, web 10593 passed. The 3 web lint warnings are pre-existing and outside the diff. |
| `node scripts/pattern-check.mjs fcaf96c`          | 0    | nothing found (0 app files changed)                                                                                                     |
| `git diff fcaf96c -- apps packages infra .github` | -    | empty: no app or infra change                                                                                                           |

## AC coverage

| AC   | Test                                                                                                                                                                                                                                                                                                                                                                                           | Passing                                                       |
| ---- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------- |
| AC-1 | Runbook §5 `### PR - Progress` (line 381). PR-1 to PR-21 match spec → Verification. All 8 rows of the Deferred rows table map to PR rows.                                                                                                                                                                                                                                                      | yes                                                           |
| AC-2 | PR-22 and PR-23 run at 320 px, in `en` then `uk`. They are named in §4 (line 135) and §6 item 5 (line 512).                                                                                                                                                                                                                                                                                    | yes; the pass recorded them as met in every column and locale |
| AC-3 | implementation.md → Manual checks. The header has the dates, the role, the build commit and the owner-confirmed browser versions. There are lines for PR, GD and CG plus the S rows. Safari-default smoke: PR-8 and PR-9 are `not met` (D-2), PR-14 is met. The Not met list (D-2, D-3) gives the §6 item 3 fields and names the layer. The Not run list is empty. The kept results are named. | yes                                                           |
| AC-4 | P-4 (line 97) has no SQL, and P-15 (111) and P-16 (112) are UI only. The save-back paragraph is in §3. No new row uses `psql`; P-13's use predates this story. The owner confirmed P-4, P-15 and P-16.                                                                                                                                                                                         | yes                                                           |

## Findings

| #   | Severity     | Part | File:line            | Finding                                                                                                                                  | Fix                                                                                                                   |
| --- | ------------ | ---- | -------------------- | ---------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------- |
| F8  | non-blocking | Ops  | implementation.md:12 | `inputs` pins US-05-03-web `spec.md` at version 5, but the file is at version 4.                                                         | Pin version 4 at the next edit. No content depends on it.                                                             |
| F9  | non-blocking | Ops  | implementation.md:62 | D-3 (Firefox Ctrl+Enter) is the miss the runbook already lists under F-6 (PR-13). The new story may duplicate an existing F-6 follow-up. | At `HUMAN_ACCEPTANCE`, before the backlog amend, check whether F-6 already has a story. If it does, fold D-3 into it. |

## Promote

None. The save-back rule, the throttle and offline conventions, and the per-column empty Goals are rules of this runbook (§3, §4). They are not a pattern that another feature must follow.

## For the human

- Runbook diff: `docs/runbooks/keyboard-verification.md`. It changes the header, §1 scope and the nineteen smoke rows, §3 (P-4, P-15, P-16, save-back), §4 (320 px, control names, throttle and offline), §5 (GD and CG re-stated, PR-1 to PR-23, the Re-run table) and §6. Nothing has changed since the v1 review, and it matches spec v2.
- Defects that become web stories at acceptance:
  - **D-2:** Safari-on and Safari-default show no focus ring on the slider (PR-8, PR-9).
  - **D-3:** in Firefox, Ctrl+Enter does not save (PR-13 (1); see F9).
- Owner request: one look for the slider across browsers. It becomes a web story only if you confirm it.
- Residual: PR-20 (2) and (3) and PR-21 are `n/a` in Safari (no throttle; stopping the api unmounts the dialog). Back during a re-read is therefore proved in Safari only by the stale-state Back (PR-20 (1)).
- G-Progress, the G-Empty Goals and their Events stay in the local database for good (D-05-09, D-05-11). You confirmed that the only effect on kept rows is longer Alpha lists.
