---
artifact_type: context
story: US-00-25-web
layer: web
version: 1
status: DRAFT
updated_at: 2026-12-08T10:02:45Z
produced_by: context-builder
inputs:
  - { path: docs/stories/epic-00/US-00-25-web/story.md, version: 1 }
rules:
  - { path: AGENTS.md, commit: d9920eda5a3f }
  - { path: apps/web/AGENTS.md, commit: 6713c3d23d6b }
  - { path: apps/web/docs/web-patterns.md, commit: 8bf84095236b }
  - { path: docs/architecture/module-map.md, commit: 03e7e57b7fca }
  - { path: apps/web/docs/patterns/01-react-compiler.md, commit: 876a4643c716 }
  - { path: apps/web/docs/patterns/08-file-roles.md, commit: 49ffe2672608 }
  - { path: apps/web/docs/patterns/09-styles.md, commit: 1b09685ddeec }
  - { path: apps/web/docs/patterns/09a-interactive-elements.md, commit: 03e7e57b7fca }
  - { path: apps/web/docs/patterns/10-localization.md, commit: e507ecb59c1f }
  - { path: apps/web/docs/patterns/10a-form-primitives.md, commit: 1b09685ddeec }
  - { path: apps/web/docs/patterns/12-tests.md, commit: 1b09685ddeec }
---

# US-00-25-web — Context

## Story in one line

Build the one shared `DatePicker` of the product (`components/ui`; a field-surface button that
opens a `react-day-picker` calendar in a `@radix-ui/react-popover` panel, week from Monday, text
in the page language, keyboard per the design README, options: first/last selectable day, Clear,
month + year Select in the caption, "today" given by the server) and move the Deadline of Create
Goal and Edit Goal to it, removing the native date input and the D-03-19 partly-typed-date path
(D-03-50, D-04-01 item 3). The Contributions forms and filters reuse it later.

## Sources

### docs/stories/epic-03/decisions.md

#### D-03-50 — Decision

> - **Decision:** Every date field of the product is the shared `DatePicker`: a button with the
>   field surface that opens our calendar, built on `react-day-picker` in a
>   `@radix-ui/react-popover` panel (both dependencies approved; versions pinned by the story).
>   The native date input is no longer used, because its format and calendar differ by browser and
>   system. The Deadline of Create Goal and Edit Goal is reworked to it by a `US-00` web story at
>   the start of EPIC-04, before the Contributions forms and filters, which use the same
>   component: the date is chosen in the calendar and not typed, the caption has a month and a
>   year Select, and Clear removes the optional date. D-03-19 (a partly typed date,
>   `validity.badInput`) is superseded: its error text and its check are removed with the native
>   input. The rule is in `docs/design/README.md` → Foundations → Dates; the mockup is
>   `docs/design/mockups/epic-03-goals/06-create-goal.html`, state Deadline calendar.

#### D-03-19 — Status

> - **Status:** DECIDED — superseded by D-03-50 (2026-12-07) once its `US-00` web story is accepted

#### D-03-16 — Deadline format

> - **Decision:** The Deadline is absent or `null` (no deadline), or a `YYYY-MM-DD` string that is
>   a real Gregorian date with year `0001`–`9999`; past, today and future are all valid.

#### D-03-37 — Enter on a closed select

> - **Decision:** Enter on a closed select opens its list and never submits the form, in Chrome,
>   Firefox and Safari, for every select

### docs/stories/epic-04/decisions.md

#### D-04-01 — item 3

> 3. **Shared `DatePicker`** (D-03-50): `react-day-picker` in a `@radix-ui/react-popover` panel
>    (both dependencies approved by the owner on 2026-12-07; versions pinned by the story), and
>    the Deadline of Create Goal and Edit Goal reworked to it → US-00-25-web, before the
>    Contributions forms and filters. D-03-19 is superseded. Rule: design README → Foundations →
>    Dates; mockup `epic-03-goals/06-create-goal.html`, state Deadline calendar.

#### D-04-08 — "today" comes from an api read

> The web never computes "today" or a week (ADR-014 → Web, ADR-017), so an api read returns today, the current week and the week of a given date
> (US-04-02-api); the Add dialog, the DatePicker limit, the default range line, the Goal Details
> link and the cross-week status line use it.

#### D-04-11 — re-run of the Deadline rows (US-04-15-ops, not this story)

