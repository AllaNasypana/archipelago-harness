---
artifact_type: implementation_report
story: US-04-24-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-11T16:20:00Z
produced_by: next-implementor
inputs:
  - { path: docs/stories/epic-04/US-04-24-web/story.md, version: 2 }
  - { path: docs/stories/epic-04/US-04-24-web/context.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-24-web/spec.md, version: 2 }
  - { path: docs/stories/epic-04/US-04-24-web/plan.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-24-web/tests.md, version: 2 }
---

# US-04-24-web — Implementation

## Changes

| File | Change | AC |
| --- | --- | --- |
| `apps/web/src/features/contributions/components/contribution-form-view/index.tsx` | Import `Layers`; `projectLabelId = useId()`. When `fixedGoal` is set, a read-only Project group (`readonly-field min-h-10 items-start`, labelled by `texts.project`, decorative `Layers`, `wrap-anywhere` name) renders directly above the fixed Goal block. The Goal box shows the Goal name only (muted Project span and inner `flex-col` removed). No tabIndex, ref, hint or error on the Project box. | 1–5 |

Re-entry (REVIEW F2): the Project and Goal blocks are now one fragment in the true branch of the single `fixedGoal ?` ternary; the second `fixedGoal ? ... : null` check is gone. Markup unchanged.

No stubs (tests.md: None). No other file changed; no new string key (`contributions.form.project` reused).

## Deviations from the plan

None.

## Green run

- `pnpm turbo run lint typecheck test --filter=@archipelago/web`: exit 0; 560 files, 9798 tests passed, 0 failed.
- `node scripts/pattern-check.mjs`: nothing found; `--width`: 0 lines to fix.
- `pnpm exec prettier --write` on the changed file: unchanged.

## Test repairs

None.

## Notes for review

- Lint prints 3 warnings, none in files of this story (a radio `aria-invalid`, two unused `_goal` / `_project` vars).
- Manual checks M-1 (320 px, long Project name) and M-2 (real-browser Tab) in `tests.md` are not made: no browser here. They stay `not met` for HUMAN_ACCEPTANCE.
- Pattern self-check: no second copy of the class set outside the Goal box's own `readonly-field`; no type or logic added; no import past an `index.ts`.
