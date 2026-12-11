---
artifact_type: clarification
story: US-04-25-web
layer: web
version: 1
status: APPROVED
interview: done
updated_at: 2026-12-11T16:30:20Z
produced_by: story-clarifier
inputs:
  - { path: docs/stories/epic-04/US-04-25-web/story.md, version: 2 }
---

# US-04-25-web — Clarification

## Questions

### Q1 [navigation] — How the Project gets into the filter (blocking)

- **Status:** answered
- **Question:** How does the Project get into the filter (D-04-34)? (A) the Goal Details link
  carries `projectId` (`?to=<today>&projectId=<P>&goalId=<G>`); (B) the list derives the Project
  from `goalId` whenever the URL has `goalId` without `projectId`; (C) the list rewrites such a
  URL with `router.replace` to add `projectId`.
- **Why it matters:** CON-AC-36 / epic §5 make the URL the only source of filter state. Under B
  the Project shown is not in the URL and "All projects" cannot clear it; every delivered
  `?goalId=…`-only URL changes meaning. C adds a second navigation and a history quirk on Back.
  A only changes the link builder and its specs.
- **Recommended:** A — the gate already holds `goal.project.id`, the Project is immutable
  (BR-008), and the delivered filter bar does the rest. A hand-typed `?goalId=…` URL keeps
  today's behaviour (Project "All").
- **Answer:** "A: link carries projectId (Recommended)"
- **Decision:** The Goal Details link is `?to=<today>&projectId=<P>&goalId=<G>`; the list never
  derives a Project from `goalId` and never rewrites the URL (D-04-42).

### Q2 [states] — "View all" when the gate has no Goal read (non-blocking)

- **Status:** answered
- **Question:** When the gate's Goal read yields `null` (an unexpected error; 404/403 throw before
  it) the section still renders from its browser reads. Does "View all" then fall back to
  today's link without `projectId`, or is it hidden?
- **Why it matters:** the view needs a Project id the gate does not have in that case.
- **Recommended:** fall back to `?to=<today>&goalId=<G>`: the list still shows the Goal's rows
  (AC-2 holds), only the preset Project is missing.
- **Answer:** "Fall back to old link (Recommended)"
- **Decision:** Without a Project id the link is `?to=<today>&goalId=<G>` (the link of D-04-04);
  "View all" is never hidden for that reason.

## Decisions

- D-04-42 (Q1): the Goal Details link carries `projectId`
  (`?to=<today>&projectId=<P>&goalId=<G>`); the list never derives a Project from `goalId` and
  never rewrites the URL — recorded in the epic's decisions.md.
- C1 (Q2): when the gate has no Goal read, "View all" links to `?to=<today>&goalId=<G>`.

## Assumptions

- None.

## Out of scope

- Any change to how the list reads a URL: a hand-typed or older `?goalId=…` URL without
  `projectId` keeps the Project filter on "All" (D-04-42).
- The api, the BFF routes, the filter schema, the filter bar and its strings (context R1, R5, R6).
- The Goal Details section's own reads, still `{ goalId, to: today }` (D-04-26).
- `docs/design/` (README and mockup still draw the link of D-04-04; D-04-34 wins).
- The keyboard re-run of the filters from Goal Details (US-04-26-ops, D-04-36 item 3).

## Needs an ADR

- None.

## Spec checklist

- The link: built with `contributionListHref` so it equals the href the filter bar pushes
  (order `to, projectId, goalId`, no `from`); `goalContributionsHref` gains an optional Project id.
- The prop path of the Project id: `GoalContributionsGate` (`goal.project.id` from `requireGoal`)
  → `GoalContributionsView` → `useGoalContributions` → `href`; no new read, no import from
  `features/contributions` in `features/goals` (D-04-29).
- The fallback of C1 when the Goal read is `null`.
- AC-1…AC-4 on the list side are delivered behaviour reached through the URL: name the test
  level that proves each (link builder unit spec; filter options / filters hook specs given a URL
  with both ids, including an archived Project) without changing the list code.
- The existing specs whose expectations change (context → Existing code, last row), listed as
  changed.
- UI states and mockups: `07-goal-details.html` "Active with contributions";
  `01-contributions-list.html` "Only To · from Goal Details" with the Project set as in
  "03 Empty · filtered". No new `en`/`uk` key.

## Story changes

Edits to story.md, applied after confirmation (owner: "yes"):

- AC-1 changed to: Given Goal Details, when I follow the link of its Contributions section, then
  the URL is `/contributions?to=<today>&projectId=<the Goal's Project>&goalId=<the Goal>` and the
  Contributions List shows the Project filter set to that Project, the Goal filter set to the
  Goal and the Goal choices narrowed to that Project; To is today and From is empty, as before
  (D-04-04). _(D-04-34, D-04-42, CON-AC-35, CON-AC-36)_
- AC-5 added: Given Goal Details whose server read of the Goal failed, when the Contributions
  section still shows its link, then the link is `/contributions?to=<today>&goalId=<the Goal>`
  and the list shows the Goal's Contributions with the Project filter on "All". _(C1)_
- `epic_refs` gains D-04-42.
- UI line: the list state is "Only To · from Goal Details" with Project and Goal set as in
  "03 Empty · filtered" (no state "Filtered (Project and Goal)" exists).
- Notes: the candidate question is replaced by its answer (D-04-42); a URL with `goalId` alone is
  out of scope and keeps the Project filter on "All".
