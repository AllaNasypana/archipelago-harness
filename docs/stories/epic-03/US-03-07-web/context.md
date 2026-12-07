---
artifact_type: context
story: US-03-07-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-03T20:19:46Z
produced_by: context-builder
inputs:
  - { path: docs/stories/epic-03/US-03-07-web/story.md, version: 2 }
rules:
  - { path: AGENTS.md, commit: d9920eda5a3f }
  - { path: apps/web/AGENTS.md, commit: 6713c3d23d6b }
  - { path: apps/web/docs/web-patterns.md, commit: 8bf84095236b }
  - { path: docs/architecture/module-map.md, commit: 692015888890 }
  - { path: apps/web/docs/patterns/01-react-compiler.md, commit: 876a4643c716 }
  - { path: apps/web/docs/patterns/03-url-dialogs.md, commit: 6e8712bb30ba }
  - { path: apps/web/docs/patterns/06-suspense.md, commit: 6713c3d23d6b }
  - { path: apps/web/docs/patterns/07-bff-errors.md, commit: 692015888890 }
  - { path: apps/web/docs/patterns/08-file-roles.md, commit: 49ffe2672608 }
  - { path: apps/web/docs/patterns/09-styles.md, commit: b7b12caafb19 }
  - { path: apps/web/docs/patterns/09a-interactive-elements.md, commit: e1f926e13c54 }
  - { path: apps/web/docs/patterns/10-localization.md, commit: 35dc2a9ee61f }
  - { path: apps/web/docs/patterns/11-bff-session.md, commit: 5e4fe4e1f4bc }
  - { path: apps/web/docs/patterns/12-tests.md, commit: a520ad4a945a }
  - { path: apps/web/docs/patterns/13-browser-navigation.md, commit: 8857df1c5fcb }
---

# US-03-07-web — Context

## Story in one line

Goal Details (`/goals/[id]`, `goals` feature) gets Archive and Restore Goal. Archive is offered for a non-archived Goal of an Active Project and opens a local confirmation dialog that lists the consequences. Restore Goal runs at once; it is the only action of an archived Goal, and it is disabled while the Project is archived. Each action calls a new BFF `POST`. On success the page is re-read on the server and shows the new state with no notification; a failure shows an error in the dialog (Archive) or a toast (Restore). This copies Archive / Restore Project.

## Sources

### docs/product/archipelago-business-requirements.md

#### FR-020

> - **Acceptance criteria:** Archive Active or Completed Goal with confirmation; Goal stays in current Weekly Focus with an Archived warning; Restore blocked while Project archived.

#### FR-049

> - Given an action fails (a form-level, server or unexpected error), then a toast notification states the error; field errors stay under their fields.

> - Given an action succeeds, then no notification is shown: the result itself is the confirmation (the page opened after a save, the closed dialog with refreshed data, the changed status).

#### BR-010 (independence)

> Status (Active/Completed) and Archived are independent.

#### BR-011

> - **Rule:** A Goal under an archived Project cannot be edited, completed, reopened, restored, progressed or receive Contributions. If both are archived: Restore Project, then Restore Goal.

#### NFR-003 (cont., D30)

> - **Requirement (cont., D30):** Repeating an action after an unclear failure never applies it twice: a repeated save creates no duplicate Contribution, and repeating Archive, Restore, Complete, Reopen or Finalize on an item already in that state succeeds without any further effect. The application never repeats a change on its own; the user sees the current state and decides.

#### NFR-005 (dialogs)

> - Dialogs: while a dialog is open the focus stays inside it and the page behind it cannot be reached; when it closes, the focus returns to the control that opened it, or to the page title when that control no longer exists.

#### NFR-006

> - **Requirement:** Responsive web. Login, Add Contribution, Dashboard and Reflection fully usable at 320 px width; no screen has horizontal page scroll at 320 px.

#### BR-032

> - **Rule:** UI available in English (default) and Ukrainian at first MVP launch; Ukrainian may be implemented after core epics but before launch; all strings externalized from the start; user-authored content never auto-translated; localization never changes calculations or stored values.

### docs/epics/EPIC-03_Goals_Management.md

