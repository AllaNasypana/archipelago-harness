---
artifact_type: clarification
story: US-06-15-web
layer: web
version: 1
status: APPROVED
interview: done
updated_at: 2026-12-20T19:38:10Z
produced_by: story-clarifier
inputs:
  - { path: docs/stories/epic-06/US-06-15-web/story.md, version: 2 }
---

# US-06-15-web — Clarification

## Questions

### Q1 [navigation] — blocking

- **Status:** answered
- **Question:** "Not reopened after Confirm" (README) with no onboarding state (D-01-23). After
  Confirm and Finish, browser Back would restore step 3 (Next.js keeps the page), and a stale step 3
  could confirm again (`409 stale_write`). (a) Confirm leaves by `router.replace` to the Dashboard,
  and the step-3 gate also reads the current week's plan: a plan exists → Dashboard (replace); a
  `409 stale_write` on Confirm → the same Dashboard, with the warning toast `planExists` and a
  wizard text (not "shown instead of your draft"); (b) push the Dashboard; step 3 keeps its entry
  and the gate redirects; (c) no gate check: step 3 opens again and only the `409` stops it.
- **Why it matters:** the gate's reads, the history call after Confirm, the `plan_exists` branch
  and a deferred browser-Back row.
- **Recommended:** (a): Back from the Dashboard then lands on reopened step 2, and a plan is never
  offered twice.
- **Answer:** "(a) Replace + gate check (Recommended)"
- **Decision:** Confirm and Finish leaves by `router.replace` to the Dashboard; the step-3 gate also reads the current
  week's plan and redirects (replace) to the Dashboard when one exists; a `409 stale_write` on
  Confirm opens the same Dashboard with the warning toast in a wizard wording.

### Q2 [navigation] — blocking

- **Status:** answered
- **Question:** Once a Goal is saved, reopened step 1 pushes step 2 without `goal`, and its Back
  opens `/welcome?project=<p>` (C1 of US-06-14-web): either path reaches the create form of step
  2 and a second Goal (FR-007 D42). (a) carry `goal` through: reopened step 1 and Welcome take
  `?project=<p>&goal=<g>` and pass it on, so step 2 opens in edit mode; step 1 and Welcome do not
  check `goal`, step 2 does (D-06-36); (b) step 1 only, Welcome drops `goal`; (c) neither.
- **Why it matters:** hrefs and hooks of step 1 and Welcome, their tests.
- **Recommended:** (a), as C1 for `project`.
- **Answer:** "(a) Step 1 and Welcome (Recommended)"
- **Decision:** Reopened step 1 and Welcome take `?project=<p>&goal=<g>` and pass `goal` on, so step 2 opens in
  edit mode; only step 2 checks `goal` (D-06-36).

### Q3 [states] — blocking

- **Status:** answered
- **Question:** D-06-36 does not name a `goal` that is Completed (editable, FR-018, but not
  plannable, BR-022) or whose Project is not `project`. (a) Steps 2 (edit) and 3 take only an
  Active Goal of the Active Project `project` (step 3: among `GET /focus/eligible-goals`);
  anything else → Dashboard; (b) step 2 also edits a Completed Goal, step 3 redirects it.
- **Why it matters:** the gates of both steps and their tests.
- **Recommended:** (a): one rule, and a Goal step 3 cannot plan never reaches it.
- **Answer:** "(a) Active Goal of that Project only (Recommended)"
- **Decision:** Reopened step 2 and step 3 take only an Active Goal of the Active Project `project` (step 3: among
  `GET /focus/eligible-goals`); a Completed Goal or a Goal of another Project → Dashboard (replace).

### Q4 [errors]

- **Status:** answered
- **Question:** Save and Continue on reopened step 2 answers `409 goal_archived` or
  `project_archived`. Edit Goal shows its warning toast and opens Goal Details. (a) the same toast,
  then the Dashboard (as C2 of US-06-14-web for the Project); (b) Goal Details.
- **Why it matters:** one branch of the edit hook and its test.
- **Recommended:** (a).
- **Answer:** "(a) Dashboard (Recommended)"
- **Decision:** On `409 goal_archived` / `project_archived` reopened step 2 shows the warning toast of Edit Goal, then
  opens the Dashboard.

### Q5 [states]

