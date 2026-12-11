---
artifact_type: review
story: US-04-15-ops
layer: ops
version: 3
status: APPROVED
updated_at: 2026-12-11T10:38:37Z
produced_by: story-reviewer
verdict: PASS
inputs:
  - { path: docs/stories/epic-04/US-04-15-ops/story.md, version: 2 }
  - { path: docs/stories/epic-04/US-04-15-ops/context.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-15-ops/spec.md, version: 2 }
  - { path: docs/stories/epic-04/US-04-15-ops/plan.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-15-ops/tests.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-15-ops/implementation.md, version: 3 }
  - { path: docs/stories/epic-04/US-04-14-web/spec.md, version: 3 }
---

# US-04-15-ops — Review

R = `docs/runbooks/keyboard-verification.md`.

## Verdict

PASS — every check passes, the runbook edit matches the spec, and the owner's record now has an
observation line for every group, CG included.

## Previous findings (v2)

| #   | Status   | How                                                                                                                                                                                                                                                                          |
| --- | -------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| F1  | resolved | `implementation.md` → Results 2 has a CG line covering CG-1, CG-2 and CG-3. It restates R:351 to R:353, and the owner confirmed it for Chrome, Firefox and Safari-on (Notes: "Yes, as expected"). The CG cell points to it. This is the same bar as the other landing lines. |
| F4  | carried  | Non-blocking, unchanged (below).                                                                                                                                                                                                                                             |

## Checks

| Command                                          | Exit | Result                                                                                                                                                                    |
| ------------------------------------------------ | ---- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `pnpm db:up`                                     | 0    | postgres, mailpit up                                                                                                                                                      |
| `pnpm --filter @archipelago/api prisma:generate` | 0    | generated                                                                                                                                                                 |
| `pnpm --filter @archipelago/web prisma:generate` | 0    | generated                                                                                                                                                                 |
| `pnpm format:check`                              | 0    | all matched files use Prettier code style                                                                                                                                 |
| `pnpm turbo run lint typecheck test build`       | 0    | 12/12 tasks successful, all cached (FULL TURBO). The lint warnings are in existing web files. The diff has no code file, so no warning falls on a line this story changed |
| tests.md check script K-1 to K-9                 | 0    | each `exit=0`                                                                                                                                                             |
| `git status --short` (scope, K-8)                | -    | only R, `docs/stories/epic-04/**` and the harness state files                                                                                                             |

## AC coverage

Spec ACs:

| AC   | Test                                                         | Passing                                                                                |
| ---- | ------------------------------------------------------------ | -------------------------------------------------------------------------------------- |
| AC-1 | K-4 (35 rows, `C` rows cite specs), K-9; M-1                 | yes; every group, CG included, has an observation line                                 |
| AC-2 | K-1, K-2, K-3                                                | yes; the re-run rows are met (M-1)                                                     |
| AC-3 | K-5; M-1                                                     | yes: Chrome 158.0.8127.91, Firefox 161.0, Safari 27.2; smoke lines; kept results named |
| AC-4 | M-2                                                          | yes: F-6 (CA-6, Firefox Ctrl+Enter) with layer `web` on its own line                   |
| AC-5 | K-6; M-3                                                     | yes: CA-11 per column, both entry points: usable yes, no horizontal page scroll        |
| AC-6 | K-6 (P-9 to P-13 `B`, P-13 SQL owner-only, P-12 "2 minutes") | yes                                                                                    |

## Findings

| #   | Severity     | Part  | File:line                              | Finding                                                                                                                  | Fix                                                                                               |
| --- | ------------ | ----- | -------------------------------------- | ------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------- |
| F4  | non-blocking | Scope | `implementation.md` → Notes for review | The implementor collected the results from the owner outside CLARIFICATION. The pass needs this by design (D-03-09 (1)). | None here. The human decides whether the owner writes the results block directly in later passes. |

## Promote

None. The runbook is where this rule lives, and its §1, §3 and §6 changes are the promoted text.

## For the human

- **Confirm the record:** the landing lines and the CG line in `implementation.md` → Results are
  R's expected texts that you confirmed. They are not your own words. Accept only if they match
  what you saw in each browser.
- In the diff, look at GF-6's new expected text (D-04-18 on Edit: a stored past Deadline stays
  and cannot be chosen again) and at P-13's SQL (owner only, local dev database, the id is not
  recorded).
- Residual: F-6 (Firefox Ctrl+Enter) stays a known `web` defect with no story, as in the earlier
  passes. ADR-021 (Playwright) is still Proposed, so this pass stays manual.