#### §2.3 Archive and Restore

> 1. Either an Active or Completed Goal may be archived; archive state is independent of completion status.
> 2. Archiving requires a confirmation dialog explaining the effect on Contributions, progress and Weekly Focus.
> 3. Archived Goals are read-only: no metadata edits, new Contributions, or progress updates.

> 5. An archived Goal remains in current Weekly Focus with an **Archived** warning; it is not automatically removed.
> 6. Restore Goal is immediate (no confirmation); no success notification is shown (BRD FR-049).
> 7. Restore preserves the Goal's previous Active/Completed status and progress.
> 8. Restore Goal is prohibited while its parent Project is archived. Restore the Project first.

> 10. If both parent Project and Goal are archived: **Restore Project → Restore Goal**.

> 12. Delete Goal is not offered in the UI or public MVP API.

#### §2.4 archived parent

> - An archived parent Project prevents editing Goal metadata, adding Contributions, updating progress, completing, reopening or restoring the Goal while the parent remains archived. The child's own status and archive flag are unchanged.

#### §3.2 Navigation outcomes

> - Archive Confirmation is a dialog on `/goals/[id]`.
> - Restore and Reopen operate on `/goals/[id]`; neither requires a new route.

#### GF-07 — Archive Goal

> 1. On an eligible Active or Completed Goal, choose Archive.
> 2. Show confirmation detailing read-only behavior, blocked Contributions/progress, retained Weekly Focus entry and preserved history.
> 3. Cancel leaves state unchanged; confirm sets archive flag.
> 4. Display Archived read-only state at the same Details route.

#### GF-08 — Restore Goal

> 1. Open Archived Goal.
> 2. If parent Project is Active, choose Restore Goal.
> 3. Restore immediately, without a success toast; previous status and progress remain.
> 4. If parent Project is Archived, disable/block Restore Goal and direct user to Restore Project first.

#### GOAL-AC-27

> - **GOAL-AC-27:** Both Active and Completed Goals may be archived.

#### GOAL-AC-28

> - **GOAL-AC-28:** Archive requires confirmation with explicit Contributions/Progress/Weekly Focus consequences.

#### GOAL-AC-33

> - **GOAL-AC-33:** Restore Goal requires no confirmation, shows no success notification (BRD FR-049) and preserves status/progress.

#### GOAL-AC-34

> - **GOAL-AC-34:** Restore Goal is prohibited while the parent Project is archived.

#### GOAL-AC-37

> - **GOAL-AC-37:** Delete Goal is absent from the MVP UI and public API.

#### GOAL-AC-42

> - **GOAL-AC-42:** Empty, Loading, Validation Error and Server Error states provide clear feedback and recovery paths.

#### GOAL-AC-43

> - **GOAL-AC-43:** Canceling any confirmation dialog causes no state change.

#### §6 screens 12, 14, 15, 16

> | 12 | Goal Details | `/goals/[id]` | Archived read-only; Restore Goal if parent Active. |

> | 14 | Archive Confirmation | `/goals/[id]` | Confirmation and impact warning. |
> | 15 | Restore Goal | `/goals/[id]` | Status/progress preserved; no success toast (BRD FR-049). |
> | 16 | Goal Details | `/goals/[id]` | Parent Project archived, restricted operations, Restore Project first. |

#### §6.1 corrections 6, 7, 9

> 6. Distinguish Goal Archived (Restore Goal) from parent Project Archived (Restore Project first).
> 7. Archive icons and labels must not imply Delete; deletion is excluded from MVP.

> 9. The archived-Goal mockup text "remove it … in Reflection" is incorrect: plan changes happen only in Weekly Focus (C13).

#### §7 fresh data

> - **Fresh data after mutations:** the Goals List and Goal Details are read on the server (ADR-019) and show the saved state after every mutation; views read with TanStack Query invalidate their affected queries.

#### Carried over: Dialogs

> - **Dialogs** (NFR-005): the focus rules of `docs/design/README.md` → Dialogs are covered by tests for Archive Project and Unsaved Changes, and apply to the Goal dialogs.

#### Mobile gate

> No screen of this epic has horizontal page scroll at 320 px width.

