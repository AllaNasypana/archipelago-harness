---
artifact_type: implementation_report
story: US-00-25-web
layer: web
version: 2
status: APPROVED
updated_at: 2026-12-08T12:57:29Z
produced_by: next-implementor
inputs:
  - { path: docs/stories/epic-00/US-00-25-web/story.md, version: 2 }
  - { path: docs/stories/epic-00/US-00-25-web/context.md, version: 3 }
  - { path: docs/stories/epic-00/US-00-25-web/spec.md, version: 2 }
  - { path: docs/stories/epic-00/US-00-25-web/plan.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-25-web/tests.md, version: 1 }
feedback:
  - { at: 2026-12-08T12:53:30Z, from: REVIEW, key: implementation_issues }
---

# US-00-25-web — Implementation

Paths under `apps/web/src` unless stated. # = `plan.md` → Changes. All `tests.md` stubs are replaced.

## Changes

- 1: `apps/web/package.json`, `pnpm-lock.yaml` — `react-day-picker` 10.0.2, `@radix-ui/react-popover` 1.3.3 (Deviations), exact (AC-1)
- 2: `features/i18n/messages/{en,uk}.json` — `fields.datePicker.*` x7; `errors.calendar_date` reworded (AC-1, 6)
- 3-4: `features/i18n/utils/format-date.ts`, `index.ts` — six UTC styles over one helper; exported (AC-1)
- 5: `lib/utils/calendar-date.ts` — `isoYear`, `toUtcDate`, `toIsoDate`, `yearRange`, `clampMonth`, `shiftMonth` (AC-1, 5)
- 6-8: `lib/utils/date-picker-trigger.ts`, `next-form-field.ts`, `form-enter-keydown.ts` — trigger is a form field; Ctrl/Cmd+Enter submits; plain Enter returns (AC-4)
- 9: `components/ui/field-label-id.ts`, `field.tsx` — `fieldLabelId`; `Label` id (AC-1)
- 10: `hooks/use-date-picker.ts` — open, shown month (reset on open), choose / clear, trigger keys, initial focus, panel Enter guard (AC-1, 3)
- 11: `components/ui/date-picker-caption.tsx` — Previous, month and year `Select`s clamped into limits, Next (AC-1, 5)
- 12: `components/ui/date-picker-calendar.tsx` — `DayPicker` per D3, `lang={locale}`; day button = ghost `icon` variant; Clear only with a value (AC-1, 5)
- 12a: `components/ui/date-picker-{month-caption,weekdays,day}.tsx` — library overrides, one per file: empty caption, visible `thead`, `aria-current` on today (AC-1)
- 13: `components/ui/date-picker.tsx` — trigger + modal Popover; name by label id + own id (AC-1, 7)
- 14: `features/goals/utils/require-today.ts` — `cache(getToday)`, session redirect, else `null` (AC-2)
- 15-16: `create-goal-gate.tsx`, `edit-goal-gate.tsx` — `Promise.all` with Projects / Goal; order per F15; pass `today` (AC-2)
- 17-18: `create-goal-form.tsx`, `edit-goal.tsx`, `edit-goal-form.tsx`, `goal-fields.tsx` — `today`, `control`, `onDeadlineChange`; `Controller` + `DatePicker` (`clearable`); `register` slot kept (AC-1, 6)
- 19: `use-create-goal-form.ts`, `use-edit-goal-form.ts` — `zodResolver`; `badInput` path out; `handleDeadlineChange`; `control` (AC-6)
- 20: `goals/utils/goal-resolver.ts`, `deadline-value.ts` + specs — deleted (AC-6)

## Deviations from the plan

