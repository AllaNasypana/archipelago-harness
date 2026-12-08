---
artifact_type: test_report
story: US-00-25-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-08T12:50:00Z
produced_by: test-writer
inputs:
  - { path: docs/stories/epic-00/US-00-25-web/story.md, version: 2 }
  - { path: docs/stories/epic-00/US-00-25-web/spec.md, version: 2 }
  - { path: docs/stories/epic-00/US-00-25-web/plan.md, version: 1 }
---

# US-00-25-web — Tests

Paths are under `apps/web/src`. `update` = an existing file changed to the new expectation.

## Tests

| AC (spec) | Test file | Test name (group) | Level |
| --- | --- | --- | --- |
| AC-1 | `lib/utils/calendar-date.spec.ts` | UTC round trip, year 50 / 9999, 3 zones; `yearRange` ±100 and clamp 1 / 9999; `clampMonth` | unit |
| AC-1 | `features/i18n/utils/format-date.spec.ts` (update) | six styles, en / uk, 3 zones, month edges | unit |
| AC-1, 6 | `features/i18n/messages/edit-goal-strings.spec.ts` (update) | `fields.datePicker.*` x7; `errors.calendar_date` new text | unit |
| AC-1 | `components/ui/field.spec.tsx` (update) | Label id = `fieldLabelId(control id)` | component |
| AC-1 | `components/ui/date-picker.spec.tsx` | placeholder, chosen text en / uk, name "Deadline Nov 28, 2026", ref, error, disabled | component |
| AC-1 | `components/ui/date-picker.spec.tsx` | Monday first en / uk; opens on today's / chosen month; today vs chosen marks; month reset on open | component |
| AC-1 | `components/ui/date-picker.spec.tsx` | 12 months; year list ±100, clamp 1 / 9999, `yearSpan`; uk names, no library English; faked clock ignored; 2 zones | component |
| AC-1, 5 | `components/ui/date-picker-caption.spec.tsx` | Prev / Next, Selects, clamp into min / max, Esc closes the Select only | component |
| AC-2 | `features/goals/utils/require-today.spec.ts` | ok; `session_*` redirect; other codes → `null` | unit |
| AC-2 | `create-goal-gate.spec.tsx`, `edit-goal-gate.spec.tsx` (update) | `today` passed; load error when null; no-projects / redirect first; redirects propagate | component |
| AC-3 | `date-picker.spec.tsx` | click / Enter / Space choose; arrows, Home / End, Page Up / Down; Esc, outside click; focus back | component |
| AC-3 | `date-picker.spec.tsx`, `hooks/use-date-picker.spec.tsx` | closed Enter / Space / Arrow Down open, no submit; held Enter; Ctrl/Cmd+Enter | component, unit |
| AC-3a | `date-picker.spec.tsx` | dialog name, initial focus, Tab / Shift+Tab wrap order, `aria-hidden` outside, pull-back, focus return | component |
| AC-4 | `next-form-field.spec.ts`, `form-enter-keydown.spec.tsx`, `date-picker-trigger.spec.ts` | next field both sides, null at end, disabled skipped; Ctrl/Cmd+Enter submits; Enter does not | unit |
| AC-4 | `date-picker.spec.tsx` | Ctrl/Cmd+Enter on the trigger submits; in the panel never; Tab order | component |
| AC-5 | `date-picker.spec.tsx` | Clear only with a value, sets `''`, closes; `min` / `max` days dimmed, not chosen; past date allowed | component |
| AC-6 | `goal-fields.spec.tsx` (update) | button not input; choose / Clear through `onDeadlineChange`; 5 inputs | component |
| AC-6 | `create-goal-form.spec.tsx`, `edit-goal-form.spec.tsx`, `edit-goal.spec.tsx` (update) | day sends `YYYY-MM-DD`; Clear → `null`; api `calendar_date` en / uk; Enter opens; Ctrl/Cmd+Enter submits; typed cases removed | component |
| AC-6 | `use-create-goal-form.spec.tsx`, `use-edit-goal-form.spec.tsx` (update) | `badInput` cases out; schema `calendar_date` text; `handleDeadlineChange`; `control` | unit |
| AC-6 | `create-goal-schema.spec.ts`, `update-goal-schema.spec.ts` (update) | rename only (D-03-19 → D-03-50); vectors unchanged | unit |
| AC-1 | `date-picker.spec.tsx` → source guards | no `new Date()` / `Date.now` / `date-fns` import in the new files | guard |
| AC-7 | `date-picker.spec.tsx` | class contract: `truncate`, popper max width, `p-2`, 30 × `size-9` | component |
| AC-3, 4, 7 | manual | see Manual checks | manual |