- **Status:** answered
- **Question:** Confirm refused for the Goal (`goal_archived` …, changed in another tab). The page
  form marks the row and re-reads; in the wizard a re-read would redirect (D-06-36). (a) mark the
  row, no re-read: the user removes it or skips; (b) warning toast, then the Dashboard.
- **Why it matters:** `onGoalsRefused` of the step and its test.
- **Recommended:** (a): the form's behaviour, nothing new.
- **Answer:** "(a) Mark the row, stay (Recommended)"
- **Decision:** A Confirm refused for a Goal marks its row as the plan form does, with no re-read; the user removes
  the row or skips.

### Q6 [copy]

- **Status:** answered
- **Question:** Page `<title>`s; the mockups have none. Recommended: step 3 `Set your weekly focus ·
Archipelago` / `Задайте свій тижневий фокус · Archipelago`; reopened step 2 `Review your first
goal · Archipelago` / `Перегляньте свою першу ціль · Archipelago` (as C3 of US-06-14-web).
- **Why it matters:** message keys, `generateMetadata` of step 2 by query.
- **Recommended:** as above.
- **Answer:** "Yes, as proposed (Recommended)"
- **Decision:** Titles: step 3 `Set your weekly focus · Archipelago` / `Задайте свій тижневий фокус · Archipelago`;
  reopened step 2 `Review your first goal · Archipelago` / `Перегляньте свою першу ціль · Archipelago`.

## Decisions

- C1 (Q1): Confirm and Finish replaces step 3 with the Dashboard; the step-3 gate reads the current
  week's plan and redirects to the Dashboard when one exists; `409 stale_write` on Confirm → the
  Dashboard with the warning toast in a wizard wording.
- C2 (Q2): reopened step 1 and Welcome carry `goal` next to `project` and pass it on; only step 2
  checks it.
- C3 (Q3): reopened step 2 and step 3 take only an Active Goal of the Active Project `project`;
  anything else → Dashboard.
- C4 (Q4): `409 goal_archived` / `project_archived` on reopened step 2 → the Edit Goal warning toast,
  then the Dashboard.
- C5 (Q5): a Confirm refused for a Goal marks the row, no re-read.
- C6 (Q6): page titles as recommended, `en` + `uk`.

## Assumptions

- None.

## Out of scope

- A stored onboarding state (D-01-23 stands).
- Any change to the plan form's rules or to the api contract of US-06-02-api.
- The drift in `docs/design/README.md` (the owner edits it).

## Needs an ADR

- None.

## Spec checklist

Route `/onboarding/weekly-focus?project=<p>&goal=<g>` and its gate (ids, Active Goal of the Active
Project among the eligible Goals, no plan for the current week, load error); the week line; reuse of
`PlanForm` with the opening row and focus; Back, Skip Setup and Unsaved Changes; Confirm and Finish
(`POST` with `version: 0`, Saving, replace to the Dashboard, save failure, `409 stale_write`, a
refused Goal); reopened step 2 as the Edit Goal form (heading, unchanged / changed / stale save,
`409 goal_archived` / `project_archived`, Back); `goal` carried through reopened step 1 and
Welcome; page titles and every string in `en` + `uk`; mockup states of UI-17 and UI-16 Edit;
keyboard and focus (FR-051, NFR-005); 320 px.

## Story changes

Edits to story.md, applied after confirmation:

- AC-1 changed to: Given step 3 at `/onboarding/weekly-focus?project=<p>&goal=<g>` with an Active
  Goal of the Active Project `project` and no plan for the current week, then it names the current
  week and shows the plan form of this epic with that Goal as a row with an empty field, under the
  1–5 Goals rule and with no "up to 3" limit; any other `goal`, or a week that already has a plan,
  opens the Dashboard. _(ONB-AC-15; EPIC-01 ONB-05; FR-007; D-01-09; D-06-05; D-06-36)_
- AC-2 changed to: Given a valid plan, when Confirm and Finish is pressed, then it is confirmed as
  the Original v1 of the current week and the Dashboard replaces the step; the step is not reopened
  afterwards, and a week that got a plan meanwhile opens the Dashboard with a warning.
  _(ONB-AC-17; FR-028; README → EPIC-06 → Onboarding wizard)_
- AC-4 changed to: Given Back, then step 2 reads "Review your first goal" with the saved Goal in the
  Edit Goal form; saving updates that Goal and never creates a second one, also after going further
  back: step 1 and Welcome keep the Goal and return to this form. _(FR-007 D42; FR-018)_
