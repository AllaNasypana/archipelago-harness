---
artifact_type: review
story: US-04-24-web
layer: web
version: 2
status: APPROVED
updated_at: 2026-12-11T16:14:20Z
produced_by: story-reviewer
inputs:
  - { path: docs/stories/epic-04/US-04-24-web/story.md, version: 2 }
  - { path: docs/stories/epic-04/US-04-24-web/context.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-24-web/spec.md, version: 2 }
  - { path: docs/stories/epic-04/US-04-24-web/plan.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-24-web/tests.md, version: 2 }
  - { path: docs/stories/epic-04/US-04-24-web/implementation.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-23-web/spec.md, version: 3 }
verdict: PASS
---

# US-04-24-web — Review

## Verdict

PASS — every check passes, every AC has a passing test (AC-5 and the real-browser part of AC-4
also have manual checks for the human), and both blocking findings of v1 are resolved.

## Previous findings

| # | Status | Evidence |
| --- | --- | --- |
| F1 | resolved | `contribution-form-fixed.spec.tsx` now uses the literal `/^Health Plan$/`; tests.md v2 hash matches |
| F2 | resolved | `contribution-form-view/index.tsx`: Project and Goal blocks are one fragment in the true branch of the single `fixedGoal ?` ternary; no second check |

## Checks

| Command | Exit | Result |
| --- | --- | --- |
| `pnpm db:up` | 0 | containers up |
| `pnpm --filter @archipelago/api prisma:generate` | 0 | generated |
| `pnpm --filter @archipelago/web prisma:generate` | 0 | generated |
| `pnpm format:check` | 0 | all files use Prettier style |
| `pnpm turbo run lint typecheck test build` | 0 | 12/12 tasks (11 cached); web 560 files / 9798 tests, api 126 / 2865 passed |
| lint warnings in diff files | — | none; the 3 web warnings are in `components/ui/priority-field/index.tsx`, `goals/components/edit-goal.spec.tsx`, `projects/components/edit-project.spec.tsx` (outside the diff) |
| `pnpm --filter @archipelago/web test:int` | 0 | 18 files / 319 tests passed |
| `node scripts/pattern-check.mjs 1152d7e` | 0 | nothing found; comment width 0 lines |
| Test file SHA-256 vs `tests.md` v2 | — | all 5 match; no test repairs |

## AC coverage

Paths under `apps/web/src/features/contributions/`.

| AC | Test | Passing |
| --- | --- | --- |
| AC-1 | `components/contribution-edit-gate/edit-contribution-dialog.spec.tsx`: "shows the Goal name in its box and the Project in its own group…", "puts the Project group directly above…", "sends exactly the Edit save keys…" | yes |
| AC-2 | `components/contribution-form/contribution-form-fixed.spec.tsx`: "shows the Goal name in its box…" en/uk, "puts the Project group directly above…", "sends exactly the Goal save keys…"; `hooks/use-contribution-form-fixed.spec.tsx` re-read case | yes |
| AC-3 | "labels the %s Project group "%s"…" en/uk in both specs (accessible name, `aria-hidden` svg, no `aria-describedby`, nothing focusable, text is the name only) | yes |
| AC-4 | Goal Details first focus Hours, Tab Close, Date, Hours…, wrap, modal; Edit first focus Date, Shift+Tab from Date reaches Close; Esc asks nothing (`use-contribution-form-fixed.spec.tsx`, `use-edit-contribution-form.spec.tsx`), all unchanged | yes (jsdom); real browser M-2 not made |
| AC-5 | `wrap-anywhere` on the name in markup; manual M-1 | not made (M-1, no evidence) |

## Findings

| # | Severity | Part | File:line | Finding | Fix |
| --- | --- | --- | --- | --- | --- |
| F3 | non-blocking | Correctness (manual) | `tests.md` M-1 | 320 px with a long unbroken Project name not made (no browser); automated proof is markup only | Human makes it at HUMAN_ACCEPTANCE (below) |
| F4 | non-blocking | Correctness (manual) | `tests.md` M-2 | Real-browser Tab through both dialogs not made; jsdom Tab tests cover the order | Human makes it at HUMAN_ACCEPTANCE; the full keyboard re-run is US-04-26-ops (D-04-36 item 3) |

Reviewed and clean: Boundaries (only the view file changes; no BFF, hook, schema, type or
string change; save bodies proven unchanged, D-04-32, epic §2); Security (no new data, call or
log); Contract (no api/BFF change; US-04-23-web key `contributions.form.project` reused, en/uk
tested); Patterns 01 (no memo hooks), 08 (UI file only, no new file, D-04-40), 09
(`.readonly-field` plus the caller's `min-h-10 items-start`, `wrap-anywhere`, no raw colour or
`style`), 09a (not a control, no `tabIndex`/`focus-ring`), 10, 10a (not a form value,
`nextFormField` skips it), 12 (role and accessible-name queries; moved expectations listed in
the spec, not loosened); Framework (no Next.js API, convention or flag touched); Scope (6 files,
all in `apps/web`, all in the plan).

## Promote

None. This is a feature detail of the Contribution dialogs. The `contributions` web row of
`docs/architecture/module-map.md` does not describe the dialog fields, so it does not change.

## For the human

**Before accepting** (manual checks without evidence, `stage-contract.md` → Manual checks):

1. M-1 (AC-5): at a 320 px viewport, give a Project a long unbroken name. Open Edit
   Contribution on one of its Contributions, then Add Contribution from the Goal Details page of
   one of its Goals. Expect: no horizontal page scroll; the name wraps inside the Project box.
   Record the width, the dialog and what you saw.
2. M-2 (AC-4): in a real browser, press Tab and Shift+Tab through both dialogs. Expect: the
   Project box never gets focus (Edit starts on Date, Goal Details on Hours). Record the dialog
   and the key order.

What to look at: `contribution-form-view/index.tsx`. The Project box sits above the Goal box,
and the muted Project line is gone from the Goal box (C1).

Residual risk: mockups 07 and 10 and the design README still draw the Project inside the Goal
box and have no Project field (D-04-32, backlog → Open questions). Redrawing them is outside
stories.
