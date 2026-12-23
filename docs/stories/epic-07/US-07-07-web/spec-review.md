---
artifact_type: specification_review
story: US-07-07-web
layer: web
version: 2
status: APPROVED
updated_at: 2026-12-23T20:54:07Z
produced_by: spec-reviewer
verdict: PASS
inputs:
  - { path: docs/stories/epic-07/US-07-07-web/story.md, version: 3 }
  - { path: docs/stories/epic-07/US-07-07-web/context.md, version: 1 }
  - { path: docs/stories/epic-07/US-07-07-web/clarification.md, version: 1 }
  - { path: docs/stories/epic-07/US-07-07-web/spec.md, version: 2 }
  - { path: docs/stories/epic-07/US-07-01-api/spec.md, version: 2 }
---

# US-07-07-web — Specification review

## Verdict

PASS — the three blocking findings of version 1 are resolved in spec v2, and the changes broke nothing
next to them.

## Findings

No open findings. Findings of version 1:

| # | Severity | Area | Spec location | Result |
| --- | --- | --- | --- | --- |
| F1 | blocking | Tests | Tests, badge row; Components, `past-week-badge-gate` | resolved: `not_finalized` and `finalized` are each checked with a plan and without one, with the same label; Components says that the gate does not look at `week.current` |
| F2 | blocking | Tests | Notes under the Tests table | resolved: Loading names `period-boundary/index.spec.tsx`, `dashboard-fallback/index.spec.tsx` and `dashboard/page.spec.tsx`; Page re-read names the re-read test of `e2e/dashboard.browser-spec.ts`, which sees new time after a re-read |
| F3 | blocking | Tests | Tests, row "banner and the version choice" | resolved: with two versions, the banner is checked again after Original Plan is chosen |

## Checked

- **Coverage:** OK. Story AC-1 to AC-4, C1 to C3 and every Spec-checklist item are in the spec.
- **Testability:** OK. The failed read and the finalization that does not fit have their own AC (AC-5).
- **Tests:** OK. Every stated case has a row or a named existing test that can observe it. The named tests
  that v2 adds were opened: they exist and assert what the notes say. The reachability claim
  holds: a new account can record time in the previous week (BR-014 waives the historical check for
  dates before the Goal's creation; D61).
- **Context:** OK. Compared with their sources: BR-020, BR-025, BR-028, BR-029, FR-034, FR-038, D69,
  D73, A2, AD-AC-08, 09, 24, 26, 31 to 34, 53, 54, the epic §5 rows of the Previous Week, D-07-02,
  D-07-06, D-07-07. The quotes agree. BR-020 also has D40 and D41 (planning range, order of Goals),
  which do not bind this story.
- **Faithfulness:** OK. The texts are those of C2; the rest matches the mockup. The mockup's Review Week
  is left out (D-07-02).
- **Boundaries:** OK. The web computes no week or status (ADR-014); `contributionListHref` is reached
  through the `index.ts` of `contributions`; the new files have one role each (pattern 08).
- **Security:** OK. No new endpoint, cookie, log line or browser request.
- **Contract:** OK. The three values and `null` of `finalization` are those of US-07-01-api and of the
  generated client. No mirrored form field.
- **Design (web):** OK. Banner and line under the pills and above the cards, badge in the title,
  `en` and `uk` for every key; the cited Next.js guides exist.
- **Ops:** not applicable.
- **Conventions:** OK. None invented.
- **Size and quality:** OK. One small gate and one small component; shared parts are reused.
- **Risk:** OK. `normal` fits a read-only web change.
- **For planning, no finding:** the claim that `dashboard/page.spec.tsx` breaks on a second
  `PeriodBoundary` is true.
