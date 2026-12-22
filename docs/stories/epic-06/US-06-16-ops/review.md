---
artifact_type: review
story: US-06-16-ops
layer: ops
version: 2
status: APPROVED
updated_at: 2026-12-21T19:17:47Z
produced_by: story-reviewer
inputs:
  - { path: docs/stories/epic-06/US-06-16-ops/story.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-16-ops/context.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-16-ops/spec.md, version: 4 }
  - { path: docs/stories/epic-06/US-06-16-ops/implementation.md, version: 3 }
  - { path: docs/stories/epic-06/US-06-15-web/spec.md, version: 2 }
verdict: PASS
---

# US-06-16-ops - Review

## Verdict

PASS: the checks pass, every AC is evidenced by the runbook diff and the owner's recorded pass, and the three blocking findings of v1 (F1 to F3) are resolved in spec v4, the runbook and implementation v3.

## Previous findings

| # | Status | Evidence |
| --- | --- | --- |
| F1 | resolved | runbook l.466 W-9: "after the last to Add a goal when shown, else Confirm" (FR-051); implementation.md records W-9 `met` from the owner's existing words; W-9 is gone from Not met |
| F2 | resolved | runbook l.465 W-8: visual order with the handle per row (NFR-005 Forms); W-8 line no longer "with notes" against the row |
| F3 | resolved | runbook l.146 P-20: "Original and a newer Current, no version number" |
| F4 | still open (non-blocking) | GD-5 to GD-8, D-1 to D-5 dialog texts not captured |
| F5 | still open (non-blocking) | runbook l.3 rules line lists NFR-006 twice |

## Checks

| Command | Exit | Result |
| --- | --- | --- |
| `pnpm db:up` | 0 | postgres, mailpit healthy |
| `pnpm --filter @archipelago/api prisma:generate` | 0 | client generated |
| `pnpm --filter @archipelago/web prisma:generate` | 0 | client generated |
| `pnpm format:check` | 0 | all matched files formatted (its globs cover no Markdown) |
| `pnpm turbo run lint typecheck test build` | 0 | 12/12 tasks, all cached (no app code changed) |
| `node scripts/pattern-check.mjs 881c645` | 0 | nothing found |
| `pnpm exec prettier --check docs/runbooks/keyboard-verification.md` | 0 | formatted |

Diff: `docs/runbooks/keyboard-verification.md` only; nothing under apps, packages, infra or .github.

## AC coverage

| AC | Evidence | Met |
| --- | --- | --- |
| AC-1 | W-1 to W-29, GD-13, D-9, OF-1 to OF-4, SR-1 to SR-3 in the runbook; spec → Deferred rows maps every source context.md quotes | yes |
| AC-2 | OB-1 to OB-10; owner's OB line with OB-3, OB-5, OB-7, OB-9 observations | yes |
| AC-3 | W-24 to W-29, OB-4, OB-8, D-9 at 320 (360, 640, 359), `en` + `uk`; owner: no horizontal scroll, `scrollWidth` 320, W-25 counter in both locales naming no limit (D-06-38) | yes |
| AC-4 | header (date, versions, build 881c645), one line per group and column, Not met (OF-2 ×2) / Not run lists; four columns; Re-run table run | yes |
| AC-5 | P-19 to P-24 through the UI; no `db:psql` or SQL added; finalized week P-13's W3 | yes |

## Findings

| # | Severity | Part | File:line | Finding | Fix |
| --- | --- | --- | --- | --- | --- |
| F4 | non-blocking | Evidence | implementation.md Re-run line | dialog texts of GD-5 to GD-8 (WF-2) and D-1 to D-5 (Alpha) not captured; the weeks lines are evidenced through GD-13 (WF-1) | owner may add one observation at approval |
| F5 | non-blocking | Readability | runbook l.3 | rules line lists NFR-006 twice | drop the second one |

Data substitutions are recorded and acceptable (G-Active for G-Progress in OF-1, Alpha for Delta in OF-2, the "Goals " name prefix). Owner-confirmed lines follow stage-contract → Manual checks. Security: no credential, cookie, session value, email or real host; SR records only `https://app.example.test`; `pnpm db:down` has no `-v`.

## Promote

None.

## For the human

- **OF-2 not met (genuine):** Restore Goal from a Contribution row and Log out, offline, load the browser's "No internet" page in Chrome and Firefox; US-00-36-web expects an in-place failure. It becomes a web story (infra/AGENTS.md → Manual verification), not fixed here.
- Open point from spec: M rows not re-run (no header-menu file in the diff); confirm at approval.
- F-6 (Firefox Ctrl+Enter) still known; NVDA (W-11) `not run`; touch by Chrome emulation only.
