---
artifact_type: clarification
story: US-06-02-web
layer: web
version: 1
status: APPROVED
interview: done
updated_at: 2026-12-16T15:55:29Z
produced_by: story-clarifier
inputs:
  - { path: docs/stories/epic-06/US-06-02-web/story.md, version: 2 }
---

# US-06-02-web — Clarification

## Questions

### Q1 [navigation] — Reaching the confirmed view after `201`

- **Status:** answered
- **Question:** After a successful confirm, does the page re-read the plan from the server
  (`router.refresh()`), or render the confirmed view on the client from the `201` body?
- **Why it matters:** The badges and Edit Plan are rendered by the server gate; a client render
  would duplicate them. D-06-13 intended no second read.
- **Recommended:** `router.refresh()` in a transition; the form stays in Saving until it lands, then
  the focus goes to the page title. Amends D-06-13 for this page.
- **Answer:** "Refresh from server (Recommended)"
- **Decision:** `router.refresh()` in a transition; the server gate renders the confirmed view (D-06-25).

### Q2 [bff] — Where the eligible Goals are read

- **Status:** answered
- **Question:** In the Plan tab's server gate (all pages, only when there is no plan and the week can
  be planned), or through a new BFF `GET` with TanStack Query when the form opens?
- **Why it matters:** ADR-019 "one list, one place"; the gate reads on every Empty view, the query
  adds a BFF route and a loading state.
- **Recommended:** The server gate, passed to the form as props; a failed read shows `WeekLoadError`.
- **Answer:** "Server, with the tab (Recommended)"
- **Decision:** The Plan tab gate reads every page of eligible Goals, only when the week has no plan and
  `canPlan`, and passes them to the form as props; a failed read shows `WeekLoadError`.

### Q3 [states] — Confirm and Enter before US-06-04-web

- **Status:** answered
- **Question:** With no Goal, or an empty or non-integer field, is Confirm enabled (the api's `400`
  becomes the toast) or `aria-disabled`? Does Enter handling (FR-051) come with this story?
- **Why it matters:** US-06-04-web owns the checks; a bare form submits on Enter, which FR-051
  forbids.
- **Recommended:** Confirm enabled, the api refuses; `handleFormEnterKeyDown` applied now.
- **Answer:** "Enabled, API refuses (Recommended)"
- **Decision:** Confirm stays enabled; a whole-number text is sent as an integer, other text as typed; the
  `400` becomes the error toast and the draft stays. Enter follows FR-051 now.

### Q4 [states] — The week was confirmed in another tab (`409 stale_write`)

- **Status:** answered
- **Question:** Toast and refresh to the stored plan, the Conflict warning with Reload Current Plan,
  or a toast only with the draft kept?
- **Why it matters:** ADR-012 asks for the conflict state the epic defines; README draws it for Edit.
- **Recommended:** Toast, then refresh: the stored plan replaces the draft, which can no longer be
  confirmed.
- **Answer:** "Toast, then stored plan (Recommended)"
- **Decision:** `409 stale_write` shows an error toast (own `en`/`uk` text), then `router.refresh()`: the
  stored plan replaces the draft.

### Q5 [states] — Unclear failure (timeout, network error, `5xx`)

- **Status:** answered
- **Question:** Refresh at once, so a plan that was in fact stored replaces the draft, or keep the
  draft until the user presses Confirm again or Cancel?
- **Why it matters:** ADR-016 §6 asks to show the authoritative state; AC-4 keeps every value.
- **Recommended:** Keep the draft; the repeat is safe (`409`, Q4).
- **Answer:** "Keep the draft (Recommended)"
- **Decision:** The toast shows and the draft stays with every value; no refresh while it is open; pressing
  Confirm again is safe (Q4).

## Decisions

- D-06-25 (Q1): after a confirm the Plan tab re-reads the plan from the server — recorded in the
  epic's decisions.md.
- C1 (Q2): eligible Goals are read in the Plan tab's server gate, all pages, only when the week has
  no plan and can be planned.
- C2 (Q3): no client check of the plan in this story; Confirm is enabled except while saving, and
  the api refuses. Enter never submits (FR-051).
- C3 (Q4): `409 stale_write` on a first confirm: toast, then the stored plan replaces the draft.
- C4 (Q5): after an unclear failure the draft stays; nothing repeats or refreshes by itself.

## Assumptions

- A1 (Q1, Q4): the form's own refresh after a confirm or a `409 stale_write` is not subject to the
  D-05-19 hold, which covers the automatic re-read only.

## Out of scope

- Total, status line, field messages, Confirm `aria-disabled` for an invalid plan and the mapping of
  row-level refusals — US-06-04-web.
- Expected — US-06-05-web; reorder — US-06-06-web; the Conflict warning with Reload Current Plan —
  US-06-07-web; the Unsaved Changes dialog — US-06-08-web; Carry Forward — US-06-09-web.

## Needs an ADR

- None.

## Spec checklist

- Plan tab gate: when the eligible Goals are read, all pages, the failed read.
- The reusable form: its props (week, eligible Goals, `onConfirmed`, `onCancel`), no page navigation
  inside (D-01-09); Empty ↔ draft switching; Cancel.
- Rows, the Add a goal Select, both hints, focus after Add and Remove; layout below `sm` and at
  320 px.
- BFF `POST` handler: same-origin check, request and error mapping, parsing of the `201`.
- Confirm: request body and row order, Saving until the refresh lands, focus on the page title, no
  success toast.
- Failures: `400`, `409 stale_write`, other refusals, timeout, network error, `5xx`, ended session.
- Re-read hold while the draft is open or a confirm is pending (D-05-19), and A1.
- FR-051 Enter and Ctrl/Cmd+Enter; `en` and `uk` keys; tests per ADR-001.

## Story changes

- AC-4 changed to: Given the save fails (a refusal, a server error, a timeout, a network error), then
  the form keeps every Goal and value, the error is shown in a toast, Confirm can be pressed again and
  nothing repeats by itself; but when the week already has a plan (`409 stale_write`), then after the
  toast the stored plan replaces the form.
- Notes added: until US-06-04-web, Confirm stays enabled for an invalid plan and the api refuses it;
  Enter follows FR-051 from this story on.
