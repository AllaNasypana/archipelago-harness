---
artifact_type: context
story: US-03-12-web
layer: web
version: 2
status: APPROVED
updated_at: 2026-12-04T13:41:26Z
produced_by: context-builder
inputs:
  - { path: docs/stories/epic-03/US-03-12-web/story.md, version: 2 }
rules:
  - { path: AGENTS.md, commit: d9920eda5a3f }
  - { path: apps/web/AGENTS.md, commit: 6713c3d23d6b }
  - { path: apps/web/docs/web-patterns.md, commit: 8bf84095236b }
  - { path: docs/architecture/module-map.md, commit: 55684421d422 }
  - { path: apps/web/docs/patterns/01-react-compiler.md, commit: 876a4643c716 }
  - { path: apps/web/docs/patterns/07-bff-errors.md, commit: 10a8acb5dfe4 }
  - { path: apps/web/docs/patterns/08-file-roles.md, commit: 49ffe2672608 }
  - { path: apps/web/docs/patterns/09-styles.md, commit: 0a244ebf58c8 }
  - { path: apps/web/docs/patterns/09a-interactive-elements.md, commit: df58c4f11dba }
  - { path: apps/web/docs/patterns/10-localization.md, commit: e507ecb59c1f }
  - { path: apps/web/docs/patterns/12-tests.md, commit: a520ad4a945a }
---

# US-03-12-web — Context

## Story in one line

The Goal Details page (`/[locale]/goals/[id]`, read on the server) shows an "Overdue" /
"Прострочено" `badge-warning` badge with a clock icon next to the Deadline when the
`GET /api/v1/goals/:id` read reports `overdue: true` (delivered by US-03-12-api). The web never
works out Overdue from the date. The Goals List, Edit Goal and the mutation responses do not
change (D-03-34).

## Sources

### docs/product/archipelago-business-requirements.md

#### FR-021

> - **Acceptance criteria:** Given an Active, non-archived Goal with Deadline before today, then "Overdue" is shown without changing status; Completed or Archived Goals never show it.

#### Q14 / D13

> - **Decision:** D13 — "Overdue" is shown only for Active, non-archived Goals whose Deadline is before today (profile timezone). Affects FR-021.

#### BR-032

> - **Rule:** UI available in English (default) and Ukrainian at first MVP launch; Ukrainian may be implemented after core epics but before launch; all strings externalized from the start; user-authored content never auto-translated; localization never changes calculations or stored values.

#### FR-044

> - **Acceptance criteria:** Before first launch, navigation, forms, validation, errors, analytics, Weekly Focus and Reflection are complete in en and uk; en default; layouts don't clip in either language.

#### NFR-005

> - **Requirement:** WCAG 2.2 AA target; keyboard operation, visible focus, status not conveyed by color alone, accessible charts/tables.

#### NFR-006

> - **Requirement:** Responsive web. Login, Add Contribution, Dashboard and Reflection fully usable at 320 px width; no screen has horizontal page scroll at 320 px.

### docs/epics/EPIC-03_Goals_Management.md

#### §2.5 Deadline and Overdue

> - A past deadline may produce an **Overdue** indicator, but never automatically changes Goal status.
> - The Overdue indicator is shown only for Active, non-archived Goals whose Deadline is before today in the profile timezone; Completed and Archived Goals never show it (D13).

#### GOAL-AC-38

> - **GOAL-AC-38:** An Overdue indicator does not automatically modify Goal status.

#### §7 Overdue and "today"

> - **Overdue and "today":** the Overdue indicator (§2.5) compares the Deadline with today in the profile timezone. "Today" comes from the `weeks` module contract (ADR-014), which owns timezone arithmetic; the story that shows Overdue depends on the first slice of that module, so the backlog orders it accordingly.

#### §7 Fresh data after mutations

> - **Fresh data after mutations:** the Goals List and Goal Details are read on the server (ADR-019) and show the saved state after every mutation; views read with TanStack Query invalidate their affected queries.

#### Shared MVP mobile release gate

> Responsive web, no native app. No screen of this epic has horizontal page scroll at 320 px width. Desktop mockups stay the visual reference; no separate mobile mockups are required.

### docs/adr/ADR-014-weeks-module.md

#### Decision — Web

