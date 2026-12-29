---
artifact_type: specification_review
story: US-08-02-web
layer: web
version: 2
status: APPROVED
updated_at: 2026-12-27T08:50:12Z
produced_by: spec-reviewer
inputs:
  - { path: docs/stories/epic-08/US-08-02-web/story.md, version: 2 }
  - { path: docs/stories/epic-08/US-08-02-web/context.md, version: 1 }
  - { path: docs/stories/epic-08/US-08-02-web/clarification.md, version: 1 }
  - { path: docs/stories/epic-08/US-08-02-web/spec.md, version: 2 }
  - { path: docs/stories/epic-08/US-08-02-api/spec.md, version: 2 }
verdict: PASS
---

# US-08-02-web — Specification review

## Verdict

PASS — the three blocking findings of version 1 are fixed and the changes broke nothing next to them;
one non-blocking point (F4) is for the human.

## Findings

| # | Severity | Area | Spec location | Finding | Fix |
| --- | --- | --- | --- | --- | --- |
| F4 | non-blocking | Design | UI states → Re-read; Open points | When a background re-read fails while the focus is on a pill or a Goal link, the error block removes that control and the focus falls to the document. C2 decided the block, not the focus. The rule of §9a covers only Try again | For the human: (a) accept it, as on the other server-read pages; (b) settle it in US-08-06-web, which asks C2 again and has typed answers to lose. Recommended: (b) |

## Blocking findings of version 1

| # | State | Evidence in spec version 2 |
| --- | --- | --- |
| F1 | resolved | AC-7 moves the focus only when it is still on Try again as the week comes, as Accessibility says. "AC-6: Try again" observes the busy, focused button while pending and the focus after a second failed output. This matches `useRetryButton`, which moves the focus only when the block goes |
| F2 | resolved | AC-4, UI states → No actual data and the row "AC-4: no actual data" keep "Not compared" for the Δ of the Unplanned row, and give the Δ of the Goals and the Total "No actual data". `comparison-table.tsx` and its spec do the same |
| F3 | resolved | The 320 px row has a page with Needs Review and the badge of an archived Project. The text under the table gives a reason for each state left out. `planGoalState` shows one badge per row, so Completed and Archived do take the place of the checked one; US-08-01-ops AC-2 does cover a finalized week at 320 px |

## Checked

| Area | Result |
| --- | --- |
| Coverage | OK: story AC-1 to AC-5, C1 to C5 and every item of the Spec checklist are in the spec |
| Testability | OK: AC-7 names the condition of the focus; AC-4 agrees with AC-2 and the shared table |
| Tests | OK: every stated case has a row that can observe it. The existing tests cited by name exist and assert what their rows say. No browser check for Finalized and Load error: accepted, the clarification's checklist and the packet's gap row say so |
| Context | OK, no gap. The packet has not changed since version 1. This time every BRD and epic quote was matched to its source text, and ADR-021 Decision 2 was read again. Compared in version 1: BR-018, BR-024 to BR-028, FR-040, FR-041, D60, D61; epic §4, §5.1, §10.1, WR-AC-47, 48, 51; D-08-02, D-08-04, D-08-10 to D-08-12, D-05-22; README → EPIC-08; ADR-021 Decision 2. D76 (Weekly Attention) is Out of scope, named |
| Faithfulness | OK. No plan and no time shows "No confirmed plan" with "0 min": as the mockup state `no-plan-no-data` draws it |
| Boundaries | OK: no feature imports `analytics`; `components/ui` imports only `i18n`; the web computes no week and no share; folders per §8 |
| Security | OK: read only, bearer on the server, `no-store`, ended sessions by `redirectIfSessionEnded`; no cookie change, no log |
| Contract | OK: path, fields, nullability, `400` on `week` and `401` match the dependency spec and `packages/api-client`; no form, so no vectors |
| Design (web) | OK; F4 is for the human: states, `en` and `uk` texts equal to the mockup and to C4, reused keys exist. The planned Goals give one tab stop each, so the Tab order holds |
| Next.js | OK: `redirect.md` (`type` has no effect in Server Components) and `instant-navigation.md` (a fallback that reads the URL needs a `<Suspense>` above) say what the spec says. The check of a production build stays with PLANNING |
| Conventions | OK: none invented |
| Size and quality | OK: one page and one move of shared parts; no speculative option |
| Risk | OK: `normal` (D-08-01 item 3) |
