---
artifact_type: context
story: US-00-25-web
layer: web
version: 3
status: APPROVED
updated_at: 2026-12-08T12:16:24Z
produced_by: context-builder
inputs:
  - { path: docs/stories/epic-00/US-00-25-web/story.md, version: 2 }
feedback:
  - { at: 2026-12-08T12:14:24Z, from: SPEC_REVIEW, key: context_gap }
rules:
  - { path: AGENTS.md, commit: d9920eda5a3f }
  - { path: apps/web/AGENTS.md, commit: 6713c3d23d6b }
  - { path: apps/web/docs/web-patterns.md, commit: 8bf84095236b }
  - { path: docs/architecture/module-map.md, commit: 029257e94af5 }
  - { path: apps/web/docs/patterns/01-react-compiler.md, commit: 876a4643c716 }
  - { path: apps/web/docs/patterns/06-suspense.md, commit: 03e7e57b7fca }
  - { path: apps/web/docs/patterns/07-bff-errors.md, commit: 03e7e57b7fca }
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
(D-03-50, D-04-01 item 3). "Today" for the ring and the opening month is the api's, read on the
server by the Goal pages through US-04-20-web's `getToday()` (D-04-16). The Contributions forms
and filters reuse the component later.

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

#### D-03-08 — (2) inert page behind a dialog

> (2) The Radix modal
> behaviour — content outside the dialog `aria-hidden`, focus trapped and looping, pointer
> events blocked — satisfies "the page behind is inert" (README → Dialogs) and "cannot be
> reached" (NFR-005); no HTML `inert` attribute is added. Tests assert that behaviour.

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

#### D-04-16 — Decision

