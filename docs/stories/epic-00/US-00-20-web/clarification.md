---
artifact_type: clarification
story: US-00-20-web
layer: web
version: 1
status: APPROVED
interview: done
updated_at: 2026-12-02T20:50:00Z
produced_by: story-clarifier
inputs:
  - { path: docs/stories/epic-00/US-00-20-web/story.md, version: 2 }
---

# US-00-20-web — Clarification

## Questions

### Q1 [acceptance] — What the red run in jsdom must prove

- **Status:** answered
- **Question:** The story asks for tests of AC-1…AC-4 that "fail before the fix for the reason
  the browser does". The specs run in jsdom with a mocked `next/navigation`, and automated browser
  tests are not approved (D-03-01 item 6). Is it acceptable that the spec names the cause and the
  test reproduces that mechanism in jsdom (for example: the old-locale header hidden or unmounted
  and a new-locale header mounted, as the router does) and asserts the focus there?
- **Why it matters:** It fixes what the TEST_FIRST red run must prove and keeps a spec that only
  checks `push` from passing as "proof".
- **Recommended:** Yes. The jsdom spec reproduces the named mechanism and must fail on today's
  code. The real focus after a real navigation stays `browser-only` (D-03-09 (6)); the human
  re-runs M-4, M-5, M-9 and D-7c in three browsers at HUMAN_ACCEPTANCE.
- **Answer:** "Yes, jsdom mechanism (Recommended)"
- **Decision:** The spec names the cause; the jsdom tests of AC-1…AC-4 reproduce that mechanism
  and fail on today's code; real focus after a real navigation is proven only by the manual
  re-run of M-4, M-5, M-9 and D-7c.

### Q2 [scope] — The toggle on the auth pages

- **Status:** answered
- **Question:** `LocaleToggle` is also on the signed-out auth pages (`auth-layout.tsx`), outside
  the app header. D-03-10 speaks of "the header". Should the fix (one hook) also keep the focus on
  the toggle there, and is that tested?
- **Why it matters:** One shared hook is likely to change behaviour on both. The spec must say
  whether the auth pages are in or out.
- **Recommended:** Same behaviour wherever the toggle appears, since it is one control and one
  hook. Test only the header rows of the ACs. Record the auth pages as covered by the same code
  path, not as a new AC.
- **Answer:** "Same behaviour, no new AC (Recommended)"
- **Decision:** The focus stays on the toggle wherever it appears, the auth pages included; they
  get no AC and no test of their own, being covered by the same code path.

## Decisions

- C1 (Q1): The red run is a jsdom spec that reproduces the cause the spec names and fails on
  today's code. A spec that only checks `push`, or that passes on today's build, is not proof.
- C2 (Q1): Real focus after a real navigation stays `browser-only` (D-03-09 (6)): the human
  re-runs M-4, M-5, M-9 and D-7c in Chrome, Firefox and Safari-on at HUMAN_ACCEPTANCE.
- C3 (Q2): One behaviour for `LocaleToggle` in the app header and on the auth pages; tests cover
  the header rows of AC-1…AC-5 only.

## Assumptions

- A1 (Q1): The cause can be reproduced in jsdom. If the spec stage finds it cannot (it exists only
  in a real browser's navigation), that is a blocking finding back to CLARIFICATION, not a reason
  to weaken the red run.

## Out of scope

- Automated browser tests (Playwright): not approved, considered at EPIC-11 (D-03-01 item 6).
- A separate AC or test for the auth pages (C3).
- New strings, mockups, design or runbook changes (context R6, R7).

## Needs an ADR

- None.

## Spec checklist

- The cause, named and evidenced before any fix: why the focus is lost after the soft navigation
  `/en/…` → `/uk/…` (context → Existing code: `useLocaleToggle`, the root `[locale]` layout,
  `cacheComponents` / `<Activity>`, two live header instances, the leave guard's Discard path),
  and whether it is one cause for M-4, M-5, M-9 and D-7c or more.
- The fix and where it lives: `features/i18n`; the leave-guard hook only if the cause lies there.
- Focus target per control: the chosen option of the toggle (`aria-pressed="true"` in the new
  locale) from 360 px; the closed languages menu button at 320–359 px (context R3, R4).
- The Discard path (AC-4): focus on the toggle after the locale changes; D-02-25 regression spec
  "does not pull focus back to the old origin or the title after that close" stays green.
- Stay on Page unchanged (AC-5, D-02-24); the focus never lands on the page title or the body
  after a switch.
- The auth pages: same behaviour, same code path, no AC (C3).
- For each of AC-1…AC-4: the jsdom mechanism the test reproduces and why it fails on today's
  code (C1); which rows are `browser-only` and re-run by hand (C2).
- Rules of React and no manual memoization (ADR-003); no `tabindex` added to make up for Safari.
- No new strings; `en` and `uk` unchanged.

## Story changes

Edits to story.md, applied after confirmation:

- Notes, added after "(a spec that passes on today's build does not prove the fix).": "The red
  run is a jsdom spec that reproduces the cause the spec names (clarification C1)."
- Notes, added at the end of the first paragraph: "The EN / УКР toggle on the auth pages gets the
  same behaviour through the same code path, with no AC or test of its own (clarification C3)."
- ACs unchanged (5).
