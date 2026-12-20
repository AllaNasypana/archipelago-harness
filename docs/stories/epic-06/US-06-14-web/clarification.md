---
artifact_type: clarification
story: US-06-14-web
layer: web
version: 1
status: APPROVED
interview: done
updated_at: 2026-12-20T18:31:00Z
produced_by: story-clarifier
inputs:
  - { path: docs/stories/epic-06/US-06-14-web/story.md, version: 2 }
---

# US-06-14-web — Clarification

## Questions

### Q1 [navigation] — Browser Back from step 2 and the history entry of step 1

- **Status:** answered
- **Question:** Step 1 opens step 2 with `router.push` from `/onboarding/project` (no id). Browser
  Back from step 2 then shows an empty Create Project form, and a second Project can be created.
  FR-007 (D42) says Back shows the saved record and no second Project is created; the README says
  the ids in the URL let Back, Forward and a reload keep the step; NOTES.back says "browser Back
  does the same". How does history work? (a) on success step 1 replaces its own entry with
  `/onboarding/project?project=<id>`, then pushes step 2: browser Back opens the reopened step 1;
  (b) step 1 replaces itself with step 2: browser Back goes to Welcome, only the wizard's Back
  reopens step 1; (c) keep push (US-06-13-web): browser Back shows an empty create form.
- **Why it matters:** the hook of step 1, the AC-3 tests and the deferred browser-Back check. The
  same choice applies later to step 2 → step 3 (`&goal=`, US-06-15-web).
- **Recommended:** (a): it is the only option where browser Back matches FR-007 D42 and the README.
  US-06-13-web left this to this story (its spec → Out of scope).
- **Answer:** "(a) Replace, then push (Recommended)"
- **Decision:** D-06-35: a step that saves its record replaces its own history entry with the URL that carries the saved id, then pushes the next step; browser Back opens the reopened step.

### Q2 [navigation] — Welcome after Back from the reopened step 1

- **Status:** answered
- **Question:** UI-15 "Edit · after Back": "Back from here returns to Welcome; its Create First
  Project then opens this edit form again, not an empty one." No onboarding state is stored
  (D-01-23, D-06-05 (c)), so Welcome cannot know the Project. (a) Back from the reopened step 1
  opens `/welcome?project=<id>`, and Welcome's Create First Project then links to
  `/onboarding/project?project=<id>` (Welcome reads the query, stores nothing); (b) out of
  scope: Welcome always opens the empty form, and a second Project is possible; (c) no Back on the
  reopened step 1.
- **Why it matters:** Welcome changes (US-06-13-web left "Welcome's button leading to it" here),
  and a second Project is possible against FR-007 D42.
- **Recommended:** (a).
- **Answer:** "(a) Carry the id (Recommended)"
- **Decision:** C1: Back on the reopened step 1 opens `/welcome?project=<id>`; Welcome's Create First Project then links to `/onboarding/project?project=<id>`. Welcome reads the query and stores nothing.

### Q3 [states] — A project id in the URL that cannot be used

- **Status:** answered
- **Question:** A `project` in the URL that cannot be used: unknown, another Workspace's (403),
  malformed, or archived. D-06-05 covers only a missing id. Today Create Goal shows the
  "unavailable" banner and a Project select (FR-016), and Edit Project calls Not Found / Forbidden or
  redirects an archived Project to its Details. (a) step 2 and the reopened step 1 redirect to the
  Dashboard, as a missing id; (b) step 2 behaves as Create Goal (banner + select of the Active
  Projects) and step 1 shows the empty create form; (c) the Not Found / Forbidden pages.
- **Why it matters:** the gates, their tests and the redirect rule of D-06-05.
- **Recommended:** (a): the wizard runs only from its own links, and one rule covers a bad id and a
  missing id. A read that fails (5xx, network) keeps the Load error with Try again (R15).
- **Answer:** "(a) Redirect to Dashboard (Recommended)"
- **Decision:** D-06-36: a wizard step whose `project` id is unknown, of another Workspace, malformed or archived redirects to the Dashboard, as a missing id; a failed read (5xx, network) keeps the Load error with Try again.

### Q4 [errors] — project_archived on Save and Continue of the reopened step 1

- **Status:** answered
- **Question:** Save and Continue on the reopened step 1 answers `409 project_archived` (the Project
  was archived elsewhere). Edit Project shows the warning toast `projects.edit.archivedNotSaved`
  and opens Project Details, which is outside the wizard. (a) the same toast, then the Dashboard;
  (b) as Edit Project: Project Details.
- **Why it matters:** one branch of the edit hook in the wizard and its test.
- **Recommended:** (a): the wizard cannot continue with an archived Project (PRJ-AC-020), and the
  Dashboard is where Skip Setup leads. Step 2's `project_archived` keeps the Create Goal behaviour
  (R3).
- **Answer:** "(a) Toast, then Dashboard (Recommended)"
- **Decision:** C2: `409 project_archived` on Save and Continue of the reopened step 1 shows the warning toast `projects.edit.archivedNotSaved`, then opens the Dashboard. Step 2 keeps the Create Goal behaviour for its own `project_archived`.

