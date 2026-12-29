---
artifact_type: review
story: US-08-01-ops
layer: ops
version: 2
status: APPROVED
updated_at: 2026-12-29T22:33:28Z
produced_by: story-reviewer
inputs:
  - { path: docs/stories/epic-08/US-08-01-ops/story.md, version: 2 }
  - { path: docs/stories/epic-08/US-08-01-ops/context.md, version: 1 }
  - { path: docs/stories/epic-08/US-08-01-ops/spec.md, version: 2 }
  - { path: docs/stories/epic-08/US-08-01-ops/implementation.md, version: 4 }
  - { path: docs/stories/epic-08/US-08-15-web/spec.md, version: 3 }
verdict: PASS
---

# US-08-01-ops — Review

## Verdict

PASS — the owner's repeat of 2026-12-30 gives the missing observations, so F1 to F3 are resolved; the runbook has not
changed since the first review and no defect was reported.

## Checks

| Command | Exit | Result |
| --- | --- | --- |
| `pnpm db:up` | 0 | PostgreSQL and Mailpit healthy |
| `pnpm --filter @archipelago/api prisma:generate` | 0 | generated |
| `pnpm --filter @archipelago/web prisma:generate` | 0 | generated |
| `pnpm format:check` | 0 | all files match |
| `pnpm turbo run lint typecheck test build` | 0 | 12 of 12 tasks, all from the cache; api 4007 tests, web 15130 tests passed; 3 lint warnings in web, none in a file of the diff |
| `pnpm exec prettier --check docs/runbooks/keyboard-verification.md` | 0 | matches |
| `node scripts/pattern-check.mjs b849a336`, and `--gate` | 0 | nothing found |
| `git diff --stat -- apps packages infra .github` | 0 | empty |

The script that compared the 21 new rows with `spec.md` ran at version 1 of this review and was not repeated: the runbook
file is older than that review. The manual pass is the owner's; it was reviewed from `implementation.md`, not repeated.

## AC coverage

| AC | Test | Passing |
| --- | --- | --- |
| AC-1 | runbook group RF, smoke list, VoiceOver steps of RF-3, RF-6, RF-10, hand-offs in "Deferred rows" | yes |
| AC-2 | runbook RF-11, RF-12, RF-17; owner: 320 / 320 in `en` and `uk` in each | yes; one part of RF-17 not run (F4) |
| AC-3 | owner: RF-13, RF-14, RF-16 | yes |
| AC-4 | owner's results for the RF rows and the six changed rows; changed rows not re-run are named with reasons; no `not met` | yes |

## Findings

| # | Severity | Part | File:line | Finding | Fix |
| --- | --- | --- | --- | --- | --- |
| F1 | blocking, **resolved** | Ops, evidence | `implementation.md` → Rows, DB-7 (1) | Repeated with a 1 min save: Updated came and went by itself, no toast, Tracked Time 12 min, the focus on the sidebar Dashboard | - |
| F2 | blocking, **resolved** | Ops, evidence | `implementation.md` → Rows, RF-1, RF-3, RF-4 (def) | One row each now, with what every key did and where the focus was | - |
| F3 | blocking, **resolved** | Ops, evidence | `implementation.md` → Rows, W-24 | 360 / 360 in `en` and in `uk`, icon shown, all readable. One answer covers both weeks; the link is not named apart, which Notes for review says | - |
| F4 | non-blocking, open | Ops, coverage | `implementation.md` → Not run; runbook RF-12, RF-17 | "The unbroken answer wraps" was not run: the short answers were put back after RF-12, and the runbook does not say to keep the long ones. Low risk: `final-answer.tsx:16` has `wrap-anywhere` | Optional: end RF-12 with "Keep these answers: RF-17 needs them." |
| F5 | non-blocking, **resolved** | Ops, evidence | `implementation.md` → Notes for review | Gaps now lists that the words VoiceOver spoke in RF-10 were not given | - |

## Promote

None.

## For the human

- There is no `not met`, so the pass gives no web story.
- F4: accept the part of RF-17 as not run, or check it on another finalized week with a long unbroken answer.
- RF-10: the banner was heard once, but the words were not reported. Decide whether that is enough for D-08-20.
- RF-9 in Safari-default: the two reports differ. First, the focus goes round; in the repeat, Option+Tab stops on Finalize
  Week. Neither reports a control of the page behind, or the focus leaving the dialog for good, the two cases the row
  forbids, so `met` stands. `context.md` R8 expected Option+Tab to leave the dialog in WebKit; the owner did not see that.
- No visible focus on a page just opened (RF-1 in Safari-default; DB-21 after View Plan and Review Week). No row asks for
  one, so it is not a finding.
- Account R now has finalized weeks in the local database; this cannot be undone (BR-029).
