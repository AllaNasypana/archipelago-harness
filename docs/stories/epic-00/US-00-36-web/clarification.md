---
artifact_type: clarification
story: US-00-36-web
layer: web
version: 1
status: APPROVED
interview: done
updated_at: 2026-12-19T22:02:29Z
produced_by: story-clarifier
inputs:
  - { path: docs/stories/epic-00/US-00-36-web/story.md, version: 2 }
---

# US-00-36-web — Clarification

## Questions

### Q1 [acceptance] — "No request" means no write request

- **Status:** answered
- **Question:** AC-3 and AC-4 say "no request is sent until I submit again" / "nothing is sent when
  the connection returns", and the manual row expects "network panel shows no request". When the
  connection returns, the page re-read (`usePageReread` on `online`, D-05-18), the revision poll
  (`GET /api/workspace/revision`, D-05-24), TanStack's default `refetchOnReconnect` and the
  invalidation after an ambiguous failure (ADR-016 §6) all send GET requests. Is the rule "no write
  request (POST/PUT/PATCH/DELETE) is sent", with reads unchanged?
- **Why it matters:** decides what TEST_FIRST asserts for AC-3/AC-4 and the expected result of the
  deferred manual row; the literal reading would require changing D-03-42, D-05-18 and D-05-24.
- **Recommended:** "No write request is sent until the user repeats the action; reads keep their
  defaults (D-03-42, D-05-18, D-05-24)."
- **Answer:** "yes"
- **Decision:** After an offline failure no write request (POST/PUT/PATCH/DELETE) is sent until the
  user repeats the action; reads keep their defaults (D-03-42, D-05-18, D-05-24). AC-3, AC-4 and the
  deferred manual row assert "no write request".

### Q2 [acceptance] — Test level across 20 mutation hooks

- **Status:** answered
- **Question:** The default once (`query-provider` spec) plus one representative per kind under
  `QUERY_DEFAULTS` and `onlineManager.setOnline(false)` — a page form, a dialog form, a transition
  action, an auth action — or one test per hook?
- **Why it matters:** sizes TEST_FIRST and PLANNING; existing harnesses do not use `QUERY_DEFAULTS`.
- **Recommended:** the default test plus the representative set; the other hooks inherit the same
  default and the deferred manual row covers the real browser.
- **Answer:** "yes"
- **Decision:** Tests: the `QUERY_DEFAULTS` mutation default once (`query-provider` spec) plus one
  representative hook per kind, under `QUERY_DEFAULTS` and `onlineManager.setOnline(false)`: page
  form (`use-plan-form`, Save Changes), dialog form (`use-contribution-form`, Add Contribution),
  transition action (`use-project-state`, Archive), auth action (`use-log-out`). The other hooks are
  covered by the inherited default and the deferred manual row.

## Decisions

- C1 (Q1): "Nothing is sent" in AC-3/AC-4 means no write request; GET re-reads, the revision poll,
  refetch on reconnect and invalidation after a failure stay as they are.
- C2 (Q2): Test level = default test + four representatives (page form, dialog form, transition
  action, auth action); no per-hook test for the other 16.

## Assumptions

## Out of scope

- Reads (D-03-42 unchanged), an offline indicator, a queue or a draft store (story Notes).

## Needs an ADR

- None.

## Spec checklist

- The mutation default in `QUERY_DEFAULTS` (mechanism, e.g. `networkMode`) and why it makes an
  offline mutation fail at once instead of pausing; query defaults untouched (D-03-42).
- Per-request confirmation that every non-GET `requests/*.ts` a hook calls turns a network
  rejection into its failure value; any that does not is fixed in scope.
- For each AC: the existing failure toast or in-dialog message, pending state cleared, Submit/Cancel
  usable, values kept, leave guard behaviour (FR-049, FR-050).
- AC-3/AC-4 assert "no write request" (C1); GET re-reads, revision poll, refetch on reconnect stay.
- Test level per C2; the representative specs use `QUERY_DEFAULTS` and restore `onlineManager`.
- Deferred manual row: DevTools Offline → submit → online; network panel shows no write request.
- Promotion at HUMAN_ACCEPTANCE: `apps/web/docs/patterns/05-context.md` line on mutation defaults.

## Story changes

Edits to story.md, applied after confirmation:

- AC-3 changed to: Given that failed attempt, when the connection returns, then no write request is
  sent until I submit again; reads keep their defaults (D-03-42, D-05-18, D-05-24). _(D-06-26;
  NFR-003 cont., D30; ADR-016 §6; C1)_
- AC-4 changed to: … then it fails at once with the failure message it already has, and no write
  request is sent when the connection returns. _(D-06-26; NFR-003 cont.; ADR-016 §6; C1)_
- Notes: the manual row reads "network panel shows no write request".
