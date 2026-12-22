---
artifact_type: specification_review
story: US-06-19-web
layer: web
version: 4
status: APPROVED
updated_at: 2026-12-16T14:20:50Z
produced_by: spec-reviewer
inputs:
  - { path: docs/stories/epic-06/US-06-19-web/story.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-19-web/context.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-19-web/clarification.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-19-web/spec.md, version: 4 }
  - { path: docs/stories/epic-06/US-06-18-api/spec.md, version: 1 }
verdict: PASS
---

# US-06-19-web — Specification review

## Verdict

PASS: v4 drops the remount claim, takes the focus mark on a key change as well as on a mount,
states the focus during a change, and keeps a tab click on Load error on the selected tab. HSA-R1
is now met. No blocking finding is left.

## Previous findings

| # | Status | Check |
| --- | --- | --- |
| F5 | resolved | The Change row now says it is the same page instance (`use-router.md` l.162 `bfcacheId`: "stays the same for … search-param- … only navigations", verified). Fallbacks during a change rest on §6 Transitions l.62–65 (a gate-read list changed by `Link`s shows its fallback). `useWeekFocus(kinds, key)` runs "on mount and each change". This follows the existing `usePageTitleFocus(href, key)` (`src/hooks/use-page-title-focus.ts`, "retakes the mark when the key changes"). The focus works whether the gate remounts behind its fallback or re-renders in place. The test now uses `rerender` and also has "a mount takes it". |
| F6 | resolved | AC-7 now says: during a change, the focus is on the control used while it is shown, else on the document. The AC-7 manual row records `document.activeElement` both during the change and after it. |
| F7 | resolved | `WeekTabs` takes the `tab` mark (key `tab`) on Loaded and on Load error. `WeekLoadError` takes only week marks. `takeWeekFocus(kinds)` keeps a mark of another kind, so a remounting `WeekControl` cannot consume `tab`. The tests cover "tab on Load error → selected tab" and "`WeekTabs` leaves a `next` mark". |
| F8 | resolved (non-blocking) | Recorded under Open points for the plan-form story. |
| F9 | resolved (non-blocking) | The Summary defines HSA-R<n> vs R<n>, and AC-7 cites HSA-R1. |
| F3, F4 | open, non-blocking | Unchanged; optional. |

## Findings

| # | Severity | Area | Spec location | Finding | Fix |
| --- | --- | --- | --- | --- | --- |
| F10 | non-blocking | Size and quality | Tests → `f/components/week-control/week-focus.spec.tsx` | This spec renders `WeekTabs`, `WeekLoadError` and `WeekControl` together. It sits in the `week-control` folder, though §8 says "tests sit next to the file they test", and `hooks/use-week-focus.ts` gets no spec of its own. It does not break the story. | Optional: name it after the hook (`f/hooks/use-week-focus.spec.tsx`), or keep it as is. The planner can choose. |

## Checked

- **Coverage:** story AC-1–AC-5, C1–C5, US-06-01-web C1–C6, the Spec checklist and HSA-R1–R4 plus F2 are all in the spec.
- **Testability:** every AC has a test row. Every Focus table row maps to a case in `week-focus.spec.tsx`. The real-browser parts (Back/Forward, focus during a change, 320 px) are deferred manual rows with steps, expected result and evidence. Each of those ACs also keeps automated cases.
- **Context:** context.md is unchanged at v1. Quotes re-checked:
  - NFR-005 Dialogs (BRD l.701): verbatim.
  - D-06-06 (decisions.md l.102): option (a), as quoted.
  - §6 Transitions l.62–65: supports the fallback-during-change claim.
  - No context gap.
- **Faithfulness:** the Focus table matches HSA-R1. The focus stays on the control used: arrow, range button, selected tab. It moves to the title when that control is absent or `aria-disabled`: a `null` neighbour, Next on the last plannable week, the current-week link on the current week, a week control replaced by Load error. Nothing is added beyond the story, the decisions or HSA. F10 is the only note.
- **Boundaries:** reads stay in `server-only` gates through `lib/api`, with no BFF route, no tokens on the client and only the `bff` schema. The §8 roles hold: the mark is in `utils/`, the effect in `hooks/`, components only render. OK.
- **Security:** no cookie, log or session change. `401 session_*` → `redirectIfSessionEnded` (ADR-010). OK.
- **Contract:** the planning-state fields, the `null` neighbours and `lastPlannableWeekEnd` match the US-06-18-api spec. `400 calendar_date`/`monday` → `getWeekOf`. No mirrored field. OK.
- **Design (web):** mockup panels and corrections are listed. Loading, Loaded and Load error are stated. Every key has `en` and `uk`, and the range icon position and hiding (HSA-R4) are stated. OK.
- **Conventions:** no new convention. `focusPageTitle`, `isModifiedClick`, `GuardedLink`, `useRetryLoad` and the `usePageTitleFocus` key pattern are reused. OK.
- **Size and quality:** still one page frame, the justified exception in the story. OK.
- **Risk:** `normal` in both the story and the spec. OK.
