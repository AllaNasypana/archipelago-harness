---
artifact_type: review
story: US-05-12-ops
layer: ops
version: 1
status: APPROVED
updated_at: 2026-12-13T22:58:09Z
produced_by: story-reviewer
verdict: PASS
inputs:
  - { path: docs/stories/epic-05/US-05-12-ops/story.md, version: 2 }
  - { path: docs/stories/epic-05/US-05-12-ops/context.md, version: 1 }
  - { path: docs/stories/epic-05/US-05-12-ops/spec.md, version: 1 }
  - { path: docs/stories/epic-05/US-05-12-ops/implementation.md, version: 2 }
  - { path: docs/stories/epic-05/US-05-11-web/spec.md, version: 1 }
---

# US-05-12-ops — Review

## Verdict

PASS. Every check passes, and the runbook edits match spec → Scope edit for edit. The owner's
recorded pass covers every Results item. Four non-blocking findings concern how strong the
evidence is. F1 (D-4 closure) needs the owner's own confirmation at the gate.

## Checks

| Command                                                                                   | Exit | Result                                                                                                                                     |
| ----------------------------------------------------------------------------------------- | ---- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| `pnpm db:up`; `pnpm --filter @archipelago/api prisma:generate`; `… web prisma:generate`   | 0    | ok                                                                                                                                         |
| `pnpm format:check`                                                                       | 0    | "All matched files use Prettier code style!" (its globs do not cover `docs/**`)                                                            |
| `pnpm exec prettier --check docs/runbooks/keyboard-verification.md …/implementation.md`   | 0    | both formatted                                                                                                                             |
| `pnpm turbo run lint typecheck test build`                                                | 0    | 12/12 tasks successful (8 cached)                                                                                                          |
| `node scripts/pattern-check.mjs 0dcdc5a`                                                  | 0    | "nothing found"; 0 files of `apps/web/src` changed                                                                                         |
| Lint warnings on the story's lines, test hashes, test repairs                             | —    | n/a: no code or test file changed; the `manual` track has no `tests.md`                                                                    |
| Scope: `git diff --stat 0dcdc5a -- apps packages infra .github docs/runbooks` + untracked | —    | only `docs/runbooks/keyboard-verification.md` (+49 −31, mostly Prettier realigning the PR table); `story.md` v2 is the CLARIFICATION amend |

## AC coverage

| AC   | Evidence                                                                                                                                                                                                                                                                                                                                                                                                                            | Met |
| ---- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --- |
| AC-1 | Runbook: header (D-05-14, D-05-15, story clause), §1 scope paragraph, §5 "D-05-14 disabled look" definition, PR-17 and PR-19 restated (pointer over / press on thumb, track and field after the Tab loop; focus and ring stay; second loop; PR-17 enabled checks after Reload), PR-24 (5), (6) clause. Every row is word for word with spec → Rows. Each US-05-11-web deferred check maps to PR-17 / PR-19 / PR-24 (spec → Mapping) | yes |
| AC-2 | `implementation.md` → Re-run (US-05-12-ops) items 1–7: header, PR-17 + PR-24 (5), PR-19 + PR-24 (6) in Chrome, Firefox, Safari-on, Safari-default PR-9, D-4 / D-5 closed, Not met / Not run empty, kept results incl. PR-23. Runbook table "Re-run (US-05-12-ops)" with `n/a` reason                                                                                                                                                | yes |
| AC-3 | Runbook §4 Safari bullet: plain Tab goes slider → field → Note, then stops; Safari's own setting, no entry, no web work (D-05-15); ring proven by PR-8 (open) and PR-9 Option+Tab, and by PR-8, PR-9 in Safari-on. The observation matches (item 4)                                                                                                                                                                                 | yes |
| AC-4 | Runbook §6 paragraph: pass-local IDs `X-<n>`, `not met` rule for D-4 / D-5. Spec → Results item 6 (F-6 for Firefox Ctrl+Enter). Not met list empty in the pass                                                                                                                                                                                                                                                                      | yes |

## Findings

| #   | Severity     | Part | File:line                            | Finding                                                                                                                                                                                                                                                                                                                                                                                                      | Fix                                                                                                                                                                       |
| --- | ------------ | ---- | ------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| F1  | non-blocking | Ops  | `implementation.md` item 2 "Pointer" | D-4 closure (item 5) rests on the owner's second answer ("рамка на Reload лишилась"). The first answer described the D-4 symptom itself: "focus follows the mouse", Reload without the frame, and a frame on the Note on hover. The record does not say which browser the first answer came from. US-05-11-web spec says engines differ here. The flag is honest and the clarified answer is an observation. | Owner confirms at the gate, per browser, that the ring stayed on Reload during the pointer moves and presses. If it did not in any browser, D-4 is `not met` (`X-1`, web) |
| F2  | non-blocking | Ops  | `implementation.md` items 2, 3       | One line covers all three columns ("same in all three, no differences"). Spec → Results items 2 and 3 and `infra/AGENTS.md` → Recorded pass ask for one line per column. By exception, this is acceptable only if the owner's blanket statement holds. Same gap as F1                                                                                                                                        | Covered by the F1 confirmation; no edit needed if the owner re-affirms                                                                                                    |
| F3  | non-blocking | Ops  | `implementation.md` item 2 "Stale"   | PR-17 is `met`, but its stale warning's 75% and strike-through are recorded as "not stated". The first Tab loop omits "(looks disabled)" and the return to Reload. These parts are outside spec → Results item 2 (unchanged by US-05-11-web, earlier results), so `met` here covers the template items only                                                                                                  | None; noted for the gate                                                                                                                                                  |
| F4  | non-blocking | Ops  | `implementation.md` item 1           | Browser versions and "dev-tools Tab stop: none" were copied from US-05-10-ops on the owner's instruction, not read off this run                                                                                                                                                                                                                                                                              | Owner confirms that the browsers were not updated since 2026-12-13                                                                                                        |

## Promote

None. The re-run rule is already in `infra/AGENTS.md` → Manual verification. The `range-slider`
Disabled exception was promoted to pattern 9a by US-05-11-web. `X-<n>` is a pass-local naming
choice for this pass, not a convention.

## For the human

- **F1 is the decision to make.** D-4 is the defect this pass exists to close. Re-confirm the
  pointer result per browser before approving. If the ring left Reload in any browser, reject with
  that browser named: D-4 stays `not met` and becomes a web story by a backlog amend.
- Look at the PR-17 / PR-19 cells of the runbook through the word diff. Prettier realigned the
  whole PR table, so the plain diff looks wider than the edits.
- Residual risk: PR-23 (320 px) was not re-run (spec C1). The new % field wrapper of `0dcdc5a` is
  not seen at 320 px in a real browser. The owner accepted this at CLARIFICATION.
- Follow-up outside the workflow: `docs/design/` still shows the old slider (D-05-13, D-05-14
  waiver).
- This is the last story of EPIC-05. Next is EPIC_REVIEW.
