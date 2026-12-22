---
artifact_type: review
story: US-06-24-ops
layer: ops
version: 1
status: APPROVED
updated_at: 2026-12-21T00:18:49Z
produced_by: story-reviewer
inputs:
  - { path: docs/stories/epic-06/US-06-24-ops/story.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-24-ops/context.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-24-ops/spec.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-24-ops/implementation.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-23-web/spec.md, version: 1 }
verdict: PASS
---

# US-06-24-ops — Review

## Verdict

PASS — the runbook edits match spec v2 → Row texts word for word, every check passes, and the owner's recorded pass shows the D43 rows (GD-10, CL-8, CL-13 (6), CG-3, CG-7, CG-8, P-7/P-9 through CL-8) as stated; the gaps in the record are non-blocking (N1–N5).

## Checks

| Command                                                             | Exit | Result                                                       |
| ------------------------------------------------------------------- | ---- | ------------------------------------------------------------ |
| `pnpm db:up`                                                        | 0    | postgres, mailpit healthy                                    |
| `pnpm --filter @archipelago/api prisma:generate`                    | 0    | client 7.10.1 generated                                      |
| `pnpm --filter @archipelago/web prisma:generate`                    | 0    | client 7.10.1 generated                                      |
| `pnpm format:check`                                                 | 0    | all matched files formatted                                  |
| `pnpm turbo run lint typecheck test build`                          | 0    | 12/12 tasks, 12 cached (no app file changed since `d906d87`) |
| `node scripts/pattern-check.mjs d906d87`                            | 0    | nothing found; 0 `apps/web/src` files changed                |
| `pnpm exec prettier --check docs/runbooks/keyboard-verification.md` | 0    | formatted                                                    |

Diff since `d906d87` (apps, packages, infra, .github): empty. Story files: `docs/runbooks/keyboard-verification.md` and the story folder; `backlog.md` and `docs/workflow/**` are the orchestrator's.

## AC coverage

| AC   | Evidence                                                                                                                                                                                                                     | Met                                     |
| ---- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------- |
| AC-1 | Runbook: P-7 Expected (dialog "1 goal", G-Gamma with Gamma, G-Both on its own), §3 note (binding order, application only). Pass: dialog "1 goal"; precondition banners after the owner's own G-Both → Gamma archive (N2, N3) | yes                                     |
| AC-2 | Runbook: P-9 Action/Expected, CL-8, §3 "Restore rows of CL-8" note. Pass: CL-8 A (badges before) and B (three restores, focus on the title, G-Both "Goal archived" after Restore Project)                                    | yes                                     |
| AC-3 | Runbook: GD intro, GD-10, CL-13 (6), CG-3, CG-7, CG-8 as spec Row texts; GD-11, GP-3, P-6, P-8 unchanged. Pass: GD-10 Tab order and Enter on the link, CG-3, CG-7 en/uk × 320/360/640, CG-8 badges, CL-13 (6) labels         | yes (CG-8 Finalized part `not run`, N4) |
| AC-4 | Re-run (US-06-24-ops) table, §1 scope, §6 line; `implementation.md` → Manual checks: header with build `d906d87` and versions, group lines with observations, Safari-default `n/a`, not-met none, not-run listed             | yes                                     |

Consistency read of the local dev data (read-only `SELECT`, no id recorded): in the test account the Goal the runbook calls G-Gamma is in Gamma, archived with it (`archived_with_project` true); G-Both in Gamma is archived on its own (false); Alpha is Active; G-Done is Completed. This only confirms the owner's report is coherent; it is not pass evidence.

## Findings

| #   | Severity     | Part           | File:line                                                     | Finding                                                                                                                                                                                                                                                                        | Fix                                                                                                      |
| --- | ------------ | -------------- | ------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------- |
| N1  | non-blocking | Ops (evidence) | `implementation.md` → Manual checks                           | One Goal under two names: GD lines say "G-Gamma", CG/CL lines "G-Game" ("G-Game (archived)" for CL-13 (6), whose Expected says "G-Gamma (archived)"). The account's Goal is named G-Game, so the label seen is right                                                           | State "G-Game = the runbook's G-Gamma on this account" once in the record                                |
| N2  | non-blocking | Ops (evidence) | `implementation.md` → Precondition                            | Recorded `met`, but it first failed: G-Both stood in another Project; the owner rebuilt the order through the app (restore Gamma, archive G-Both, archive Gamma), then both banners held. Spec step 3 would make the rows `not run` until then; C1 says P rows are not re-made | Record "first not met (G-Both outside Gamma), repaired through the app, then met"; later evidence stands |
| N3  | non-blocking | Ops (evidence) | `implementation.md` → AC-1 line                               | The two banners after CL-8's re-archive are "not itemised". Covered by the precondition observation (taken after the same archive order) and each next column's GD-10/GD-11 read; only the last column's end state is unseen                                                   | None needed; the next pass's precondition reads it                                                       |
| N4  | non-blocking | Ops (evidence) | `implementation.md` → Not run                                 | CG-8 Finalized (W5) badge and the badge order `not run`; CL-8 busy-button focus and toast not stated. The Finalized part is not changed by D43 and keeps its US-05-20-ops result; the owner's "G-Rows: as expected" likely covers it                                           | Optional run by the owner (`implementation.md` → Left for the human)                                     |
| N5  | non-blocking | Ops (runbook)  | `keyboard-verification.md` → Re-run (US-06-24-ops) order line | No recovery step for "G-Both not in Gamma, or archived after it"; spec → Failure covers only "Gamma archived before G-Both". The owner had to improvise (N2)                                                                                                                   | A later ops story may add the line                                                                       |

## Promote

None.

## For the human

- Data hygiene on the reused account: the Goal the runbook calls G-Gamma is named **G-Game**, and the account now has **two Goals named G-Both** (one in Gamma, archived on its own; one in another Active Project). Later passes and US-06-16-ops should name the one in Gamma, or rename the other.
- G-Done is still **Completed**: the runbook's "After the last column, Reopen G-Done" was not done or not stated. Reopen it before the next pass that needs G-Done Active.
- Browser columns: one report for Chrome, Firefox and Safari-on with the owner's "no differences between browsers", as US-05-20-ops accepted.
- No deferred manual checks: US-06-23-web left none; this epic's deferred rows stay with US-06-16-ops.
