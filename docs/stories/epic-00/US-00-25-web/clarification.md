---
artifact_type: clarification
story: US-00-25-web
layer: web
version: 2
status: APPROVED
interview: done
updated_at: 2026-12-08T12:25:00Z
produced_by: story-clarifier
inputs:
  - { path: docs/stories/epic-00/US-00-25-web/story.md, version: 2 }
---

# US-00-25-web — Clarification

## Questions

### Q1 [dependencies] — Where "today" comes from in Create and Edit Goal

- **Status:** answered
- **Question:** AC-1 requires a ring on today and the calendar opens on the chosen day "or today",
  but the Goal forms have no server source of today; only US-04-02-api (READY, below this story in
  the backlog) will provide one, and the web may not compute it (ADR-014, ADR-017, ADR-020,
  D-04-08). Where does today come from?
- **Why it matters:** decides the story's dependency and backlog order, whether AC-1 holds for the
  Goal forms, and which month opens for an empty Deadline (`react-day-picker` falls back to the
  browser clock for `today` and the initial month).
- **Recommended:** (a) depend on US-04-02-api, which goes first; the Goal pages read today through
  a BFF route reused by the Contributions stories.
- **Answer:** "(a) Depend on US-04-02-api (Recommended)"
- **Decision:** `depends_on: US-04-02-api`; US-04-02-api moves above this story (backlog amend);
  the Goal pages read today from the api through the BFF → D-04-16.

### Q2 [design] — Caption month/year Select and the year range

- **Status:** answered
- **Question:** Shared `Select` or the library's native dropdowns in the caption, and how many
  years does the year list show for a Deadline?
- **Why it matters:** Foundations → Forms makes every list choice the shared `Select`; D-03-16
  allows 0001–9999; more than 8 options adds the search field (pattern 10a).
