---
artifact_type: specification
story: US-03-14-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-05T21:04:21Z
produced_by: spec-writer
risk: normal
inputs:
  - { path: docs/stories/epic-03/US-03-14-web/story.md, version: 2 }
  - { path: docs/stories/epic-03/US-03-14-web/context.md, version: 2 }
  - { path: docs/stories/epic-03/US-03-14-web/clarification.md, version: 1 }
---

# US-03-14-web — Lock the Project on Create Goal from a Project

## Summary

On `/goals/create?projectId=<id>` with a usable id, the Project is no longer a changeable select: it
is the read-only Project text of Edit Goal (D-03-36). Unusable ids, "Create a project first", the
origin-based back link and Cancel, and the server's authority stay as US-03-03-web delivered. The one
state the lock breaks, the Project archived meanwhile, unlocks into a select of the remaining Active
Projects (D-03-38 (a)).

## Acceptance criteria

- **AC-1** Given `/goals/create?projectId=<id>` of my Active Project, opened from the Create Goal
  button of Project Details or loaded directly, when the page renders, then the Project is shown as
  the Edit Goal text (label "Project", name, hint `goals.edit.projectHint`), there is no Project
  select, no focusable element for it (not a Tab stop; Tab goes Name → Priority), and the Progress 0%
  block is still shown. The back link (labelled with the Project name) and Cancel go to that Project's
  Details. _(GOAL-AC-10, D-03-36, GF-02, FR-016, C1)_
- **AC-2** Given that form with valid values, when I submit (button, Ctrl/Cmd+Enter), then one request
  carries the locked Project id with the other values, the Goal is created in that Project and
  `/<locale>/goals/<id>` opens without a toast. Enter in Name moves the focus to the Priority group
  and submits nothing. With only the lock present, leaving (link, Back, language toggle) asks nothing;
  Cancel never asks. _(GOAL-AC-08, GOAL-AC-11, FR-049, FR-050, FR-051, NFR-005)_
- **AC-3** Given a `projectId` that is not usable (not a UUID, repeated, unknown, archived, of another
  Workspace), when the page renders, then the form is exactly as delivered: one warning banner, an
  empty changeable Project select, back link and Cancel to Goals. Given no Active Project, then the
  "Create a project first" block replaces the form. Given an entry without `projectId`, then the
  manual select as delivered. _(GOAL-AC-44, GF-02 5, NFR-002, BR-009, D-03-36)_
- **AC-4** Given the locked Project was archived while the form was open, when I submit and NestJS
  answers `409 project_archived`, then no Goal is created and no toast shows; the text is replaced by
  the required Project select of my remaining Active Projects (the refused one omitted, same order)
  with the placeholder selected, `errors.project_archived` shown under it and the focus on it; Name,
  Priority, Description and Deadline keep their values; with none left, the select holds only the
  placeholder and the error stays. The back link and Cancel still go to the origin Project. A later
  submit with no Project chosen is refused locally; with a chosen Project it creates the Goal there.
  Leaving the changed form asks (Name is required, so the form differs from its opening values).
  _(GOAL-AC-40, GOAL-AC-42, BR-009, D-03-38, D-03-14, FR-050, C2)_
- **AC-5** Given the locked, refused and unusable-id states, then none has horizontal scroll at 320 px
  (a long Project name wraps), and no text is new: every string they show exists in `en` and `uk`.
  _(NFR-006, BR-032, GOAL-AC-42)_

## Out of scope

- Enter on a closed select (D-03-37, US-00-21-web); it applies to the select kept for AC-3 and AC-4
  once that story lands.
- Runbook rows GF-1 and GP-2 (US-03-15-ops); design README and mockup 06 (D-03-36 Promote at
  HUMAN_ACCEPTANCE; stories never write `docs/design/`).
- Any api or BFF change: `POST /api/goals`, `toCreateGoalOutcome`, `createGoalSchema`,
  `createGoalQuerySchema`, `resolveCreateGoalOrigin`, `createGoalHref` stay unchanged.
- Re-reading the Project after the refusal or re-rendering the header (C2; US-03-03-web C2).
- A Create-specific hint or any new prop on `GoalProjectText` (C1).
- Changing the Project of an existing Goal (GOAL-AC-09 holds on Edit as before).

## Design — web

