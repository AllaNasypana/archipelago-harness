---
artifact_type: clarification
story: US-00-37-web
layer: web
version: 1
status: APPROVED
interview: done
updated_at: 2026-12-21T22:30:38Z
produced_by: story-clarifier
inputs:
  - { path: docs/stories/epic-00/US-00-37-web/story.md, version: 4 }
---

# US-00-37-web — Clarification

## Questions

### Q1 [scope] — Fix in the shared page re-read listener (blocking)

- **Status:** answered
- **Question:** If SPECIFICATION shows that the page load comes from the shared page re-read
  (`use-page-reread.ts`, D-05-18; its `router.refresh()` is held until the mutation ends,
  D-05-19) rather than from the two hooks, what does this story deliver? (a) It may change the
  shared listener used by every `(protected)` page, and that change of D-05-18/D-05-19 is
  recorded as an epic decision at CLARIFICATION; (b) the owner decides then, since OF-4 and the
  US-00-36-web spec already waive "a full page load right after a window focus".
- **Why it matters:** AC-1/AC-2 require no page load after the action; a fix inside the two hooks
  cannot stop a refresh the listener runs, and a fix in the listener changes owner decisions on
  every page. No fix is prescribed here (story Notes).
- **Recommended:** (a), with the online behaviour of D-05-18/D-05-19 unchanged and the scope
  limited to what AC-1…AC-3 need; a split only if the two actions have different causes (story
  Notes).
- **Answer:** "(a) Так, може (рекомендую)"
- **Decision:** The story may change the shared page re-read listener if it is the cause, only
  as far as AC-1…AC-3 need; D-05-18 / D-05-19 with a connection are unchanged (D-06-40).

### Q2 [acceptance] — Soft re-read on `online` versus AC-3 (blocking)

- **Status:** answered
- **Question:** AC-3 says "no page is loaded until I act again" after the connection returns.
  D-05-18 re-reads on `online` (`router.refresh()` in a transition plus GET queries). Does that
  soft re-read break AC-3?
- **Why it matters:** read literally, AC-3 would forbid D-05-18 on every page; the tests need a
  precise observable.
- **Recommended:** No. AC-3 means no full document load or navigation and no non-GET request
  (restore, sign-out); the D-05-18 re-read on `online` (GETs and a soft refresh) stays, as
  D-06-26 "Reads are unchanged" says.
- **Answer:** "Ні, не порушує (рекомендую)"
- **Decision:** AC-3 forbids a full document load or navigation and any non-GET request (restore,
  sign-out) after the connection returns; the D-05-18 re-read on `online` (GET requests and a
  soft `router.refresh()`) stays (C1).

### Q3 [dependencies] — Coverage under `next start` (non-blocking)

- **Status:** answered
- **Question:** Browser checks run against `pnpm dev` only (US-00-38-ops C4), while F1 asks to
  reproduce OF-2 under `next start` too. How is `next start` covered?
- **Why it matters:** the defect may differ between dev and production builds; the deferred row
  and the drop of US-06-27-ops depend on it. Also for SPECIFICATION to settle: a check that only
  calls `setOffline` may not raise the window `focus` (or other trigger) that toggling DevTools
  Offline raised in the manual pass, so each check must state the trigger it recreates to be red
  on today's code (story Notes).
- **Recommended:** Playwright offline checks for AC-1…AC-3 in all three projects against
  `pnpm dev`; SPECIFICATION reproduces under `next start` by hand once and records it; the
  `next start` re-run of OF-2 (Chrome, Firefox, Network panel) stays a deferred manual row for
  US-06-27-ops.
- **Answer:** "Playwright на dev + ручний рядок (рекомендую)"
- **Decision:** Playwright offline checks for AC-1…AC-3 in Chromium, Firefox and WebKit against
  `pnpm dev`; SPECIFICATION reproduces the defect under `next start` by hand once and records it;
  the `next start` re-run of OF-2 stays a deferred manual row for US-06-27-ops (C2).

### Q4 [dependencies] — Data setup for the Restore browser check (non-blocking)