### Q5 [copy] — Page titles of step 2 and the reopened step 1

- **Status:** answered
- **Question:** What is the page `<title>` for step 2 and for the reopened step 1? The mockups have
  no title. Recommended: `Set your first goal · Archipelago` / `Поставте свою першу ціль ·
Archipelago`, and for the reopened step 1 `Review your first project · Archipelago` /
  `Перегляньте свій перший проєкт · Archipelago`, as step 1 (`onboarding.project.pageTitle`).
- **Why it matters:** the message keys and `generateMetadata` (which reads `searchParams` for
  the reopened mode).
- **Recommended:** as above.
- **Answer:** "Yes, as recommended"
- **Decision:** C3: page titles — step 2 `Set your first goal · Archipelago` / `Поставте свою першу ціль · Archipelago`; reopened step 1 `Review your first project · Archipelago` / `Перегляньте свій перший проєкт · Archipelago`.

## Decisions

- D-06-35 (Q1): a wizard step that saves its record replaces its own history entry with the URL
  carrying the saved id, then pushes the next step — recorded in the epic's decisions.md.
- C1 (Q2): Back on the reopened step 1 opens `/welcome?project=<id>`; Welcome's Create First
  Project then opens `/onboarding/project?project=<id>`; Welcome stores nothing.
- D-06-36 (Q3): an id in a wizard URL that cannot be used redirects to the Dashboard, as a missing
  id — recorded in the epic's decisions.md.
- C2 (Q4): `409 project_archived` on Save and Continue of the reopened step 1 shows the toast
  `projects.edit.archivedNotSaved`, then opens the Dashboard.
- C3 (Q5): page titles follow `onboarding.project.pageTitle`: "Set your first goal · Archipelago" /
  "Поставте свою першу ціль · Archipelago"; "Review your first project · Archipelago" /
  "Перегляньте свій перший проєкт · Archipelago".

## Assumptions

- A1 (Q2, Q3): Welcome does not check the `project` id it receives; it only passes it to step 1,
  whose gate applies D-06-36.
- A2 (Q1): the wizard's own Back button on step 2 and the browser's Back lead to the same URL,
  `/onboarding/project?project=<id>`.

## Out of scope

- Step 2 reopened as the edit form of a saved Goal, and step 1 reopened with `goal=` in the URL:
  US-06-15-web (R11, D-06-04).
- Step 3 itself: its URL answers Not Found until US-06-15-web exists (R6).
- Correcting the "redirects to the Dashboard (ONB-07)" sentence of `docs/design/README.md`: the
  owner's edit (context → Drift); D-06-05 (c) and D-06-36 win.

## Needs an ADR

- None.

## Spec checklist

- Routes and gates: `/onboarding/goal?project=<id>` (create Goal, Project locked) and
  `/onboarding/project?project=<id>` (reopened step 1); reads inside `<Suspense>`; redirect to
  the Dashboard for a missing id (D-06-05 (c)) and an id that cannot be used (D-06-36); Load error
  with Try again for a failed read.
- History: step 1 replaces its entry with `?project=<id>`, then pushes step 2 (D-06-35); step 2
  pushes step 3 with both ids; what the deferred browser check must show for browser Back.
- Step 2 form: the EPIC-03 Create Goal form reused unchanged, focus, Back and Continue buttons,
  Saving and Save failed states, no success toast.
- Reopened step 1: heading and copy, Save and Continue unchanged (no request) and changed (PATCH
  with `version`), `409 stale_write` as Edit Project, `409 project_archived` → toast and
  Dashboard (C2).
- Welcome: reads `project` from its URL and passes it to Create First Project (C1, A1).
- Unsaved Changes on Back and Skip Setup for both forms (FR-050); Skip Setup keeps saved records.
- Strings `en` + `uk` under `onboarding`, including the page titles (C3).
- Tests: every AC, 320 px width, keyboard order (NFR-005, FR-051).

## Story changes

Edits to story.md, applied after confirmation:

- AC-3 changed to: Given Back from step 2, by the wizard's button or the browser's, then step 1
  reads "Review your first project" with the saved Project in the Edit Project form: unchanged,
  Save and Continue moves on without a save; changed, it updates that Project and moves on; Back
  from it opens Welcome, whose Create First Project opens the same form again; a second Project
  is never created. _(FR-007 D42; FR-014; D-06-35; README → EPIC-06 → Onboarding wizard)_
- AC-5 added: Given step 2 or the reopened step 1 with a `project` id that is missing, unknown,
  of another Workspace, malformed or archived, then the Dashboard opens; when Save and Continue is
  refused because the Project was archived meanwhile, then the warning toast is shown and the
  Dashboard opens. _(D-06-05 (c); D-06-36; PRJ-AC-020)_
- `epic_refs` added: D-06-05, D-06-35, D-06-36.
- Notes added: Welcome passes the `project` id of its URL to Create First Project; step 1 replaces
  its history entry before it opens step 2 (D-06-35).
