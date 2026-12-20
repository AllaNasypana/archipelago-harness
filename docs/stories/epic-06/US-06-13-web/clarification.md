---
artifact_type: clarification
story: US-06-13-web
layer: web
version: 1
status: APPROVED
interview: done
updated_at: 2026-12-20T17:06:48Z
produced_by: story-clarifier
inputs:
  - { path: docs/stories/epic-06/US-06-13-web/story.md, version: 2 }
---

# US-06-13-web — Clarification

## Questions

### Q1 [navigation] — A wizard step opened outside a fresh registration (D-06-05, blocking)

- **Status:** answered
- **Question:** A wizard step opened outside a fresh registration: (a) a server marker in the BFF
  session, (b) no state as D-01-23, a direct visit renders the step, (c) a step without the ids
  of earlier records redirects to the Dashboard, step 1 renders?
- **Why it matters:** The README note (ONB-07) and D-01-23 disagree. For step 1, (b) and (c)
  behave the same; only (a) changes this story: a session marker written at registration and
  cleared on Skip or leave, `risk: high`, pattern §11 (BFF session) added to the rules. (b) and
  (c) differ only for steps 2 and 3 (US-06-14-web, US-06-15-web).
- **Recommended:** No stored state. The packet recommends (b), the D-01-23 precedent; (c) adds to
  it what steps 2 and 3 need anyway, since a step without the id of the earlier record has
  nothing to show. Either way the README note is corrected by the owner.
- **Answer:** "(c) No state, ids required (Recommended)"
- **Decision:** D-06-05 is decided as (c): no onboarding state; step 1 renders on any visit by a
  signed-in user; steps 2 and 3 redirect to the Dashboard without the id of the earlier record.
  This story adds no session marker and stays `risk: normal`.

### Q2 [scope] — Step 2 before US-06-14-web

- **Status:** answered
- **Question:** AC-3 opens `/onboarding/goal` with the Project id, a route US-06-14-web delivers;
  until then it renders Not Found in the app shell. Is a test asserting the navigation target
  (route and id) enough, or is a placeholder step 2 wanted?
- **Why it matters:** A placeholder is extra UI and strings that US-06-14-web replaces.
- **Recommended:** No placeholder; assert the target. The epic merges into `dev` only as a
  whole, after US-06-14-web.
- **Answer:** "Без заглушки (рекомендовано)"
- **Decision:** No placeholder step 2. A test asserts the navigation target after a successful
  create: `/<locale>/onboarding/goal` with the new Project's id in the URL.

### Q3 [navigation] — Back from step 1 with an untouched form

- **Status:** answered
- **Question:** Back to Welcome is a normal navigation (a link, history kept) — confirm.
- **Why it matters:** Browser Forward then reopens step 1 empty; nothing is saved (ONB-AC-24).
- **Recommended:** A normal navigation to `/<locale>/welcome`, as the mockup's link.
- **Answer:** "Так, звичайний перехід (рекомендовано)"
- **Decision:** Back from step 1 is a normal navigation to `/<locale>/welcome` that adds a
  history entry; with a changed form it asks Unsaved Changes first (D-02-23).

## Decisions

- D-06-05 (Q1): option (c) — no onboarding state; step 1 always renders; steps 2 and 3 redirect
  to the Dashboard without the id of the earlier record — recorded in the epic's decisions.md.
- C1 (Q2): no placeholder for step 2; the navigation target (route and Project id) is asserted by a
  test.
- C2 (Q3): Back from step 1 is a normal navigation to Welcome (history kept).

## Assumptions

- None.

## Out of scope

- The reopened step 1 (edit form after Back from step 2, "Review your first project", Save and
  Continue) — US-06-14-web (R1, D-06-04).
- The step 2 route `/onboarding/goal` and the redirect of steps 2 and 3 without an id —
  US-06-14-web, US-06-15-web (D-06-05).
- Any stored onboarding state or session marker (D-06-05, D-01-23).
- The correction of the README note on ONB-07 — the owner (D-06-05).

## Needs an ADR

- None.

## Spec checklist

- Routes: `/<locale>/onboarding/project` in the `(onboarding)` group, read with the session like
  Welcome; renders on any visit by a signed-in user (D-06-05); the name of the wizard's feature
  folder.
- Welcome: Create First Project (primary, first) beside Skip for Now; stacking below 360 px.
- Wizard frame: no sidebar, `max-w-2xl` card with the logo, Skip Setup, the three-step progress
  indicator (`ol`, `aria-label`, `aria-current="step"`, sr-only status, current name only below
  360 px) and the step heading; how it sits beside `AuthLayout` of Welcome.
- Reuse of `CreateProjectForm` (D-01-09): Back in Cancel's place, the step's submit labels
  (Continue / Creating…), `onCreated` → step 2; EPIC-02 schema and messages unchanged.
- UI states: Default (focus on Project name), Validation, Saving (submit lock), Save failed
  (toast, values kept; `409 project_name_taken` under Name), Back · unsaved, Skip Setup · unsaved.
- Navigation: success → `/<locale>/onboarding/goal` with the Project id in the URL, no toast, no
  placeholder (C1); Back → Welcome as a normal navigation (C2); Skip Setup → Dashboard; Back,
  Skip Setup, browser Back and the language toggle go through the leave guard (D-02-23).
- BFF: only the existing `POST /api/projects`; no new route, no session change.
- `en` + `uk` keys from the mockup copy; Enter behaviour of FR-051; WCAG items of NFR-005; 320 px.
- Tests: each AC traced; the navigation target of AC-3 asserted (route and id).

## Story changes

Edits to story.md, applied after confirmation:

- AC-5 changed to: Given Back, then Welcome opens by a normal navigation (Unsaved Changes first
  when the form changed); given step 1 opened directly by a signed-in user, then it renders, with
  no onboarding state stored. _(FR-007 D42; EPIC-01 ONB-07; D-06-05, D-01-23)_
- Notes: the sentence "If D-06-05 is answered with state kept in the BFF session, the risk rises
  to `high` (`story_rules.risk`: sessions)." replaced with "D-06-05 is decided as (c): no state,
  so the risk stays `normal`. Step 2 (`/onboarding/goal`) comes with US-06-14-web; no placeholder
  here."
