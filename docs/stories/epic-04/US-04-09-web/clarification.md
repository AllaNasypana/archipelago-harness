---
artifact_type: clarification
story: US-04-09-web
layer: web
version: 1
status: APPROVED
interview: done
updated_at: 2026-12-10T08:30:59Z
produced_by: story-clarifier
inputs:
  - { path: docs/stories/epic-04/US-04-09-web/story.md, version: 2 }
---

# US-04-09-web — Clarification

## Questions

### Q1 [navigation] — What one picked date writes to a URL with no dates

- **Status:** answered
- **Question:** With no date in the URL, From and To show the current week. When the user picks
  one date, does the URL get only that date, or both shown dates?
- **Why it matters:** What the fields show after the first change, when the range error can
  occur, the URL tests and the AC-1 wording.
- **Recommended:** Both shown dates: the fields keep what the user saw and the range check
  compares with the visible counterpart.
- **Answer:** "a"
- **Decision:** C1.

### Q2 [states] — Where a rejected From/To pick is held

- **Status:** answered
- **Question:** May the bar hold a rejected pick (From after To) as local draft state, although
  pattern 04 forbids copying filters into `useState`? What clears it?
- **Why it matters:** Pattern 04 is binding; the spec must name the state and every event that
  drops it.
- **Recommended:** Yes: a local draft of the one rejected date, keyed to the current URL, dropped
  by any navigation (Back/Forward, Clear, a Project or Goal change) and by a valid pick.
- **Answer:** "пооджуюся з рекомендацією"
- **Decision:** C2.

### Q3 [states] — A URL `goalId` or `projectId` with no option

- **Status:** answered
- **Question:** How does the bar show a URL ID that has no option (a Goal of another Project, an
  unknown or foreign ID)? Does choosing a Project drop a `goalId` not of that Project?
- **Why it matters:** D-04-06 settles only the api's empty page; "All goals" would misstate the
  filter, and dropping the value would contradict story AC-5.
- **Recommended:** Keep every UUID-valid value in the URL and the key; the Goal Select also lists
  the URL's Goal when it exists in another Project; a value with no option shows "Unknown
  project" / "Unknown goal"; choosing a Project removes a `goalId` not of it in the same
  navigation.
- **Answer:** "погоджуюся з усіма чотирма"
- **Decision:** C3.

### Q4 [design] — A DatePicker value after `max`

- **Status:** answered
- **Question:** The default To is the week's Sunday, after today (`max`) on every day but
  Sunday. May this story extend the shared `DatePicker` symmetrically to `min`: a value after
  `max` stays shown and dimmed, cannot be chosen, the calendar opens on `max`'s month?
- **Why it matters:** It changes `components/ui/date-picker` and `hooks/use-date-picker`, shared
  with the Goal forms.
- **Recommended:** Yes, with its spec cases; a URL `to` after today shows the same way.
- **Answer:** "так, дозволяю розширення в межах цієї сторі"
- **Decision:** C4.

### Q5 [copy] — The block for a URL opened with From later than To

- **Status:** answered
- **Question:** The mockup draws "Choose a valid date range" with no text, action or Ukrainian.
  What are the en/uk title and text, and does it offer Clear filters?
- **Why it matters:** Strings in `en` + `uk` (BR-032) and the block's action are spec content.
- **Recommended:** "Choose a valid date range" / "Виберіть правильний діапазон дат"; "Change one
  of the dates, or clear the filters." / "Змініть одну з дат або скиньте фільтри."; action Clear
  filters with the focus rule of R12.
- **Answer:** "так, підходять ці тексти й дія"
- **Decision:** C5.

### Q6 [states] — Filtered and empty with no Goal to contribute to

- **Status:** answered
- **Question:** With a filter in the URL, no rows and no Goal that can receive a Contribution:
  the filtered block or the no-Goal block?
- **Why it matters:** The empty gate needs one order.
- **Recommended:** With any filter param the filtered block; the no-Goal block only for the
  default range, as built.
- **Answer:** "так, погоджуюся з рекомендацією"
- **Decision:** C6.

### Q7 [bff] — A hand-made malformed or reversed query at the BFF `GET`

- **Status:** answered
- **Question:** What does the BFF `GET /api/contributions` do with a malformed or reversed query?
- **Why it matters:** The BFF is a server boundary (AGENTS.md §5); today it ignores every key but
  `cursor`.
- **Recommended:** Parse with the page's Zod schema (malformed value dropped); a reversed pair
  answers `400 validation_failed` with `date_range_order` under `from` and `to` without calling
  NestJS; a NestJS `400` maps to the failed outcome.
- **Answer:** "так, погоджуюся з рекомендацією"
- **Decision:** C7.

