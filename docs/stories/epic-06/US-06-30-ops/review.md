---
artifact_type: review
story: US-06-30-ops
layer: ops
version: 1
status: APPROVED
updated_at: 2026-12-22T19:11:39Z
produced_by: story-reviewer
verdict: PASS
inputs:
  - { path: docs/stories/epic-06/US-06-30-ops/story.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-30-ops/context.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-30-ops/spec.md, version: 3 }
  - { path: docs/stories/epic-06/US-06-30-ops/implementation.md, version: 4 }
  - { path: docs/stories/epic-06/US-06-16-ops/spec.md, version: 4 }
---

# US-06-30-ops — Review

## Verdict

PASS — the runbook diff matches the spec, and all 24 result lines trace to the owner's recorded
words; four non-blocking findings.

## Checks

| Command                                                                          | Exit | Result                                                                                                                    |
| -------------------------------------------------------------------------------- | ---- | ------------------------------------------------------------------------------------------------------------------------- |
| `pnpm db:up`                                                                     | 0    | postgres and mailpit healthy                                                                                              |
| `pnpm --filter @archipelago/api prisma:generate`                                 | 0    | client generated                                                                                                          |
| `pnpm --filter @archipelago/web prisma:generate`                                 | 0    | client generated                                                                                                          |
| `pnpm format:check`                                                              | 0    | all files formatted                                                                                                       |
| `pnpm turbo run lint typecheck test build`                                       | 0    | 12 of 12 tasks, all from cache; api 3745 tests, web 13839 tests passed; 3 web lint warnings, none in a file of this story |
| `node scripts/pattern-check.mjs e403b9e`                                         | 0    | nothing found                                                                                                             |
| `pnpm exec prettier --check docs/runbooks/keyboard-verification.md`              | 0    | formatted                                                                                                                 |
| `pnpm exec prettier --check docs/stories/epic-06/US-06-30-ops/implementation.md` | 1    | style warning on the artifact (F4)                                                                                        |
| `git status --short -- apps packages infra .github`                              | 0    | empty                                                                                                                     |

## AC coverage

The browser checks are the owner's; this review compared the record with the owner's words in
`docs/workflow/history.jsonl` (18:52:39Z, 18:59:33Z) and did not repeat them.

| AC   | Test                                                                                                                                                                                                                                  | Passing      |
| ---- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------ |
| AC-1 | Runbook compared with `e403b9e`, ignoring table padding: every spec Scope line is present, and in the W and OB tables only the Data line, W-25, W-26, W-27 and OB-8 changed; OB-8 keeps its words for Welcome and steps 1 and 2       | yes          |
| AC-2 | 24 lines (4 rows, 3 browsers, 2 locales), W-25 also at 640 px, all `met`. The owner said that browsers and locales were alike for W-25, W-26 and OB-8, and for W-27 that the three browsers were alike and `uk` had the same Tab path | yes (F3)     |
| AC-3 | Header, lines, Replaced and Kept are present; the Kept list agrees with US-06-27-ops                                                                                                                                                  | yes (F1, F2) |
| AC-4 | No defect recorded; no file under `apps/` or `packages/` changed. The narrower Empty buttons were ruled by the owner to match the design, and spec v3 was approved with that                                                          | yes          |

## Findings

| #   | Severity     | Part        | File:line                            | Finding                                                                                                                                                                                                                                                                                                | Fix                                                                            |
| --- | ------------ | ----------- | ------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------ |
| F1  | non-blocking | Ops         | `implementation.md` → P26            | Runbook §6 asks for the number of rows in W-26. The record has 4 Goals before editing, then "added 7 Goals". The Active Goals the owner listed number eight, so seven more cannot have been added; the likely meaning is "up to seven". The condition "at least seven rows" holds under either reading | At the gate, the owner may state the number; no re-run                         |
| F2  | non-blocking | Ops         | `implementation.md` → Header         | Build commit `e403b9e` was offered to the owner and not contradicted, not confirmed. The risk is small: `apps/web` has no commit after `40e11f8`, the oldest build the spec allows                                                                                                                     | At the gate, the owner may confirm it; no re-run                               |
| F3  | non-blocking | Ops         | `implementation.md` → P27-en, P27-uk | The button layout after Cancel (stacked, centred, equal width) rests on one Chrome `en` screenshot; for `uk` the owner answered "yes" without naming browsers. "The same in all 3 browsers" opened the W-27 answer, before the layout was asked about                                                  | At the gate, the owner may confirm the layout in Firefox and Safari; no re-run |
| F4  | non-blocking | Readability | `implementation.md`                  | Prettier would reformat the file. `format:check` does not cover `docs/`, and AC-1 asks for the check on the runbook only                                                                                                                                                                               | Optional: format that file                                                     |

## Promote

None.

## For the human

- **Look at:** runbook §3 "Weeks E, O and CP", §4 "US-06-30-ops rows", and rows W-25 to W-27 and
  OB-8. The rest of the W and OB table diff is column padding.
- **Kind of evidence:** many answers confirm the expected text ("(c)" in the record) and are not
  independent descriptions. The contract allows this when marked, and it is marked.
- **Accounts:** the owner used one account per browser, while runbook §3 makes P-19 to P-22 once, in
  Chrome. The owner reported the same plans and Goals in each account, so the results stand.
- **Not covered, by the owner's decision (Q2):** widths from 400 to 639 px, and VoiceOver on the
  stacked row. Only the epic review's probe covers them, without a screen reader.
