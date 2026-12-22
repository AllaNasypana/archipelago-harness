---
artifact_type: context
story: US-06-22-web
layer: web
version: 2
status: APPROVED
updated_at: 2026-12-20T13:27:56Z
produced_by: context-builder
inputs:
  - { path: docs/stories/epic-06/US-06-22-web/story.md, version: 2 }
rules:
  - { path: AGENTS.md, commit: 05553d9f0884 }
  - { path: apps/web/AGENTS.md, commit: f8554d983c04 }
  - { path: apps/web/docs/web-patterns.md, commit: ebd7a4510479 }
  - { path: docs/architecture/module-map.md, commit: f329dd99eb78 }
  - { path: apps/web/docs/patterns/01-react-compiler.md, commit: 876a4643c716 }
  - { path: apps/web/docs/patterns/03-url-dialogs.md, commit: 7a400c55fabc }
  - { path: apps/web/docs/patterns/07-bff-errors.md, commit: 4f2f2c7ce779 }
  - { path: apps/web/docs/patterns/08-file-roles.md, commit: 732b43ab2cf5 }
  - { path: apps/web/docs/patterns/09-styles.md, commit: 5d671e277f00 }
  - { path: apps/web/docs/patterns/09a-interactive-elements.md, commit: a57a1cc18dac }
  - { path: apps/web/docs/patterns/10-localization.md, commit: f329dd99eb78 }
  - { path: apps/web/docs/patterns/11-bff-session.md, commit: 80b2c86157d1 }
  - { path: apps/web/docs/patterns/12-tests.md, commit: 9e2719f2fb3e }
  - { path: apps/web/docs/patterns/13-browser-navigation.md, commit: 9e2719f2fb3e }
---

# US-06-22-web — Context

## Story in one line

The Archive Project confirmation on Project Details reads, on every opening, what archiving
takes with it — the number of Goals archived (and later restored) with the Project and the
current or future weeks whose plans will need a review — and cannot be confirmed until that read
succeeds (BR-009 D43/D45, FR-015, PRJ-AC-023); Archive and Restore themselves are the api's
cascade (US-06-22-api), which the page shows by its existing re-read.

## Sources

### docs/product/archipelago-business-requirements.md

#### BR-009

> - **Rule:** Active ⇄ Archived; no Delete. Archived Project is read-only; blocks new Goals, new/edited/deleted Contributions and Progress updates for its Goals; does not change Goal status, progress or Weekly Focus; restore is immediate.
> - **Rule (cont., D43):** Archiving a Project also archives, in the same operation, every Goal of it that is not archived yet, Active or Completed. Restoring the Project restores exactly the Goals archived together with it; a Goal archived on its own before that stays archived.
> - **Rule (cont., D45):** The confirmation states how many Goals will be archived with the Project and names the weeks whose plans will need a review (BR-019). Nothing is archived before the user confirms.

#### FR-015

> - **Acceptance criteria:** Archive requires confirmation explaining effects; Cancel changes nothing; restore is immediate, without a confirmation or a success notification (FR-049); Goals keep their status and progress.
>   - Given a Project with Goals that are not archived, when Archive is chosen, then the confirmation states how many Goals will be archived with it and, if any of them is in a plan that will need a review, names those weeks; on confirmation the Project and these Goals are archived together.
>   - Given a Project is restored, then the Goals archived together with it are restored and the Goals archived before it stay archived.
>   - Given the affected Goals and plans cannot be read, then Archive cannot be confirmed and the user can try again.

#### FR-049 — failure

> - Given an action fails (a form-level, server or unexpected error), then a toast notification states the error; field errors stay under their fields.

#### FR-049 — success

> - Given an action succeeds, then no notification is shown: the result itself is the confirmation (the page opened after a save, the closed dialog with refreshed data, the changed status).

#### NFR-005

> - **Requirement:** WCAG 2.2 AA target; keyboard operation, visible focus, status not conveyed by color alone, accessible charts/tables.

#### NFR-005 — Dialogs

> - Dialogs: while a dialog is open the focus stays inside it and the page behind it cannot be reached; when it closes, the focus returns to the control that opened it, or to the page title when that control no longer exists.