> re-runs the rows the foundation stories change: GL-6 (now the focus lands on the first filter,
> D-03-48) and the Deadline rows of the Goal forms (GF-1, GF-2, GF-6; DatePicker, D-03-50). Web
> stories cannot write `docs/runbooks/`.

### docs/product/archipelago-business-requirements.md

#### BR-008

> - **Rule:** Project required and immutable; Name 2–100 trimmed, unique per Project (case-insensitive); Description ≤1,000; Priority required, no default; Deadline optional (past allowed); initial state Active, not archived, 0%.

#### BR-013

> - **Rule:** Not in the future; defaults to Today in the timezone of the current week (the profile timezone, except after a timezone change, which applies from the next week — BR-018); "not in the future" is judged by the same Today; week membership uses that week's fixed timezone.

#### BR-018

> - **Rule:** Week = [Monday 00:00, next Monday 00:00) in the week's snapshotted IANA timezone; profile timezone change applies from the next calendar week and never re-buckets history. Week ID = local Monday date.

#### BR-032

> - **Rule:** UI available in English (default) and Ukrainian at first MVP launch; Ukrainian may be implemented after core epics but before launch; all strings externalized from the start; user-authored content never auto-translated; localization never changes calculations or stored values.

#### FR-016

> - **Acceptance criteria:** From `/goals/create` the Project is chosen manually; from Project Details `/goals/create?projectId=` preselects it; archived/foreign `projectId` never bypasses eligibility.

#### FR-018

> - **Acceptance criteria:** Active or Completed Goal; Name/Description/Priority/Deadline only; Project read-only; no progress control on this page.

#### FR-050 — unchanged form

> - Given the values equal the ones the form opened with, or the form has just been saved, then no question is asked.

#### FR-051

> - Given a create or edit form, on a page or in a dialog, when the user presses Enter in a single-line field or in a group of options, then the focus moves to the next field of the form and the form is not submitted.
> - Given the last single-line field or group of options of the form with no field after it, when the user presses Enter, then the focus moves to the submit button and the form is not submitted; Enter on the button submits it (D37).

> - Given any field of the form, when the user presses Ctrl+Enter (Cmd+Enter on macOS) or activates the submit button, then the form is submitted.

#### NFR-005

> - **Requirement:** WCAG 2.2 AA target; keyboard operation, visible focus, status not conveyed by color alone, accessible charts/tables.

> - Forms: the Tab order follows the visual order; Enter follows FR-051.

> - Browsers: keyboard operation is verified in the current versions of Chrome, Safari and Firefox.

#### NFR-006

> - **Requirement:** Responsive web. Login, Add Contribution, Dashboard and Reflection fully usable at 320 px width; no screen has horizontal page scroll at 320 px.

### docs/epics/EPIC-03_Goals_Management.md

#### §2 — Deadline field

> | Deadline | Optional calendar date; past, present and future dates allowed. |

#### GOAL-AC-06

> - **GOAL-AC-06:** Deadline is optional and accepts past, current and future dates.

#### GOAL-AC-11

> - **GOAL-AC-11:** Frontend validation and backend validation enforce the same field constraints; server remains authoritative.

### docs/epics/EPIC-04_Contributions_Management.md

#### Revision log 2026-12-07

> every date field is the shared DatePicker

### docs/design/README.md

#### Foundations — Dates

> - **Dates.** Every date field is the shared `DatePicker` (owner decision, 2026-12-07; it replaces
>   the native date input, whose format and calendar differ by browser and system): a button with
>   the field surface that shows the date in the language of the page (ADR-020, "Nov 28, 2026" /
>   "28 лист. 2026 р.") and opens our calendar — `react-day-picker` in a
>   `@radix-ui/react-popover` panel, both dependencies approved with the decision; versions are
>   pinned by the story that adds them. The date is chosen in the calendar and is not typed, so
>   D-03-19 (a partly typed date) no longer applies. The week starts on Monday in both languages
>   (BRD BR-018); today has a ring, the chosen day is filled, a day outside the allowed range is
>   dimmed. Enter, Space or Arrow Down on the field opens the calendar and does not submit or move
>   on (as a closed Select, D-03-37); arrows move by day and week, Page Up / Page Down by month;
>   Enter or Space chooses and closes, Esc closes with no change; the focus returns to the field.
>   Options of the one component: the first and last day that can be chosen ("today" is the
>   date the server gives, in the timezone of the current week — BRD BR-013 — never the browser clock); Clear for an optional date; a
>   month and a year Select in the caption for a date that may be far away (Deadline). Drawn in
>   [Foundations](mockups/foundations/index.html) → Date picker. Not built yet: a `US-00` web
>   story at the start of EPIC-04 builds it and moves the Deadline of the Goal forms to it.

