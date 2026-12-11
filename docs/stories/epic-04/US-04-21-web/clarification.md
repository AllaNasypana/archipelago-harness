---
artifact_type: clarification
story: US-04-21-web
layer: web
version: 1
status: APPROVED
interview: done
updated_at: 2026-12-08T20:40:00Z
produced_by: story-clarifier
inputs:
  - { path: docs/stories/epic-04/US-04-21-web/story.md, version: 3 }
---

# US-04-21-web — Clarification

## Questions

### Q1 [states] — Calendar on Edit with a stored Deadline before today

- **Status:** answered
- **Question:** On Edit Goal with a stored Deadline before today and `min=today`, what does the
  open calendar show, and where is the focus? The delivered primitive clamps the grid to today's
  month while the caption shows the stored month, and the open-focus target is disabled.
- **Why it matters:** Widens the story into the shared `components/ui/date-picker*` and
  `hooks/use-date-picker.ts` (used by the Contributions pickers too); the story note "no change to
  the primitive is expected" does not hold.
- **Recommended:** B — open on today's month with focus on today; Previous and the month/year
  Selects reach back to the stored day's month, where the stored day shows filled and dimmed;
  nothing earlier. Keeps AC-2 as written and focus on an enabled day (NFR-005).
- **Answer:** "B: today, back to saved (Recommended)"
- **Decision:** C1 — with a value before `min`, the DatePicker opens on the month of `min` (today)
  with focus on it; Previous and the month/year Selects reach back to the value's month and no
  further; the value shows filled and dimmed and cannot be chosen. The shared primitive
  (`components/ui/date-picker*`, `hooks/use-date-picker.ts`) changes; pickers whose value is in
  range behave as before.

### Q2 [copy] — Text of the refusal under Deadline

- **Status:** answered
- **Question:** What is the `en`/`uk` text of `errors.goal_deadline_before_today`?
- **Why it matters:** Message keys and the strings spec; AC-4 checks both languages.
- **Recommended:** `en` "The deadline can't be earlier than today." / `uk` "Дедлайн не може бути
  раніше за сьогодні."
- **Answer:** "Recommended wording"
- **Decision:** C2 — `errors.goal_deadline_before_today`: `en` "The deadline can't be earlier than
  today." / `uk` "Дедлайн не може бути раніше за сьогодні."

### Q3 [states] — Re-read today after the refusal

- **Status:** answered
- **Question:** After the refusal, does the page re-read today so the calendar's first day moves
  (form opened before midnight, submitted after)?
- **Why it matters:** Without a re-read the calendar still offers the day the api just refused.
- **Recommended:** No re-read; the field error says why and the next load moves the first day
  (stays inside D-04-18's scope).
- **Answer:** "No re-read (Recommended)"
- **Decision:** C3 — no re-read of today after the refusal; the form keeps its values and the
  calendar keeps the first day it opened with until the next page load.

## Decisions

- C1 (Q1): a DatePicker value before `min` opens the calendar on `min`'s month with focus on `min`;
  Previous and the month/year Selects reach back to the value's month, no further; the value is
  filled and dimmed, not choosable. Change in the shared primitive; in-range pickers unchanged.
- C2 (Q2): `errors.goal_deadline_before_today` — `en` "The deadline can't be earlier than today." /
  `uk` "Дедлайн не може бути раніше за сьогодні."
- C3 (Q3): no re-read of today after the refusal.

## Assumptions

- None.

## Out of scope

- A Zod rule or a vector set for "before today" (D-04-18).
- Re-reading today after a refusal (C3).
- Changing Overdue (FR-021) or the api contract (US-04-21-api).

## Needs an ADR

- None.

## Spec checklist

- Route/feature: `features/goals` Create and Edit Goal; Deadline `DatePicker` gets `min={today}`
  from the existing `requireToday` (D-04-16); `clearable` stays.
- Shared primitive change (C1): `hooks/use-date-picker.ts`, `components/ui/date-picker*.tsx` —
  open month and focus target when value < min, lowest reachable month = min(value month, min
  month), the out-of-range value shown selected and disabled; unchanged behaviour for in-range
  values and the Contributions pickers; keyboard (Foundations → Dates) still holds.
- BFF adapters `create-goal.ts`, `update-goal.ts`: expect `[422, 'goal_deadline_before_today']`
  and attach `fieldErrors: { deadline: [code] }` (pattern 07); `toCreateGoalOutcome` /
  `toUpdateGoalOutcome` map it to `field_errors`; `stale_write` still wins on Edit (R6).
- UI states: error under Deadline, field marked (`aria-invalid`), focus on Deadline (R4), no toast;
  Edit not dirty with an untouched past Deadline (R5).
- Strings: `errors.goal_deadline_before_today` in `en.json` and `uk.json` (C2); parity spec.
- Tests: update `goal-fields.spec.tsx:199` (picks a past day; superseded by D-04-18) to a day ≥
  today; DatePicker hook/component specs for C1; adapter and outcome specs for the 422; 320 px
  layout (AC-5) is the delivered popover.

## Story changes

- AC-2 changed to: Given Edit Goal with a stored Deadline before today, then the field shows that
  date, the form is not "unsaved", and saving other changes without touching the Deadline
  succeeds; when I open the calendar it shows today's month with the focus on today, and Previous
  or the month/year Selects reach back to the stored day's month (no further), where the stored
  day shows chosen and dimmed and cannot be chosen again.
- AC-4 adds: the message is `en` "The deadline can't be earlier than today." / `uk` "Дедлайн не
  може бути раніше за сьогодні."; the page does not re-read today.
- Notes: "no change to the primitive is expected" replaced by "the shared `DatePicker`
  (`components/ui/date-picker*`, `hooks/use-date-picker.ts`) changes for a value before its first
  day (C1); pickers whose value is in range behave as before."