### docs/adr/ADR-001-web-testing.md

#### Decision 2 — what a web story tests

> - pure functions and Zod schemas (valid and invalid cases, boundaries);
> - custom hooks via `renderHook`, including TanStack Query hooks with a test `QueryClient`;
> - components with behavior (validation messages, disabled states, empty/error states),
>   queried by role and accessible name, not by CSS class;
> - BFF route handlers: request mapping and error mapping, with the NestJS client mocked.

### docs/adr/ADR-011-workspace-scoping.md

#### Decision — a single resource by ID

> - **A single resource by ID** is loaded by ID, then checked:
>   1. no row → `404 <resource>_not_found`;
>   2. a row of another Workspace → `403 forbidden`, with no detail about the resource;
>   3. otherwise the use case continues.

### docs/adr/ADR-012-optimistic-concurrency.md

#### Decision — state transitions

> - **State transitions without a payload** (archive, restore, complete, reopen) do not take
>   `version`. Their conditional write checks the state they start from (`WHERE … AND archived_at IS
NULL`) and increments `version`. A transition whose target state is already reached is a
>   success with the current resource and no change; one that is not allowed from the current state
>   is a `409` with the resource's own code, named in that story's spec (ADR-016 §4; amended
>   2026-11-25).

### docs/adr/ADR-016-idempotent-mutations.md

#### §4 State transitions

> - A transition whose target state is already reached is a **success**: `200` with the current
>   resource, no change, no `version` increment, no outbox event or other side effect. This holds
>   for Archive, Restore, Complete, Reopen and **Finalize** (EPIC-08 D23, WR-AC-30).

#### §6 Web: no automatic retry

> - Neither the BFF nor a mutation hook repeats a mutation on its own. Queries (`GET`) are not
>   affected.
> - After an ambiguous failure — a timeout, a network error, a `5xx` — the form or dialog stays
>   open with the entered values and shows the error; the queries of the affected resource are
>   invalidated so the user sees the authoritative state; the user repeats the action. The repeat
>   is safe by rules 1–5.
> - The submit guard (web-patterns, forms; PRJ-AC-008) still prevents a double click; it is a
>   convenience, not the protection.

### docs/adr/ADR-019-list-reads.md

#### Decision — server gate

> - **Server gate** — a list that shows every row (no Load More) and changes only by navigation:
>   Projects, Goals. The gate reads through `lib/api` and follows `nextCursor` to the end
>   (ADR-013 → Unpaged lists). Filters are `Link`s parsed by one Zod schema on both sides
>   (web-patterns §4); during a filter change the `<Suspense>` fallback replaces the list (§6).
>   After a mutation the list is fresh because the user navigates to it or the page is refreshed;
>   no client cache holds it.

### docs/stories/epic-03/decisions.md

#### D-03-07

> - **Decision:** (a) No. Archive Goal under an archived Project is `409 project_archived`, like
>   every other change of a Goal under an archived Project; it joins the D-03-25 refusal order
>   (`project_archived` first).

#### D-03-08 (2)

> (2) The Radix modal
> behaviour — content outside the dialog `aria-hidden`, focus trapped and looping, pointer
> events blocked — satisfies "the page behind is inert" (README → Dialogs) and "cannot be
> reached" (NFR-005); no HTML `inert` attribute is added. Tests assert that behaviour.

#### D-03-11

> - **Decision:** The focus ring of buttons and links (the `focus-ring` utility) stays 2px, its
>   offset becomes 1px (was 2px), and `--ring` becomes `#cf6a36`, a muted orange (was `#c2410c`);
>   `--ring` no longer follows `--primary`, which stays `#c2410c`.

#### D-03-17

> - **Decision:** The Goal details shape is the D-03-15 shape unchanged (`projectId` kept) plus
>   `project: { id, name (stored form), archived: boolean }`, read through the `projects` contract.
>   `GET /goals/:id` and every later single-Goal endpoint (Edit, Archive, Restore, Complete,
>   Reopen) return it; Create keeps the base D-03-15 shape as delivered by US-03-01-api. Amends
>   D-03-15's "a read story adds what its screen needs".

