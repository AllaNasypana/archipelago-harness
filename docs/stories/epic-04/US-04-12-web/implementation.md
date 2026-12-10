---
artifact_type: implementation_report
story: US-04-12-web
layer: web
version: 2
status: APPROVED
updated_at: 2026-12-10T16:36:22Z
produced_by: next-implementor
inputs:
  - { path: docs/stories/epic-04/US-04-12-web/story.md, version: 4 }
  - { path: docs/stories/epic-04/US-04-12-web/context.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-12-web/spec.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-12-web/plan.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-12-web/tests.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-16-api/spec.md, version: 1 }
feedback:
  - { at: 2026-12-10T16:34:20Z, from: REVIEW, key: implementation_issues }
---

# US-04-12-web — Implementation

Paths under `apps/web/src/`; `c/` = `features/contributions/`. Plan item numbers in brackets.

## Changes (file [plan item]: change; AC)

- `features/goals/index.ts` [1]: exports `requireGoal`; AC 1, 4
- `c/types.ts` [2]: `FixedGoal`, `GoalContributionFormData`, `GoalAddState`, `ContributionFormOptions`; AC 1, 4, 6
- `c/utils/goal-add-state.ts` [3]: archived or today `null` → `none`; Completed → `completed`; else `add`; AC 1, 4
- `c/utils/to-goal-contribution-form.ts` [4]: display data only; `null` if Goal or today is `null`; AC 1, 6
- `c/hooks/use-contribution-form.ts` [5]: `options { fixedGoal, onSaved }`; opening Goal is the `goalId` default and `hasChanges` baseline; no `isRefusedGoalGone` in fixed mode; refusal focuses `fixedGoalRef`; AC 1, 2, 3, 5, 6
- `c/components/contribution-form.tsx` [6]: fixed-Goal block instead of the Goal `Select` (`role="group"`, `tabIndex={-1}`, box `focus-ring readonly-field min-h-10 items-start`, error `p` with id); AC 1, 5, 6
- `c/components/add-contribution-dialog.tsx` [7]: List passes `onSaved={report}` from `useSavedContribution()`; AC 5
- `c/components/add-contribution-trigger.tsx` [8]: optional `variant`; AC 1
- `styles/components.css`, `goals/components/goal-progress.tsx` [9, 10]: `.hint-line`; locked progress line uses it; AC 4
- `styles/components.css`, `goals/components/goal-project-text.tsx` [review F1]: `.readonly-field` (`flex gap-2 rounded-md bg-muted px-3 py-2 text-sm`); the Project box of Edit Goal uses it as `readonly-field min-h-10 items-center`; no visual change; AC 1
- `c/components/goal-contribution-locked.tsx` [11]: Completed line (`hint-line`, `Lock` `aria-hidden`); AC 4
- `c/components/goal-contributions-skeleton-body.tsx`, `-skeleton.tsx` [12, 13]: body split out; skeleton output unchanged; AC 1
- `c/components/goal-contributions-frame.tsx` [14]: `action` in heading row, `notice` under it; AC 1, 4
- `c/components/goal-contributions-view.tsx` [15]: one frame in every state; `action`, `notice`; AC 1, 3, 4
- `c/components/goal-contribution-dialog.tsx` [16]: form only while open; maps `{ today, goal }` to `{ today, goals: [] }` + `fixedGoal`; AC 1, 3, 6
- `c/components/goal-add-contribution.tsx` [17]: `FormDialog` owner, `children` only; AC 1, 3
- `c/components/goal-contributions.tsx` [18]: owner wraps the `Suspense`; AC 3
- `c/components/goal-contributions-gate.tsx` [19]: `requireGoal` + `requireToday` in parallel; trigger or locked line; dialog always rendered; AC 1, 3, 4, 6
- `features/i18n/messages/en.json`, `uk.json` [20]: `contributions.goalSection.completedLocked`; AC 4

Stubs from `tests.md` are all replaced. No api, BFF, `lib/api` or `components/ui` change. `rg "features/contributions" features/goals` finds nothing.

## Deviations from the plan

- `ContributionFormOptions` lives in `c/types.ts`, not the hook file (`pattern-check` §8). Same shape.
- The fixed-Goal block stayed inline in `contribution-form.tsx` (plan #6 allows this below ~220 lines).
- `goals/components/goal-project-text.tsx` is changed though the plan does not list it: review F1 moved its box set into `.readonly-field`, shared with the fixed-Goal box (§9).

## Feedback addressed

- **F1** (blocking): added `.readonly-field` to `styles/components.css` and used it in both `contribution-form.tsx` (fixed-Goal box) and `goal-project-text.tsx`. Each caller keeps `min-h-10` and its own `items-*`; the form also keeps `focus-ring`. `min-h-10` stays per caller, not in the class, because the existing `goals/components/goal-project-text.spec.tsx:34` asserts `[class*="min-h-10"]` on the box; moving it would change what that test checks (not a technical repair). For promotion P2, the wording becomes: "the caller adds `min-h-10`, its alignment, and `focus-ring` when it takes focus".
- F2, F3 (non-blocking): unchanged, for the human at `HUMAN_ACCEPTANCE` (see Notes).

## Green run

Environment: local, repository root, `apps/web` Prisma client generated. Rerun after the F1 fix.

- `pnpm --filter @archipelago/web test`: exit 0; 519 files, 8958 passed
- `pnpm --filter @archipelago/web typecheck`: exit 0
- `pnpm --filter @archipelago/web lint`: exit 0; 3 warnings (`priority-field.tsx`, `edit-goal.spec.tsx`, `edit-project.spec.tsx`), none in my files
- `pnpm exec prettier --write` on the three F1 files: formatted
- `node scripts/pattern-check.mjs`: 1 line, see Notes (no line from the F1 files)

`pnpm build` not run (no route or config change).

## Test repairs

`c/hooks/use-contribution-form-fixed.spec.tsx` (`beforeEach`): added `window.history.replaceState({}, '', '/en/goals/g-1')` before the `history.back` spy. Technical: one test left the history sentinel behind, so the next test's guard was not armed and Esc closed without asking (failed only in sequence). `add-contribution.spec.tsx` resets history the same way. No expectation changed.

## Notes for review

- Manual check (`tests.md`, AC-5, 320 px and keyboard pass) not made: no real browser; stays `not met` for `HUMAN_ACCEPTANCE`.
- `pattern-check` §9: `hidden px-4 py-4 sm:table-cell` in `goal-contributions-skeleton-body.tsx:25`, moved unchanged from the old skeleton (plan #12); the same line in older files predates the story, left.
- D8 stands: `goalUnavailable` still ends "Choose another goal" under a fixed Goal; the human may want other copy.
- The fixed-Goal label is plain `p` text without the `Field` asterisk; the Goal is not an input here.