> - **Decision:** The shared `DatePicker` marks today and opens an empty date on today's month only
>   from the api's today (D-04-08), never the browser clock, including in Create Goal and Edit Goal.
>   The BFF read of today is its own web story, US-04-20-web (`depends_on: US-04-02-api`); the
>   Goal pages and every later Contributions story read today through that route and its server
>   adapter. Backlog order: US-04-01-api, US-04-02-api, US-04-20-web, then US-00-25-web.
>   US-00-25-web depends on US-04-20-web (a web story, by the owner's decision), not on
>   US-04-02-api: its clarification's pending "Story changes" apply `depends_on: US-04-20-web`
>   in place of the `US-04-02-api` listed there, and its spec only wires the Goal pages to that
>   read (the "BFF read of today" item of its Spec checklist is US-04-20-web's).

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

> - Dialogs: while a dialog is open the focus stays inside it and the page behind it cannot be reached; when it closes, the focus returns to the control that opened it, or to the page title when that control no longer exists.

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

#### Foundations — Dialogs

> - **Dialogs** (BRD NFR-005, D39). The focus stays inside an open dialog and the page behind it
>   is inert (the Radix modal behaviour; no `inert` attribute, D-03-08).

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

> - **Named styles, not free options.** The functions offer a closed set of styles, so the same
>   kind of value looks the same on every page: a date (`medium`: "Nov 23, 2026" / "23 лист. 2026
>   р."), a date range, a date with time, an integer, a percentage. A story that needs a new style
>   adds it there with its `en` and `uk` expectation in the spec.

#### Consequences — normalized whitespace

> the output of `Intl` may contain no-break spaces, so the spec compares
> normalized whitespace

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

| What                                                                                                    | Where                                                                                                                              | Use                                                                                                                                                                                     |
| ------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Deadline field (`Input type="date"`, `sm:max-w-56`)                                                     | `features/goals/components/goal-fields.tsx`                                                                                        | replace with the DatePicker through a `Controller`, as the Project `Select`                                                                                                             |
| `badInput` path: `goalResolver`, `deadlineValue`, `deadlineInput` refs / `readDeadline`                 | `features/goals/utils/goal-resolver.ts`, `utils/deadline-value.ts`, `hooks/use-create-goal-form.ts`, `hooks/use-edit-goal-form.ts` | remove with their specs (AC-4, D-03-50); the hooks go back to `zodResolver`                                                                                                             |
| `isCalendarDate`, BFF Zod `calendarDate` (`deadlineVectors`, ADR-004)                                   | `features/goals/utils/is-calendar-date.ts`, `schemas/create-goal-schema.ts`, `@archipelago/shared/validation-vectors`              | keep: server-boundary mirror of D-03-16                                                                                                                                                 |
| Edit dirty check compares `deadline` strings                                                            | `use-edit-goal-form.ts` (`(deadline ?? '') !== (goal.deadline ?? '')`)                                                             | already gives AC-4 "unchanged Edit is not unsaved" if the field keeps `''`/`YYYY-MM-DD`                                                                                                 |
| `formatCalendarDate(locale, iso)` (`medium`, UTC)                                                       | `features/i18n/utils/format-date.ts`                                                                                               | the trigger text; new styles (month, weekday, full day label) are added here (ADR-020)                                                                                                  |
| ADR-020 scan                                                                                            | `features/i18n/utils/intl-scan.spec.ts`                                                                                            | fails on `Intl.*` outside `features/i18n`                                                                                                                                               |
| `fieldSurface`, `popoverSurface`                                                                        | `components/ui/field-surface.ts`, `popover-surface.ts`                                                                             | trigger and panel surfaces (pattern 09)                                                                                                                                                 |
| `Select`, `useSelect`, `isSelectTrigger`                                                                | `components/ui/select.tsx`, `hooks/use-select.ts`, `lib/utils/select-trigger.ts`                                                   | candidate for the month/year caption (Q2); the closed-trigger Enter model                                                                                                               |
| `handleFormEnterKeyDown`, `nextFormField`                                                               | `lib/utils/form-enter-keydown.ts`, `next-form-field.ts`                                                                            | see R5                                                                                                                                                                                  |
| `errors.calendar_date` "Enter a complete date."                                                         | `features/i18n/messages/en.json`, `uk.json`; also the api's `fieldErrors` code (`apps/api/.../goal-field.validators.ts`)           | see Q4                                                                                                                                                                                  |
| `getToday(): Promise<Result<Today>>`, `Today = { today, weekStart, weekEnd }` (US-04-20-web, DONE)      | `lib/api/get-today.ts` (server-only); route `GET /api/weeks/today` (`app/api/weeks/today/route.ts`)                                | the Goal pages call `getToday()` on the server; the route is for a later client consumer (US-04-04-web), not this story                                                                 |
| `requireGoal` (`cache(getGoal)` + `redirectIfSessionEnded`, `null` on failure)                          | `features/goals/utils/require-goal.ts`                                                                                             | model for this story's `requireToday(locale)` in `features/goals` (US-04-20-web spec → Open points)                                                                                     |
| `CreateGoalGate` / `EditGoalGate` (server, inside `<Suspense>`), `CreateGoalLoadError`, `GoalLoadError` | `features/goals/components/create-goal-gate.tsx`, `edit-goal-gate.tsx`                                                             | where today is read and passed to `CreateGoalForm` / `EditGoal`; the load-error views are candidates for Q6                                                                             |
| Dependencies                                                                                            | `apps/web/package.json`                                                                                                            | neither `react-day-picker` nor `@radix-ui/react-popover` is installed; react-day-picker (registry latest 10.0.2) depends on `date-fns` and `@date-fns/tz`; the plan pins exact versions |

## Answered by the repository

| #   | Question                                           | Answer                                                                                                                                                                                                                                                                                                                                                                                      | Source                                            |
| --- | -------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------- |
| R1  | Are the new dependencies approved?                 | Yes, both; exact versions pinned in the plan                                                                                                                                                                                                                                                                                                                                                | D-03-50, D-04-01 item 3                           |
| R2  | Is a past or far-future Deadline allowed?          | Yes, no first/last day for Deadline; year 0001–9999 on the wire                                                                                                                                                                                                                                                                                                                             | BR-008, GOAL-AC-06, D-03-16                       |
| R3  | Does the BFF still validate the Deadline?          | Yes; only the form-side typed-date path goes                                                                                                                                                                                                                                                                                                                                                | GOAL-AC-11, D-03-16, AGENTS.md §5                 |
| R4  | How does `YYYY-MM-DD` map to the library's `Date`? | Never `new Date(string)` in local time; the value stays a string in the form and on the wire                                                                                                                                                                                                                                                                                                | ADR-020 calendar dates, ADR-006                   |
| R5  | Is the DatePicker trigger a form field for FR-051? | Not today: `nextFormField` / `handleFormEnterKeyDown` see only `input, textarea, button[role="combobox"]`, so a trigger with `aria-haspopup="dialog"` is skipped by Enter from the previous field and Ctrl/Cmd+Enter on it does not submit; FR-051 "any field" needs both. Keydowns from the portaled panel still bubble to the form's `onKeyDown` (React tree). Spec settles the mechanism | FR-051, pattern 10a                               |
| R6  | Strings and their wording                          | Mockup `_shared/mockup.js` `datePicker`: placeholder "Select a date" / "Оберіть дату", panel name "Choose a date" / "Вибір дати", "Previous month" / "Попередній місяць", "Next month" / "Наступний місяць", "Month" / "Місяць", "Year" / "Рік", "Clear" / "Очистити"                                                                                                                       | mockup                                            |
| R7  | Monday in `en`?                                    | Set explicitly (`en-US` defaults to Sunday)                                                                                                                                                                                                                                                                                                                                                 | BR-018, design README → Dates                     |
| R8  | Where the runbook rows change                      | Not here: US-04-15-ops re-runs GF-1, GF-2, GF-6                                                                                                                                                                                                                                                                                                                                             | D-04-11                                           |
| R9  | Where does "today" come from in the Goal forms?    | The api's today through the BFF adapter `getToday()` (US-04-20-web, DONE), read on the server by the Goal pages with a `requireToday(locale)` in `features/goals`; never the browser clock                                                                                                                                                                                                  | D-04-16, D-04-08, US-04-20-web spec → Open points |
| R10 | Which story does this one depend on?               | US-04-20-web (DONE), not US-04-02-api; `story.md` v2 says so                                                                                                                                                                                                                                                                                                                                | D-04-16, backlog                                  |

- **R11 — Is the calendar panel a modal dialog?** Yes: the panel is `role="dialog"` (mockup `ui.datePicker`), so NFR-005 → Dialogs binds it, met by the Radix modal behaviour (D-03-08 (2), README → Dialogs); Radix Popover is non-modal by default, so the spec makes it modal. Initial focus: the chosen day, else today (`NOTES.datePicker`). Tab order = mockup DOM: Previous month, Month, Year, Next month, the grid's one `tabindex=0` day, Clear. Esc or a click outside closes with no change and returns the focus to the trigger. Tested per the dialog bullet of pattern 12 _(NFR-005, D-03-08, mockup, `12-tests.md`)_
- **R12 — Which `features/i18n` styles does the calendar need (C2)?** Today only `medium` exists. Mockup `ui.datePicker` uses, with Node 24 (`.nvmrc`; v24.22.1) output for 2026-11-28 `en-US` / `uk-UA`: `medium` trigger "Nov 28, 2026" / "28 лист. 2026 р."; month + year grid name (and caption without month/year Select) "November 2026" / "листопад 2026 р."; month long (month Select) "November" / "листопад"; weekday short (column header) "Sat" / "сб"; weekday long (`abbr`) "Saturday" / "субота"; full (day `aria-label`) "Saturday, November 28, 2026" / "субота, 28 листопада 2026 р.". `uk` output may hold no-break spaces (compare normalized whitespace). The mockup capitalizes only the visible caption (`first-letter:uppercase`), not the grid `aria-label`. No text the library renders may come from its default (`date-fns` `enUS`) formatters or labels: each is a `features/i18n` style or an `en`/`uk` message (R6); the plan names the library props from the installed docs (not installed yet) _(ADR-020, C2, mockup)_

## Questions for the human

Asked and answered at `clarification.md` v1: Q1 today → D-04-16 (R9, R10); Q2 caption month and
year are the shared `Select`, years = chosen or today's ± 100 → C1; Q3 calendar texts from
`features/i18n` named styles → C2; Q4 `errors.calendar_date` reworded "Choose a valid date." /
"Оберіть коректну дату." → C3; Q5 Home / End in scope → C4. Its pending "Story changes" apply
with `depends_on: US-04-20-web` (D-04-16). One question is new since then:

### Q6 [states] — blocking

- **Question:** What do Create Goal and Edit Goal show when the server read of today fails
  (`getToday()` → `unexpected`; a `session_*` code redirects as `requireGoal` does)?
- **Why it matters:** D-04-16 forbids the browser clock, so without today the calendar has no
  ring and no month to open an empty Deadline on; the spec needs the state and its test.
- **Options:** (a) the page shows its existing load error (`CreateGoalLoadError` /
  `GoalLoadError`), as when the Projects or the Goal cannot be read; (b) the form renders and the
  DatePicker has no ring, opening an empty Deadline on a month the spec names.
- **Recommended:** (a) — one failure state per page, already built and translated; no invented
  fallback month, no new strings.

## Needs an ADR

None. Dependencies are approved (D-03-50); dates follow ADR-006, ADR-020; today follows ADR-014.

## Drift

- `apps/web/docs/patterns/10a-form-primitives.md` "A date is `Input type="date"`… `validity.badInput`… (D-03-19)" is superseded by D-03-50 for this story; the line is replaced at this story's HUMAN_ACCEPTANCE (story Notes: promote pattern 10a). Do not follow it.

## Mockups (web)

- `docs/design/mockups/foundations/index.html` → Date picker: open with a value and today (`max` = today), open optional far date (Clear, month + year selects), empty (placeholder), invalid (error under the field).
- `docs/design/mockups/epic-03-goals/06-create-goal.html` → state "Deadline calendar" (open, Clear, month + year Select, `sm:max-w-56`).
- `docs/design/mockups/epic-03-goals/13-edit-goal.html` → Default, Unsaved changes (closed field with a Deadline).
- Behaviour notes: `docs/design/mockups/_shared/mockup.js` → `NOTES.datePicker` and `ui.datePicker` (markup, labels).

## Feedback addressed

SPEC_REVIEW 2026-12-08T12:14:24Z (`context_gap`, `spec-review.md` v1):

| Finding | Change                                                                                                                                                                     |
| ------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| F1      | Quoted NFR-005 → Dialogs, design README → Foundations — Dialogs and D-03-08 (2); added R11 (modal panel, initial focus, Tab order, focus return, pattern 12 dialog tests). |
| F2      | Quoted the ADR-020 named-styles bullet in full and its normalized-whitespace consequence; added R12 (every style with its `en`/`uk` output; no library default text).      |
| F3–F8   | Spec findings: SPECIFICATION's, not CONTEXT's. Also corrected R10 and Drift, which described story v1.                                                                     |
