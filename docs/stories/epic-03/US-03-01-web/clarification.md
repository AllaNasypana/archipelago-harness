---
artifact_type: clarification
story: US-03-01-web
layer: web
version: 1
status: APPROVED
interview: done
updated_at: 2026-12-03T13:06:00Z
produced_by: story-clarifier
inputs:
  - { path: docs/stories/epic-03/US-03-01-web/story.md, version: 2 }
---

# US-03-01-web — Clarification

## Questions

### Q1 [states] — A partly typed Deadline

- **Status:** answered
- **Question:** A native date input reports `""` both when it is empty and when a date is only
  partly typed (`validity.badInput`), and `deadlineVectors` rejects `""`. What does the form do?
- **Why it matters:** with (b) a half-typed date is dropped silently and the Goal is created
  without a deadline; it decides the form schema, a new message and the specs. `badInput` cannot
  be observed in jsdom and browsers differ on a partly typed date, so with (a) the real-browser
  behaviour is also a manual check row in the plan and `tests.md`.
- **Recommended:** (a) `""` → `null` (no deadline) unless the input reports `badInput`, which is
  the `calendar_date` error under Deadline, "Enter a complete date." / "Введіть повну дату." (new
  copy); a pure function of `{ value, badInput }`, tested in jsdom. The BFF request schema mirrors
  the api exactly and its spec iterates all of `deadlineVectors` (`""` rejected); the form schema
  spec iterates the accept set. (b) `""` is always no deadline.
- **Answer:** "Error if partly typed (Recommended)"
- **Decision:** (a) — recorded as D-03-19 (also binds Edit Goal, US-03-06-web).

### Q2 [copy] — Text for a missing Project

- **Status:** answered
- **Question:** The api's code for a missing or invalid `projectId` is `is_uuid`; error texts are
  keyed by code across the app. Which text?
- **Why it matters:** the key is global: any later `is_uuid` field shows the same text.
- **Recommended:** `errors.is_uuid` = "Choose a project." / "Оберіть проєкт." (mockup text); a
  later field with another meaning gets its own form-only code.
- **Answer:** "errors.is_uuid (Recommended)"
- **Decision:** `errors.is_uuid` = "Choose a project." / "Оберіть проєкт."; the Zod message for
  the Project select is `is_uuid`.

### Q3 [states] — Projects-load skeleton and Error

- **Status:** answered
- **Question:** The Projects-load skeleton and load Error of AC-5 are not drawn (mockup 06's
  Loading and Error are the submit). How do they look?
- **Why it matters:** layout and new `en` / `uk` copy of GOAL-AC-42's recovery path.
- **Recommended:** as Edit Project: the header at once, the form card with skeleton field rows and
  `common.loading` for screen readers; on failure a `StateBlock` "Couldn't load your projects" /
  "Не вдалося завантажити ваші проєкти", "Check your connection and try again." / "Перевірте
  з'єднання і спробуйте ще раз.", Try again (`useRetryLoad`); the back link stays.
- **Answer:** "As Edit Project (Recommended)"
- **Decision:** as recommended, mirroring `edit-project-fallback.tsx` and `project-load-error.tsx`.

## Decisions

- D-03-19 (Q1): empty Deadline → `null`; `badInput` → `calendar_date` error "Enter a complete
  date." / "Введіть повну дату." under Deadline, form not sent; pure function of
  `{ value, badInput }` tested in jsdom, real-browser behaviour a manual check row; BFF schema
  mirrors the api and its spec iterates all of `deadlineVectors`.
- C1 (Q2): `errors.is_uuid` = "Choose a project." / "Оберіть проєкт." (global key; a later
  `is_uuid` field with another meaning gets its own form-only code).
- C2 (Q3): Projects-load skeleton and load Error as Edit Project — header at once, form card with
  skeleton field rows and `common.loading`; `StateBlock` "Couldn't load your projects" / "Не
  вдалося завантажити ваші проєкти", "Check your connection and try again." / "Перевірте
  з'єднання і спробуйте ще раз.", Try again (`useRetryLoad`); the back link stays.

## Assumptions

## Out of scope

- `?projectId` preselection, an unusable `projectId`, "No active project" block, a Project
  archived meanwhile (US-03-03-web).

## Needs an ADR

- None.

## Spec checklist

- Route `/[locale]/goals/create`: page header with back link to Goals, the Projects gate
  (`listProjects('active')`, R1) inside `<Suspense>`, the load skeleton and Error (C2).
- Form fields, order, Tab order and Enter behaviour (FR-051, pattern 10a); Priority none selected;
  read-only Progress 0% (R10); native select and date input (R11).
- Zod form schema: Name (`storedNameVectors`), Description (`descriptionVectors`), Priority,
  Project (`is_uuid`, C1), Deadline (D-03-19 pure function + accept set of `deadlineVectors`).
- BFF `POST /api/goals` (R15): same-origin, body schema mirrors the api, spec iterates all of
  `deadlineVectors`; adapter `lib/api` with its `expected` codes; the outcome mapper per status.
- Outcomes: `201` → `router.replace('/goals/[id]')` or `onCreated` (R9); `409 goal_name_taken` under
  Name (R7); `400` field errors; `403`/`404`/`409 project_archived`/`5xx`/network → error toast,
  values kept, no retry (R6, R14); session ended → redirect.
- Unsaved Changes guard (R13), Cancel exempt; submit lock.
- Shared pieces moved out of `features/projects` (R2), `projects` behaviour unchanged.
- `en` + `uk` keys (R16, D-03-19, C1, C2); 320 px with no horizontal scroll.
- Manual check row: a partly typed date in real browsers (D-03-19).

## Story changes

- AC-2 gains: "a partly typed Deadline shows "Enter a complete date." under Deadline and an empty
  one is no deadline (D-03-19)".
- AC-5 gains: "the skeleton and Error follow Edit Project (C2)".
- Notes: the imported vector sets are `storedNameVectors`, `descriptionVectors` and
  `deadlineVectors` (R12); `D-03-19` added to `epic_refs`; `brd_refs` unchanged.
