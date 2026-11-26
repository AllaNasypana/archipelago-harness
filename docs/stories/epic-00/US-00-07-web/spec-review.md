---
artifact_type: specification_review
story: US-00-07-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-11-26T11:43:38Z
produced_by: spec-reviewer
inputs:
  - { path: docs/stories/epic-00/US-00-07-web/story.md, version: 2 }
  - { path: docs/stories/epic-00/US-00-07-web/context.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-07-web/clarification.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-07-web/spec.md, version: 1 }
verdict: PASS
---

# US-00-07-web — Spec review

## Verdict

PASS. Every story AC, every clarification decision (C1–C5, D-02-05) and every item on the Spec
checklist is in the spec, and each one can be tested. The two findings below do not block.

## Findings

| #  | Severity     | Area    | Spec location                       | Finding | Fix |
| -- | ------------ | ------- | ----------------------------------- | ------- | --- |
| F1 | non-blocking | Context | Open points; AC-1, AC-2, AC-6        | `context.md` v1 does not quote D-02-05 (`docs/stories/epic-02/decisions.md`), because the clarification recorded it after the packet was built. I opened the section. Its text matches clarification C1, C3 and Q6, and the spec meets it. D-02-05 forbids only `instant = false` on pages. The spec's broader "no `instant` export" rule comes from C2, so it is supported. | None needed for this story. Later EPIC-02 web stories should get D-02-05 quoted in their own packets. |
| F2 | non-blocking | Design / a11y | Components → `AccountEmailFallback`; AC-7 | The fallback has an sr-only `common.loading` text but no live region, so screen readers may never announce it. The repo precedent `VerifyEmailFallback` uses `role="status"`. | At PLANNING, choose one: add `role="status"` to the sr-only text, or drop the text and keep only `aria-busy`. Then test that choice. No new keys either way. |

## Source checks (opened by ID)

- D-01-37 (`docs/stories/epic-01/decisions.md`): the quote matches. The how was left to SPECIFICATION/PLANNING, and the spec decides it.
- D-01-25: the quote matches. The spec's redirect table and AC-2/AC-3 follow its last two sentences.
- FR-003 AC 1 (BRD L331): the quote matches. The next AC (return to the previous URL) is already met by `returnTo`, which is unchanged, so nothing else binds the story.
- SES-AC-08 and SES-04 (EPIC-01 L252, L89): the quotes match. SES-AC-07 and SES-AC-09 do not change.
- D-02-05: see F1.

## Checked

- Coverage: OK. Story AC-1 to AC-4 map to spec AC-1 to AC-4. C5 maps to AC-5 and AC-7, and C3 to AC-6. The checklist items covered are: the boundary and fallback for each page, both layout decisions with reasons, the redirects, data exposure, a11y, the pattern texts, the replaced assertions and the Navigation Inspector step.
- Testability: OK. Each AC has its own test row. The ended-session case (AC-2), the `null` case (AC-5) and the pending state (AC-7) each have a separate AC.
- Context: OK, plus F1. Every quote in Sources is either met or listed under Out of scope (NFR-001, SES-04, SES-AC-09, UI-03 are met unchanged). ADR-001 D3 is respected, with no Playwright.
- Faithfulness: OK. Keeping `instant = false` on the `(protected)` layout fits story AC-1 ("for the session") and D-02-05 (which covers pages only). The reason is cited from `instant.md` "Disabling static shell validation" and `instant-navigation.md` "Opting out", and I checked both in `node_modules/next/dist/docs`. Story AC-2 is worded per C1.
- Boundaries: OK. The gates are in `features/auth/components` and exported through `index.ts`, and pages only compose (§8). `requireAccount`, `proxy.ts` and `/api/session/clear` are unchanged, and no schema is touched.
- Security: OK. No account field renders for an ended session. `cache` is not `'use cache'`, so no private data reaches a shared cache. There are no new session effects or cookie changes, and the redirect still goes through `/api/session/clear`, which ends the session first (§2 Session Expired rule).
- Contract: OK. There is no new api call, the story has no dependency spec, and no field is mirrored.
- Design (web): OK. No mockup or correction covers these states (context → Mockups), and the app shell is unchanged. The UI-states table covers pending, account, `null` and ended for all three pages. No new keys: `common.loading` exists in `en` and `uk`. The one-off height follows §9. a11y: F2.
- Conventions: OK. No new project-wide convention. The pattern texts for §6 and §11 implement D-02-05.
- Size and quality: OK. The scope is 3 pages, 1 layout line, 3 small components, 2 pattern texts and tests. No speculative options.
- Risk: OK. `risk: high` in both the story and the spec.