#### NFR-006

> - **Requirement:** Responsive web. Login, Add Contribution, Dashboard and Reflection fully usable at 320 px width; no screen has horizontal page scroll at 320 px.

#### NFR-007

> - **Requirement:** Light theme only; white/gray surfaces with orange accent; compact Grafana-inspired hierarchy; orange is not an error color.

#### BR-032

> - **Rule:** UI available in English (default) and Ukrainian at first MVP launch; Ukrainian may be implemented after core epics but before launch; all strings externalized from the start; user-authored content never auto-translated; localization never changes calculations or stored values.

#### D43

> - **Decision:** D43 — Archiving a Project archives every Goal of it that is not archived yet, Active or Completed, in one operation; restoring it restores exactly those Goals. Goals of Projects archived before this rule are archived as if together with their Project. Supersedes "archiving does not cascade". Accepted consequence: the Goal is archived for that period in the historical check of BR-014. Affects BR-009, BR-011, BR-014, FR-015, EPIC-02, EPIC-03, EPIC-04.

#### D45

> - **Decision:** D45 — The existing confirmations of Archive Project, Archive Goal and Mark as Completed show the consequences that apply: the number of Goals archived with the Project and the weeks whose plans will need a review. A consequence that does not apply is not shown. When these data cannot be read, the action cannot be confirmed. The list is information: a plan changed elsewhere while the dialog is open does not block the action. Affects BR-009, BR-010, FR-015, FR-019, FR-020, EPIC-02, EPIC-03.

### docs/epics/EPIC-06_Weekly_Focus_Planning.md

#### §2.4 decision 34

> 34. Before a Project or a Goal is archived, or a Goal is completed, the confirmation names the weeks whose plans will need a review (BRD D45).

#### §8 EPIC-02

> - Archived Project prevents newly selecting its Goals; existing confirmed plan references remain historically visible. Archiving a Project archives its Goals (BRD D43); the affected plans follow decision 33.

### docs/epics/EPIC-02_Projects_Management.md

#### PRJ-BR-016

> | PRJ-BR-016 | Archive requires a confirmation dialog explaining consequences for Goals, Contributions and Weekly Focus: the number of Goals archived with the Project and the weeks whose plans will need a review (BRD D45). |

#### PRJ-BR-018

> | PRJ-BR-018 | Restoring a Project makes it Active and restores exactly the Goals archived together with it; a Goal archived on its own before stays archived. Saved plans are not modified (BRD D43). |

#### PRJ-AC-023…025

> - **PRJ-AC-023:** Archive requires a confirmation dialog explaining impact on Goals, Contributions, Progress and Weekly Focus, with the number of Goals archived with the Project and the weeks whose plans will need a review; it cannot be confirmed while these data are unavailable.
> - **PRJ-AC-024:** Canceling confirmation does not change the Project or its Goals.
> - **PRJ-AC-025:** Archiving archives every Goal of the Project that is not archived yet, Active or Completed, in one atomic operation, and preserves Goal statuses and progress.

#### PRJ-AC-032

> - **PRJ-AC-032:** Restore restores exactly the Goals archived together with the Project, leaves Goals archived before it archived, and does not change Goal status, progress or saved plans.

### docs/adr/ADR-001-web-testing.md

#### Decision 2

> 2. **What must be tested in a `web` story:**
>    - pure functions and Zod schemas (valid and invalid cases, boundaries);
>    - custom hooks via `renderHook`, including TanStack Query hooks with a test `QueryClient`;
>    - components with behavior (validation messages, disabled states, empty/error states),
>      queried by role and accessible name, not by CSS class;
>    - BFF route handlers: request mapping and error mapping, with the NestJS client mocked.

### docs/adr/ADR-014-weeks-module.md

#### Decision — Web

> The browser and the BFF never compute week boundaries or "today". They send local dates
> (`YYYY-MM-DD`) and receive the week and its status from the API read models.

### docs/adr/ADR-016-idempotent-mutations.md

#### §4 State transitions

> - A transition whose target state is already reached is a **success**: `200` with the current
>   resource, no change, no `version` increment, no outbox event or other side effect. This holds
>   for Archive, Restore, Complete, Reopen and **Finalize** (EPIC-08 D23, WR-AC-30).

