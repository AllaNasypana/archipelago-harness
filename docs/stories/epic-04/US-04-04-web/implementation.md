---
artifact_type: implementation_report
story: US-04-04-web
layer: web
version: 4
status: APPROVED
updated_at: 2026-12-09T23:49:34Z
produced_by: next-implementor
inputs:
  - { path: docs/stories/epic-04/US-04-04-web/story.md, version: 5 }
  - { path: docs/stories/epic-04/US-04-04-web/context.md, version: 2 }
  - { path: docs/stories/epic-04/US-04-04-web/spec.md, version: 2 }
  - { path: docs/stories/epic-04/US-04-04-web/plan.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-04-web/tests.md, version: 2 }
  - { path: docs/stories/epic-04/US-04-16-api/spec.md, version: 1 }
feedback:
  - { at: 2026-12-09T23:21:43Z, from: REVIEW, key: test_gap }
  - { at: 2026-12-09T23:31:25Z, from: REVIEW, key: implementation_issues }
  - { at: 2026-12-09T23:46:47Z, from: HUMAN_ACCEPTANCE, comment: "Fix four items: F11 DURATION_ERROR_KEY to constants.ts; F9 one Hours/Minutes block; bump react-dropdown-menu and react-tooltip to one react-dismissable-layer (1.2.3); REFUSAL_CODES built from constants.ts." }
---

# US-04-04-web: implementation

Paths under `apps/web/src/`; `FC/` = `features/contributions/`.

## Changes

| File | Change | AC |
| -- | -- | -- |
| `lib/utils/is-calendar-date.ts` | moved from `features/goals/utils/` (`git mv`); goals schema imports it | 2 |
| `lib/utils/form-fields.ts` | `boundedTextField(max)`; `descriptionField` = `boundedTextField(1000)` | 1, 2 |
| `components/ui/description-field.tsx` | `max` (default 1000) in the counter | 1 |
| `lib/utils/focus-first-field.ts` | first enabled input, textarea or combobox | 7 |
| `providers/leave-guard-context.ts`, `hooks/use-leave-guard-state.ts`, `hooks/use-unsaved-changes-guard.ts`, `components/ui/unsaved-changes-dialog.tsx` | `GuardScope`; the armed scope reaches the question (`dialogDescription`) | 6 |
| `components/ui/form-dialog.tsx` | `FormDialog`, `FormDialogTrigger`, `FormDialogContent` (render only) | 1, 6, 7 |
| `hooks/use-form-dialog-state.ts`, `use-form-dialog-content.ts`, `use-form-dialog-value.ts`, `use-form-dialog.ts`, `providers/form-dialog-context.ts` | state, opener, dismiss / focus handlers, context and its accessors | 1, 6, 7 |
| `FC/utils/to-error-key.ts`, `is-goal-refusal.ts` (+ specs); `DurationResult` in `FC/types.ts` | moved out of the hook and `to-duration-minutes.ts` | 2, 4 |
| `styles/components.css`, `components/ui/priority-field.tsx`, `contribution-form.tsx` | `.field-group` and `.field-group-legend` for both fieldsets | 1 |
| `apps/web/package.json`, `pnpm-lock.yaml` | `@radix-ui/react-dialog` 1.3.1→1.3.3, `react-dropdown-menu` 2.2.1→2.2.3, `react-tooltip` 1.4.1→1.4.3: one `react-dismissable-layer` (1.2.3) | 6 |
| `features/i18n/messages/en.json`, `uk.json` | every key of spec "Strings" | all |
| `features/goals/index.ts` | exports `requireToday` (D1) | 1 |
| `FC/constants.ts`, `FC/types.ts` | `CONTRIBUTIONS_QUERY_KEY`, field list, focus targets, `NOTE_MAX`, `DATE_REFUSAL_CODES`, `GOAL_REFUSAL_CODES`, `DURATION_ERROR_KEY`; types | all |
| `FC/utils/` `to-duration-minutes`, `to-goal-options`, `require-contribution-form`, `parse-create-contribution-body`, `to-create-contribution-outcome` | pure utils and the cached server read | 1-4 |
| `FC/schemas/contribution-form-schema.ts` | form and BFF body schemas | 2 |
| `FC/requests/post-create-contribution.ts` | one browser to BFF call, never rejects | 3, 5 |
| `FC/hooks/use-contribution-form.ts` | RHF + Zod, one `requestId` per opening, outcomes, guard, lock, dismiss | 2-7 |
| `FC/components/` `contribution-form`, `add-contribution*`, `contribution-add-action`, `contribution-*-gate`, `contribution-no-goal` | dialog, owner, triggers, gates | 1-7 |
| `FC/components/contribution-list(-empty).tsx` | `empty` slot; `action` | 1 |
| `FC/index.ts`, `FC/server.ts` | exports (gates, owner; `parseCreateContributionBody`) | all |
| `app/[locale]/(protected)/contributions/(list)/layout.tsx` | owner above header, page, list; three gates in `<Suspense>` | 1, 4 |
| `lib/api/create-contribution.ts`, `app/api/contributions/route.ts` | adapter and `POST` (`withSameOrigin`, body rebuilt, `201 {id}`) | 3-5 |