## Decisions

- C1 (Q1): With no date in the URL, picking one date navigates with **both** shown dates (the
  picked one and the other field's shown week bound). A URL with one date comes only from a link.
- C2 (Q2): A rejected pick (From after To) is a local draft of that one date, keyed to the
  current URL; it is not a filter and never reaches the URL or the query key. It is dropped by a
  valid pick in either field and by any navigation (Back/Forward, Clear filters, a Project or
  Goal change, which navigates with the last valid range).
- C3 (Q3): (1) every UUID-valid `projectId` / `goalId` stays in the URL and the key and is sent
  (empty page, filtered empty block with Clear filters); (2) the Goal Select also lists the URL's
  Goal when it exists in another Project; (3) a value with no option shows the placeholder
  "Unknown project" / "Unknown goal" ("Невідомий проєкт" / "Невідома ціль"), never "All …";
  (4) choosing a Project removes a `goalId` not of that Project in the same navigation.
- C4 (Q4): This story extends the shared `DatePicker` (`components/ui/date-picker`,
  `hooks/use-date-picker`) symmetrically to `min`: a value after `max` stays shown and dimmed,
  cannot be chosen, and the calendar opens on `max`'s month. The Goal forms' behavior does not
  change.
- C5 (Q5): A URL opened with From later than To shows, instead of rows, the block "Choose a valid
  date range" / "Виберіть правильний діапазон дат" with the text "Change one of the dates, or
  clear the filters." / "Змініть одну з дат або скиньте фільтри." and the action Clear filters
  (focus then goes to From, as R12).
- C6 (Q6): With any filter parameter and no rows, the filtered empty block is shown even when no
  Goal can receive a Contribution; the no-Goal block stays for the default range only.
- C7 (Q7): The BFF `GET /api/contributions` parses the query with the page's Zod schema (a
  malformed value is dropped); a reversed pair answers `400 validation_failed` with
  `date_range_order` under `from` and `to` without calling NestJS; a NestJS `400` maps to the
  failed outcome.

## Assumptions

- None: every question was answered by the owner; R1–R18 of `context.md` were not vetoed.

## Out of scope

- The range and total line (US-04-06-web); Saved outside the list (US-04-19-web).
- Any change of the api contract of US-04-05-api.

## Needs an ADR

- None.

## Spec checklist

- Route: the filter bar in the `(list)` page slot; options read on the server in a gate;
  `weekStart` / `weekEnd` / `today` from the api.
- One Zod schema for `from`, `to`, `projectId`, `goalId` (pattern 04), used by the page and the
  BFF `GET` (C7); the normalized filters in the query key; the request, the BFF handler and the
  adapter carry the four filters.
- Navigation: `router.push` with `scroll: false`; both shown dates on a first date pick (C1); a
  Project choice drops a `goalId` not of it (C3.4); focus stays on the used control.
- Range error: the local draft, what drops it (C2), `aria-invalid`, the message with
  `role="alert"`, no request; the block for a reversed URL pair with its copy and action (C5);
  the check iterates `dateRangeVectors`.
- Select states: "All …", archived marks, a Goal of another Project listed, "Unknown project" /
  "Unknown goal" (C3).
- Shared `DatePicker`: a value after `max` (C4), with its cases and the unchanged Goal forms.
- Empty states and their order (R11, C6); Clear filters shown, its focus rule, the hook moved to
  `src/hooks/` (D-04-15) with the Goals List unchanged.
- Every new string in `en` + `uk` (R14, C3, C5); 320 px layout (R15) and the keyboard path as
  manual checks.

## Story changes

- AC-1, after "From and To show the current week when the URL has no dates": add "; picking one
  date then writes both shown dates to the URL (C1); a shown value after today stays shown and
  dimmed and cannot be chosen (C4)".
- AC-2, after "no request is sent": add "; the rejected date is a local draft dropped by a valid
  pick or any navigation (C2)"; after "a block instead of rows": add "(\"Choose a valid date
  range\" with Clear filters, C5)".
- AC-4, at the end: add "; with a filter and no rows this block is shown even when no Goal can
  receive a Contribution (C6)".
- AC-5 changed to: Given a `goalId` not of the selected `projectId`, or an unknown ID, then the
  value stays in the URL, the list is empty with the filtered block, the Select shows the Goal
  of another Project by its name and a value with no option as "Unknown project" / "Unknown
  goal", and choosing a Project drops a `goalId` not of it (C3); a malformed value is dropped by
  the page and by the BFF `GET`, which refuses a reversed pair with `400` (C7); 320 px has no
  horizontal page scroll. _(D-04-06, epic §5, NFR-006)_
- Notes: add "This story extends the shared DatePicker for a value after `max` (C4)."