#### §6 Web

> - Neither the BFF nor a mutation hook repeats a mutation on its own. Queries (`GET`) are not
>   affected.
> - After an ambiguous failure — a timeout, a network error, a `5xx` — the form or dialog stays
>   open with the entered values and shows the error; the queries of the affected resource are
>   invalidated so the user sees the authoritative state; the user repeats the action. The repeat
>   is safe by rules 1–5.

### docs/adr/ADR-020-locale-aware-formatting.md

#### Decision — One place

> - **One place.** `features/i18n` exports the formatting functions; components, hooks and route
>   handlers never call `Intl.*`, `toLocaleString` or `toLocaleDateString` themselves. A spec scans
>   `src/` for those calls outside `features/i18n`. _(detail)_

#### Decision — Calendar dates

> - **Calendar dates** (`YYYY-MM-DD`, ADR-006: a Deadline, a Contribution date, a week's Monday)
>   are formatted as that day, with no timezone conversion: the string is parsed as a UTC date and
>   formatted with `timeZone: 'UTC'`. They are never passed through `new Date(string)` in local
>   time.

#### Decision — Plurals

> - **Plurals.** A message that depends on a count is an object under its usual key, with the CLDR
>   categories as keys: `en` has `one` and `other`; `uk` has `one`, `few`, `many` and `other`.
>   `formatPlural(messages, count, locale)` picks the category with `Intl.PluralRules` and fills
>   `{count}` with the formatted number. The key structure and `formatMessage` stay; a plural
>   message is the one place where `en` and `uk` differ in shape, and the parity test checks that
>   each locale has exactly the categories its rules produce. _(detail)_

### docs/design/README.md

#### EPIC-02 — Archive dialog

> - **Archive dialog** (BRD D43, D45; owner, 2026-12-17): one dialog. Its list says how many Goals are
>   archived with the Project and restored with it, and names the weeks whose plans will need a
>   review; a line that does not apply is absent. The button opens the dialog at once; while the
>   data load, Archive Project is `aria-disabled`; when they cannot be read, the dialog shows an
>   error with Try again and the button stays `aria-disabled`.

#### Foundations — Actions

> - **Actions.** One primary (`default`) action per page or dialog; other actions are `outline`;
>   icon actions in a table row are `ghost` `icon` links with an accessible name. The confirm
>   button of an action that removes data is the filled `destructive` variant (white on
>   `--destructive`) with the trash icon (owner, 2026-12-07; first used by Delete Contribution);
>   Archive is not such an action and keeps the primary button.

#### Foundations — Dialogs

> - **Dialogs** (BRD NFR-005, D39). The focus stays inside an open dialog and the page behind it
>   is inert (the Radix modal behaviour; no `inert` attribute, D-03-08). A confirmation opens with the focus on Cancel. On close the focus returns to the
>   control that opened the dialog, or to the page title when the action removed that control;
>   Unsaved Changes opened over a dialog form returns it to that form. A dialog that holds a form
>   (owner, 2026-12-07; first used by Add / Edit Contribution) is wider (`max-w-lg`), has a close
>   control in the title row and opens with the focus on its first field that needs input; its
>   padding is 16 px below 360 px.

#### Foundations — Messages

> - **Messages.** A toast (top right, just below the header, on every page; D-02-14) reports a
>   failed action only and disappears after 10 seconds (pause on hover and focus, Close stays); a
>   success shows no toast and no mockup draws one (BRD FR-049). A failure of a confirmation is
>   shown inside its dialog. A banner reports a lasting state of the page and may carry one link
>   under its text; a state block (icon, title, text, optional action) replaces the content for
>   Empty and load Error, and skeleton rows for Loading.

#### EPIC-03 — Dialogs

> - **Dialogs.** Mark as Completed and Archive are confirmation dialogs with the consequences as a
>   list; a failure is shown inside the dialog. The list names the weeks whose plans will need a
>   review; Mark as Completed says separately, without a warning, that the Goal stays in this week's
>   plan as completed. A line that does not apply is absent; loading and a failed read are those of
>   the Archive Project dialog (EPIC-02; BRD D44, D45). Archive never looks like Delete (§6.1 correction
>   7). Reopen and Restore run at once, with no confirmation and no success notification: the
>   changed status is the confirmation (BRD FR-049).

### docs/stories/epic-06/decisions.md

#### D-06-29

> - **Decision:** The owner's rule of 2026-12-17, written as BRD v1.10 D43–D45 (Q44–Q46): archiving a
>   Project archives its Goals that are not archived yet and Restore Project brings back exactly
>   those; the Current Plan of the current or a future week with an inactive Goal is marked Needs
>   Review, except a Goal completed during that week; the existing confirmations of Archive Project,
>   Archive Goal and Mark as Completed name the Goals and the weeks. Placement in this backlog:
>   US-06-20-api (the Needs Review rule, one function), US-06-21-api (the read of what an action
>   affects, on the `focus` side), US-06-22-api (the cascade in the workflow `project-archiving`,
>   `risk: high`, with the migration), US-06-23-api (a Goal archived with its Project is told
>   apart); US-06-20-web (`focus`), US-06-21-web and US-06-23-web (`goals`), US-06-22-web
>   (`projects`); US-06-24-ops corrects the runbook rows P-7, P-9 and those using G-Gamma.
>   Partly supersedes, for this epic, D-02-03 ("Restore rebuilds nothing" now restores the Goals
>   archived with the Project; plans are still not rebuilt) and the EPIC-03 statement that a Goal's
>   own archive flag is unchanged by its Project.

#### D-06-30

> - **Decision:** The exception of BR-019 (D44) for a Goal completed during the plan's own week holds
>   only while that completion stands. A Goal completed in the week, then reopened and afterwards
>   archived (itself or with its Project), is an archived Goal and marks the plan Needs Review. A Goal
>   archived without being reopened keeps the exception.

#### D-06-31

> - **Decision:** The confirmations of Archive Project, Archive Goal and Mark as Completed name every
>   current or future week whose Current Plan has an affected Goal as a cause of Needs Review after the
>   action, also when the Goal already was a cause before it (a Goal completed before the week, then
>   archived). The words "because of the action" (BR-010 cont., D45) do not narrow the list to the
>   newly marked weeks.

#### D-06-33

> - **Decision:** A confirmation that names the weeks whose plans will need a review (Archive
>   Project, Archive Goal, Mark as Completed) reads its impact when the dialog opens and on Try
>   again only. The page re-read (focus, visibilitychange, online, pageshow, a Workspace revision
>   change) leaves its lines and its confirm button as they are (BRD D45: the list is information).
>   US-06-22-web delivers it in the shared read, so the Goal dialogs of US-06-21-web change the same
>   way.

## Existing code

| What                                         | Where                                                                                                                                                                                                                                                                                                                                                                                                                                                        | Use                                                                                                                                                                                                       |
| -------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Impact read (US-06-21-api, delivered)        | `GET /api/v1/focus/impact/project-archive/{projectId}`, `getProjectArchiveImpact`; types `GetProjectArchiveImpactData`, `ProjectArchiveImpactResponseDto` in `@archipelago/api-client`                                                                                                                                                                                                                                                                       | `200 { goalCount, weeks: [{ weekStart, weekEnd }] }`, `Cache-Control: no-store`; `400`, `401 session_*`, `403 forbidden`, `404 project_not_found`. Weeks are `YYYY-MM-DD`; the web derives none (ADR-014) |
| Archive / Restore (US-06-22-api, dependency) | `POST /api/v1/projects/{id}/archive`, `/restore`                                                                                                                                                                                                                                                                                                                                                                                                             | Paths, `operationId`s and `ProjectResponseDto` unchanged (its spec R2); the cascade is server-side; a repeat is `200` (ADR-016 §4)                                                                        |
| BFF Archive / Restore                        | `app/api/projects/[id]/archive/route.ts`, `restore/route.ts` → `lib/api/archive-project.ts`, `restore-project.ts` (`callProjectTransition`)                                                                                                                                                                                                                                                                                                                  | Unchanged                                                                                                                                                                                                 |
| Archive dialog                               | `features/projects/components/project-details-gate/archive-project-dialog.tsx` (`ConfirmDialog`, `.consequence-list` with `keepsStatuses`, `blocksWork`, `weeklyFocus`, `nothingDeleted`; archive failure `Banner`)                                                                                                                                                                                                                                          | Gains the impact lines, loading line, read error with Try again, confirm `aria-disabled` until ready                                                                                                      |
| Archive / Restore state                      | `features/projects/hooks/use-project-state.ts` (`useMutation`, `router.refresh()` in `useRefreshTransition`, outcome judged when the re-read ends; Restore error toast; focus to page title)                                                                                                                                                                                                                                                                 | Keep: AC-3 failure in the dialog, AC-4 at once, no notification                                                                                                                                           |
| Actions                                      | `project-state-actions.tsx` (Archive `outline`, Restore with `isLoading`)                                                                                                                                                                                                                                                                                                                                                                                    | Passes the Project id to the dialog                                                                                                                                                                       |
| Goals of Project Details                     | `project-goals-gate.tsx` (server read `requireGoals(locale, { view: 'all', projectId })` from `@/features/goals`), `GoalTable … inProject showArchivedBadge`                                                                                                                                                                                                                                                                                                 | Shows each Goal's `archived` after the re-read (AC-3, AC-4); no change expected                                                                                                                           |
| Goal dialogs precedent (US-06-21-web)        | `features/goals`: `hooks/use-goal-impact.ts` (TanStack, key per kind and id, `enabled: isOpen`, `staleTime`/`gcTime` 0, `networkMode: 'always'`, retry keeps `failed`, focus to Cancel after a retry), `requests/get-goal-impact.ts`, `utils/goal-impact-lines.ts` (`formatCalendarRange` + `formatList` + `formatPlural`), `components/goal-details-gate/goal-impact-lines.tsx`, `goal-impact-error.tsx`; strings `goals.details.impact.loading` / `.error` | The same states and behaviour for the Project dialog                                                                                                                                                      |
| BFF impact precedent                         | `app/api/focus/impact/goal-archive/[goalId]/route.ts` (GET, no `withSameOrigin`, `no-store`, `bffErrorResponse`), `lib/api/get-goal-archive-impact.ts` (`apiFailure` expected codes, `server-only`), `lib/api/affected-weeks.ts` (`parseAffectedWeeks`, shared)                                                                                                                                                                                              | A project-archive counterpart; `parseAffectedWeeks` reused                                                                                                                                                |
| i18n                                         | `features/i18n`: `formatCalendarRange`, `formatList`, `formatPlural`, `formatMessage`; `messages/en.json`, `uk.json` → `projects.details.archiveDialog`                                                                                                                                                                                                                                                                                                      | New plural keys in both locales                                                                                                                                                                           |
| Session end on a GET                         | `hooks/use-session-clear-redirect.ts` (used by `useGoalImpact`)                                                                                                                                                                                                                                                                                                                                                                                              | Same for the Project read                                                                                                                                                                                 |
| Tests the story makes wrong                  | `features/i18n/utils/messages.spec.ts` (~l. 463: asserts `projects.details.archiveDialog.weeklyFocus` is a string); `archive-project-dialog.spec.tsx`, `project-state-actions.spec.tsx` (dialog without a read)                                                                                                                                                                                                                                              | PLANNING lists them under Changes                                                                                                                                                                         |

## Answered by the repository

| #   | Question                                            | Answer                                                                                                                                                                                                                                               | Source                                                                                 |
| --- | --------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------- |
| R1  | Which lines does the list hold?                     | Goals count line, `blocksWork`, weeks line, `nothingDeleted`, in that order; `keepsStatuses` folds into the count line ("They keep their statuses and are restored with the project") and `weeklyFocus` gives way to the weeks line                  | Mockup 03 state 05; README Precedence (mockup decides copy where documents are silent) |
| R2  | `goalCount` 0, or `weeks` empty?                    | That line is absent; the others stay                                                                                                                                                                                                                 | D45, README EPIC-02 → Archive dialog                                                   |
| R3  | Where do the count and the weeks come from?         | Only the api read; the web formats `weekStart`–`weekEnd` with `formatCalendarRange`, joined by `formatList`, counts with `formatPlural`                                                                                                              | ADR-014 Web, ADR-020, D-06-31                                                          |
| R4  | When is it read?                                    | On every opening (no cache), as the Goal dialogs; Try again re-reads; a plan changed while open does not block (D45 "information")                                                                                                                   | US-06-21-web code, D45                                                                 |
| R5  | Archive failure?                                    | Unchanged: `Banner` inside the open dialog, nothing retried                                                                                                                                                                                          | README Messages, ADR-016 §6, `useProjectState`                                         |
| R6  | Goals archived on the page after Archive / Restore? | The existing `router.refresh()` re-renders the server-read Goals table with its Archived badge; the web adds no cascade logic                                                                                                                        | `useProjectState`, `ProjectGoalsGate`, US-06-22-api                                    |
| R7  | Restore?                                            | Runs at once, no confirmation, no success notification; failure is the error toast — already delivered; AC-4 needs tests only                                                                                                                        | FR-015, FR-049, README EPIC-03 Dialogs                                                 |
| R8  | Where does code shared with `goals` live?           | `projects` is the second feature needing the impact hook, its lines/error components and the loading/error strings; shared code then moves to `hooks/` / `components/` (features never import each other's internals). What moves is PLANNING's call | `apps/web/AGENTS.md` → Web code principles; web-patterns §8                            |
| R9  | Confirm style?                                      | Primary button, not destructive; focus opens on Cancel and returns to Archive (or the page title after success)                                                                                                                                      | README Actions, Dialogs; NFR-005                                                       |

## Questions for the human

### Q1 [copy] — non-blocking

- **Question:** The plural forms of the Goals count line. The mockup gives only the `other` form:
  "Its 3 goals will be archived too. They keep their statuses and are restored with the project."
  / "Його 3 цілі також буде архівовано. Вони збережуть свої статуси та відновляться разом із
  проєктом."
- **Why it matters:** ADR-020 Plurals needs `en` one/other and `uk` one/few/many/other, checked by
  the parity test; the spec fixes the literals.
- **Recommended:** en one "Its {count} goal will be archived too. It keeps its status and is
  restored with the project."; uk one "Його {count} ціль також буде архівовано. Вона збереже свій
  статус і відновиться разом із проєктом.", few = the mockup text, many "Його {count} цілей також
  буде архівовано. Вони збережуть свої статуси та відновляться разом із проєктом.", other = many.

### Q2 [copy] — non-blocking

- **Question:** The weeks line. The mockup draws "Some of these goals are in your plans for {weeks}.
  They stay there, marked as archived, and these plans will need a review." Is it plural by the
  number of weeks only (as the Goal dialogs), and what does it say for one week or one Goal?
- **Why it matters:** "Some of these goals" reads wrong when `goalCount` is 1; a single week needs
  "plan … this plan".
- **Recommended:** plural by weeks only; en one "Goals of this project are in your plan for
  {weeks}. They stay there, marked as archived, and this plan will need a review."; other "Goals of
  this project are in your plans for {weeks}. They stay there, marked as archived, and these plans
  will need a review."; uk one "Цілі цього проєкту є у вашому плані на {weeks}. Вони залишаться там із позначкою про архів, а цей план потребуватиме перегляду.", few, many and other "Цілі цього проєкту є у ваших планах на {weeks}. Вони залишаться там із позначкою про архів, а ці плани потребуватимуть перегляду." Neutral wording fits one Goal or many.

## Needs an ADR

None.

## Drift

None. The mockup 03 draws neither the loading line nor the read error; README EPIC-02 → Archive
dialog (a correction) decides them, as delivered for the Goal dialogs.

## Mockups (web)

- `docs/design/mockups/epic-02-projects/03-project-details.html` — states 05 Archive
  confirmation (the four-line list and its copy), 05 Archiving (confirm busy), 05 Archive error
  (Banner inside the dialog), 07 Restoring, 07 Restore error (toast).
- Loading and read-error states: as the delivered Archive Goal dialog
  (`features/goals/components/goal-details-gate/archive-goal-dialog.tsx`), per README EPIC-03 →
  Dialogs.
