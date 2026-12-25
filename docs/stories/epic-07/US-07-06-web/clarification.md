---
artifact_type: clarification
story: US-07-06-web
layer: web
version: 1
status: APPROVED
interview: done
updated_at: 2026-12-23T19:27:59Z
produced_by: story-clarifier
inputs:
  - { path: docs/stories/epic-07/US-07-06-web/story.md, version: 2 }
---

# US-07-06-web — Clarification

## Questions

### Q1 [states] — Every Project is archived (D-07-04, OPEN)

- **Status:** answered
- **Question:** What does the Empty Dashboard offer when all Projects are archived and there is no Goal?
  (a) The no-Project state with Create Project instead of Create First Project; (b) a block that links
  to Projects, where one can be restored or created. And does the same block stand when all Projects are
  archived but Goals exist?
- **Why it matters:** D58 would offer Create First Goal, which BR-009 makes impossible. In the second case
  AC-5 links to Goals, and its text says to create, reopen or restore a Goal, which BR-011 refuses until
  a Project is restored. It decides the block, its texts and which Projects read is made.
- **Recommended:** (b), for both cases: with no Active Project but an archived one, the step that can
  succeed is on Projects. AC-5 then covers only a Workspace with an Active Project. The link opens
  `/projects?status=archived` or the list with all Projects, since the default list shows Active ones only.
- **Answer:** "Link to Projects, both cases (Recommended)"
- **Decision:** With Projects of which none is Active, the Empty Dashboard shows one block that links to
  Projects, with or without Goals; AC-5 covers only a Workspace with an Active Project. Recorded as
  D-07-04. Which Projects list the link opens is asked with Q5.

### Q2 [states] — A read behind the next step fails

- **Status:** answered
- **Question:** What is shown when the eligible Goals, the Projects or the "any Goal" read fails?
- **Why it matters:** without it the page cannot tell which step can succeed, and a wrong block would say
  something false ("no projects yet"). No source names this case; epic §11 forbids misrepresenting a
  failed fetch.
- **Recommended:** with tracked time, the comparison block without a button, as Missing Activity loses
  only its link (US-07-05-web R3). With 0 min, the page's Load error with Try again in place of cards and
  block: its text says that nothing is shown, so it cannot stand under the cards. Alternative for 0 min:
  the cards and the delivered block "There is no confirmed plan to compare with yet.", with no action.
- **Answer:** "Time: no button; 0 min: Load error (Recommended)"
- **Decision:** When a read behind the next step fails: with tracked time the cards and the No Weekly Plan
  block are shown without an action; with 0 min the page's Load error with Try again replaces cards and
  block.

### Q3 [navigation] — Tracked time, no plan, no eligible Goal

- **Status:** answered
- **Question:** AC-1 takes Create Weekly Plan away here. Does a link to Goals replace it?
- **Why it matters:** the user recorded time and has since completed or archived every Goal. AD-AC-29 asks
  for "relevant Project/Goal onboarding" when no Goal is eligible; the story and the mockup draw nothing.
- **Recommended:** yes, the same Go to Goals link as in AC-5 (or the link to Projects, by Q1), under the
  block's text, so the state is not a dead end.
- **Answer:** "Yes, Goals or Projects link (Recommended)"
- **Decision:** With tracked time, no plan and no eligible Goal, the No Weekly Plan block carries the link of
  the matching Empty Dashboard state: Go to Goals with an Active Project, the link to Projects when none
  is Active (D-07-04). The Projects read is therefore also made in this case.

### Q4 [scope] — "View the contributions of this week"

- **Status:** answered
- **Question:** The mockup draws this link under Create Weekly Plan when time is tracked. AC-1 does not
  name it, and the clarification of US-07-02-web left the link to the week's Contributions to
  US-07-07-web. Is it part of this story?
- **Why it matters:** one more link, text and browser step; US-07-07-web builds the same link for the
  Previous Week.
- **Recommended:** yes: the state is approved with it, and for the Current Week it is the plain
  `/contributions`, whose default is that week.
- **Answer:** "Yes, in this story (Recommended)"
- **Decision:** With tracked time and no plan in the Current Week, the block also carries the link "View the
  contributions of this week", which opens the plain `/contributions`.

### Q5 [navigation] — What Go to Goals opens