- **Status:** answered
- **Question:** A Restore browser check needs an archived Goal (and Project) with a Contribution
  row for a fresh `signUp` user. Prepared through the UI, or through same-origin BFF calls made
  from the page (`page.evaluate(fetch)`, cookie and `Origin` sent by the browser)?
- **Why it matters:** `12-tests.md` forbids seeds and table writes; UI setup is long and fragile
  across three browsers.
- **Recommended:** BFF calls from the page (create Project, Goal, Contribution; archive), through
  one helper in `e2e/`; the action under test is pressed in the UI.
- **Answer:** "BFF-виклики зі сторінки (рекомендую)"
- **Decision:** The Restore check prepares its data (Project, Goal, Contribution, archive) through
  same-origin BFF calls made from the page, in one helper under `e2e/`; the action under test is
  pressed in the UI (C3).


## Decisions

- D-06-40 (Q1): US-00-37-web may change the shared page re-read listener, limited to AC-1…AC-3;
  online behaviour of D-05-18 / D-05-19 unchanged — recorded in the epic's decisions.md.
- C1 (Q2): "No page is loaded" in AC-3 means no full document load, no navigation and no non-GET
  request; the soft re-read on `online` (D-05-18) is allowed and unchanged.
- C2 (Q3): Browser checks run against `pnpm dev` only; `next start` is reproduced by hand once at
  SPECIFICATION and re-run as a deferred manual row by US-06-27-ops. The Playwright configuration
  of US-00-38-ops is not changed.
- C3 (Q4): Test data for the Restore check comes from same-origin BFF calls from the page through
  one `e2e/` helper; no seed, no table write.

## Assumptions

- None.

## Out of scope

- Any change of D-05-18 / D-05-19 with a connection, and the re-read on `online` itself.
- Running browser checks against `next start`; a `webServer` or other change of
  `playwright.config.ts`.
- Offline-specific text or a new UI state (D-06-26).
- The focus re-read with no action (OF-4), unless it is the cause of the load after the action.

## Needs an ADR

- None.

## Spec checklist

- The traced cause of the page load for each action (Restore Goal / Restore Project, Log out),
  under `next dev` and, reproduced by hand once, under `next start`; whether the two causes are
  one (else a proposed split, story Notes).
- If the cause is the shared page re-read: the exact offline rule added to `use-page-reread.ts`,
  stated as the amendment of D-05-18 / D-05-19 (D-06-40), and the proof that their behaviour with
  a connection is unchanged.
- AC-3 observables (C1): no document load, no navigation, no non-GET request after `online`; the
  GET re-read is allowed.
- AC-1…AC-3 as Playwright offline checks in all three projects against `pnpm dev` (C2); for each,
  the trigger it recreates (`setOffline` alone may not raise the window `focus`) so that it is red
  on today's code; which unit tests are added and why the US-00-36-web ones did not reach the
  path.
- The `e2e/` data helper (C3): the BFF calls it makes and how it passes `withSameOrigin`.
- AC-4: the online behaviour of both actions that stays, and the test that holds it.
- The deferred manual row for US-06-27-ops: OF-2 under `next start` and `next dev`, Chrome and
  Firefox, Network panel per action; what the browser checks already cover.
- UI states, strings, mockups: none (R1, R6).

## Story changes

Edits to story.md, applied after confirmation:

- AC-3 changed to: Given either failed attempt, when the connection returns, then no restore or
  sign-out request is sent (no request other than a `GET`) and no full page load or navigation
  happens until I act again: the Goal stays archived and the session stays signed in. The re-read
  on `online` (D-05-18: `GET` requests and a soft refresh) stays. _(D-06-26; NFR-003 cont.;
  ADR-016 §6; D-05-18)_
- `epic_refs` gains D-06-40.
- Notes gain: **Shared listener (D-06-40):** if the cause is the shared page re-read
  (`use-page-reread.ts`), this story may change it, only as far as AC-1…AC-3 need; its behaviour
  with a connection stays.
