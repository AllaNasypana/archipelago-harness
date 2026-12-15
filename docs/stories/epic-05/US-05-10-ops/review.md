---
artifact_type: review
story: US-05-10-ops
layer: ops
version: 3
status: APPROVED
updated_at: 2026-12-13T20:32:20Z
produced_by: story-reviewer
inputs:
  - { path: docs/stories/epic-05/US-05-10-ops/story.md, version: 2 }
  - { path: docs/stories/epic-05/US-05-10-ops/context.md, version: 1 }
  - { path: docs/stories/epic-05/US-05-10-ops/spec.md, version: 3 }
  - { path: docs/stories/epic-05/US-05-10-ops/implementation.md, version: 8 }
  - { path: docs/stories/epic-05/US-05-09-web/spec.md, version: 4 }
verdict: PASS
---

# US-05-10-ops — Review

## Verdict

PASS. The runbook edits match spec → Scope and every check passes. The recorded pass covers all eight rows in every column the spec requires, D-2 is closed on the evidence the spec asks for, and the two defects D-4 and D-5 are routed to a web story (AC-4).

## Previous findings (v2)

| #   | Status                | Note                                                                                                                              |
| --- | --------------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| F1  | resolved              | Item 3 reads PR-17 `met except D-4, D-5` and item 7 reads PR-24 `met except D-5`. Both match item 4 and the Not met list (item 9) |
| F7  | resolved              | Item 8 closes D-2 on Safari-on (item 2) and Safari-default (item 5: ring at open in PR-8, ring on Option+Tab in PR-9)             |
| F6  | non-blocking, carried | See For the human                                                                                                                 |
| F8  | non-blocking, carried | Kept as the US-05-07-ops precedent; see For the human                                                                             |

## Checks

| Command                                                                | Exit | Result                                                                                                                                                  |
| ---------------------------------------------------------------------- | ---- | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `pnpm db:up`                                                           | 0    | up                                                                                                                                                      |
| `pnpm --filter @archipelago/api prisma:generate`                       | 0    | generated                                                                                                                                               |
| `pnpm --filter @archipelago/web prisma:generate`                       | 0    | generated                                                                                                                                               |
| `pnpm format:check`                                                    | 0    | all matched files use Prettier style                                                                                                                    |
| `pnpm turbo run lint typecheck test build`                             | 0    | 12/12 tasks (12 cached). api: 131 test files passed, 0 lint warnings. web: 585 test files passed. The 3 web lint warnings are in files outside the diff |
| `node scripts/pattern-check.mjs c0bbf48`                               | 0    | nothing found; 0 files of `apps/web/src` changed                                                                                                        |
| `git diff --stat c0bbf48 -- apps packages infra .github docs/runbooks` | 0    | only `docs/runbooks/keyboard-verification.md` (+48 −31), the same as in v2; no app code (`infra/AGENTS.md` → Scope)                                     |

## AC coverage

Track `manual`: the checklist is spec → Verification, and the evidence is the recorded pass in `implementation.md` → "Re-run (US-05-10-ops)".

| AC   | Evidence                                                                                                                                                                                                                                                            | Met |
| ---- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --- |
| AC-1 | Runbook: header, §1 scope paragraph, §3 list, §4 slider ring, PR-8 to PR-11, PR-17, PR-19 and PR-23 restated as spec → Rows, PR-24 added, Re-run table and §6 paragraph. Every deferred row of US-05-09-web maps to one of these rows (spec → Mapping)              | yes |
| AC-2 | Header with the build (`c0bbf48`) and the browser versions. Lines for PR-8 to PR-11, PR-17, PR-19, PR-23 and PR-24 in each full column, and a Safari-default line (item 5). D-2 is named as closed (item 8). Item 10 names the rows that keep their earlier results | yes |
| AC-3 | Item 6 covers `en` and `uk`, three browsers and all five states. There is no horizontal scroll, the hint stays inside its room and covers nothing, and the bar spans the slider at 320 px                                                                           | yes |
| AC-4 | D-4 and D-5 are `not met`, layer `web`, routed to a backlog amend (item 9). There is no F-6 miss                                                                                                                                                                    | yes |

## Findings

| #   | Severity     | Part | File:line                                   | Finding                                                                                                                                                                                                  | Fix                                                                   |
| --- | ------------ | ---- | ------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------- |
| F6  | non-blocking | Ops  | `implementation.md` Re-run item 5           | In default Safari, plain Tab reaches neither the slider nor the buttons. D-05-13 Focus and context R7 assumed that plain Tab reaches the slider. The ring itself shows whenever the slider has the focus | Human decision; see For the human                                     |
| F8  | non-blocking | Ops  | `implementation.md` Re-run items 3, 4, 7, 9 | The pass-local IDs D-4 and D-5 collide with the runbook's group D row IDs D-4 and D-5. This follows the US-05-07-ops precedent (D-2, D-3)                                                                | Optional: rename them (for example `X-4`, `X-5`) at the backlog amend |

Runbook diff: it holds no secret, hostname, UUID or personal data. The Note stays `Locked-copy`. The pointer steps come after the Tab rows (`infra/AGENTS.md`). Every step states its expected result. The diff looks wider than the edits because Prettier realigned the tables. The rule topics 09, 09a and 12 are unaffected: no web code changed, and pattern 12 "Keyboard rules" is served by this pass.

## Promote

None. The re-run rule is already in `infra/AGENTS.md`. If the human accepts reading (a) of F6, the edit goes into §4 of the runbook, which is this story's file, and not into a pattern.

## For the human

- D-4 (in the stale state, focus follows the pointer over the disabled slider and leaves Reload; PR-17) and D-5 (when stale or locked, the disabled fill shows through the semi-transparent thumb) go to a web story by backlog amend (AC-4). D-5 follows from D-05-13's "60% opacity" for both the slider and the fill. That story needs a decision on how the disabled thumb hides the fill.
- F6: in default Safari, plain Tab goes from the field to the Note and stops there. It reaches neither the slider nor the buttons. Option+Tab goes round every stop and shows the ring, and the slider has the ring at open. Options:
  - (a) Read it as Safari behaviour and widen the plain-Tab skip note in runbook §4 to cover the slider.
  - (b) Make it a web story against D-05-13's "on plain Tab as well".

  The owner did not report whether plain Tab left the dialog after the Note.

- PR-23's bar and PR-24 (1), (2) and (4) are recorded as owner-confirmed ("все як очікується") and not as separate observations (`stage-contract.md` → Manual checks).
- The pass used the local dev database only. The rows' save-backs restored G-Progress to 70 and to Active.
