---
artifact_type: clarification
story: US-04-14-web
layer: web
version: 1
status: APPROVED
interview: done
updated_at: 2026-12-11T08:10:00Z
produced_by: story-clarifier
inputs:
  - { path: docs/stories/epic-04/US-04-14-web/story.md, version: 2 }
---

# US-04-14-web — Clarification

## Questions

### Q1 [bff] — What a Restore re-reads and when the button stops pending

- **Status:** answered
- **Question:** AC-3 says "the rows refresh". The same page also shows Goal / Project state from
  server reads (filter options' "(archived)" suffix, the Add dialog's Goal choices, the header Add
  Contribution / no-active-goal block); other pages hold TanStack caches of Goals and Projects.
  What does a Restore re-read, and when does the button stop pending?
- **Why it matters:** without a server re-read a restored Goal stays "(archived)" in the filter and
  missing from Add until reload; without holding pending to the end of the re-read the stale row
  briefly offers Restore again. Changes the hook, its tests and the spec's UI states.
- **Recommended:** as `useGoalState`: invalidate `['contributions']`, `GOAL_LIST_QUERY_KEY` and
  `PROJECTS_QUERY_KEY`, then `router.refresh()` in a transition (pattern 13); the button stays
  pending (one Restore at a time, synchronous lock) until both re-reads end; focus and any toast
  act on that edge; an outcome of an earlier visit (Activity) is dropped.
- **Answer:** "Full re-read (Recommended)"
- **Decision:** C1 — as recommended.

### Q2 [copy] — Toast for `409 project_archived` on Restore Goal

- **Status:** answered
- **Question:** Restore Goal from a stale row can get `409 project_archived` (the Project was
  archived in another tab). Which toast?
- **Why it matters:** a new key vs `errors.unexpected`; a test case.
- **Recommended:** a `warning`-tone error toast with the Goal Details text ("This goal's project
  was archived, so the goal wasn't restored." / its `uk` twin) under a `contributions` key, then the
  re-read, after which the row offers Restore Project. Still the error toast of AC-3.
- **Answer:** "Specific warning (Recommended)"
- **Decision:** C2 — as recommended.

### Q3 [a11y] — Accessible name of repeated Restore buttons

- **Status:** answered
- **Question:** Every restricted row has a button named "Restore Goal" / "Restore Project". Should
  the accessible name say which?
- **Why it matters:** NFR-005 tables; a screen-reader list of buttons is ambiguous; Edit / Delete
  already name the entry.
- **Recommended:** the name starts with the visible label (WCAG 2.5.3) and adds the item:
  "Restore Goal “{goal}”" / "Restore Project “{project}”", with `uk` twins.
- **Answer:** "Add item name (Recommended)"
- **Decision:** C3 — as recommended.

## Decisions

- C1 (Q1): A successful Restore invalidates `['contributions']`, `GOAL_LIST_QUERY_KEY` and
  `PROJECTS_QUERY_KEY` and runs `router.refresh()` in a transition; the clicked button stays
  pending and a synchronous lock allows one Restore at a time until both re-reads end; focus
  (`focusPageTitle`) and any toast act on that edge; an outcome from an earlier visit (Activity) is
  dropped. The same re-read follows a failure (ADR-016 §6), except an ended session (R9).
- C2 (Q1–Q2): `409 project_archived` on Restore Goal shows a `warning`-tone error toast under a
  new `contributions` key — en "This goal's project was archived, so the goal wasn't restored.",
  uk the Goal Details twin — then the re-read; the row then offers Restore Project. Every other
  failure is `errors.unexpected` (R8).
- C3 (Q3): The Restore buttons' accessible name starts with the visible label and names the item:
  "Restore Goal “{goal}”" / "Restore Project “{project}”", with `uk` twins (WCAG 2.5.3, NFR-005).

## Assumptions

- None. Repository answers R1–R14 of `context.md` were not vetoed.

## Out of scope

- Keyboard verification in Chrome, Firefox and Safari — US-04-15-ops (D-04-11); this story keeps
  a manual check row.
- Any api change: the item fields of US-04-05-api and the delivered restore BFF routes are used
  as is.

## Needs an ADR

- None.

## Spec checklist

- Route `/contributions`; `ContributionTable` Goal cell tags line: archived badge (three copies,
  R2) and the Restore button (R1), Project first when both archived (R3); Actions cell empty.
- Restriction logic next to `isEditableContribution`: finalized wins (R4), archived Goal only,
  archived Project (with or without Goal).
- `contributions` request file(s) to `POST /api/goals/[id]/restore` and
  `POST /api/projects/[id]/restore` (R10); outcomes as values.
- Restore hook: C1 re-read and pending edge, lock, Activity visit counter; success, `200` on an
  already restored entity (R7), `409 project_archived` (C2), other failures (R8), `401` (R9).
- UI states: restricted (three variants), restoring (`isLoading keepFocus`, R5), error toast,
  finalized + archived, 320 px wrap without horizontal scroll.
- en + uk keys: badges, buttons, accessible names (C3), the C2 toast.
- Tests: restriction util, request file(s), hook (renderHook), table component by role and
  accessible name; manual keyboard check row.
- Module map: `contributions` row's "Restore: later EPIC-04 stories" updated.

## Story changes

Edits to story.md, applied after confirmation:

- AC-3 changed to: Given Restore, then it runs at once with no confirmation and no success
  notification; the button stays pending until the rows, Goals, Projects and the page's server
  data are re-read, then the restored entries get their actions back; a failure shows the error
  toast — for a Goal whose Project was archived meanwhile, the "project was archived" warning.
  _(FR-049, D-02-22, ADR-016 §6)_
- AC-1 / AC-2 add: each Restore button's accessible name names its Goal or Project. _(NFR-005)_
