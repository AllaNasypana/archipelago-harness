---
artifact_type: specification_review
story: US-00-09-web
layer: web
version: 4
status: APPROVED
updated_at: 2026-11-27T16:17:53Z
produced_by: spec-reviewer
inputs:
  - { path: docs/stories/epic-00/US-00-09-web/story.md, version: 3 }
  - { path: docs/stories/epic-00/US-00-09-web/context.md, version: 2 }
  - { path: docs/stories/epic-00/US-00-09-web/clarification.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-09-web/spec.md, version: 4 }
verdict: PASS
---

# US-00-09-web — Spec review

## Previous findings (v3)

v3 had no blocking findings.

| #   | Status                    | Note                                                                                                                           |
| --- | ------------------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| F5  | still open (non-blocking) | Open point on the in-shell document title kept; PLANNING / IMPLEMENTATION verifies it.                                         |
| F6  | still open (non-blocking) | PLANNING chooses the testable shape of `global-not-found.spec.tsx`.                                                            |
| F8  | still open (non-blocking) | `.state-block` row still says it holds `px-6` and "no padding"; the plan must state where `px-6` lives (after `.card` or JSX). |
| F9  | still open (non-blocking) | Manual check (1) still has no look at a Projects state block for AC-6.                                                         |

## Verdict

PASS — v4 answers the HUMAN_SPEC_APPROVAL comment exactly (`instant = false` on `[...rest]/page.tsx`, the `session-gating.spec.ts` allow-list, the pattern 06 promotion, manual check 4) and drops no AC, decision or checklist item.

## Findings

| #   | Severity     | Area        | Spec location         | Finding                                                                                                                                                                                                                                                                                                          | Fix                                                                                                                          |
| --- | ------------ | ----------- | --------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| F10 | non-blocking | Testability | Manual checks (4)     | The no-dev-overlay check is tied to no AC, and no AC states the outcome (`/en/unknown-page` in `next dev` shows no instant-validation error). The rationale ("cannot validate one that always throws") is the human's observation, not a `instant.md` statement; the doc only says `false` opts the segment out. | Plan maps check (4) to AC-1 in its AC → test matrix; the `session-gating.spec.ts` allow-list test stays the automated proof. |
| F11 | non-blocking | Rules       | Open points → Promote | Pattern 06 also says the `(protected)/layout.tsx` `false` already switches off the static-shell check for all of `(protected)`; the page-level `false` only matters for dev validation (`instant.md` "Configuring validation defaults"). The promotion text should say so, so later pages do not copy it.        | At HUMAN_ACCEPTANCE, word the pattern 06 bullet as: only a page that always calls `notFound()` exports `instant = false`.    |

## Checked

- **Coverage:** OK. Story AC-1..AC-5, clarification Q1–Q5, C1 and every Spec-checklist item are in the spec; AC-6 comes from story Notes; the human comment is fully addressed.
- **Testability:** OK; see F5, F6, F9, F10.
- **Context:** OK. Opened and matched: design README "One block, two frames" and "Shell or not" (neighbouring "Actions" bullet already quoted); BRD NFR-006 and D9; D-02-19 in `docs/stories/epic-02/decisions.md` (matches Q1, Q2, Q4, Q5). Pattern 06 "Signed-in pages" read in full: the v4 change contradicts its "only file that exports `instant`" line, and the spec lists the update under Promote. No `context_gap`.
- **Faithfulness:** OK. Strings per C1; block, frames, focus and sidebar per D-02-19; `instant = false` per the human comment and `instant.md` ("Disabling instant", "Configuring validation defaults").
- **Boundaries:** OK. No business rule, BFF call or token; `page.tsx` reads no session (`requireAccount` absent, as `session-gating.spec.ts` checks); shared column in the segment layout (pattern 06); `global-not-found` has no hook or provider.
- **Security:** OK. No session read, no logging, no cookie or CSRF effect; signed-out handling stays with the proxy and `requireAccount` (R1).
- **Contract:** OK. No api call, no mirrored field.
- **Design (web):** OK; F8 for the padding detail. Unknown page and No locale as drawn, Resource unchanged, D17 shell untouched, one primary action, `en` + `uk` for the three new keys.
- **Conventions:** OK. No new project-wide convention; Next.js docs cited (`not-found.md`, `dynamic-routes.md`, `generate-metadata.md`, `instant.md`).
- **Size and quality:** OK. Still a small story; the v4 addition is one export, one test change and one manual check.
- **Risk:** OK. `normal` in story and spec.
