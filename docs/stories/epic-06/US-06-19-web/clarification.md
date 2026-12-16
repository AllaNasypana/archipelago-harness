---
artifact_type: clarification
story: US-06-19-web
layer: web
version: 1
status: APPROVED
interview: done
updated_at: 2026-12-16T13:13:32Z
produced_by: story-clarifier
inputs:
  - { path: docs/stories/epic-06/US-06-19-web/story.md, version: 2 }
---

# US-06-19-web — Clarification

The owner's answers C1–C6 of `docs/stories/epic-06/US-06-01-web/clarification.md` are reused
(quoted in `context.md` → Sources) and were not asked again.

## Questions

### Q1 [acceptance] — The story changes proposed at US-06-01-web

- **Status:** answered
- **Question:** Do the story changes proposed at US-06-01-web carry over: AC-1 the non-Monday /
  non-date correction (URL replaced, valid `tab` kept); AC-3 This week in the calendar footer; AC-5
  a week change keeps the tab, and each tab shows its section card with the heading only?
- **Why it matters:** Today they live only in Notes and US-06-01-web C2, C4, C6; an AC makes each a tested
  criterion of the spec.
- **Recommended:** Yes, all three, worded from US-06-01-web C4, C6 and C2.
- **Answer:** "Yes, all three (Recommended)"
- **Decision:** AC-1, AC-3 and AC-5 are extended as listed under Story changes.

### Q2 [navigation] — "Go to the current week" and This week: which URL

- **Status:** answered
- **Question:** Do "Go to the current week" (header and beyond-range block) and the calendar's This
  week link to `?week=<currentWeekStart>` (keeping `&tab=`) or to `/weekly-focus`?
- **Why it matters:** Fixes the hrefs the tests assert and whether the URL names the week after the
  jump.
- **Recommended:** `?week=<currentWeekStart>`, keeping a valid `tab`, as Previous / Next (US-06-01-web C4).
- **Answer:** "?week=<current Monday> (Recommended)"
- **Decision:** All three go to `?week=<currentWeekStart>` of the planning state and keep a valid
  `tab`.

### Q3 [navigation] — A date the api cannot place

- **Status:** answered
- **Question:** A `week` with the date shape that the api refuses with `400` (e.g. after
  `9999-12-20`): treat it as a non-date or show Load error?
- **Why it matters:** D-06-06 covers "not a Monday" and "not a date", not a valid date that no week
  can hold.
- **Recommended:** As a non-date: replace to `/weekly-focus`, `tab` kept. Load error stays for a
  failed read, where Try again can help.
- **Answer:** "Treat as a non-date (Recommended)"
- **Decision:** A `400` on `week` replaces the URL with `/weekly-focus` (valid `tab` kept); Load
  error is only for a failed read (`5xx`, network).

### Q4 [navigation] — `previousWeekStart` / `nextWeekStart` is `null`

- **Status:** answered
- **Question:** How is the arrow drawn when the api gives no previous or next week?
- **Why it matters:** US-06-18-api leaves the `null` handling to this story.
- **Recommended:** `aria-disabled` with no `href`, like Next on the last plannable week, with no
  extra text; no test beyond the component case.
- **Answer:** "aria-disabled, no link (Recommended)"
- **Decision:** A `null` neighbour draws its arrow `aria-disabled` with no `href` and no extra text;
  one component test.

### Q5 [navigation] — An unknown `tab` value

- **Status:** answered
- **Question:** `&tab=` with a value other than `comparison` / `history` (or repeated): show Plan and
  leave the URL, or replace the URL without `tab`?
- **Why it matters:** US-06-01-web C4 corrects only `week`; web-patterns §4 drops an invalid param with `.catch`
  and no redirect.
- **Recommended:** Show Plan, no redirect.
- **Answer:** "Show Plan, keep URL (Recommended)"
- **Decision:** An unknown or repeated `tab` shows Plan and causes no redirect.

## Decisions

- C1 (Q1): AC-1, AC-3 and AC-5 take over the changes proposed at US-06-01-web.
- C2 (Q2): "Go to the current week" (header, beyond-range block) and This week go to
  `?week=<currentWeekStart>` and keep a valid `tab`.
- C3 (Q3): a `week` the api refuses with `400` is treated as a non-date; Load error is only for a
  failed read.
- C4 (Q4): an arrow without a week is `aria-disabled`, with no `href` and no extra text.
- C5 (Q5): an unknown or repeated `tab` shows Plan, with no redirect.

C1–C6 of US-06-01-web also bind this story; where this file says "US-06-01-web C<n>", that list is
meant.

## Assumptions

- None.

## Out of scope

- The contents of the tabs, including their Empty states: later stories (US-06-01-web C2).
- Arming the unsaved-changes guard: the plan-form stories.
- The link to Reflection on a past week: EPIC-08.

## Needs an ADR

- None.

## Spec checklist

- Route `/weekly-focus` under `(protected)`; one Zod schema for `week` and `tab`.
- Resolving the week: none, a Monday, another day, a non-date, a date refused with `400`; which
  corrections replace the URL, and the `tab` in each.
- The `lib/api` adapter of `GET /focus/planning-state` and its error mapping (`400`, `401`, `5xx`).
- Week control: hrefs of Previous / Next / "Go to the current week"; `aria-disabled` cases (from the
  last plannable week on, and a `null` neighbour).
- `DatePicker` options: week mode, dimmed-week skipping, footer with the limit and This week;
  existing date fields unchanged; keyboard and focus return.
- Badge per kind of week, past-week banners, beyond-range block.
- Tabs: hrefs, `aria-current`, the section card of each.
- Loading (static title, subtitle and tabs; skeleton for the rest) and Load error with Try again.
- `en` + `uk` keys; 320 px with no horizontal page scroll.

## Story changes

Edits to story.md, applied after confirmation:

- AC-1 added: a `week` that is not a Monday opens the week that contains it, and one that is not a
  date, or that the api refuses, opens the current week; the URL is replaced (that Monday;
  `/weekly-focus`) and a valid `tab` is kept. Refs: D-06-06, C3.
- AC-2 added: "Go to the current week" opens `?week=<current Monday>`. Ref: C2.
- AC-3 added: the calendar footer has This week, which opens the current week. Refs: US-06-01-web
  C6, C2.
- AC-5 added: a week change keeps the tab, and each tab shows its section card with the heading
  only. Refs: US-06-01-web C2, C4.