#### Foundations — Forms (Select)

> A choice from a list is the shared `Select`, a listbox on
> `@radix-ui/react-select` (D-03-46), with the field surface.

#### Foundations — Mobile

> The design is supported from 320 px (BRD NFR-006, D33): one column below `sm`, no
> horizontal page scroll at 320 px on any screen.

#### EPIC-04 — Filters (a later caller of the options)

> From and To are shared DatePickers with no day after today and no Clear (Clear
> filters removes the dates); one of them alone is allowed.

### docs/adr/ADR-020-locale-aware-formatting.md

#### Decision — one place

> - **One place.** `features/i18n` exports the formatting functions; components, hooks and route
>   handlers never call `Intl.*`, `toLocaleString` or `toLocaleDateString` themselves.

#### Decision — locale tags

> - **Locale tags.** The route locale maps to a fixed BCP 47 tag: `en` → `en-US`, `uk` → `uk-UA`.
>   The formatters always receive that tag, never the default locale of the runtime or the browser.

#### Decision — calendar dates

> - **Calendar dates** (`YYYY-MM-DD`, ADR-006: a Deadline, a Contribution date, a week's Monday)
>   are formatted as that day, with no timezone conversion: the string is parsed as a UTC date and
>   formatted with `timeZone: 'UTC'`. They are never passed through `new Date(string)` in local
>   time.

#### Decision — named styles

> A story that needs a new style
> adds it there with its `en` and `uk` expectation in the spec.

#### Decision — what the web does not do

> - **What the web still does not do.** It computes no week boundary, no "today" and no Overdue
>   state: those come from the api (ADR-014). Formatting is display only.

### docs/adr/ADR-014-weeks-module.md

#### Web

> The browser and the BFF never compute week boundaries or "today". They send local dates
> (`YYYY-MM-DD`) and receive the week and its status from the API read models.

### docs/adr/ADR-017-date-library.md

#### Decision — apps/web

> - **`apps/web`** does not get the dependency. It never computes a week boundary or "today"
>   (ADR-014) and formats dates for display with the built-in `Intl` through the i18n layer.

### docs/adr/ADR-006-date-time-handling.md

#### Decision — calendar dates

> - **Calendar dates** (a day, e.g. a week's local Monday): PostgreSQL `date`, a `YYYY-MM-DD` string
>   in code and on the wire, never a `Date`.

### docs/adr/ADR-001-web-testing.md

#### Decision 2 — components

> - components with behavior (validation messages, disabled states, empty/error states),
>   queried by role and accessible name, not by CSS class;

## Existing code

| What                                                                                    | Where                                                                                                                              | Use                                                                                                                                                                                     |
| --------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Deadline field (`Input type="date"`, `sm:max-w-56`)                                     | `features/goals/components/goal-fields.tsx`                                                                                        | replace with the DatePicker through a `Controller`, as the Project `Select`                                                                                                             |
| `badInput` path: `goalResolver`, `deadlineValue`, `deadlineInput` refs / `readDeadline` | `features/goals/utils/goal-resolver.ts`, `utils/deadline-value.ts`, `hooks/use-create-goal-form.ts`, `hooks/use-edit-goal-form.ts` | remove with their specs (AC-4, D-03-50); the hooks go back to `zodResolver`                                                                                                             |
| `isCalendarDate`, BFF Zod `calendarDate` (`deadlineVectors`, ADR-004)                   | `features/goals/utils/is-calendar-date.ts`, `schemas/create-goal-schema.ts`, `@archipelago/shared/validation-vectors`              | keep: server-boundary mirror of D-03-16                                                                                                                                                 |
| Edit dirty check compares `deadline` strings                                            | `use-edit-goal-form.ts` (`(deadline ?? '') !== (goal.deadline ?? '')`)                                                             | already gives AC-4 "unchanged Edit is not unsaved" if the field keeps `''`/`YYYY-MM-DD`                                                                                                 |
| `formatCalendarDate(locale, iso)` (`medium`, UTC)                                       | `features/i18n/utils/format-date.ts`                                                                                               | the trigger text; new styles (month, weekday, full day label) are added here (ADR-020)                                                                                                  |
| ADR-020 scan                                                                            | `features/i18n/utils/intl-scan.spec.ts`                                                                                            | fails on `Intl.*` outside `features/i18n`                                                                                                                                               |
| `fieldSurface`, `popoverSurface`                                                        | `components/ui/field-surface.ts`, `popover-surface.ts`                                                                             | trigger and panel surfaces (pattern 09)                                                                                                                                                 |
| `Select`, `useSelect`, `isSelectTrigger`                                                | `components/ui/select.tsx`, `hooks/use-select.ts`, `lib/utils/select-trigger.ts`                                                   | candidate for the month/year caption (Q2); the closed-trigger Enter model                                                                                                               |
| `handleFormEnterKeyDown`, `nextFormField`                                               | `lib/utils/form-enter-keydown.ts`, `next-form-field.ts`                                                                            | see R5                                                                                                                                                                                  |
| `errors.calendar_date` "Enter a complete date."                                         | `features/i18n/messages/en.json`, `uk.json`; also the api's `fieldErrors` code (`apps/api/.../goal-field.validators.ts`)           | see Q4                                                                                                                                                                                  |
| Dependencies                                                                            | `apps/web/package.json`                                                                                                            | neither `react-day-picker` nor `@radix-ui/react-popover` is installed; react-day-picker (registry latest 10.0.2) depends on `date-fns` and `@date-fns/tz`; the plan pins exact versions |

## Answered by the repository

| #   | Question                                           | Answer                                                                                                                                                                                                                                                                                                                                                                                      | Source                            |
| --- | -------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------- |
| R1  | Are the new dependencies approved?                 | Yes, both; exact versions pinned in the plan                                                                                                                                                                                                                                                                                                                                                | D-03-50, D-04-01 item 3           |
| R2  | Is a past or far-future Deadline allowed?          | Yes, no first/last day for Deadline; year 0001–9999 on the wire                                                                                                                                                                                                                                                                                                                             | BR-008, GOAL-AC-06, D-03-16       |
| R3  | Does the BFF still validate the Deadline?          | Yes; only the form-side typed-date path goes                                                                                                                                                                                                                                                                                                                                                | GOAL-AC-11, D-03-16, AGENTS.md §5 |
| R4  | How does `YYYY-MM-DD` map to the library's `Date`? | Never `new Date(string)` in local time; the value stays a string in the form and on the wire                                                                                                                                                                                                                                                                                                | ADR-020 calendar dates, ADR-006   |
| R5  | Is the DatePicker trigger a form field for FR-051? | Not today: `nextFormField` / `handleFormEnterKeyDown` see only `input, textarea, button[role="combobox"]`, so a trigger with `aria-haspopup="dialog"` is skipped by Enter from the previous field and Ctrl/Cmd+Enter on it does not submit; FR-051 "any field" needs both. Keydowns from the portaled panel still bubble to the form's `onKeyDown` (React tree). Spec settles the mechanism | FR-051, pattern 10a               |
| R6  | Strings and their wording                          | Mockup `_shared/mockup.js` `datePicker`: placeholder "Select a date" / "Оберіть дату", panel name "Choose a date" / "Вибір дати", "Previous month" / "Попередній місяць", "Next month" / "Наступний місяць", "Month" / "Місяць", "Year" / "Рік", "Clear" / "Очистити"                                                                                                                       | mockup                            |
| R7  | Monday in `en`?                                    | Set explicitly (`en-US` defaults to Sunday)                                                                                                                                                                                                                                                                                                                                                 | BR-018, design README → Dates     |
| R8  | Where the runbook rows change                      | Not here: US-04-15-ops re-runs GF-1, GF-2, GF-6                                                                                                                                                                                                                                                                                                                                             | D-04-11                           |

## Questions for the human

### Q1 [dependencies] — blocking

- **Question:** Where does "today" come from in Create and Edit Goal? AC-1 requires a ring on
  today, and the design says the calendar opens on the chosen day "or today". The web has no
  source of today: no BFF read returns it (`GET /goals/:id` gives only `overdue`), the only read
  that will is US-04-02-api (READY, not DONE), and this story has `depends_on: null`. The web and
  the BFF may not compute it (ADR-014 → Web, ADR-017, ADR-020, D-04-08). `react-day-picker`
  falls back to the browser clock for both its `today` and its initial month unless both are
  passed.
- **Why it matters:** decides the story's dependency and order, whether AC-1 holds for the Goal
  forms, and which month opens for an empty Deadline.
- **Options:** (a) the story depends on US-04-02-api, which goes first, and the Goal pages read
  today through a BFF route; (b) `today` is an optional prop: the Goal forms draw no ring until a
  later story wires it, an empty Deadline opens on a month the spec names (not the browser's),
  and AC-1 is amended for the Goal forms; (c) a new api change adds today to a Goal read (another
  layer, a new story).
- **Recommended:** (a) — US-04-02-api is independent and READY, its Notes already name the
  DatePicker, and it keeps one source of today for every caller; the BFF read it adds is reused
  by the Contributions stories.

### Q2 [design] — non-blocking

- **Question:** The caption's month and year Select: the shared `Select` (Radix) or the library's
  native dropdowns, and how many years does the year list show for a Deadline?
- **Why it matters:** Foundations → Forms makes every choice from a list the shared `Select`;
  D-03-16 allows 0001–9999 and no source gives a range; more than 8 options adds the search field
  (pattern 10a).
- **Recommended:** the shared `Select` in both, rendered through the library's caption slots; a
  year range of the chosen (or today's) year ± 100, which the plan states as a prop of the
  component, so the Contributions callers can pass their own.

### Q3 [copy] — non-blocking

- **Question:** Month names, weekday names and the day labels for assistive technology: formatted
  by `features/i18n` (new named styles with `en-US` / `uk-UA`) or by the library's `date-fns`
  locale?
- **Why it matters:** ADR-020 "one place" and fixed tags; a `date-fns` `uk` locale may word or
  case months differently from `Intl` `uk-UA`, and the trigger already uses `formatCalendarDate`.
- **Recommended:** `features/i18n` formatters passed to the library, so every date text has one
  source; the spec lists each new style with its `en` and `uk` expectation.

### Q4 [copy] — non-blocking

- **Question:** `errors.calendar_date` ("Enter a complete date." / "Введіть повну дату.") is the
  D-03-19 typed-date text, but the api still answers `calendar_date` for a bad Deadline. Keep the
  key with new text, or keep it as is?
- **Why it matters:** AC-4 removes the typed-date error; removing the key would show
  `errors.unexpected` for an api error.
- **Recommended:** keep the key and reword it for a chosen date, e.g. "Choose a valid date." /
  "Оберіть коректну дату.".

### Q5 [a11y] — non-blocking

- **Question:** The mockup note adds Home / End (to the ends of the week); AC-2 does not list
  them. In scope?
- **Why it matters:** one more keyboard row in tests and in the runbook re-run.
- **Recommended:** yes — the library provides it, and the mockup note is the owner's design.

## Needs an ADR

None. Dependencies are approved (D-03-50); dates follow ADR-006, ADR-020; today follows ADR-014.

## Drift

- `apps/web/docs/patterns/10a-form-primitives.md` "A date is `Input type="date"`… `validity.badInput`… (D-03-19)" is superseded by D-03-50 for this story; the line is replaced at this story's HUMAN_ACCEPTANCE (story Notes: promote pattern 10a). Do not follow it.
- Story UI note cites `13-edit-goal.html`, state Deadline calendar: no such state exists there. Edit Goal draws the DatePicker closed (shared `goalForm` in `goals.js`); the open calendar is drawn in `06-create-goal.html` only.

## Mockups (web)

- `docs/design/mockups/foundations/index.html` → Date picker: open with a value and today (`max` = today), open optional far date (Clear, month + year selects), empty (placeholder), invalid (error under the field).
- `docs/design/mockups/epic-03-goals/06-create-goal.html` → state "Deadline calendar" (open, Clear, month + year Select, `sm:max-w-56`).
- `docs/design/mockups/epic-03-goals/13-edit-goal.html` → Default, Unsaved changes (closed field with a Deadline).
- Behaviour notes: `docs/design/mockups/_shared/mockup.js` → `NOTES.datePicker` and `ui.datePicker` (markup, labels).