| Section       | Content                                                                                                                                                                                                                                                                                                                                                              |
| ------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Route         | `app/[locale]/(app)/goals/create` page unchanged: Server `CreateGoalGate` reads Projects (ADR-019 gate read) and the `searchParams`; no new file convention, no Next.js API used or changed. The `key={initialProjectId ?? ''}` on `CreateGoalForm` stays (restarts the form on a `?projectId=` change).                                                             |
| Lock rule     | Locked exactly when the gate gives `initialProjectId` (origin `kind: 'project'`, exact match with the Active Projects). `CreateGoalForm` finds that Project by id in `projects` for the text; a form given no `initialProjectId` (wizard, D-01-09) never locks. No new form prop.                                                                                    |
| Components    | `components/create-goal-gate.tsx`: unchanged unless planning finds a need. `components/create-goal-form.tsx`: passes `project: { kind: 'text', name }` while locked, else `{ kind: 'select', … }`. `components/goal-fields.tsx`: Progress 0% moves from "select" to a boolean prop (`showProgress`: Create true, Edit false); `GoalProjectText` reused as is.        |
| Hooks         | `hooks/use-create-goal-form.ts`: returns the locked Project (`ProjectOption` or `undefined`): set from `initialProjectId`, cleared once that id is in `refusedProjectIds`. Everything else (`refusedProjectIds`, `offeredProjects`, `cancelHref`, `hasChanges`, leave guard, Enter handler, `onCreated`) stays.                                                      |
| Form          | No new field or schema. `projectId` stays in `defaultValues` (= the initial id) and reaches `createGoalSchema` and the request although no Project control is registered while locked (RHF keeps unregistered default values in the submitted values; proved by a hook test). `createGoalSchema` unchanged (GOAL-AC-11).                                             |
| Refusal flow  | `project_archived`: as delivered (`refusedProjectIds` += id, `projectId` := '', field error `project_archived`, no toast) plus: the select mounts with the placeholder selected (no `initialId`) and takes focus once rendered (`setError` alone cannot focus a control that is not mounted yet; the hook focuses it after the unlock render).                       |
| UI states     | Locked: text + hint + Progress. Refused: required select, error, focus. None left: placeholder only, error. Unusable id and no project: unchanged. Submitting, field errors and server errors: unchanged (button not disabled on errors; "Creating…" while pending).                                                                                                 |
| Design        | Mockup `13-edit-goal.html` Default: read-only Project (label, muted box with `Layers` icon, hint) via `GoalProjectText`. `06-create-goal.html`: From Project (header only; its select superseded by D-03-36), Project archived meanwhile (error under Project, values kept), Project not available, No active project, Default (Progress 0%). No new token or class. |
| Strings       | None new. Reused: `goals.form.project` "Project"/"Проєкт", `goals.edit.projectHint` "A goal's project can't be changed."/"Проєкт цілі змінити не можна.", `errors.project_archived`, `goals.form.projectPlaceholder`, `goals.create.unavailable.*`, `noProjects.*`. The existing `en`/`uk` parity test stays green.                                                  |
| BFF and data  | None changed. `POST /api/goals` → `409 project_archived` → `{ kind: 'project_archived' }` (ADR-008 code only). The api stays the authority for eligibility and Workspace scope (NFR-002, GOAL-AC-40); the lock is not authorization.                                                                                                                                 |
| Accessibility | The locked Project is a `role="group"` named "Project" described by the hint, with no focusable element (`goal-project-text.spec.tsx`). After the refusal the select is labelled, `aria-invalid`, described by the error (`Field`), and focused. Error is text, not color alone. 320 px: `wrap-anywhere` on the name; one column.                                    |

## Tests changed on purpose

D-03-36 is a requirement change; these assertions of US-03-03-web are rewritten, not deleted to hide a defect:

| Existing assertion (file → test)                                                                                       | Becomes                                                                     |
| ---------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------- |
| `create-goal-form.spec.tsx` → "opens with the Project selected and lets another be chosen"                             | locked text, no select; the id is sent                                      |
| same → "asks nothing for a preselected Project alone, but does once another Project is chosen"                         | asks nothing for the lock alone; a changed other field asks                 |
| same → "refuses a preselected Project the same way"; `use-create-goal-form.spec.tsx` → same name, "preselection" group | AC-4 unlock flow (text → select, error, focus, values kept, none-left case) |
| `create-goal-form.spec.tsx` → keyboard, tab order with a preselected Project                                           | Name → Priority on the locked form                                          |
| `create-goal-gate.spec.tsx` → usable `projectId` (select preselected)                                                  | locked text; header unchanged                                               |
| `goal-fields.spec.tsx` → "no Progress" under the text kind                                                             | Progress by `showProgress`, not by kind                                     |

Unchanged and still green: unusable-id, banner, no-project, load-error, wizard `onCreated`, Activity reset, manual-select states (US-03-03-web AC-2, AC-3, AC-5, AC-6).

## Open points

- Focus after the unlock (hook effect with `form.setFocus('projectId')` vs. a ref in `GoalFields`) and the exact prop shape of `showProgress` are planning choices; the behavior is fixed by AC-4.
- `CreateGoalGate` spec text "shows a Project name as text, not as markup" (BR-032) keeps applying to the back link label and now also to the locked text; plan should assert both.