> The browser and the BFF never compute week boundaries or "today". They send local dates
> (`YYYY-MM-DD`) and receive the week and its status from the API read models.

### docs/adr/ADR-020-locale-aware-formatting.md

#### Decision — what the web still does not do

> - **What the web still does not do.** It computes no week boundary, no "today" and no Overdue
>   state: those come from the api (ADR-014). Formatting is display only.

#### Decision — calendar dates

> - **Calendar dates** (`YYYY-MM-DD`, ADR-006: a Deadline, a Contribution date, a week's Monday)
>   are formatted as that day, with no timezone conversion: the string is parsed as a UTC date and
>   formatted with `timeZone: 'UTC'`. They are never passed through `new Date(string)` in local
>   time.

### docs/adr/ADR-001-web-testing.md

#### Decision — what must be tested

> - components with behavior (validation messages, disabled states, empty/error states),
>   queried by role and accessible name, not by CSS class;

### docs/stories/epic-03/decisions.md

#### D-03-34

> - **Decision:** Only `GET /goals/:id` reports Overdue: its response is the D-03-17 Goal details
>   shape plus `overdue`, a separate response DTO that extends the details shape. The single-Goal
>   mutations (Edit, Archive, Restore, Complete, Reopen) keep the D-03-17 shape, and the Goals list
>   items keep the D-03-22 shape, without `overdue`. D-03-17 and D-03-22 otherwise stand.

#### D-03-17

> - **Decision:** The Goal details shape is the D-03-15 shape unchanged (`projectId` kept) plus
>   `project: { id, name (stored form), archived: boolean }`, read through the `projects` contract.

#### D-03-35

> - **Decision:** The text of `.badge-warning` uses a badge-only text token that reaches 4.5:1 on
>   `--warning-soft` (WCAG 1.4.3), and `theme.spec.ts` asserts that pair. `--warning` itself is not
>   changed, so warning banners, toasts and state icons keep their look. The change shows on the
>   Overdue badge and on the P2 Priority badge (Projects and Goals pages). The same gap of
>   `.badge-success` is not fixed here: it goes to the EPIC-11 accessibility gate. The mockup
>   copies follow at the next mockup sync.

### docs/design/README.md

#### Foundations — Badges

> - **Badges.** Priority: P1 `badge-accent`, P2 `badge-warning`, P3 `badge-neutral`. Status:
>   Active `badge-success`, Archived `badge-neutral`. The label carries the meaning, never the
>   color alone.

#### Foundations — Badges, Goal statuses

> - **Badges, Goal statuses** (EPIC-03): Completed `badge-info` with a check icon, Overdue
>   `badge-warning` with a clock icon.

#### Foundations — Mobile

> - **Mobile.** The design is supported from 320 px (BRD NFR-006, D33): one column below `sm`, no
>   horizontal page scroll at 320 px on any screen. Every mockup is checked at 320, 360, 640, 1024
>   and 1440 px.

#### EPIC-03 — Overdue

> - **Overdue** (BRD FR-021) is a badge next to the Deadline on Goal Details only.

#### EPIC-03 — Details

> - **Details.** Title badges: Priority, Status and, when archived, Archived. Sections: Details
>   (Project as a link, Description, Priority, Status, Deadline), Progress (the value only; the hint
>   for 100% and for a locked Completed Goal) and an empty Contributions section

## Existing code

| What                 | Where                                                                                                           | Use                                                                                                                                                                                                                                                                                                                                                       |
| -------------------- | --------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Dependency contract  | `docs/stories/epic-03/US-03-12-api/spec.md` (read whole)                                                        | `GET /api/v1/goals/:id` (`getGoal`) → `GoalReadResponseDto` = details shape + required `overdue: boolean`, never `null`; `true` only for Active, non-archived, Deadline < today, **also when the Project is archived** (api AC-1); `false` otherwise (AC-2). List and mutation responses have no `overdue` (AC-5). No new error codes; no shared vectors. |
| Generated client     | `packages/api-client/src/generated/types.gen.ts` (`GoalReadResponseDto`, `GetGoalResponses[200]`)               | Already regenerated by US-03-12-api (commit `5568442`); never edit by hand.                                                                                                                                                                                                                                                                               |
| Details read adapter | `apps/web/src/lib/api/get-goal.ts`                                                                              | Exports `Goal` (picked from `GoalDetailsResponseDto`), `isGoalBody` and `getGoal`. `getGoal` copies named fields, so `overdue` is dropped today.                                                                                                                                                                                                          |
| List read adapter    | `apps/web/src/lib/api/list-goals.ts`                                                                            | Reuses `isGoalBody` and the `Goal` type for list items. Those items have **no** `overdue` (D-03-34), so adding `overdue` to the shared `Goal` / `isGoalBody` breaks the list read. Details needs its own type (`Goal` + `overdue`) and its own check.                                                                                                     |
| Read helpers         | `features/goals/utils/require-goal.ts` (`requireGoal`, `cache(getGoal)`)                                        | Shared by `GoalDetailsGate` and the Edit Goal gate. Edit ignores the flag. `goal-table.tsx`, `edit-goal*.tsx`, `goal-progress.tsx`, `goal-banner.tsx` and `goal-view-state.ts` type against `Goal`.                                                                                                                                                       |
| Details page         | `features/goals/components/goal-details.tsx` (Server Component), `goal-details-gate.tsx`                        | The Deadline `DetailRow` (formatted with `formatCalendarDate`, or `noDeadline`) is where the badge goes. Mockup 09 draws it after the date in a wrapping inline row.                                                                                                                                                                                      |
| Repeated class set   | `goal-details.tsx` lines 58 and 75: `flex flex-wrap items-center gap-2`                                         | A third use (Deadline row) would be a repeated class set. Pattern 09 says a set used twice moves to one home.                                                                                                                                                                                                                                             |
| Badge precedent      | `features/goals/components/goal-status-badge.tsx`                                                               | `badge badge-info` + `lucide-react` `Check` icon `aria-hidden="true"` `size-3` + message text. Overdue follows it with `Clock` and `badge-warning`.                                                                                                                                                                                                       |
| Badge styles         | `apps/web/src/styles/components.css` `.badge`, `.badge-warning` (`bg-warning-soft text-warning`)                | Already used by `PriorityBadge` P2 (`lib/utils/priority-badge-class.ts`). See Q1 for its contrast.                                                                                                                                                                                                                                                        |
| Messages             | `features/i18n/messages/en.json` / `uk.json` → `goals.details.*`                                                | New key goes into both (pattern 10; strict parity spec). Copy from the mockup: "Overdue" / "Прострочено" (`docs/design/mockups/epic-03-goals/goals.js` `overdueBadge`).                                                                                                                                                                                   |
| Existing spec        | `features/goals/components/goal-details.spec.tsx` (around line 189)                                             | It asserts that no `/overdue/i` text appears. Fixtures must carry `overdue`; that assertion stays valid for `overdue: false`.                                                                                                                                                                                                                             |
| Fresh state          | `getGoal` uses `cache: 'no-store'`; the transitions re-read through `router.refresh()`; Edit returns to Details | The flag always comes from a fresh `GET /goals/:id`. Mutation bodies (without `overdue`) are never rendered on Details.                                                                                                                                                                                                                                   |

## Answered by the repository

| #   | Question                                                                                | Answer                                                                                                                                                                                                                                                                               | Source                                                     |
| --- | --------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------- |
| R1  | Does the web decide Overdue from the Deadline or a status?                              | No. The badge renders from `overdue === true` alone; no date, "today" or status logic in the web.                                                                                                                                                                                    | ADR-014 Web, ADR-020, story AC-2                           |
| R2  | What if `overdue` is missing or not a boolean in the Details body?                      | The body is invalid, so `unexpectedFailure` → the page's load Error state. It never defaults to `false`.                                                                                                                                                                             | api spec AC-2 ("always present, never `null`"), pattern 07 |
| R3  | A non-archived Active Goal of an archived Project with a past Deadline?                 | Badge shown: the api returns `true` there and the web follows it. Mockup 09's "Project archived" state just uses a Goal without a past Deadline; it does not forbid the badge.                                                                                                       | api spec AC-1, R1                                          |
| R4  | Badge also on the Goals List (mockup note "Option: also next to the Name in the list")? | No. Goal Details only; list items carry no flag.                                                                                                                                                                                                                                     | README EPIC-03 "Overdue", D-03-34                          |
| R5  | Where on Details? Title badges too?                                                     | Only next to the Deadline value in the Details section; the title badges stay Priority, Status, Archived.                                                                                                                                                                            | README EPIC-03 "Overdue", "Details"                        |
| R6  | `uk` copy?                                                                              | "Прострочено" (mockup 09 / `goals.js`); `en` "Overdue".                                                                                                                                                                                                                              | README: the mockup decides copy where documents are silent |
| R7  | Accessible meaning?                                                                     | The text label carries it; the clock icon is `aria-hidden`, as in `GoalStatusBadge`. Tests query by text, not by class (ADR-001).                                                                                                                                                    | NFR-005, README Badges, ADR-001                            |
| R8  | How is "fits at 320 px" verified?                                                       | Through the wrapping inline row in the component. Plus a manual check at HUMAN_ACCEPTANCE at 320, 360, 640, 1024 and 1440 px in `en`/`uk` with an Overdue Goal, as in US-03-02/08-web. An Overdue Goal can be created in the UI with a past Deadline (GOAL-AC-06); no SQL is needed. | README Mobile, stage-contract Manual checks                |
| R9  | New BFF route?                                                                          | None. Details is read on the server through `lib/api`; no browser-visible field is added.                                                                                                                                                                                            | ADR-019, module map `goals`                                |

## Questions for the human

### Q1 [a11y] — blocking

- **Question:** The README prescribes `badge-warning` for Overdue, but its text color fails WCAG
  1.4.3. `text-warning` (`#d97706`) on `bg-warning-soft` (`#fef6e7`) measures **2.97:1**, and
  pattern 09a requires text at 4.5:1 (NFR-005 "WCAG 2.2 AA"). The same gap already exists in
  `PriorityBadge` P2, and in the Active `badge-success` at 2.99:1. `theme.spec.ts` asserts
  neither text pair. The clock icon is decorative (`aria-hidden`, the label names the state),
  so 1.4.11 does not apply to it. What should this story ship?
  - (a) `badge-warning` as it is. Record the shared text-contrast gap of `badge-warning` and
    `badge-success` for the EPIC-11 accessibility gate. This makes no token change.
  - (b) Darken `--warning` itself, e.g. `#b45309` at 4.67:1, and add the `warning`/`warning-soft`
    pair at 4.5 to `theme.spec.ts`. This changes every use of the token: the P2 badge, the
    warning `Banner` border and icon, the warning toast icon, the status icons of
    `reset-password`, `verify-email` and `access-denied-page`, and the `account-email` icon.
  - (c) A badge-only text token (e.g. `--warning-foreground: #b45309`). `.badge-warning` uses it,
    and its pair at 4.5 goes into `theme.spec.ts`. This changes only the Overdue badge and the
    P2 Priority badge. The mockup copies (`_shared/mockup.js`) follow at the next mockup sync
    (README step 1).
- **Why it matters:** It decides whether the story touches `theme.css`, `components.css` and
  `theme.spec.ts`, and so whether the P2 badge changes visibly on the Projects and Goals pages.
  It also decides whether AC-1 can claim AA for the new badge.
- **Recommended:** (c). The story adds a new piece of status text in a color pair known to fail
  AA. A badge-only token fixes it (and the P2 badge with it) without recoloring banners, toasts
  and icons that meet 3:1 as non-text. The `badge-success` gap is not this story's badge; leave
  it to EPIC-11 or a separate story.

## Needs an ADR

None.

## Drift

None. PRD §6 ("An Overdue indicator is shown only for Active, non-archived goals past their
deadline and never changes status") agrees with FR-021 and D13. "Profile timezone" (epic §2.5,
D13) versus the timezone of the current week's entry (BR-018, ADR-014) is resolved on the api
side (US-03-12-api spec, Open points); it does not reach the web.

## Mockups (web)

- `docs/design/mockups/epic-03-goals/09-goal-details.html`, state **Overdue** ("Active ·
  overdue"). The Deadline row is drawn as the formatted date followed by the Overdue badge in a
  `flex flex-wrap items-center gap-x-2 gap-y-1` row. Compare it with the states **Active**,
  **Completed**, **Archived** and **Project archived**, which show no badge.
- `docs/design/mockups/epic-03-goals/goals.js`: `overdueBadge`
  (`badge badge-warning` + `clock` icon `size-3` + "Overdue" / "Прострочено").