## Deviations from the plan

- **D-1 No `cache` in `requireContributionForm`.** `requireToday` and `requireGoals` are each cached per request, so a second `cache` adds nothing (plan row 20).
- **D-2 / D-3 removed (review F2).** `react-dialog` is now 1.3.3, so dialog, Select and Popover share one `react-dismissable-layer` (1.2.3). The Escape workarounds are gone. `FormDialogContent` still takes every close (`FormDialog` ignores Radix's close) so `isBusy` and `onDismiss` apply.
- **D-4 `disarm()` of the leave guard changes `version` only when something is armed or an `arm()` is queued; `leave()` always does** (`hooks/use-leave-guard-state.ts`). Not in the plan. Cause: Discard's `close()` unmounts the form, whose `disarm()` changed `version` before `await leave()` ended, so the held `history.back()` never ran (`add-contribution.spec` "asks on Back"). All 29 existing guard specs pass.
- **D-5 Counter turns `text-destructive` as soon as the Note is over 500**, not only after a failed submit.
- **D-6 The Duration error is keyed `durationMinutes`, not a registered field.** `shouldFocusError: false`; the hook focuses the first failing field itself (Goal, Date, Hours, Note). One typed cast (`DURATION_ERROR_KEY`, `FC/constants.ts`) names the key.

## Green run

| Command | Result |
| -- | -- |
| `pnpm --filter @archipelago/web test` | exit 0, 463 files, 8130 passed, 0 failed |
| `vitest run` `components/ui/dropdown-menu.spec.tsx`; `components/layout` (sidebar Tooltip) | exit 0, 26 passed; 18 files, 133 passed |
| `pnpm --filter @archipelago/web test:int` | exit 0, 17 files, 300 passed |
| `pnpm --filter @archipelago/web typecheck` | exit 0 |
| `pnpm --filter @archipelago/web lint` | exit 0; 3 warnings, none on a changed line |
| `pnpm --filter @archipelago/web build` | exit 0 |
| `pnpm format:check` | exit 0 |

Every stub of `tests.md` removed.

## Test repairs

| File | What changed | Why technical |
| -- | -- | -- |
| `FC/components/add-contribution.spec.tsx` | in "asks Stay on Page / Discard Changes" the Hours value is read with `getByRole('textbox', { name: /^Hours/, hidden: true })` | While the question is open Radix hides the form from the role queries; the expected value `'1'` is unchanged. |
| `FC/utils/to-error-key.spec.ts` | imports `DURATION_ERROR_KEY` from `../constants` | The constant moved (human item 1); the expectations are unchanged. |
| `components/ui/form-dialog.spec.tsx` | imports `useFormDialog` from `@/hooks/use-form-dialog`; renders with `renderWithI18n` | Import path moved with the hook (F5); `Button` needs `I18nProvider`. No expectation changed. |

## Notes for review

- **Feedback addressed (HUMAN_ACCEPTANCE comment).**
  1. F11: `DURATION_ERROR_KEY` moved to `FC/constants.ts`; `to-error-key.ts` and the hook import it (spec repair above).
  2. F9: `contribution-form.tsx` maps one Label + Input block over `durationInputs` (Hours, Minutes); the ARIA objects are inlined props.
  3. Radix: `react-dropdown-menu` 2.2.3 and `react-tooltip` 1.4.3, the first releases on `react-dismissable-layer` 1.2.3; the lockfile now holds one version of it (and of popper, portal, presence, the shared Radix leaves). Menu and tooltip specs pass, no code change.
  4. `REFUSAL_CODES` = `'validation_failed'` + `DATE_REFUSAL_CODES` + `GOAL_REFUSAL_CODES` from `FC/constants.ts`. `lib/api/create-contribution.ts` keeps its own `DATE_REFUSALS` / `GOAL_REFUSALS`: `lib/api` imports no feature.
- Lockfile vs `d5360a1`: besides Radix, only the `@prisma/client` peer string changed (no version); the `@vitest/*` and resolver strings the review saw are back as in `d5360a1`.
- **M-1 (manual) not made**: no real browser here; stays `not met` for the human (review.md → For the human).
- An earlier round's `git mv` staged the `is-calendar-date.ts` rename in the index (not committed).
- Promote at acceptance: review.md → Promote (P1–P5, module map).