- **Status:** answered
- **Question:** Does Go to Goals open the default Goals list or the one with archived Goals?
- **Why it matters:** the default view shows only Goals that are not archived. When every Goal is archived
  the link would land on "No goals match these filters", although the block says to restore one.
- **Recommended:** the All view (`/goals?view=all`): it shows Completed and archived Goals alike.
- **Answer:** "Both open the All view (Recommended)"
- **Decision:** Go to Goals opens `/goals?view=all`; the link to Projects opens `/projects?status=all`.

## Decisions

- D-07-04 (Q1): every Project archived → one block that links to Projects, with or without Goals —
  recorded in the epic's decisions.md.
- C1 (Q2): a failed next-step read → with tracked time the block without an action; with 0 min the page's
  Load error with Try again.
- C2 (Q3): tracked time, no plan, no eligible Goal → the block links to Goals, or to Projects when no
  Project is Active.
- C3 (Q4): the link to the week's Contributions (`/contributions`) is part of this story, for the Current
  Week with tracked time and no plan.
- C4 (Q5): Go to Goals → `/goals?view=all`; the link to Projects → `/projects?status=all`.

## Assumptions

- A1 (Q4): the link to the week's Contributions is shown whenever time is tracked and there is no plan,
  also when no Goal is eligible and when a next-step read failed (C1): it depends on neither.
- A2 (Q1): the label and text of the block that links to Projects are written by the spec in `en` and `uk`
  after the approved no-eligible-Goal block; no mockup draws it.

## Out of scope

- The Previous Week without a plan: its block, Contributions link and status (US-07-07-web).
- The loading skeleton (D-07-06) and any new endpoint or change of the Dashboard answer (D-07-03).
- An Add Contribution dialog on the Dashboard (D57) and a Projects panel (D58, A7).

## Needs an ADR

- None.

## Spec checklist

- The state table of a Current Week without a plan: tracked time (eligible Goal; none, with an Active
  Project; none, no Active Project; failed read) and 0 min (eligible Goal; no Project; Active Project
  without a Goal, one and several; Active Project and no eligible Goal; Projects of which none is Active;
  failed read), each with its block, texts and actions.
- Which reads are made in which state and in what order (R5, R6; C2 adds the Projects read to tracked
  time without an eligible Goal); none outside a Current Week without a plan.
- Every link with its helper and address: Create Weekly Plan, Add Contribution, Create First Project,
  Create First Goal (one Project chosen), Go to Goals (C4), the link to Projects (C4), the week's
  Contributions (C3); helpers that must be exported from their feature.
- Failure behaviour (C1), including that the Load error replaces the cards at 0 min.
- Components: what changes in `DashboardGate` and `NoPlanComparison`, the Empty Dashboard component,
  `StateBlock` use; what stays above the block (R7).
- `en` and `uk` keys: reused labels, new ones, one whole sentence per plural category for the number of
  Projects (R11), the key that loses its use.
- A long Project name at 320 px (NFR-006); keyboard order and accessible names of the links (NFR-005).
- Tests: the specs the story makes wrong, component tests per state, the browser checks of ADR-021 and
  what the e2e data helper needs for the new states.

## Story changes

Edits to story.md, applied after the human's "yes" (story.md v2):

- AC-1 changed to: Given the current week has tracked time and no confirmed plan, then Tracked Time is
  shown with No Weekly Plan and a link to the week's Contributions; Create Weekly Plan leads to Weekly
  Focus of that week only when an eligible Goal exists, and otherwise the block links to Goals, or to
  Projects when no Project is Active. _(AD-AC-25, 28, 29; AD-07; D-07-04)_
- AC-4 changed to: "at least one Project" becomes "at least one Active Project".
- AC-5 changed to: Given no plan and no Contributions this week and no eligible Goal, then with an Active
  Project and Goals a block links to all Goals, and with Projects of which none is Active a block links
  to all Projects, whether or not Goals exist; neither offers Create Weekly Plan nor Add Contribution.
  _(AD-AC-29; D-07-04; README → EPIC-07)_
- Notes: the sentence on D-07-04 becomes "A Workspace with archived Projects only is D-07-04 (DECIDED).
  A failed read behind the next step: with tracked time the block has no action, with no time the page
  shows its Load error (clarification C1)."