## Stubs

Throw `not implemented`; IMPLEMENTATION fills or replaces them. None imports `react-day-picker` or `@radix-ui/react-popover` (not installed; #1 is IMPLEMENTATION's).

- `lib/utils/calendar-date.ts`, `lib/utils/date-picker-trigger.ts`, `components/ui/field-label-id.ts`
- `hooks/use-date-picker.ts`, `components/ui/date-picker.tsx` (also exports `DatePickerProps`)
- `features/goals/utils/require-today.ts` (`import 'server-only'`)
- six functions appended to `features/i18n/utils/format-date.ts`; the `features/i18n/index.ts` export stays IMPLEMENTATION's (#4)

## Seams the plan left open (IMPLEMENTATION follows these names)

- `GoalFields`, `CreateGoalForm`, `EditGoalForm`, `EditGoal`: prop `today: string`. `GoalFields` also takes top-level `control` and `onDeadlineChange(value, fieldOnChange)` (as `project.onChange`); both hooks return `control` and `handleDeadlineChange(value, fieldOnChange)`. The gates pass `today`; `CreateGoalForm` tests render it with `today="2026-06-10"`.
- `DatePickerProps` as in the stub: `value`, `onValueChange`, `today`, `min?`, `max?`, `clearable?`, `yearSpan?`, plus button props and `ref`.
- `useDatePicker({ value, today, min?, max?, onValueChange })` returns `{ open, handleTriggerKeyDown, … }`.
- `clampMonth(iso, min?, max?)` returns an ISO date whose `YYYY-MM` is the clamped month (specs compare that prefix only). `toUtcDate` must keep years 0–99 (no two-digit-year shift).
- Day cells: found as `button` named by `formatCalendarDay`; `aria-selected` / `aria-current="date"` / disabled are read on the button or its cell (`closest`), because the library markup is not installed yet. The panel is queried as `dialog` named "Choose a date", Month / Year as `combobox` named "Month" / "Year", Previous / Next / Clear as buttons.
- `requireToday` is checked for one `getToday` call per call (React `cache` does not memoize outside the server condition).
- Source guard: bans a clock read only (`new Date()`, `Date.now`); `toUtcDate` builds a Date from a given string, which is the spec's intent (R9, "never a clock").
- Form specs choose a day of June 2026 (`today` 2026-06-10) by name; the Edit form draft uses 2026-06-20, so no month step is needed.

## Existing files not touched

`goals/utils/goal-resolver.spec.ts` and `deadline-value.spec.ts` stay and keep passing; plan #20 deletes them with their code. `pnpm typecheck` is red on the new props and `handleDeadlineChange` until IMPLEMENTATION; specs run in Vitest regardless.

## Red run

`pnpm --filter @archipelago/web prisma:generate`, then `pnpm exec vitest run` in `apps/web`: exit 1; 7492 tests, 7290 pass, **202 fail**; every other file is green (nothing fails outside this story).

| Group | Fails | Reason |
| --- | --- | --- |
| `calendar-date.spec`, `date-picker-trigger.spec`, `format-date.spec` (new), `use-date-picker.spec`, `field.spec` (1), `require-today.spec` (4) | 23 + 5 + 13 + 7 + 1 + 4 | stub throws `not implemented` |
| `date-picker.spec` | 52 of 55 | stub throws; the 3 source-guard cases (stub, hook, util) are green by construction |
| `date-picker-caption.spec` | 7 | stub throws |
| `next-form-field.spec` | 1 | trigger is not in the field selector (next is the later input) |
| `form-enter-keydown.spec` | 3 | trigger not a form field: Ctrl/Cmd+Enter not prevented / submitted, Enter does not move to it |
| `edit-goal-strings.spec` | 9 | missing `fields.datePicker.*` keys, old `calendar_date` text |
| `require-today.spec` | 3 | redirect cases hit the stub |
| `create-goal-gate.spec`, `edit-goal-gate.spec` | 5 + 4 | today never read or passed; no load error; no redirect propagation |
| `goal-fields.spec` | 12 | Deadline is still an input, no `button`; 6 inputs |
| `create-goal-form.spec`, `edit-goal-form.spec`, `edit-goal.spec` | 20 + 22 + 2 | no Deadline button; old `calendar_date` text; input still present |
| `use-create-goal-form.spec`, `use-edit-goal-form.spec` | 4 + 5 | old text; no `handleDeadlineChange` / `control` |

Not red by design: the two schema specs (rename only), and the unchanged cases that still pass (dirty check, `''` → `null`, `register` order).

## Manual checks

| ID | AC | Steps | Evidence | Result |
| --- | --- | --- | --- | --- |
| M-1 | AC-3, 4 (NFR-005) | Create and Edit Goal in Chrome, Safari, Firefox, `en` and `uk`: Tab order Name … Deadline, Cancel, Save; Enter / Space / Arrow Down open on the chosen day, else today; arrows, Page Up / Down, Home / End; Enter / Space choose; Esc closes; focus returns to the field; Ctrl/Cmd+Enter submits; Tab wraps inside the open panel | browser versions; pass / fail per key per browser | not met |
| M-2 | AC-7 (NFR-006) | Same pages at 320 px width, field closed and calendar open, `en` and `uk` | one screenshot per language; no horizontal page scroll; panel inside the viewport | not met |

## Test file hashes

| Test file | SHA-256 |
| --- | --- |
| `components/ui/field.spec.tsx` | 077c93b77aa15f5b316d6c9abda2004f9af317ce125839787ae6407ab4ccfb43 |
| `features/goals/components/create-goal-form.spec.tsx` | 0d397c58f7bfff4ebda62c9991e9d7747c729a4bbd1850f736b898197677fe64 |
| `features/goals/components/create-goal-gate.spec.tsx` | b54834c21792fa0ee1082bdc2f238e8f920300e841620d1213aa88e0ccbe3ed0 |
| `features/goals/components/edit-goal-form.spec.tsx` | f510c02178f3537016776352cb8ac6592eb626fbf57f0bbda64567f06010c116 |
| `features/goals/components/edit-goal-gate.spec.tsx` | 59730ec10be5f800ee40ee599d23a03665fec421b02bdb834643deffa062a349 |
| `features/goals/components/edit-goal.spec.tsx` | e4b6ac413fd7af135ed8b21e42bbd701f3f1e8c9db7618edea507a74d06d91c9 |
| `features/goals/components/goal-fields.spec.tsx` | 04409ebe61afb06c35a032b2e80265a6eb676652d4b8b98ae139898187dc212a |
| `features/goals/hooks/use-create-goal-form.spec.tsx` | e50f42c18a80f7d3384ed5c968a53961a55c41bba3944cf6e4cf852057d0965c |
| `features/goals/hooks/use-edit-goal-form.spec.tsx` | 454b221618007938a82725eb547229d9d70d31396d5dd5b5d0822b59bcc221b6 |
| `features/goals/schemas/create-goal-schema.spec.ts` | 6104e092bdd0fe67e87281229732ac10785f3caab2b20c7c88531a75376a6e29 |
| `features/goals/schemas/update-goal-schema.spec.ts` | 920281c9e7a82802cbb8ff1bfe60679e14957b5b5fe07136e72673464093bf68 |
| `features/i18n/messages/edit-goal-strings.spec.ts` | b1e9dcbc476fc2bd7e33fec53295f8220cd76d891392a5e020757e72e191f99f |
| `features/i18n/utils/format-date.spec.ts` | 5d4b470024c37a2f19d8ea23ba0fba92a875ad20229ad0f6ea4f0e183399ddb3 |
| `lib/utils/form-enter-keydown.spec.tsx` | 2ad341405cb2b39a0871dd710698ebad5eb8a29f66aad97153012b22e3834736 |
| `lib/utils/next-form-field.spec.ts` | 2e936a753a7aa7388557c1c4e53b837c06e069382868c66e9b7d7fa6feab487c |
| `components/ui/date-picker-caption.spec.tsx` | 8391fccc3c74e7675a8a208694356c64d4052320848fa4e2e74869575ca45a9d |
| `components/ui/date-picker.spec.tsx` | 3c99878f9e0cdb16f56291127ffb2660254edeb8b0dbe66049496468d489c769 |
| `features/goals/utils/require-today.spec.ts` | 965fac638df1038635fb7ad24eb2fbd14b7e576c4bd68b6139222b123a91f113 |
| `hooks/use-date-picker.spec.tsx` | 5144d340ca9e40c741bae03e0e203cfddaf87241450b9b8a3537bf7acfc7b017 |
| `lib/utils/calendar-date.spec.ts` | 9e8985ad1041a8a550105ec92fe79b284081f1e2dc865dd1726aa40debc6ed62 |
| `lib/utils/date-picker-trigger.spec.ts` | c76cc8ca5c24923538b22814b74beda63d8e57045f7def0e3434efa865ca3bdf |