#### D-03-25

> - **Decision:** A Goal mutation that BR-011 forbids under an archived Project (Edit, Complete,
>   Reopen, Restore Goal) and that several refusals apply to answers, in this order:
>   `409 project_archived` → the Goal's own state code (`409 goal_archived` for Edit) →
>   `409 stale_write`.

#### D-03-27

> - **Decision:** A Goal transition whose target state is already reached answers `200` with the
>   current Goal and no effect (no change, no `version` increment, no history entry) even when its
>   Project is archived: Archive of an archived Goal, Restore of a non-archived Goal, and likewise
>   Complete of a Completed and Reopen of an Active Goal.

### docs/stories/epic-02/decisions.md

#### D-02-22

> A success shows no notification: the result is the confirmation (the page
> opened after Save, the Active state after Restore, a closed dialog with refreshed data).

### docs/design/README.md

#### Foundations — confirmation template, actions

> Confirmation: a
> centered dialog (`max-w-md`) over a dimmed page, Cancel and one confirm action.

> - **Actions.** One primary (`default`) action per page or dialog; other actions are `outline`;

#### Foundations — dialogs

> - **Dialogs** (BRD NFR-005, D39). The focus stays inside an open dialog and the page behind it
>   is inert (the Radix modal behaviour; no `inert` attribute, D-03-08). A confirmation opens with the focus on Cancel. On close the focus returns to the
>   control that opened the dialog, or to the page title when the action removed that control;

#### Foundations — messages

> - **Messages.** A toast (top right, just below the header, on every page; D-02-14) reports a
>   failed action only and disappears after 10 seconds (pause on hover and focus, Close stays); a
>   success shows no toast and no mockup draws one (BRD FR-049). A failure of a confirmation is
>   shown inside its dialog.

#### EPIC-03 — screen 09

> | 09–12, 14–16 | [09-goal-details.html](mockups/epic-03-goals/09-goal-details.html) | `/goals/[id]` | Active, Overdue, Active at 100%, Completion dialog (+ pending, error), Completed, Reopen (pending, reopened, error), Archive dialog (+ pending, error), Archived, Restore (pending, restored, error), Project archived, Goal and Project archived, Loading, Error |

#### EPIC-03 — Details actions

> Actions: Active — Edit and Archive, plus Mark as Completed (primary) only
> at 100% (BRD FR-019); Completed — Reopen Goal, Edit, Archive, all `outline`; Archived — Restore
> Goal (primary) only.

#### EPIC-03 — List row actions

> Mark as Completed, Reopen, Archive and
> Restore stay on Goal Details.

#### EPIC-03 — Dialogs

> - **Dialogs.** Mark as Completed and Archive are confirmation dialogs with the consequences as a
>   list; a failure is shown inside the dialog. Archive never looks like Delete (§6.1 correction
>   7). Reopen and Restore run at once, with no confirmation and no success notification: the
>   changed status is the confirmation (BRD FR-049).

#### EPIC-03 — Archived parent

> - **Archived parent.** Project archived: a warning banner that names the Project, with the link
>   "Go to the project", and no actions. Goal and Project archived: the banner gives the order
>   (Project first), and Restore Goal stays visible but disabled.

## Existing code

Paths under `apps/web/src/`.

