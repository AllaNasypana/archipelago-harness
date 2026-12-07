---
artifact_type: specification_review
story: US-03-05-web
layer: web
version: 3
status: APPROVED
updated_at: 2026-12-03T17:41:00Z
produced_by: spec-reviewer
inputs:
  - { path: docs/stories/epic-03/US-03-05-web/story.md, version: 2 }
  - { path: docs/stories/epic-03/US-03-05-web/context.md, version: 1 }
  - { path: docs/stories/epic-03/US-03-05-web/clarification.md, version: 1 }
  - { path: docs/stories/epic-03/US-03-05-web/spec.md, version: 3 }
  - { path: docs/stories/epic-03/US-03-04-api/spec.md, version: 1 }
verdict: PASS
---

## Verdict

PASS. v3 resolves F6 with per-instance labels, a focus lookup scoped to the instance and a two-instance test. The three remaining findings are non-blocking items for the plan.

## Previous findings (v2)

- **F6 resolved.**
  - Labels come from one `useId` per instance.
  - Focus uses an href-keyed module mark, as `features/i18n/utils/pending-locale-focus.ts` does. Both `handleSelect` and the pill `onNavigate` set it (`next/dist/docs/01-app/03-api-reference/02-components/link.md` → `onNavigate`).
  - The mark is taken by an effect keyed on the bar's own href, and the target is looked up by `data-filter` inside `rootRef`.
  - A hidden Activity bar runs no effects (`02-guides/preserving-ui-state.md` → Effect and media cleanup).
  - `restoreFocus` is dropped, because its `main h1` fallback is unscoped (`lib/utils/restore-focus.ts`).
  - O-1 adds the hidden-plus-visible `<Activity>` test. AC-1 now states the requirement.
- **F7 addressed.** The UI states → Loading row keeps the skeleton time short in the plan. If the skeleton still shows on every change, the review lists it under "For the human".

## Findings

| #   | Severity     | Area        | Spec location                                     | Finding                                                                                                                                                                                                                                                                | Fix                                                                                                                                                                                         |
| --- | ------------ | ----------- | ------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| F8  | non-blocking | Testability | AC-5 "no horizontal scroll at 320 px"; O-1, O-2   | No check covers the 320 px clause (NFR-006). jsdom tests cannot measure layout, and O-1 names only the focus manual row. The spec defers only the keyboard pass to US-03-13-ops, not the 320 px check.                                                                 | The plan adds a manual row to its AC → test matrix: `/goals` with filters at 320 px in the Filtered, All and both empty states, with evidence. This follows stage-contract → Manual checks. |
| F9  | non-blocking | Conventions | `use-goal-filters.ts` → `handleSelect`            | Pattern 04 says to update the URL with `router.push` "inside `startTransition`". The spec calls `router.push(href, { scroll: false })` bare. Pattern 06 and C1 cover gate lists, and the App Router already runs `push` as a transition, so behaviour does not change. | The plan either wraps the call in `startTransition` or gives the reason it does not, in one line.                                                                                           |
| F10 | non-blocking | Design      | `pending-goal-filter-focus.ts`; pill `onNavigate` | A pill click on the already-current href (or a navigation that never commits) leaves a mark, because no effect re-runs. A later Back / Forward reveal of a bar with that same href would then take the mark and focus the pill unasked. The effect is harmless.        | The plan sets no mark when the pill's href equals the bar's current href. The mark unit tests cover that case.                                                                              |

## Checked

- **Coverage: OK.**
  - Story AC-1–AC-5 are covered, along with C1–C7, A1, D-03-24 and every Spec-checklist item: schema, href builder, gate reads, states, badge, filter row, keys and the `PillLink` move.
- **Testability: F8.** Every other AC has unit or component tests in O-2, and every state row has its own case.
- **Context: OK.** These quotes were re-read and match their sources word for word:
  - BRD FR-017;
  - epic §3.1 (default and invalid values) and GOAL-AC-14–19;
  - design README → EPIC-03 List, Filters and Empty states;
  - `decisions.md` D-03-24.

  No binding rule beside them is missing. The README says Clear filters appears "when the URL has a filter parameter". C3 and story AC-4 refine that with the human's answer, so it is not a conflict.

- **Faithfulness: OK.**
  - Mapping URL `1`–`3` → `P1`–`P3` follows R4 and the dependency spec's Open points.
  - Parse-only follows C3 and epic §3.1 "implementation detail".
  - The unmatched `projectId` follows C4.
  - Refining D-03-23 into D-03-24 is stated under Out of scope.
- **Boundaries: OK.**
  - The list is a server gate with no BFF route and no TanStack Query (ADR-019).
  - Reads go through `lib/api` and are server only.
  - Nothing is imported from `projects` internals.
  - `PillLink` becomes the one home in `components/ui` (pattern 09).
  - Each component makes one hook call. Pure helpers live in `utils/` and the browser mark follows the i18n precedent (pattern 08).
  - `searchParams` is never awaited by the page (pattern 06).
- **Security: OK.**
  - No token reaches the client.
  - Only the user's own Project IDs are sent (C4).
  - Nothing is logged.
  - There is no mutation, so CSRF is not affected.
- **Contract: OK.**
  - Every parameter the spec sends exists in US-03-04-api AC-6 and the DTO table: `view`, `status`, `projectId`, `priority` as `P1`–`P3`, and `limit=1` (1–100).
  - The errors it handles exist too: `400`, and `401 session_invalid` / `session_expired`.
  - No shared vector set applies (ADR-004 is not triggered).
- **Design: OK.**
  - Every mockup state is mapped.
  - The Priority drift is resolved (R4).
  - Each new key has both `en` and `uk`. The reused keys exist: `goals.list.projectArchivedSuffix`, `goals.details.archived`, `goals.details.loadError`, `priorityOptions.P1–P3`.
  - The cited Next.js docs exist: `page.md`, `use-router.md`, `use-search-params.md`, `04-linking-and-navigating.md`, `link.md` and `preserving-ui-state.md`.
- **Conventions: F9.** No new project-wide convention is introduced.
- **Size and quality: OK.** This is still one story: one feature, no api change and no speculative layer.
- **Risk: OK.** Both the story and the spec say `normal`.
