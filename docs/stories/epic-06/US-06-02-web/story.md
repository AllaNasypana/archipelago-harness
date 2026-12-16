---
id: US-06-02-web
epic: EPIC-06
layer: web
title: Create and confirm a first weekly plan
risk: normal
depends_on: US-06-02-api
brd_refs: [FR-028, FR-049, FR-050, BR-019, BR-022, NFR-005]
epic_refs: [WF-AC-04, WF-AC-05, WF-AC-11, WF-AC-16, D-01-09]
version: 2
---

# US-06-02-web — Create and confirm a first weekly plan

**As** a signed-in user **I want** to choose my Focus Goals and their Planned Attention and
confirm them **so that** the week has its Original Plan.

- **AC-1** Given the Empty state, when I choose Create Weekly Plan, then the plan form opens with
  no Goal; a Goal is added with the shared Select, which lists only eligible Goals not yet in the
  plan, and each row has a Planned Attention text field ("%" suffix, numeric keyboard) and a Remove
  icon button. _(WF-AC-05; README → EPIC-06 → Plan form)_
- **AC-2** Given five Goals, or no eligible Goal left, then the Select gives way to a hint.
  _(WF-AC-04; BRD A5; README → Plan form)_
- **AC-3** Given a valid plan, when I press Confirm Weekly Plan, then it is saved and the page
  shows the confirmed view with Original · Current v1, the focus on the page title, and no success
  notification. _(WF-AC-11; FR-049; README → No success notification)_
- **AC-4** Given the save fails (a refusal, a server error, a timeout, a network error), then the
  form keeps every Goal and value, the error is shown in a toast, Confirm can be pressed again and
  nothing repeats by itself; but when the week already has a plan (`409 stale_write`), then after
  the toast the stored plan replaces the form. _(epic §9 API validation/server error; ADR-016 §6;
  FR-049)_
- **AC-5** Given Cancel, then the Empty state returns without a question and nothing is stored;
  the draft lives only in the page. _(WF-AC-16; FR-050)_

UI: `docs/design/mockups/epic-06-weekly-focus/01-plan-draft.html` — states Create Draft (no goals,
filling, five goals), Allocation 100%, Saving, Save failed; `08-plan-confirmed.html` — Original
Plan Confirmed. Corrections: README → EPIC-06 → Plan form, No success notification; Foundations →
Forms, Messages, Actions. Strings: `en` + `uk`.

Notes: feature `focus`. One plan form for Create, Carry Forward, Edit and onboarding step 3
(README → Plan form), built reusable for US-06-15-web (D-01-09). Later stories add to it:
validation US-06-04-web, Expected US-06-05-web, reorder US-06-06-web, leave guard US-06-08-web.
The page re-read on return keeps the form's input (D-05-19 hold rule). Eligible Goals from
US-06-03-api. Until US-06-04-web, Confirm stays enabled for an invalid plan and the api refuses
it; Enter follows FR-051 from this story on.
