---
artifact_type: test_report
story: US-04-12-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-10T16:26:00Z
produced_by: test-writer
inputs:
  - { path: docs/stories/epic-04/US-04-12-web/story.md, version: 4 }
  - { path: docs/stories/epic-04/US-04-12-web/spec.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-12-web/plan.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-16-api/spec.md, version: 1 }
---

# US-04-12-web — Test report

Paths under `apps/web/src/`; `c/` = `features/contributions/`. Spec ACs (AC-1..AC-6) are used, not the story's.

## Tests

| AC         | Test file                                       | Test name (gist)                                                                                                                    | Level          |
| ---------- | ----------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------- | -------------- |
| 1, 4       | `c/utils/goal-add-state.spec.ts`                | 9 combinations of status, archived, Project archived, today `null` → `add`/`completed`/`none`                                      | unit           |
| 1          | `c/utils/to-goal-contribution-form.spec.ts`     | display data only; Goal `null` / today `null` → `null`                                                                              | unit           |
| 1, 4       | `c/components/goal-contributions-view.spec.tsx` | `action` in the heading row and `notice` under it in loading/empty/error/populated; entries stay; same button node loading→populated | component, update |
| 1, 4, 6    | `c/components/goal-contributions-gate.spec.tsx` | Active → outline `w-full xs:w-auto` trigger; Completed → line; archived Goal/Project, Goal `null`, today `null` → no trigger; dialog always rendered with display-only data; redirect propagates | component, update |
| 3          | `c/components/goal-contributions.spec.tsx`      | root `GoalAddContribution` → Suspense (skeleton fallback) → gate with the same `params`                                             | unit, update   |
| 4          | `c/components/goal-contribution-locked.spec.tsx`| en + uk text, `hint-line`, lock icon `aria-hidden`, no button                                                                       | component      |
| 1          | `c/components/add-contribution-trigger.spec.tsx`| name en/uk; default stays filled; `variant="outline"` + class                                                                       | component      |
| 1, 5       | `c/components/contribution-form-fixed.spec.tsx` | opens en/uk; Goal + Project as text, no combobox; box `tabindex=-1`; focus on Hours; Tab order skips Goal; Tab wrap; outside `aria-hidden` and focus pulled back; `max-w-lg`; body has fixed Goal and today; Duration error | component |
| 2          | `c/hooks/use-contribution-form-fixed.spec.tsx`  | untouched Esc / outside / close ask nothing; Hours, Minutes, Note, Date ask; Cancel never asks; `form = null` and a later today keep the opening values | hook via dialog |
| 3, 5, 6    | `c/components/goal-contribution-dialog.spec.tsx`| 201 and 200 close, body, `['contributions']` invalidated; focus on trigger, no toast/status/URL change; new `requestId` on reopen; trigger gone → `h1`; refused date; failure banner and same `requestId`; day-total warning; Enter / Ctrl+Enter; Back guard; 5 Goal refusals (box text, focus, no `alert`, values, `router.refresh`, Save enabled); repeat sends same `goalId`; focus to `h1`; uk text | component |
| 5          | existing List specs (`add-contribution`, `contribution-form`, `contribution-saved-*`, `use-contribution-form*`, `contribution-add-action`), `goal-progress.spec`, `goal-contributions-skeleton.spec` | unchanged, green on entry (guard for the `onSaved` move, skeleton split, `hint-line`) | existing, no edit |
| 5 (manual) | see Manual check                                | 320 px and keyboard pass on `/goals/[id]`                                                                                           | manual         |

Existing tests marked `update` by the plan: the gate and `goal-contributions` specs now expect the new tree; both are rewritten and fail. The view spec is extended in place; its old cases still pass.

## Manual check

| AC | Steps | Evidence | Status |
| -- | ----- | -------- | ------ |
| 5 (R16) | On `/en/goals/<id>` of an Active Goal at 320 px: Add Contribution is full width; open it; the dialog fills the width with a 16 px margin and scrolls inside; no horizontal page scroll. Keyboard: Tab to the button, Enter; focus lands on Hours; Tab order Close, Date, Hours, Minutes, Note, Cancel, Add Contribution (Goal box skipped); focus trapped; Esc on an untouched form closes and returns focus to the button. | Screenshot at 320 px; the keys pressed | not met |

## Stubs

Created only so the tests compile; each throws `not implemented` or only widens a type.

