---
artifact_type: clarification
story: US-03-06-web
layer: web
version: 1
status: APPROVED
interview: done
updated_at: 2026-12-03T19:10:00Z
produced_by: story-clarifier
inputs:
  - { path: docs/stories/epic-03/US-03-06-web/story.md, version: 2 }
---

# US-03-06-web — Clarification

## Questions

### Q1 [navigation] — Where Save goes when Edit was opened from the Goals List

- **Status:** answered
- **Question:** Epic §3.2 ("Successful Edit Goal → `/goals/[id]`") and GF-04 step 5 ("return to
  Goal Details") send a successful Save to Goal Details; story AC-2 and the backlog's D-02-20
  carry-over return Save to the origin (the Goals List in its filters). Which one?
- **Why it matters:** AC-2 tests, the return target of the `updated` outcome, and whether a D-03
  decision overriding §3.2 / GF-04 step 5 is recorded.
- **Recommended:** (a) Save, Cancel and the back link all return to the origin (list in its
  filters, otherwise Goal Details), recorded as a D-03 decision overriding §3.2 and GF-04 step 5
  for the list origin only, as D-02-20 did for EPIC-02.
- **Answer:** "Return to origin (Recommended)"
- **Decision:** Save, Cancel and the back link return to the origin; archived refusals and the
  archived gate go to Goal Details. Recorded as D-03-26.

### Q2 [copy] — Toast after `409 goal_archived` / `project_archived`

- **Status:** answered
- **Question:** What text and tone does the toast have? Mockup 13 says "error toast" with no
  text; Edit Project uses tone `warning`.
- **Why it matters:** new en/uk keys and the toast assertions.
- **Recommended:** tone `warning`, two texts:
  `goal_archived` "This goal was archived, so your changes weren't saved." / "Цю ціль
  заархівували, тому зміни не збережено."; `project_archived` "This goal's project was archived,
  so your changes weren't saved." / "Проєкт цієї цілі заархівували, тому зміни не збережено."
- **Answer:** "Two warning texts (Recommended)"
- **Decision:** C1 — toast tone `warning`, one text per code as recommended; then replace to Goal
  Details.

### Q3 [states] — Partly typed Deadline and the Unsaved Changes guard

- **Status:** answered
- **Question:** Should a partly typed Deadline on a Goal with no Deadline count as a change for
  the guard (context R11)?
- **Why it matters:** whether the guard reads `validity.badInput` as well as the value.
- **Recommended:** no — keep the Create Goal comparison so both Goal forms behave alike.
- **Answer:** "Keep as Create Goal (Recommended)"
- **Decision:** C2 — the guard compares raw values only, as Create Goal; a half-typed Deadline on
  a Goal with no Deadline is not a change.

## Decisions

- D-03-26 (Q1): Save, Cancel and the back link return to where Edit was opened (Goals List in
  its filters, else Goal Details); overrides epic §3.2 / GF-04 step 5 for the list origin.
- C1 (Q2): `409 goal_archived` → warning toast "This goal was archived, so your changes weren't
  saved." / "Цю ціль заархівували, тому зміни не збережено."; `409 project_archived` → warning
  toast "This goal's project was archived, so your changes weren't saved." / "Проєкт цієї цілі
  заархівували, тому зміни не збережено."; both then replace to Goal Details.
- C2 (Q3): the Unsaved Changes guard compares raw values only, as Create Goal (context R11).

## Assumptions

- A1: context R1–R11 stand as written; the human vetoed none.

## Out of scope

- Archive, Reopen and Mark as Completed actions on Goal Details (later stories).
- Fixing D-02-26 (Back during the `stale_write` re-read leaves without asking): accepted gap.
- Reading `validity.badInput` in the leave guard (C2).

## Needs an ADR

- None.

## Spec checklist

- Route `/goals/[id]/edit`: server gate (read with `version`), archived gate → replace to Goal
  Details, `<Suspense>` fallback, Not Found / Access Denied / load error (R7).
- Origin: `from=list` + the four filters parsed by `goalListFilterSchema`, target rebuilt by
  `goalListHref`; back-link label per origin; tampered origin → Details (D-03-26, R1).
- Edit action on Goal Details (`outline`) and as a Goals List row action, only for an editable
  Goal (R6).
- Form: Name, Project as text with hint, Priority, Description with counter, Deadline; no
  Progress; field schemas and shared vectors (`storedNameVectors`, `descriptionVectors`,
  `deadlineVectors`); D-03-19 `badInput`; errors on submit (R8).
- BFF `PATCH /api/goals/[id]`: same-origin check, body parsed to known keys, `version`, error
  mapping (`400`, `401`, `403`, `404`, `409 goal_name_taken` → `fieldErrors.name`,
  `goal_archived`, `project_archived`, `stale_write`); no auto-retry (ADR-012, ADR-016).
- Outcomes: success → replace to origin, no toast (FR-049); stale → banner + re-read (R4);
  archived → C1 toast + Details; name taken → error under Name; other → error toast.
- Leave guard (FR-050, D-02-23…25, C2), Enter / Ctrl+Enter (FR-051).
- en/uk keys `goals.edit.*` (R5 + C1); 320 px without horizontal scroll.
- Which `projects` edit pieces are reused, moved to shared code or mirrored in `features/goals`
  (pattern 08).

## Story changes

- AC-2 refs: add D-03-26 → `_(GOAL-AC-11, D-02-20, D-03-26, FR-049)_`.
- AC-3: after "`409 goal_archived` or `project_archived`" add "show a warning toast naming the
  cause (C1) and"; it then reads "… `409 goal_archived` or `project_archived` show a warning toast
  naming the cause and open Goal Details, and the edit URL of an archived Goal or of a Goal of an
  archived Project opens Goal Details."
