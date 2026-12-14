---
artifact_type: specification_review
story: US-05-17-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-14T20:02:45Z
produced_by: spec-reviewer
inputs:
  - { path: docs/stories/epic-05/US-05-17-web/story.md, version: 2 }
  - { path: docs/stories/epic-05/US-05-17-web/context.md, version: 2 }
  - { path: docs/stories/epic-05/US-05-17-web/clarification.md, version: 1 }
  - { path: docs/stories/epic-05/US-05-17-web/spec.md, version: 1 }
  - { path: docs/stories/epic-05/US-05-14-api/spec.md, version: 2 }
verdict: PASS
---

# US-05-17-web — Spec review

## Verdict

PASS. Every story AC, clarification decision (D-05-25, C1, C2) and Spec-checklist item is in the
spec. The ACs can be tested, the claims about the code hold, and no blocking finding remains.

## Findings

| #   | Severity     | Area          | Spec location                    | Finding                                                                                                                                                                                                                                                                                                                                                                         | Fix                                                                                                                                                            |
| --- | ------------ | ------------- | -------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| F1  | non-blocking | Boundaries    | Components → `goal-status-badge` | Moving `GoalStatusBadge` into `components/ui` is allowed by §8 (a second feature needs it, `useI18n` is allowed). The claim is verified: `features/goals/index.ts` exports `requireGoals`, which pulls in `server-only`. Downside: the primitive still reads `messages.goals.details.*` and its prop type comes from `Goal['status']` (`lib/api/get-goal`, a type-only import). | Optional, at PLANNING: type the prop as `'active' \| 'completed'` so the primitive does not depend on a server adapter's type. Otherwise keep it as specified. |
| F2  | non-blocking | Accessibility | AC-4 / Accessibility             | After Restore Goal on an archived Completed row, the re-read row has no button. Today's restore hook (`use-restore-contribution-state.ts`, `!element?.isConnected` → `focusPageTitle()`) already sends the focus to the page title, but the spec does not say so for this case.                                                                                                 | Optional: name the page-title focus in AC-4, or assert it in the `restore-contribution/index.spec.tsx` case being rewritten.                                   |
| F3  | non-blocking | Design        | Strings                          | The `uk` copy is proposed by the spec. Under A1 the owner confirms it at HUMAN_ACCEPTANCE. "Виконана" is reused through `goals.details.statusCompleted`.                                                                                                                                                                                                                        | Nothing to change now: owner review at the gate.                                                                                                               |

## Checked

- **Coverage:** OK. Story AC-1…4 map to spec AC-1…4. The spec adds AC-5 (the locked text after a re-read, which follows from C1 and R5) and AC-6 (the adapter/BFF contract, from the Spec checklist). The checklist items for the adapter, `expected`, `isEditableContribution`, `contributionRestriction`, the row, the outcome reason, the strings, Reopen, a11y and the waived mockups are all present.
- **Testability:** OK. Each AC names its text keys, focus target, banner count and button set. Every combination in the D-05-25 order is a unit case in `contribution-restriction.spec.ts`.
- **Context:** OK. Every Sources quote is either met by the spec or listed as Out of scope or met unchanged. I opened and compared to the packet: D-05-25 (`decisions.md` §D-05-25), BR-010 (BRD), CON-AC-18 / CON-AC-32 (EPIC-04), README → EPIC-04 → Restricted rows and → Badges, Goal statuses. All match their sources. The rule next to BR-010 (BR-011) is already enforced and adds nothing for this story.
- **Faithfulness:** OK. The ACs add nothing beyond D-05-16, D-05-25, D-05-26, D-05-27 and C1. Create and `GOAL_REFUSAL_CODES` are untouched (CON-AC-15).
- **Boundaries:** OK. Business rules stay in NestJS. The web derives the read-only display from `goal.completed` only. File roles match §8 (`lock-reason-of.ts` is a util, the reason is held in hooks, components only render). Errors are mapped by `code` (pattern 07). There is no new BFF route and no `bff` schema change. F1 is a choice, not a rule break.
- **Security:** OK. No change to the session, cookies or CSRF. The existing `withSameOrigin` routes pass through `{ code }` only, and the NestJS body never reaches the browser.
- **Contract:** OK. `409 goal_completed` on `PATCH`/`DELETE` and the required `ContributionGoalDto.completed` match US-05-14-api AC-1, AC-2, AC-5 and Design → Errors. No field is mirrored, so no vector set is needed (ADR-004).
- **Design (web):** OK. Mockup-first is waived (C2), and the spec names the model states and the superseded mockup parts. Every UI state has its text. Both `en` and `uk` are given for each new key, and the badge reuses existing keys. The app shell is unchanged.
- **Conventions:** OK. No new project-wide convention.
- **Size and quality:** OK. One feature plus one moved primitive, no speculative options. The open points leave only the shape of the lock reason to planning.
- **Risk:** OK. `normal` matches story.md.
- **Code claims verified:** `ContributionRowRestriction` covers finalized and archived kinds only. `isEditableContribution` and `contributionRestriction` ignore Completed. The `update-contribution.ts` / `delete-contribution.ts` `expected` lists lack `goal_completed`. The Edit locked Banner is in `contribution-form-view/index.tsx:243` and the Delete one in `delete-contribution-dialog.tsx:63`. The three tests under "Tests made wrong" exist under those names. No other contributions spec assumes that a Completed row is editable.
