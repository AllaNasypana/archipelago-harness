---
artifact_type: clarification
story: US-06-23-web
layer: web
version: 1
status: APPROVED
interview: done
updated_at: 2026-12-20T14:24:48Z
produced_by: story-clarifier
inputs:
  - { path: docs/stories/epic-06/US-06-23-web/story.md, version: 1 }
---

# US-06-23-web — Clarification

## Questions

### Q1 [copy] — Texts of the archived-with-Project banner

- **Status:** answered
- **Question:** The en/uk texts of the archived-with-Project banner. README fixes its content (names
  the Project, link "Go to the project", says restoring the project restores the goal too) but not
  the words; the mockup texts predate D43.
- **Why it matters:** the spec fixes the `en`/`uk` strings and the tests assert them.
- **Recommended:** title = the existing `projectArchivedTitle` ("The project “{project}” is
  archived" / "Проєкт «{project}» в архіві"); new text key: "This goal was archived with it.
  Restoring the project restores this goal too." / "Цю ціль архівовано разом із ним. Відновлення
  проєкту відновить і цю ціль."; tone `warning` and the existing "Go to the project" link, as the
  other archived-Project banners.
- **Answer:** "yes, accept these texts"
- **Decision:** C1 — title = existing `goals.details.projectArchivedTitle`; one new text key, en
  "This goal was archived with it. Restoring the project restores this goal too.", uk "Цю ціль
  архівовано разом із ним. Відновлення проєкту відновить і цю ціль."; tone `warning`; link = existing
  `goToProject`.

### Q2 [bff] — Where the web reads `archivedWithProject`

- **Status:** answered
- **Question:** Only on the Goal Details read (`GoalRead` / `isGoalReadBody`), or on the shared
  `Goal` / `isGoalBody` used by the Edit, transition and progress answers too?
- **Why it matters:** `Goal` is the fixture type of many specs and other adapters; requiring the
  field there widens the diff.
- **Recommended:** `GoalRead` only, required boolean (a body without it is `unexpected`, as any
  malformed body): only Goal Details shows the banner, and after a transition the page re-reads
  through `getGoal`.
- **Answer:** "Goal Details read only (Recommended)" (option picked)
- **Decision:** C2 — `archivedWithProject` is a required boolean of `GoalRead` /
  `isGoalReadBody` only; the shared `Goal` / `isGoalBody` and their fixtures are untouched.

### Q3 [states] — The delivered `project-archived` banner kind

- **Status:** answered
- **Question:** The delivered `project-archived` kind (Goal not archived, Project archived) cannot
  occur after D43 and its migration (US-06-22-api). Keep it, remove it with its texts and tests, or
  render it as the new banner?
- **Why it matters:** scope of the diff and of the existing tests of `goal-banner` /
  `goal-state-actions`.
- **Recommended:** keep it unchanged: the story does not need it, and removing delivered code is a
  separate cleanup (AGENTS.md §5 minimal changes).
- **Answer:** "Keep it unchanged (Recommended)" (option picked)
- **Decision:** C3 — the `project-archived` kind, its texts and tests stay as delivered.

## Decisions

- C1 (Q1): banner of a Goal archived with its Project — existing title and link keys, one new text
  key with the en/uk wording above, tone `warning`.
- C2 (Q2): the field is read on `GoalRead` only, required; a body without it is `unexpected`.
- C3 (Q3): the delivered `project-archived` kind is kept unchanged.

## Assumptions

- None.

## Out of scope

- Removing the `project-archived` banner kind, its texts and tests (C3).
- The field on the shared `Goal` type and the Edit, transition and progress answers (C2).
- Contributions rows, new BFF routes or error mappings, Goals List code (context R1, R4, R5).

## Needs an ADR

- None.

## Spec checklist

- Read: `archivedWithProject` on `GoalRead` / `isGoalReadBody` in `lib/api/get-goal.ts`,
  required boolean; missing or non-boolean → `unexpected` (C2). No BFF route, no error mapping.
- View state: a new banner kind for `archived` + Project archived + `archivedWithProject: true`;
  `both-archived` holds when it is `false`; `project-archived` unchanged (C3); the kind comes only
  from the api field (context R3).
- Banner (AC-1): title `projectArchivedTitle` with the Project name, the new text key (C1), tone
  `warning`, link "Go to the project"; en + uk strings, key name in the spec.
- Actions (AC-1): no header actions and no Restore Goal for a Goal archived with its Project;
  badges as delivered (context R6).
- AC-2: the order banner and the visible, disabled, focusable Restore Goal described by the banner
  keep holding (regression test).
- AC-3: test only — Archived view, "Archived" next to the Project, no Edit (context R1).
- UI states and a11y: banner text not by color alone (NFR-005); no horizontal scroll at 320 px
  (NFR-006); mockup 09 states 16, README wins on texts.

## Story changes

- None: the three ACs stand as written.