- **Dependency (US-03-07-api spec, read it whole):** `POST /api/v1/goals/:id/archive` (`archiveGoal`) and `POST /api/v1/goals/:id/restore` (`restoreGoal`); generated `ArchiveGoalData`, `RestoreGoalData`. No body, no `version`. `200` is the D-03-17 details shape, also for a target-state repeat. Errors: `400 validation_failed`, `401 session_invalid`/`session_expired`, `403 forbidden`, `404 goal_not_found`, `409 project_archived`. No vector set.
- **Project precedent, actions:** `features/projects/components/project-state-actions.tsx`, `archive-project-dialog.tsx`, `hooks/use-project-state.ts`. Always mounted; a ref lock held until the re-read ends; `router.refresh()` in a transition; the outcome judged on the edge where the re-read ends; Activity cleanup; title focus on success; the Archive error inside the dialog, the Restore failure a toast through `showErrorToast`.
- **Project precedent, request and utils:** `features/projects/requests/post-project-transition.ts`, `utils/focus-project-title.ts`, `types.ts` (`ProjectTransition`, `ProjectTransitionOutcome`, `PendingCall`). These are `projects` internals; a second feature now needs them, so pattern 08 allows moving them to shared code. The plan decides.
- **Project precedent, BFF:** `app/api/projects/[id]/archive/route.ts`, `restore/route.ts`; `lib/api/archive-project.ts`, `restore-project.ts`, `call-project-transition.ts` (`withSameOrigin`, body never read, `200 { id }`, `sessionFailureResponse`). `callProjectTransition` shape-checks with `isProjectBody` and expects only the 401 codes, so any `409` becomes `unexpected`.
- **Goal read:** `lib/api/get-goal.ts` (`Goal`, `isGoalBody`): the body check of a Goal transition adapter.
- **Goal Details:** `features/goals/components/goal-details.tsx` is a Server Component; its `actions` is `GoalEditLink` when `isGoalEditable`. `goal-banner.tsx`, `utils/goal-view-state.ts` (`bannerKind`, `isGoalEditable`). Add a client actions island after Edit (order Edit, Archive); US-03-08-web adds Reopen and Mark as Completed later.
- **Shared UI:** `components/ui/confirm-dialog.tsx` (`isBusy` blocks Escape and outside click; focus on Cancel), `button.tsx` (`isLoading`; `keepFocus` gives `aria-disabled` and keeps the button focusable), `banner.tsx` (no `id` prop: the disabled Restore needs one for `aria-describedby`), `page-header.tsx` (`PAGE_TITLE_ID`, `tabIndex={-1}`), `error-toast.tsx`; `hooks/use-session-ended-redirect.ts`.
- **Messages:** `features/i18n/messages/en.json`, `uk.json`: `goals.details.*` (banners, `archived`), `goals.edit.projectArchivedNotSaved` (wording precedent), `projects.details.archiveDialog.*` (structure precedent), `errors.unexpected`. New keys go under `goals.details`.
- **Caches:** no TanStack query reads Goals (`features/goals/constants.ts` has no query key); nothing to invalidate, the re-read is `router.refresh()`.

## Answered by the repository

- **R1 Who is offered what.** Goal not archived, Project Active → Edit, Archive (`outline`, `archive` icon). Goal archived, Project Active → Restore Goal (`default`, `archive-restore` icon), the only action. Both archived → Restore Goal shown but disabled (`aria-disabled`, focusable, `aria-describedby` the existing "both archived" banner). Goal not archived, Project archived → no actions. No Delete anywhere. _(README Details actions, Archived parent; mockup 09 note "both-archived"; GOAL-AC-37)_
- **R2 Dialog.** Local state with `ConfirmDialog`; no route. _(epic §3.2, pattern 03)_
- **R3 Dialog copy, en / uk** _(mockup 09: copy where the documents are silent)_:
  - title "Archive this goal?" / "Архівувати цю ціль?"; intro "“{name}” will be archived." / "Ціль «{name}» буде архівовано.";
  - "It becomes read-only and keeps its status and progress." / "Вона стане доступною лише для перегляду та збереже свій статус і прогрес.";
  - "You can't add contributions or update progress until you restore it." / "Доки ви її не відновите, не можна додавати внески чи оновлювати прогрес.";
  - "If it is in your current Weekly Focus, it stays there, marked Archived." / "Якщо вона є в поточному Тижневому фокусі, то залишиться в ньому з позначкою «Архівна».";
  - "Nothing is deleted. You can restore the goal at any time." / "Нічого не видаляється. Ціль можна відновити будь-коли.";
  - "Cancel" / "Скасувати", "Archive Goal" / "Архівувати ціль"; error in the dialog "Couldn't archive the goal. Try again." / "Не вдалося архівувати ціль. Спробуйте ще раз.".
