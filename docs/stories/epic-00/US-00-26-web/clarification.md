---
artifact_type: clarification
story: US-00-26-web
layer: web
version: 1
status: APPROVED
interview: done
updated_at: 2026-12-08T19:35:00Z
produced_by: story-clarifier
inputs:
  - { path: docs/stories/epic-00/US-00-26-web/story.md, version: 2 }
---

# US-00-26-web — Clarification

## Questions

### Q1 [states] — One state rule for both lists, or a per-list option

- **Status:** answered
- **Question:** The shared hook must decide X1 (first page loaded empty while `isPlaceholderData`)
  and X2 (session ended, data present with zero rows) — context.md → Where the two hooks differ.
  Do both lists follow the Projects rule (`loading` in both cases), or does the hook take the rule
  as a parameter so each list keeps its current behaviour?
- **Why it matters:** The story says "UI: no visible change" and that both hooks' tests keep their
  expectations. The Projects rule (D-03-45, AC-2) applied to Goals shows skeleton rows on a filter
  change away from a filter with no Goals, where Goals now shows nothing (its empty block comes
  from `GoalListEmptyWhen`, D-03-43). X2 changes only the momentary view before the page is
  replaced. Sets the hook's signature and which spec cases change.
- **Recommended:** The Projects rule as the hook's only rule; accept the Goals skeleton in that
  edge case (stricter rule, Contributions needs it, no Goals spec pins the old outcome, no option
  for a single caller).
- **Answer:** "Projects rule for both (Recommended)"
- **Decision:** One rule in the hook: placeholder first page without rows → `loading`; ended
  session without rows → `loading`. No per-list option. Goals accepts skeleton rows in the
  empty-to-other-filter case (D-04-19).

### Q2 [scope] — How the hook recognises an ended session

- **Status:** answered
- **Question:** One shared read-error class replacing `GoalListReadError` and
  `ProjectListReadError`, or an `isSessionEnded(error)` predicate passed by each wrapper?
- **Why it matters:** A shared class also touches both query utilities,
  `useProjectListCreateVisibility` and their specs; a predicate touches only the two wrappers.
- **Recommended:** A predicate passed by each wrapper.
- **Answer:** "Predicate per wrapper (Recommended)"
- **Decision:** The hook takes `isSessionEnded(error)`; each wrapper passes one built on its own
  error class. `goal-list-query.ts`, `project-list-query.ts`, `useProjectListCreateVisibility`
  and their specs do not change.

### Q3 [scope] — Where the hook is promoted

- **Status:** answered
- **Question:** At HUMAN_ACCEPTANCE, does the hook's line go into web pattern 04 or 06?
- **Why it matters:** Later paged lists (Contributions, Progress History) look there.
- **Recommended:** Pattern 04, on the "paged list" line.
- **Answer:** "Pattern 04 (Recommended)"
- **Decision:** The review's Promote text extends pattern 04's "paged list" line: every paged list
  is read through the shared hook (and its line in `web-patterns.md` if the index wording needs it).

## Decisions

- D-04-19 (Q1): one pending-view rule for every paged list (Projects rule); Goals shows skeleton
  rows on a filter change away from an empty filter — recorded in the epic's decisions.md.
- C1 (Q2): the session-ended test is an `isSessionEnded(error)` parameter; the read-error classes
  and the query utilities stay.
- C2 (Q3): promotion goes to pattern 04, "paged list" line.

## Assumptions

- A1 (Q1): the Goals X2 change (an ended session with zero rows shows `loading` instead of an
  empty `rows`) is not noticeable, since the page is being replaced; it needs no extra UI work.
- A2 (R2): `useGoalList` / `useProjectList` keep their names, return types (`UseGoalList`,
  `UseProjectList`) and import paths, so components and component specs do not change.

## Out of scope

- `useGoalListEmptyWhen` and `useProjectListCreateVisibility` (R6); one shared read-error class
  (Q2); the `LoadMore` component, `useLoadMoreFocus`, `useSessionClearRedirect` (reused as they
  are); any string, BFF route or api change (R7); the Contributions List itself (US-04-05-web).

## Needs an ADR

- None.

## Spec checklist

- The hook: name and file under `src/hooks/`, its parameters (infinite query options, focus key,
  item mapping or row accessor, `isSessionEnded`) and its return shape, kept compatible with
  `UseGoalList` / `UseProjectList`; no feature import (R3); no memoization (R8).
- The view rule of D-04-19 stated for `loading`, `error`, `rows`, `none`, incl. X1 and X2.
- Dimming via `keepPreviousData` / `isPlaceholderData` (R5); Load More, retry, focus after the
  last page through `useLoadMoreFocus` (AC-4); ended session through `useSessionClearRedirect`
  (AC-3); no retry or focus-refetch setting in the hook (R4).
- The two wrappers: what each passes (Goals: `goalListKeyFilters`, focus key
  `JSON.stringify(filters)`, `GoalListReadError`; Projects: `status`, `ProjectListReadError`).
- Tests: both existing hook specs keep their expectations except Goals cases that pin X1/X2 old
  outcomes (if any), which change to D-04-19, plus a Goals case for the new X1 outcome; a spec of
  the shared hook only for what its parameters add; component specs stay green.
- AC → test mapping for AC-1…AC-4; the promotion line for pattern 04 (C2).

## Story changes

Edits to story.md, applied after confirmation:

- `epic_refs` add D-03-45 and D-04-19.
- AC-1 changed to: Given the Goals List, then first rows, dimmed rows during a filter change,
  Empty, Loading, Error with Try again and Load More behave as before (D-03-39, D-03-44), now
  through one shared paged-list hook; the one change is that a filter change away from a filter
  with no Goals shows skeleton rows while the new rows load, not nothing (D-04-19).
  _(GOAL-AC-45, D-04-07, D-04-19)_
- AC-2 add: this placeholder rule is the hook's only rule, not a per-list option (D-04-19).
- "UI: no visible change." changed to: "UI: no visible change except the Goals skeleton of AC-1
  (D-04-19)."
- Notes: "The existing tests of both hooks keep their expectations" changed to "… keep their
  expectations, except a Goals case that pins the old X1/X2 outcome, which changes to D-04-19";
  the ended session is recognised by an `isSessionEnded` predicate each wrapper passes (C1);
  "Promote … web pattern 04 or 06" changed to "web pattern 04, paged-list line (C2)".
