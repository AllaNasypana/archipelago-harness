---
artifact_type: specification_review
story: US-05-18-web
layer: web
version: 2
status: APPROVED
updated_at: 2026-12-14T21:01:18Z
produced_by: spec-reviewer
inputs:
  - { path: docs/stories/epic-05/US-05-18-web/story.md, version: 2 }
  - { path: docs/stories/epic-05/US-05-18-web/context.md, version: 1 }
  - { path: docs/stories/epic-05/US-05-18-web/clarification.md, version: 1 }
  - { path: docs/stories/epic-05/US-05-18-web/spec.md, version: 4 }
  - { path: docs/stories/epic-05/US-05-14-api/spec.md, version: 2 }
verdict: PASS
---

# US-05-18-web — Spec review

## Verdict

PASS. Spec v4 fixes both blocking findings of v1. No new blocking issue: the code bears out
every claim checked below. F3 still needs the owner's word at HUMAN_SPEC_APPROVAL.

## Previous findings

| #   | Was          | Now                                                                                                                                                                                                                             |
| --- | ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| F1  | blocking     | resolved. `.data-table-figures` (`text-xs text-muted-foreground tabular-nums`; `.numeric` is only `tabular-nums`, so the list's output is unchanged) is the one home for both tables. The list spec's class assertion is listed |
| F2  | blocking     | resolved. The gate spec mocks `../delete-contribution`, the gate's import path. Two named tests cover `latest` `{ goalId, to: today }` and `to: ''`, and check that the owner wraps the view and not the Add dialog             |
| F3  | non-blocking | still open. The owner must confirm the C1 amendment (Duration hidden below `sm`) at HUMAN_SPEC_APPROVAL                                                                                                                         |
| F4  | non-blocking | resolved. The module-map line is a Promote item                                                                                                                                                                                 |
| F5  | non-blocking | resolved                                                                                                                                                                                                                        |
| F6  | non-blocking | unchanged. Judgement call, acceptable as written                                                                                                                                                                                |

## Findings

| #   | Severity     | Area             | Spec location                                                                                          | Finding                                                                                                                                                                                                                                                                                                                                   | Fix                                                        |
| --- | ------------ | ---------------- | ------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------- |
| F3  | non-blocking | Coverage         | Open points → C1; AC-1                                                                                 | AC-1 departs from the approved C1. Below `sm`, Duration is a line under the Date and not a column. The only record of the human's decision is the re-entry comment `'i'`.                                                                                                                                                                 | Owner confirms at HUMAN_SPEC_APPROVAL (REVIEW carries it). |
| F7  | non-blocking | Size and quality | Components → `contribution-delete-action/index.tsx` (moved); Tests made wrong → "Stay green unchanged" | `src/test/delete-contribution-harness.tsx:5` also imports `ContributionDeleteAction` from `contribution-list/contribution-delete-action`. The move breaks that import, and both `delete-contribution/*.spec.tsx` files use the harness. This is a technical import fix, and the spec's claim that those specs stay unchanged still holds. | PLANNING lists the harness import under Changes.           |

## Checked

- Coverage: all of these are in the spec: story AC-1…AC-4, C1 (as amended, F3), C2 (`toReloadedLatestRow`: a missing row is `unchanged`), C3 (AC-5), D-05-29, every Spec-checklist item and both Promote lines.
- Testability: OK. Each refusal and stale outcome in AC-4 has its own line, and each maps to existing `toDeleteContributionOutcome` / `handleStale` behaviour. AC-3's "busy until re-read" holds: `onSettled` returns the invalidation promise, and `mutateAsync` waits for it.
- Context: OK. I checked these quotes against their sources: D-05-17, D-05-22, D-05-25, D-05-29 (`decisions.md`:470; created at CLARIFICATION, so the clarification carries it and the packet does not), README → EPIC-04 → From Goal Details / Delete, and EPIC-04 CON-AC-25…33. The quotes match. Nothing next to them binds the story, and CON-AC-33 binds only the list.
- Faithfulness: OK. Restore is out of scope per D-05-29, and EPIC-05 §3.1 is kept. Nothing was added beyond the ACs and the decisions.
- Boundaries: OK. These match the code: the key `{ goalId, to: today ?? '' }` in `useGoalContributions` and the gate; the components that two folders import get their own folders (pattern 08, guarded root `features/contributions/components`); `.data-table-figures` (pattern 9); `LockBadge canWrap` as a prop. There is no new route, and the rules stay in NestJS.
- Security: OK. The existing `withSameOrigin` DELETE is used, no token reaches the client, and nothing new is logged.
- Contract: OK. The DELETE codes and `goal.completed` are in US-05-14-api → Errors / AC-5, and `ContributionRow` already parses all eight fields. There are no shared vectors.
- Design: OK. Mockup 13 is reused under the C1 waiver. The Actions cell mirrors the list, and all states are listed. Every key is present in `en` and `uk` (verified in the message files). The cited Next.js docs exist.
- Conventions: OK. No new convention.
- Size and quality: still one small web story. See F7.
- Risk: `normal` matches the story.
