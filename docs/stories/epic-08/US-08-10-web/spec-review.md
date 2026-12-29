---
artifact_type: specification_review
story: US-08-10-web
layer: web
version: 2
status: APPROVED
updated_at: 2026-12-28T09:31:59Z
produced_by: spec-reviewer
inputs:
  - { path: docs/stories/epic-08/US-08-10-web/story.md, version: 2 }
  - { path: docs/stories/epic-08/US-08-10-web/context.md, version: 2 }
  - { path: docs/stories/epic-08/US-08-10-web/clarification.md, version: 1 }
  - { path: docs/stories/epic-08/US-08-10-web/spec.md, version: 2 }
  - { path: docs/stories/epic-08/US-08-09-web/spec.md, version: 2 }
verdict: PASS
---

# US-08-10-web — Specification review

## Verdict

PASS — both blocking findings of version 1 are resolved in `spec.md` v2 and the changes contradict nothing next to
them; three non-blocking findings are left, F3 and F6 for the human.

## Earlier findings

| # | Was | Now | Where |
| --- | --- | --- | --- |
| F1 | blocking | resolved | A waiting attempt that meets a finalized review shows nothing of the answers held: skeletons, then the read answers, or "not read" (AC-4; Your Reflection, last two rows). The Tests row "a waiting attempt meets a finalized week" stores other answers and fails if the held ones appear; "AC-7: failed" asserts that none of the text held is shown |
| F2 | blocking | resolved | "Offline" ends once the load error has been shown, so after Try again there is only the disabled button with its line until the judgement; a reconnect whose read succeeds keeps the banner. Tests row "offline, then the review not read", failed and refused |
| F3 | non-blocking | disclosed, for the human | First open point; see below |
| F4 | non-blocking | resolved | The inputs of `utils/finalize-outcome.ts` are named |
| F5 | non-blocking | not taken | Left to PLANNING; no objection |

## Findings

| # | Severity | Area | Spec location | Finding | Fix |
| --- | --- | --- | --- | --- | --- |
| F3 | non-blocking | Design | Open points, first item | An answer edited while "could not check" is shown, whose save failed offline, holds the page re-read. After the reconnect the banner still says "You are offline. The week is checked again when the connection returns." until Retry of the save is pressed. The code bears this out (`useRereadHold` in `use-answers-autosave.ts`; nothing re-sends a failed save on `online`). | For the human: (a) accept it, since the row says "Retry the save to finalize the week"; or (b) ask for another text once the browser is online. |
| F6 | non-blocking | Design | Your Reflection, intro and "judged without its answers"; Tests "AC-7: unsaved text" | On unchanged text, not raised in version 1. After a refusal with the review not read, text typed under the load error stays only while it is unsaved. By the rule ("`untouched` or `saved`", "until a read succeeds") the fields are replaced by the load error as soon as that text is saved, possibly while the user is still typing. Nothing is lost: the text is stored, and Try again brings it back. But a stored save also proves that the answers held are the latest, so hiding them has no reason. | For the human: (a) accept this rare case; or (b) let a stored save end "not read" like a successful read. |
| F7 | non-blocking | Tests | Tests "AC-3: ends" | On unchanged text, missed in version 1; the behaviour is stated (Focus: a retry ended with any outcome; the delivered *finalized* rows), so it does not make the story fail. A Retry answered `204` while offline, or whose review is then not read, follows the delivered *finalized* rows of `US-08-09-web`, whose tests go through the dialog only. No row covers it from Retry. | PLANNING may add both to "AC-3: ends": no banner, no row, focus on the title. |

## Checked

- **Coverage:** OK. Story AC-1…AC-5, C1–C4, C6, D-08-20 and every Spec-checklist item are present.
- **Testability:** OK. The Outcome, row and Your Reflection tables agree for each way to a deferred judgement.
- **Tests:** F7. All other ACs, outcomes, row states and precedences have a row at a level that can observe them.
- **Context:** OK. Opened again at the source: FR-043, BR-029, BR-031, EPIC-08 §7.2, §7.3, §10.1, D-08-05, D-08-14,
  D-08-17, D-08-20, D-05-19, D-05-22. The quotes match, and no binding rule is missing.
- **Faithfulness:** OK. The order "re-read, then the dialog closes" (R4) and the end of a retry by an edit while
  unchecked are disclosed under Open points.
- **Boundaries:** OK. No new route or api call; the outcome is a pure function, effects stay in the hook; the failure
  is mapped by `code` (pattern 07); the re-read uses `useRefreshTransition` (pattern 13). Checked in the code: Try again
  (`useRetryLoad`) is not held, and the answers read on `online` can end before the review does.
- **Security:** OK. The delivered `withSameOrigin` route is unchanged; nothing is logged or put in a URL.
- **Contract:** OK. `409 week_review_changed` is passed on by the delivered BFF route. No form, so no vector set.
- **Design (web):** F3, F6. Texts of C1 and C6 match, `en` and `uk`; mockup states 13 and 14 and the README exception
  are followed.
- **Ops:** not applicable.
- **Conventions:** OK. None invented.
- **Size and quality:** OK. Still one small story; the portal has a stated reason.
- **Risk:** OK. `normal`, as in the story.
