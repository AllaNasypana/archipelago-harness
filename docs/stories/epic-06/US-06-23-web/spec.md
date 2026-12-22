---
artifact_type: specification
story: US-06-23-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-20T14:25:52Z
produced_by: spec-writer
risk: normal
inputs:
  - { path: docs/stories/epic-06/US-06-23-web/story.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-23-web/context.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-23-web/clarification.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-23-api/spec.md, version: 2 }
---

# US-06-23-web — Show that Restore Project brings back a Goal archived with it

## Summary

Goal Details reads the api's `archivedWithProject` (US-06-23-api) and tells the two kinds of
archived Goal under an archived Project apart. A Goal archived together with its Project gets a
"Project archived" banner that names the Project, links to it, says that restoring the project
restores the goal too, and has no header action at all. A Goal archived on its own before its
Project keeps the delivered order banner and the disabled Restore Goal. The Goals List needs no
code, only a test (context R1).

## Acceptance criteria

- **AC-1** Given Goal Details of a Goal with `archived: true`, `project.archived: true` and
  `archivedWithProject: true`, then a warning banner (`role="alert"`) shows the title
  "The project “{project}” is archived" with the Project's name, the text of C1 and the link
  "Go to the project" to `/<locale>/projects/<projectId>`, in `en` and `uk`; the header has no
  action (no Restore Goal, Edit, Archive, Mark as Completed or Reopen) and its action wrapper is
  empty; the title and Details badges stay as delivered (Archived on the Goal, Archived beside the
  Project, R6). _(BR-011, BR-009 D43, GOAL-AC-35, README → EPIC-03 → Archived parent, C1)_
- **AC-2** Given a Goal with `archived: true`, `project.archived: true` and
  `archivedWithProject: false`, then the delivered order banner ("This goal and its project are
  archived" / "Restore the project “{project}” first, then restore the goal.", id
  `GOAL_BANNER_ID`) and the visible, `aria-disabled`, focusable Restore Goal described by it stay
  as delivered, and pressing it makes no call. _(BR-011, GOAL-AC-34, GF-08 step 4)_
- **AC-3** Given the Goals List with `view=archived` and a row of an archived Goal of an archived
  Project, then the row shows "Archived" beside its Project and has no Edit link, in `en` and
  `uk`. That the api lists such a Goal in the Archived view is US-06-22-api's. _(BR-009 D43,
  README → EPIC-03 → A Goal of an archived Project)_
- **AC-4** Given the Goal read answers `200` with a body whose `archivedWithProject` is missing
  or not a boolean, then `getGoal` returns `unexpected`, so `requireGoal` gives `null` and the page
  shows `GoalLoadError`, as for any malformed body; a boolean value is returned to Goal Details unchanged. _(C2, context R3)_

## Out of scope

- Removing or rewording the `project-archived` kind (Goal not archived, Project archived), its
  texts and tests (C3).
- `archivedWithProject` on the shared `Goal` / `isGoalBody` and the Edit, transition and
  progress answers (C2).
- Contributions rows: an archived Goal or Project already offers only Restore Project
  (README → EPIC-04 → Restricted rows, R4); the section heading offers no Add for an archived Goal
  (`features/contributions/utils/goal-add-state.ts` `goalAddState` → `'none'`).
- New BFF route, error mapping, refusal code (D-06-28, R5); Goals List code (R1).
- D-06-29's Needs Review and confirmation parts: other stories of EPIC-06.
- NFR-007: no new colour; the banner reuses `Banner tone="warning"`.

## Design — web

### Route

Unchanged: `app/[locale]/(protected)/goals/[id]` composes `GoalDetailsGate`. No new Next.js API,
file convention or flag. `GoalBanner` and `GoalDetails` stay Server Components,
`GoalStateActions` the `'use client'` leaf (`apps/web/node_modules/next/dist/docs/01-app/01-getting-started/05-server-and-client-components.md`).

### Components (file roles, §8)