- **Recommended:** shared `Select` for both through the library's caption slots; year range = the
  chosen (or today's) year ± 100, a prop of the component.
- **Answer:** "Select, ±100 years (Recommended)"
- **Decision:** C1: month and year are the shared `Select` in the caption; the year list spans the chosen (or today's) year ± 100, a component prop.

### Q3 [copy] — Who formats month, weekday and day labels

- **Status:** answered
- **Question:** `features/i18n` formatters (new named styles, `en-US` / `uk-UA`) or the library's
  `date-fns` locale?
- **Why it matters:** ADR-020 "one place" and fixed tags; `date-fns` `uk` may word months
  differently from `Intl` `uk-UA`.
- **Recommended:** `features/i18n` formatters passed to the library; the spec lists each new style
  with its `en` and `uk` expectation.
- **Answer:** "features/i18n (Recommended)"
- **Decision:** C2: month, weekday and day labels come from new named styles in `features/i18n` (`en-US` / `uk-UA`) passed to the library; no `date-fns` locale text.

### Q4 [copy] — `errors.calendar_date` text

- **Status:** answered
- **Question:** The key holds the D-03-19 typed-date text but the api still answers
  `calendar_date`. Keep the key with new text, or as is?
- **Why it matters:** removing the key would show `errors.unexpected` for an api error.
- **Recommended:** keep the key, reword: "Choose a valid date." / "Оберіть коректну дату.".
- **Answer:** "Reword (Recommended)"
- **Decision:** C3: keep `errors.calendar_date`, text "Choose a valid date." / "Оберіть коректну дату.".

### Q5 [a11y] — Home / End in the calendar

- **Status:** answered
- **Question:** The mockup note adds Home / End (to the ends of the week); AC-2 does not list them.
  In scope?
- **Why it matters:** one more keyboard row in tests and in the runbook re-run.
- **Recommended:** yes — the library provides it, and the mockup note is the owner's design.
- **Answer:** "Yes (Recommended)"
- **Decision:** C4: Home / End move to the start / end of the week; added to AC-2.

### Q6 [states] — When the server read of today fails (blocking)

- **Status:** answered
- **Question:** What do Create Goal and Edit Goal show when `getToday()` fails (`unexpected`; a
  `session_*` code redirects as `requireGoal` does)?
- **Why it matters:** D-04-16 forbids the browser clock, so without today the calendar has no ring
  and no month to open an empty Deadline on; the spec needs the state and its test.
- **Recommended:** (a) the page shows its existing load error (`CreateGoalLoadError` /
  `GoalLoadError`) — one failure state per page, already built and translated.
- **Answer:** "Load error (Recommended)"
- **Decision:** C5: when `getToday()` fails with `unexpected`, Create Goal shows
  `CreateGoalLoadError` and Edit Goal shows `GoalLoadError`; a `session_*` code redirects as
  `requireGoal` does; no fallback month, no new strings.

## Decisions

- D-04-16 (Q1): the DatePicker's today in the Goal forms comes from US-04-02-api through the BFF;
  this story depends on it — recorded in the epic's decisions.md.
- C1 (Q2): caption month + year are the shared `Select`; year range = chosen or today's year ± 100,
  a prop of the component.
- C2 (Q3): every calendar text is formatted by `features/i18n` named styles (ADR-020).
- C3 (Q4): `errors.calendar_date` stays, reworded "Choose a valid date." / "Оберіть коректну дату.".
- C4 (Q5): Home / End move to the start / end of the week.
- C5 (Q6): a failed read of today shows the page's existing load error; a session code redirects.

## Assumptions

## Out of scope

- The runbook rows GF-1, GF-2, GF-6 (re-run by US-04-15-ops, D-04-11).
- The Contributions callers of the DatePicker (first/last day = today, no Clear) — later stories.

## Needs an ADR

- None.

## Spec checklist

- `DatePicker` props: value (`''` | `YYYY-MM-DD`), onChange, today (`YYYY-MM-DD`, from the api),
  first/last selectable day, clearable, year range (default ± 100), label / aria wiring, error.
- How Create / Edit Goal pages get today: a server-side `requireToday(locale)` in `features/goals`
  over US-04-20-web's `getToday()` (modelled on `requireGoal`), passed to the forms; the BFF read
  itself is US-04-20-web's (D-04-16). Failure state per C5, with its test.
- `YYYY-MM-DD` ↔ library `Date` mapping in UTC, never `new Date(string)` locally (ADR-020, ADR-006).
- Week from Monday in `en` and `uk`; today ring, chosen day filled, out-of-range days dimmed.
- Caption month / year `Select`s (C1) and the new `features/i18n` styles with `en` and `uk`
  expectations (C2).
- Keyboard: closed trigger (Enter, Space, Arrow Down open; no submit / move-on), in the panel
  arrows, Page Up / Down, Home / End, Enter / Space choose and close, Esc closes; focus return;
  FR-051 Enter-to-next-field and Ctrl/Cmd+Enter submit across the trigger (R5).
- Goal forms: `Controller` wiring, removal of `goalResolver`, `deadlineValue`, `readDeadline` and
  the `badInput` path with their specs; hooks back to `zodResolver`; Edit dirty check unchanged.
- `en` / `uk` keys (R6 strings, C3 text); 320 px layout of the field and the open panel.
- Exact pinned versions of `react-day-picker` and `@radix-ui/react-popover`.

## Story changes

Applied to `story.md` v2 on confirmation (2026-12-08). The backlog amend is done (D-04-16: order US-04-01-api, US-04-02-api, US-04-20-web, US-00-25-web):

- Front matter: `depends_on: US-04-20-web` (D-04-16, not US-04-02-api); `epic_refs` add D-04-16,
  D-04-08.
- AC-1 add: "today" is the date the api returns, read on the server through `getToday()`
  (D-04-08, D-04-16); an empty Deadline opens on today's month; the year Select spans the chosen
  or today's year ± 100; if today cannot be read, the page shows its existing load error (C5).
- AC-2 add: Home / End move to the start / end of the week.
- AC-4 add: a bad Deadline from the api shows "Choose a valid date." / "Оберіть коректну дату."
  (`errors.calendar_date`).
- Notes: "Today" line → the Goal pages read today on the server through US-04-20-web's
  `getToday()`; the Contributions stories reuse that read;
  UI line → Edit Goal draws the field closed only; the open calendar is in `06-create-goal.html`.
