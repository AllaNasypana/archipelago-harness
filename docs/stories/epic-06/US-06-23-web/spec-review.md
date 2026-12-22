---
artifact_type: specification_review
story: US-06-23-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-20T14:31:04Z
produced_by: spec-reviewer
inputs:
  - { path: docs/stories/epic-06/US-06-23-web/story.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-23-web/context.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-23-web/clarification.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-23-web/spec.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-23-api/spec.md, version: 2 }
verdict: PASS
---

# US-06-23-web — Specification review

## Verdict

PASS — every story AC and C1–C3 is specified and testable, the field and types exist in the
dependency contract and the generated client, and the claims about the code hold; two
non-blocking notes for PLANNING.

## Findings

| # | Severity | Area | Spec location | Finding | Fix |
| --- | --- | --- | --- | --- | --- |
| F1 | non-blocking | Tests | Components → `use-goal-state.ts`; Tests "UI state: Restore gone" | `hasRestore` becomes a required hook arg, but `hooks/use-goal-state.spec.tsx` (`Props` = `archived`, `canComplete`, `canReopen`) drives its Restore focus cases (lines 393–430, e.g. "focuses the title after a failure when the re-read shows the Goal not archived") through `archived`. Those cases now need `hasRestore` toggled with it, and the new branch (`unexpected`, `archived` still true, `hasRestore` false → title focused) is only observed at component level. | PLANNING lists the hook spec among the broken fixtures and may add a hook-level row for the new branch; the component row already proves the AC. |
| F2 | non-blocking | Design | UI states, row "A call's re-read lands on AC-1's state" | The Restore → AC-1 race needs the Goal restored and its Project archived elsewhere between render and the re-read; the spec says so (Open points). Testing it is a judgement: it pins the focus target of a rare path. | Keep, or drop the row and the `hasRestore` arg if the owner prefers the smaller diff (the focus would then stay on a removed button only in that race). |

## Checked

- Coverage: OK — story AC-1…AC-3 → spec AC-1…AC-3; C1 (Strings, Banner), C2 (AC-4, Out of scope), C3 (Out of scope, `bannerKind` table); every Spec-checklist item present.
- Testability: OK — each AC observable alone; malformed body has its own AC-4; the re-read edge cases are UI-state rows.
- Tests: OK — every AC, readings-table row, UI state and the strings parity have a row at a level that observes them; existing tests named exist and assert what is said (`goal-banner.spec.tsx` line 118, `goal-details.spec.tsx` line 458, `banner/index.spec.tsx` line 90, `messages.spec.ts` "message files", `goal-table/index.spec.tsx` archived-Project and no-Edit cases). F1.
- Context: OK — verified at source: BR-011, D43 (BRD), GOAL-AC-34/35 and §2.3 item 10 (EPIC-03), README EPIC-03 → Archived parent / A Goal of an archived Project; quotes match, nothing adjacent binds the story. Every Sources quote is met or Out of scope (NFR-007, EPIC-04 Restricted rows, D-06-28, D-06-29's other parts).
- Faithfulness: OK — nothing beyond the ACs, C1–C3 and the quoted rules; the kind comes only from the api field (R3).
- Boundaries: OK — server read through `lib/api/get-goal.ts` (`server-only`), no BFF route, no error mapping, no business rule in the web; file roles per §8 (util, type, component, hook, messages); no Zod mirror needed.
- Security: OK — no new call, cookie or session effect; no logging.
- Contract: OK — `archivedWithProject` is a required boolean of `GoalReadResponseDto` in US-06-23-api AC-1…AC-4 and in `packages/api-client/src/generated/types.gen.ts`; no vector set (no validation rule).
- Design (web): OK — mockup 09 states 16 with README precedence; `Banner tone="warning"` + existing `GuardedLink`; all states listed; `en` + `uk` for the new key, reused keys exist in both files (`projectArchivedTitle`, `goToProject`).
- Conventions: OK — no new convention; focus after a removed trigger follows §9a (`focusPageTitle`).
- Size and quality: OK — one small read field, one banner kind, one hook arg; no copied rule text.
- Risk: OK — `normal`, as the story.