| File                                                                 | Change                                                                                                                                                                                                                                                                                                                        |
| -------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `src/lib/api/get-goal.ts`                                            | `GoalRead = Goal & Pick<GoalReadResponseDto, 'overdue' \| 'archivedWithProject'>`; `isGoalReadBody` also requires `typeof archivedWithProject === 'boolean'` (no pair check: C2 names only missing / non-boolean); `getGoal` copies the field into the `data` it rebuilds field by field. `Goal`, `isGoalBody` unchanged (C2) |
| `features/goals/types.ts`                                            | `BannerKind` gains `'archived-with-project'`                                                                                                                                                                                                                                                                                  |
| `features/goals/utils/goal-view-state.ts`                            | `bannerKind(goal: Pick<GoalRead, 'archived' \| 'archivedWithProject' \| 'project'>)`; order below. Other helpers unchanged (an archived Goal is already not editable, completable, reopenable or progressable)                                                                                                                |
| `features/goals/components/goal-details-gate/goal-banner.tsx`        | prop `goal: Pick<GoalRead, 'archived' \| 'archivedWithProject' \| 'project'>`; renders the new kind (Banner below)                                                                                                                                                                                                            |
| `features/goals/components/goal-details-gate/goal-state-actions.tsx` | new prop `archivedWithProject: boolean`; Restore Goal is rendered only when `archived && !archivedWithProject` (still `disabled` + `aria-describedby={GOAL_BANNER_ID}` when `projectArchived`); passes that same value to `useGoalState` as `hasRestore`                                                                      |
| `features/goals/hooks/use-goal-state.ts`                             | args gain `hasRestore: boolean`; after a Restore call the "still offered" check reads `hasRestore` instead of `archived`, so when the re-read removes Restore Goal the focus goes to the page title (`focusPageTitle`, §9a). Archive / Complete branches unchanged                                                            |
| `features/goals/components/goal-details-gate/goal-details.tsx`       | passes `archivedWithProject={goal.archivedWithProject}` to `GoalStateActions`                                                                                                                                                                                                                                                 |
| `features/i18n/messages/en.json`, `uk.json`                          | one key (Strings)                                                                                                                                                                                                                                                                                                             |

`bannerKind` readings (first match wins; the kind comes only from the api field, R3):

| `archived` | `project.archived` | `archivedWithProject` | Kind                    |
| ---------- | ------------------ | --------------------- | ----------------------- |
| true       | true               | true                  | `archived-with-project` |
| true       | true               | false                 | `both-archived`         |
| true       | false              | any                   | `archived`              |
| false      | true               | any                   | `project-archived` (C3) |
| false      | false              | any                   | `null`                  |

No new component, hook file, util file, route handler or request.

### UI states

| State                                                                                                                               | Banner                                                   | Header actions                                                                                                                              |
| ----------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| Archived with its Project (AC-1)                                                                                                    | warning, project title, C1 text, link, no `id`           | none; wrapper empty (`empty:hidden`)                                                                                                        |
| Archived on its own, Project archived (AC-2)                                                                                        | as delivered, `id={GOAL_BANNER_ID}`                      | Restore Goal, `aria-disabled`, focusable, described by the banner                                                                           |
| Archived, Project active / not archived / Project-only archived                                                                     | as delivered                                             | as delivered                                                                                                                                |
| A call's re-read lands on AC-1's state (Archive, Complete or Reopen answered `409 project_archived`; Restore answered `unexpected`) | AC-1's banner                                            | none; focus on the page title and the delivered toast (`use-goal-state.ts`: `closeByHook`; Reopen and Restore by their still-offered check) |
| Loading, Error, Not Found                                                                                                           | unchanged (`getGoal` → load Error on `unexpected`, AC-4) | —                                                                                                                                           |

### Design

- Mockup `docs/design/mockups/epic-03-goals/09-goal-details.html` state "16 Project archived"
  for the AC-1 layout (title, text, link under the text, no header actions); "16 Goal and Project
  archived" for AC-2. Their texts predate D43: README → EPIC-03 → Archived parent wins (Drift).
- `Banner` (`components/ui/banner`) `tone="warning"` (`role="alert"`, hidden `TriangleAlert`),
  `action` = the existing `GuardedLink` `className="icon-link"` with `goToProject` and a hidden
  `ArrowRight`, as the other archived-Project banners (§9). No new token, class or variant.
- Badges as delivered: `badge badge-neutral` "Archived" in the title and Status row,
  `projectArchived` beside the Project link (README Foundations → Badges, R6).

### Strings

| Key                                                                            | en                                                                            | uk                                                                        |
| ------------------------------------------------------------------------------ | ----------------------------------------------------------------------------- | ------------------------------------------------------------------------- |
| `goals.details.archivedWithProjectText` (new)                                  | This goal was archived with it. Restoring the project restores this goal too. | Цю ціль архівовано разом із ним. Відновлення проєкту відновить і цю ціль. |
| `goals.details.projectArchivedTitle` (reused, `{project}` via `formatMessage`) | The project “{project}” is archived                                           | Проєкт «{project}» в архіві                                               |
| `goals.details.goToProject` (reused)                                           | Go to the project                                                             | Перейти до проєкту                                                        |

The Project name is user-authored, never translated (BR-032).

### BFF and data

- Goal Details reads on the server through `requireGoal` → `getGoal` (`GET /api/v1/goals/{id}`,
  `GoalReadResponseDto`, US-06-23-api AC-1…AC-3). No browser call, BFF route or error mapping
  changes (R5); refusals of Restore Goal stay `409 project_archived` (D-06-28) with the delivered
  toasts. No session effect.
- The generated type already carries the field: nothing is regenerated.

### Accessibility