- **R4 Action labels.** "Archive" / "Архівувати", "Restore Goal" / "Відновити ціль". _(mockup 09)_
- **R5 Confirm button.** `default` variant with the `archive` icon, never destructive or red. _(README Actions, §6.1 correction 7)_
- **R6 Restore failure.** Error toast `errors.unexpected` through `showErrorToast`, so it survives the re-read; the Goal stays Archived. _(mockup 09 "restore-error", pattern 07)_
- **R7 Focus.** The dialog opens on Cancel; Cancel, Escape or an outside click return it to Archive. Archive success → page title. Restore success → page title (its control is gone). Restore failure → stays on Restore (`keepFocus`). _(NFR-005, README Dialogs, `useProjectState`)_
- **R8 Pending.** Confirm `isLoading`, Cancel disabled, the dialog not dismissible; Restore `isLoading` + `keepFocus`. A ref lock blocks a second call until the re-read ends. _(ADR-016 §6, `useProjectState`)_
- **R9 Fresh state.** After every call, success or failure, `router.refresh()` runs in a transition and the outcome is judged when it ends. A failed Archive whose re-read shows Archived closes the dialog and focuses the title, as the precedent does. _(AC-5, NFR-003 D30, epic §7, ADR-019)_
- **R10 Repeat.** A target-state repeat is `200`; the web treats it as done. _(D-03-27, ADR-016 §4)_
- **R11 `403` / `404` / `400` on a call** → `unexpected` (dialog error or toast); the re-read then shows Access Denied or Not Found through `requireGoal`. _(ADR-011, `call-project-transition.ts`)_
- **R12 BFF.** `POST /api/goals/[id]/archive` and `/restore`: `withSameOrigin`, body not read, `200 { id }`, `sessionFailureResponse` for failures; the Goal adapter checks the body with `isGoalBody`. _(pattern 11, the project routes)_
- **R13 Goals List.** No Archive or Restore row action; the list is fresh on the next navigation. _(README List row actions, ADR-019)_
- **R14 Weekly Focus warning.** Only the dialog bullet (R3); the warning inside Weekly Focus is EPIC-06. _(D-03-05, story AC-1)_

## Questions for the human

### Q1 [states] — blocking

- **Question:** What does the page do when Archive or Restore Goal answers `409 project_archived` because the Project was archived in another tab after the page loaded (D-03-07, D-03-25)? Mockup 09 draws only generic failures. The re-read then shows "Project archived": no Archive (R1), and Restore becomes disabled.
- **Why it matters:**
  - The precedent hook keeps the error inside the open dialog when the target is not reached. That works only because `ProjectStateActions` is always mounted. Here the Archive trigger disappears with the re-read.
  - The Goal actions island must therefore stay mounted even when the page shows no actions, or the dialog unmounts mid-call.
  - If the web tells this case apart, the adapter must list `[409, 'project_archived']` as expected (pattern 07).
- **Recommended:** (a) Archive: close the dialog, move the focus to the page title, and show a `warning` toast. Restore: keep the focus on the now-disabled Restore and show the same kind of toast. Wording as Edit's `projectArchivedNotSaved`:
  - Archive: "This goal's project was archived, so the goal wasn't archived." / "Проєкт цієї цілі заархівували, тому ціль не архівовано."
  - Restore: "This goal's project was archived, so the goal wasn't restored." / "Проєкт цієї цілі заархівували, тому ціль не відновлено."

  The banner of the re-read page explains what to do next. (b) Treat it as any failure: the Archive error stays in the dialog (whose trigger is gone), and Restore shows `errors.unexpected`. Simpler, but it tells the user to try again when trying again cannot work.

## Needs an ADR

None.

## Drift

None. GF-08 step 4 "disable/block" is settled by README "Archived parent" (visible but disabled).

## Mockups (web)

- `docs/design/mockups/epic-03-goals/09-goal-details.html`:
  - Active and Completed show the Archive action (Reopen and Mark as Completed belong to US-03-08-web).
  - 14 Archive confirmation, Archiving, Archive error.
  - 12 Archived.
  - 15 Restoring, Restored, Restore error.
  - 16 Project archived, Goal and Project archived (disabled Restore).
- `docs/design/mockups/epic-02-projects/03-project-details.html`: the precedent states Archive dialog (+ pending, error), Archived, Restore (+ pending, error).
