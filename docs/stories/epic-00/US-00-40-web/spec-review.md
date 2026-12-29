---
artifact_type: specification_review
story: US-00-40-web
layer: web
version: 3
status: APPROVED
updated_at: 2026-12-25T15:04:10Z
produced_by: spec-reviewer
inputs:
  - { path: docs/stories/epic-00/US-00-40-web/story.md, version: 2 }
  - { path: docs/stories/epic-00/US-00-40-web/context.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-40-web/clarification.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-40-web/spec.md, version: 3 }
verdict: PASS
---

# US-00-40-web — Specification review

## Verdict

PASS — F7 is resolved and nothing blocking is left. One question is for the owner (F8); without an
answer the spec stays safe: the story becomes `BLOCKED` if the pointer fault comes back.

## Earlier findings

| # | State | Evidence in v3 |
| --- | --- | --- |
| F1 to F6 | closed | in v2; v3 changes nothing they rest on |
| F7 | resolved | (a) a failed submit click has its report, Causes rows and Tests row. (b) The facts are read for both controls, with a pointer check. (c) The four signature rows are ordered ("the first that fits decides"); a pointer that misses everything, or any pointer fault at the submit, is `BLOCKED`, inside C2 |
| F8 | open, for the owner | below |
| F9 | closed | start and end time are recorded; the 5 runs are not spread, which C5 allows |
| F10 | closed | the "load" action says that only `workers` helps a step that reached its limit |

## Findings

| # | Severity | Area | Spec location | Finding | Fix |
| --- | --- | --- | --- | --- | --- |
| F8 | non-blocking | Faithfulness | Open points, first item; Causes, rows 1 and 4 | For the owner: what to do if WebKit's pointer misses every element, or the submit, on this machine. The review of v2 saw it on a stub page: for about 4 minutes every WebKit click failed with `<html> intercepts pointer events`, then it stopped with nothing changed; the cause is not established. It also breaks the clicks the callers make after `signUp` | Options: (1) a fault of the local tool: name it, record it, rerun later, change no click; (2) the keyboard for the submit too, which hides the fault until the caller's first click; (3) decide when it comes back, `BLOCKED` until then (what the spec does now). Suggested: (1), as it hides nothing; the answer must also say how AC-2 is then proven |
| F11 | non-blocking | Testability | Causes, row 2 | "Another element is topmost" always leads to a fix in the register page. An element that is not the page's own, such as the overlay `next dev` adds, would fit the row too. Not seen in any record | Option: `IMPLEMENTATION` checks in the click facts whose element it is; if it is not the page's, the last rule of Causes ("Anything else outside `e2e/` and the register page") applies |
| F12 | non-blocking | Tests | Open points, items 3 to 5 | For PLANNING: a password fill that fails inside `toPass` ends in the **test** timeout, also with a short default timeout on the page (tried). So the committed failed-fill case cannot use that field with `test.fail()` | Option: force the failure on the confirm field, which has the step limit |

## What was tried for this version

In a scratch folder: Playwright 1.66.1, three browsers, a **static stub page**, not the register page,
and WebKit outside an episode.

- An element over the checkbox, and one over the submit only: the click ended with
  `intercepts pointer events`, the element was read as the topmost, and the pointer check landed at
  (10, 10). So the two click-facts rows can be observed. What the check reads during an episode stays
  unknown, as the spec says.
- A password fill that fails inside `toPass` until the test timeout: the helper's `catch` still runs,
  so a redacted new `Error` is what is printed. No password in the printed output or
  under `test-results/`.

## Checked

- **Coverage:** OK. Every story AC, C1 to C6 and every Spec-checklist item has its place.
- **Testability:** OK; F11 is an option.
- **Tests:** OK. Every stated case has a row that can observe it, or a stated reason for none; F12 is a
  note for PLANNING.
- **Context:** opened at the source for this version: NFR-004, ADR-021 (Decision and answers), D-07-11;
  the others at v1 and v2 of this review. The quotes are right; no gap.
- **Faithfulness:** OK. The pointer check presses nothing and runs only after a failure, so it hides
  none (C2). F8 is a choice, not a breach.
- **Boundaries:** OK. No route handler, `lib/api` or session code changes (C3); `signUp(page)` keeps its
  signature and its end on `/en/welcome`.
- **Security:** OK. The three leaks are closed and each has a check that fails on a leak; the click
  facts read no text or value. The real page was not run.
- **Contract:** OK. No call, field or code changed since v2.
- **Design (web), Ops:** not applicable.
- **Conventions:** none invented.
- **Size and quality:** OK. Still one helper and two spec files.
- **Risk:** `normal` is right (D-08-01 item 3).