- **D1 popover 1.3.3, not 1.3.4.** 1.3.4 uses `react-dismissable-layer` 1.2.4, `Select` 2.4.3 uses 1.2.3: two layer stacks, so one Esc closed the caption `Select` and the panel together. 1.3.3 shares 1.2.3 with `Select`; the "Esc closes only the Select" case passes with no Esc code. Peers include React 19.3.0. Revisit when `Select` moves to 1.2.4.
- **D5:** `handlePanelKeyDown` stops only `Enter` (all the form reads) and prevents a held one; Esc and Tab are untouched.
- **D7 name:** jsdom's accessible-name library drops a self-reference when a `<label for>` exists, so the trigger also sets `aria-label` to its shown text (the "myself" pattern). Name: "Deadline Nov 28, 2026". Without an `id` the caller's `aria-label` stays.

## Green run

- Round 2: web `lint` exit 0 (0 errors, 3 warnings, all in files this story does not touch); `typecheck` exit 0; `build` exit 0.
- `pnpm --filter @archipelago/web test`: exit 0, 425 files, 7462 passed, 0 failed (red run was 202 failed; the new uk `lang` assertion failed before F2).
- `pnpm format:check` exit 0. `test:int` (round 1, untouched since): exit 0, 16 files, 293 passed.
- `grep date-fns apps/web/src`: only the spec's own guard; `badInput` / `goalResolver`: none.
- Manual M-1 (keys in Chrome, Safari, Firefox) and M-2 (320 px) stay **not met**: no real browser. The human makes them at HUMAN_ACCEPTANCE.

## Test repairs

All setup or selector, no expectation changed:

- `create-goal-form.spec.tsx`: `today={TODAY}` on three `<CreateGoalForm>` renders that lacked the new required prop. `edit-goal-form.spec.tsx`: same on the Activity render.
- Both form specs, "Enter in Deadline opens the calendar": the submit button is read with `hidden: true`, because the modal panel `aria-hidden`s the page (spec AC-3a); the "not focused" assertion is unchanged.
- `app/[locale]/(protected)/goals/create/page.spec.tsx` (not in `tests.md`): mocks `require-today` (`2026-06-10`), because the gate now reads today (plan → Impact: setup only).

Round 2 additions REVIEW asked for (they add expectations; none is changed, loosened or removed):

- `components/ui/date-picker.spec.tsx`, uk test: no `[lang="en-US"]` in the panel and the grid's `lang` root is `uk` (F2).
- `lib/utils/calendar-date.spec.ts`: `isoYear` cases 50, 1, 2026, 9999 (F3).

## Notes for review

- The library's `Weekdays` is `aria-hidden`, which hid the `columnheader`s the spec reads: `DatePickerWeekdays` renders a plain `thead`. `DatePickerDay` adds `aria-current="date"` on today (the library sets `data-today` only); its unused `day` carries a reasoned `eslint-disable-next-line`, as in `goal-filter-bar.spec.tsx`.
- Initial focus: `onOpenAutoFocus` focuses `[data-day=<iso>] button` (D4); focus return is Radix's default.
- Existing code that breaks a rule and is outside the story: left as is; nothing breaks the app or opens a vulnerability.
- Pattern 10a and the design README promotion happen at HUMAN_ACCEPTANCE.

## Feedback addressed

- **F1:** `DAY_BUTTON` = `cn(buttonVariants({ variant: 'ghost', size: 'icon' }), …)` with only the today and selected modifiers; the hand-rolled hover, pressed, focus and `opacity-50` / `cursor-not-allowed` classes are gone. The library sets `disabled` or `aria-disabled` on a day, so the base gives 60% and no pointer events.
- **F2:** `DayPicker` gets `lang={locale}`; the uk test asserts it (red before, green after).
- **F3:** `pad` → `isoYear` in `lib/utils/calendar-date.ts`, also used by `toIsoDate`; unit cases added.
- **F4:** `DatePickerMonthCaption`, `DatePickerWeekdays`, `DatePickerDay`, one file each. No library option hides the caption (`MonthCaption` always renders), so the empty override stays.
- **F5:** The `_day` warning is gone (reasoned disable); the warning count above is corrected.
- **F6:** Selected day keeps its fill: `group-aria-selected:hover:bg-primary-hover`, `…:active:bg-primary-active`, text `primary-foreground`. Browser check stays with M-1.
