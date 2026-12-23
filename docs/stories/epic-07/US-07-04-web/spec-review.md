---
artifact_type: specification_review
story: US-07-04-web
layer: web
version: 2
status: APPROVED
updated_at: 2026-12-23T17:53:55Z
produced_by: spec-reviewer
verdict: PASS
inputs:
  - { path: docs/stories/epic-07/US-07-04-web/story.md, version: 2 }
  - { path: docs/stories/epic-07/US-07-04-web/context.md, version: 1 }
  - { path: docs/stories/epic-07/US-07-04-web/clarification.md, version: 1 }
  - { path: docs/stories/epic-07/US-07-04-web/spec.md, version: 2 }
  - { path: docs/stories/epic-07/US-07-03-web/spec.md, version: 3 }
---

# US-07-04-web — Specification review

## Verdict

PASS — the four blocking findings of version 1 are resolved, and the revision broke nothing next to
them. One environment note (N1) is for the stages that run the WebKit checks.

## Findings

| # | Severity | Area | Spec location | Finding | Fix |
| --- | --- | --- | --- | --- | --- |
| F1 | resolved (was blocking) | Tests | Tests, "by navigation", "by address", "AC-2: saved" | After the close and a page re-read, the rows leave the page and return: Back and Forward by navigation, Back by address and after a save. Each return asserts the URL and no dialog; the reload comes last, so it cannot hide a returned parameter. | — |
| F2 | resolved (was blocking) | Tests | Tests, Tab, Saving, Failed save, Session ended, focus rows | Every case named in version 1 has a row, new or existing. The existing tests are in the code and assert what the rows say. | — |
| F3 | resolved (was blocking) | Design | UI states "Session ended…", "No session cookie"; Out of scope | Both cases are stated as `redirectBySession` and `redirectIfSessionEnded` behave. The spec says that R8 does not hold without a cookie. | — |
| F4 | resolved (was blocking) | Coverage | AC-3 | It covers the link followed inside the application and the opened address, as story AC-3 and C1 do. | — |
| N1 | non-blocking | Tests | Tests, browser rows in WebKit | On this machine Playwright's WebKit refuses pointer clicks ("`<html>` intercepts pointer events"), seen on the register checkbox and on Add Contribution. In a WebKit run of the delivered `no-horizontal-scroll.browser-spec.ts`, the first six tests failed at 30 s; I stopped the run there and did not read their errors. The cause is not known. It is not a fault of this spec. | Check the delivered WebKit suite before TEST_FIRST, so that a red run there is not taken for the story's own red |

## Checked

- **Coverage:** OK. Story AC-1 to AC-4, C1 to C3, A1 and the Spec checklist.
- **Testability:** OK.
- **Tests:** OK. The rows for existing tests were compared with the test bodies: `add-contribution/index.spec.tsx`,
  `form-dialog/index.spec.tsx`, `redirect-by-session.spec.ts`, `redirect-if-session-ended.spec.ts`,
  `session/clear/route.int-spec.ts`, `session-recovery/index.spec.tsx`, `proxy.spec.ts`.
- **Tab row:** probed on the local app with the delivered dialog, opened by its button, 14 presses each
  way. Chromium and Firefox wrap. WebKit with Alt+Tab stays on the last or the first control and never
  leaves the dialog, as the open point says. In WebKit the clicks were dispatched events (N1).
- **Context:** OK. The packet did not change since version 1 of this review, which compared FR-022,
  FR-038, FR-050, NFR-005, D35, D57, D71, AD-AC-29, AD-AC-51, EPIC-04 §5, D-04-41 and ADR-021 with
  their sources. Not repeated. R8 is an inaccurate repository answer, not a quote; the spec corrects it.
- **Faithfulness:** OK. The new Out of scope row for Login states delivered behaviour.
- **Boundaries:** OK. File roles, the `index.ts` export, the Zod schema and the hook under the slot's
  `<Suspense>` follow §4, §6 and §8.
- **Departure from §13:** justified (version 1 read it in Next.js 16.4.5 `app-router.js`). The change
  of §13 is for the owner at acceptance.
- **Security:** OK. No new endpoint, cookie or log; the parameter only opens a form.
- **Contract:** OK. No api call added.
- **Design:** OK. Mockup and corrections, all UI states, no new strings.
- **Conventions, size, risk:** OK; `normal` fits.
- **Not checked:** the cleanup during hydration when the address is opened. The spec names it as open
  and its "by address" row proves it.