- The banner says the state in text (title + description), not by colour (NFR-005); its title is
  an `h2`, its icons `aria-hidden`; the link is reached with Tab.
- With no header action there is no disabled control to describe; no `aria-describedby` and no
  banner `id` for AC-1.
- 320 px: `Banner` wraps title and description with `wrap-anywhere` (existing test
  `components/ui/banner/index.spec.tsx` "wraps an unbroken word in the title and the description
  (AC-3, AC-5)"), so a long Project name causes no horizontal scroll (NFR-006).
- The link is the delivered "Go to the project" control in a new state: no new focusable kind for
  the keyboard pass.

## Tests

| Case                      | Level                                     | The test asserts                                                                                                                                                                                                                                               |
| ------------------------- | ----------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| AC-1: banner              | component (`goal-banner.spec.tsx`)        | for the AC-1 Goal, in `en` and `uk`: one `alert` with the `h2` "The project “Health Plan” is archived" / "Проєкт «Health Plan» в архіві", the C1 text, the link "Go to the project" / "Перейти до проєкту" to `/<locale>/projects/p-7`; no `status`, no button |
| AC-1: no id               | component (`goal-banner.spec.tsx`)        | the existing "gives only the both-archived banner the id the disabled Restore Goal points to" also finds no `GOAL_BANNER_ID` for the AC-1 Goal                                                                                                                 |
| AC-1: kind                | unit (`goal-view-state.spec.ts`)          | `bannerKind` gives each row of the readings table, with Active and Completed                                                                                                                                                                                   |
| AC-1: no actions          | component (`goal-state-actions.spec.tsx`) | `archived`, `projectArchived`, `archivedWithProject` all true: no button at all                                                                                                                                                                                |
| AC-1: page                | component (`goal-details.spec.tsx`)       | the AC-1 Goal in `en` and `uk`: no button, no Edit link, the `empty:hidden` wrapper is empty, the banner's C1 text, both Archived badges (as "shows no action and no empty action wrapper gap for a Goal of an archived Project")                              |
| UI state: re-read to AC-1 | component (`goal-state-actions.spec.tsx`) | Archive, Complete, Reopen each answered `409 project_archived`, re-read shows the AC-1 view: no dialog, no button, page title focused, the delivered toast `archiveProjectArchived` / `completeProjectArchived` / `reopenProjectArchived`                      |
| UI state: Restore gone    | component (`goal-state-actions.spec.tsx`) | Restore answered `500 unexpected`, re-read shows the AC-1 view: page title focused (`hasRestore`), the `errors.unexpected` toast shown                                                                                                                         |
| AC-2                      | component                                 | the existing both-archived tests of `goal-details.spec.tsx`, `goal-state-actions.spec.tsx` (disabled, described, focusable, no call) and `goal-banner.spec.tsx` keep passing with `archivedWithProject: false`                                                 |
| AC-3                      | component (`goal-table/index.spec.tsx`)   | filters `{ view: 'archived' }`, row `archived: true` of an archived Project, in `en` and `uk`: the Project cell has the `badge-neutral` "Archived" / "Архівний", the row has no Edit link                                                                      |
| AC-4                      | unit (`lib/api/get-goal.spec.ts`)         | `isGoalReadBody` is false without `archivedWithProject` or with a non-boolean, true with `true` / `false`; `getGoal` returns the field from a `200` body and `unexpected` for a body without it                                                                |
| Strings                   | unit                                      | existing `features/i18n/utils/messages.spec.ts` "message files" parity passes with the new key in both files                                                                                                                                                   |

## Open points

- A required field on `GoalRead` breaks typecheck of every `GoalRead`-typed fixture: the
  `goals` specs (`goal-details.spec.tsx`, `goal-details-can-update.spec.tsx`,
  `edit-goal-gate/index.spec.tsx`, `lib/api/get-goal.spec.ts` bodies) and the `contributions`
  specs (`to-goal-contribution-form.spec.ts`, `goal-add-state.spec.ts`,
  `goal-contributions-gate.spec.tsx`). PLANNING lists them; each gains `archivedWithProject:
false` unless its case needs `true`. C2 keeps the shared `Goal` / `isGoalBody` and the other
  adapters' fixtures; `goal-view-state.spec.ts` (`base` / `make`) and `goal-banner.spec.tsx`
  (`goal` / `withProject`) retype theirs to carry the field (a new key on a `Goal` literal is an
  excess-property error).
- `goal-state-actions.spec.tsx`'s `View` gains the field; the existing `PROJECT_ARCHIVED` and
  `project-archived` cases stay (C3).
- The "Restore gone" row is a race the api makes unlikely (a Goal archived on its own keeps
  `false`); it is tested because the hook's focus target must be stated: a `done` Restore
  already focuses the title, an `unexpected` one only through `hasRestore`.
