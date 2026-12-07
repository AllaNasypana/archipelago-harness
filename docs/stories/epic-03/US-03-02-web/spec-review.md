---
artifact_type: specification_review
story: US-03-02-web
layer: web
version: 2
status: APPROVED
updated_at: 2026-12-03T12:06:11Z
produced_by: spec-reviewer
inputs:
  - { path: docs/stories/epic-03/US-03-02-web/story.md, version: 2 }
  - { path: docs/stories/epic-03/US-03-02-web/context.md, version: 1 }
  - { path: docs/stories/epic-03/US-03-02-web/clarification.md, version: 1 }
  - { path: docs/stories/epic-03/US-03-02-web/spec.md, version: 2 }
  - { path: docs/stories/epic-03/US-03-02-api/spec.md, version: 1 }
verdict: PASS
---

## Verdict

PASS. Spec v2 resolves both blocking findings of v1 (F1, F2) and the three non-blocking ones. The two new findings are small and the plan can settle them.

## Previous findings

| #   | Status   | How v2 answers it                                                                                                                                                                                                                                                                                   |
| --- | -------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| F1  | resolved | AC-7 now states the id change `project-title` → `page-title`. Shared homes lists the spec edits it allows. I checked the list with grep: it names every use of `'project-title'` and `PROJECT_TITLE_ID` in `src` (3 literals, 2 spec imports, `focus-project-title.ts`, `project-table-frame.tsx`). |
| F2  | resolved | `Banner` title and description get `wrap-anywhere`, which pattern 09 allows. The Accessibility bullet no longer says `break-words`. The manual 320 px check covers both parent-archived banners with 120-character names, and `banner.spec` asserts the class.                                      |
| F3  | resolved | AC-3 names both Archived badges in the both-archived state.                                                                                                                                                                                                                                         |
| F4  | resolved | The spec names the overlap with `usePageRetry` and leaves the choice to the plan.                                                                                                                                                                                                                   |
| F5  | resolved | `Priority` moves to `src/types/priority.ts`, and `PRIORITIES` stays in `projects/constants.ts` with `satisfies`. `src/types` imports no feature (see F7).                                                                                                                                           |

## Findings

| #   | Severity     | Area        | Spec location                                              | Finding                                                                                                                                                                                                                                                                                                                                                                                           | Fix                                                                                                                                                                                              |
| --- | ------------ | ----------- | ---------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| F6  | non-blocking | Testability | Shared homes, "Allowed Projects spec edits … nothing else" | `project-load-error.spec.tsx` and `project-list-error.spec.tsx` call `vi.mock('../hooks/use-retry-project-load')` and import `useRetryProjectLoad`. Moving the hook to `src/hooks/use-retry-load.ts` as `useRetryLoad` means both mock paths and both import names must change. The "nothing else" list does not include these edits. They are setup, not assertions, so AC-7 itself still holds. | The plan adds these two specs (mock path and hook name) to the allowed edits. If `useRetryLoad` is built on `usePageRetry` and its API changes, the plan also lists the `mockReturnValue` shape. |
| F7  | non-blocking | Boundaries  | Shared homes, `src/types/priority.ts`                      | A hand-written `'P1' \| 'P2' \| 'P3'` duplicates the generated client's `priority` field. apps/web/AGENTS.md asks for types from the generated client instead of hand-written duplicates, and for `types/` to hold no duplicates of API DTOs. This is not a regression: today the type is derived from the hand-written `PRIORITIES` tuple.                                                       | The plan may derive `Priority` from a generated DTO's `priority` with a type-only import. Otherwise keep the union and add one line saying why.                                                  |

## Checked

- Coverage: story AC-1…5, C1–C5, D-03-18 and every Spec-checklist item are covered. AC-6 (scan, C1) and AC-7 (moves, C2) come from the clarification.
- Testability: each AC has its own test rows. AC-4 maps every error code, and AC-2 and AC-3 come from pure `progressHint` / `bannerKind` with a test matrix. The manual 320 px and `<progress>` check lists its steps and is backed by automated tests (contract, Manual checks). F6.
- Context: I opened BR-010 and BR-011 (BRD l.198–204), the ADR-020 Decision (One place, Locale tags, Calendar dates, Named styles, Numbers), design README EPIC-03 "Details" and "Archived parent" (l.348–362) and D-03-18. Each quote matches its source. Nothing next to them binds the story beyond what the packet holds (Instants and Plurals are not used here). No `context_gap`.
- Faithfulness: C4 matches BR-010 (Complete only when Active and not archived) and BR-011. The strings match C3 and mockup 09. The scan narrows ADR-020 "Intl.\*" to formatting calls, as C1 approved. Nothing is invented.
- Boundaries: the gate is inside `<Suspense>` with unawaited `params` (pattern 06). `lib/api` does a shape check and returns only the UI fields (pattern 07). No BFF route or Query (ADR-019, epic §7). File roles follow pattern 08, and `components/ui` and `src/hooks` import no feature. Nothing is computed (AGENTS.md §3.2). F7.
- Security: the read is server-only, and the browser gets no token or NestJS body. `403` → `forbidden()`, `session_*` → redirect. The page has no mutation, so no CSRF concern.
- Contract: `getGoal`, `GetGoalData`, `GoalDetailsResponseDto` and `GoalProjectDto` are in the dependency spec. All codes (400 `validation_failed`, 401 `session_*`, 403 `forbidden`, 404 `goal_not_found`) are in its Errors table. No form, so no vectors.
- Design (web): every story state of mockup 09 is covered, plus corrections §6.1 1 and 6–9, the shell on 403/404 (D-02-18), badges per README, and `<progress>` without inline style. Every new key has `en` and `uk`.
- Ops: not applicable. Conventions: none invented (ADR-020, C1, D-03-18).
- Size and quality: the story is large because of the C2 moves the human approved. No speculative layers and no copied rule text.
- Risk: `normal`, which matches the story and ADR-020 Consequences.