- `c/utils/goal-add-state.ts`, `c/utils/to-goal-contribution-form.ts`: planned signatures, throw.
- `c/components/goal-add-contribution.tsx`, `goal-contribution-dialog.tsx`, `goal-contribution-locked.tsx`: planned props, throw.
- `c/types.ts`: adds `FixedGoal`, `GoalContributionFormData`, `GoalAddState`.
- `features/goals/index.ts`: exports `requireGoal`.
- Type-only optional props, unused: `AddContributionTrigger` `variant`; `ContributionForm` `fixedGoal`, `onSaved`; `GoalContributionsView` `action`, `notice`.
- Support: `test/goal-contribution-harness.tsx` (the plan's harness): owner, dialog, outline trigger, `h1`, outside link; `renderGoalContribution`, `openDialog`, `submit`, `fixedGoalBox`.

## Red run

`cd apps/web && pnpm exec vitest run src/features/contributions src/features/goals` → exit 1; 85 failed, 2734 passed; the 10 files below fail, every other file passes (the List specs are green).

- `goal-add-state.spec.ts` (9), `to-goal-contribution-form.spec.ts` (3), `goal-contribution-locked.spec.tsx` (3): the stub call, `not implemented`.
- `contribution-form-fixed.spec.tsx` (12), `use-contribution-form-fixed.spec.tsx` (8), `goal-contribution-dialog.spec.tsx` (23): the render of the harness reaches the stub `GoalAddContribution`, `not implemented`.
- `goal-contributions-gate.spec.tsx` (15): `requireGoal` never called (`toHaveBeenCalledExactlyOnceWith('en','g-9')`); no trigger/line in the view slots; no dialog (`getByTestId('dialog')`); the redirect of `requireGoal` does not reject.
- `goal-contributions-view.spec.tsx` (10 of 26): no button named Add Contribution / no `Locked line` text (props ignored).
- `goal-contributions.spec.tsx` (1): root is Suspense, expected `GoalAddContribution`.
- `add-contribution-trigger.spec.tsx` (1 of 4): `toHaveClass('border-input', …)` on the outline trigger.

Both tsc (`pnpm exec tsc --noEmit`) and `pnpm lint` (no warning in my files; 3 existing ones elsewhere) pass.

## Green on entry

Only existing-behavior guards, kept on purpose: trigger name en/uk and default filled style (List stays unchanged); in the view spec, "no button and no notice without the slots" and the 15 old cases; the existing List and goals specs.

## Test file hashes

| Test file | SHA-256 |
| --------- | ------- |
| `test/goal-contribution-harness.tsx` | cc08b6866965d41c3cef618d1ed307bc3e7d34a7433cda1c037fc23df99519fa |
| `c/utils/goal-add-state.spec.ts` | 663ed67f21945c257d7d127200fb808331a57a261a7eb7b9730edcc513ebcf46 |
| `c/utils/to-goal-contribution-form.spec.ts` | f086e064c0655f3a316a5064d198698da2bfe4887220b673c1348eaee3396d0b |
| `c/components/goal-contributions-view.spec.tsx` | a386fdbab8a911f93c33e477a571adee0cd43fab75abbf53568a28b09989b703 |
| `c/components/goal-contributions-gate.spec.tsx` | bda6233536d2f60777b19ae137d8da30e1d2cdee4a8af6b204f5b7e7b5217318 |
| `c/components/goal-contributions.spec.tsx` | 3cdc015004a9fb8e26d966543eac11662dda895ff671dadceaf03060f2a5b2f9 |
| `c/components/goal-contribution-locked.spec.tsx` | 36248c60d4073ff920906fd6a277ac97c08facb96b52c5652db47187f58ee199 |
| `c/components/add-contribution-trigger.spec.tsx` | dabd45d0c5cb1b717eb21ce7987f723fd926b9bb60a2b919bb706a277740c543 |
| `c/components/contribution-form-fixed.spec.tsx` | 4800231e461a3673ff1a7194428d178367e29f8cc81c6debc4615f700dd33800 |
| `c/components/goal-contribution-dialog.spec.tsx` | 63af93e07d3988b48d6c96c0cda7d8e022085f8e1bd044ee11f8ec7affc90b3a |
| `c/hooks/use-contribution-form-fixed.spec.tsx` | a43611909c5200e70a0f136cb17756e6a690c4e99c740cce79d9fe46a6963e53 |
