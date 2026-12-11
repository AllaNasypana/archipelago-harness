---
artifact_type: specification_review
story: US-04-14-web
layer: web
version: 3
status: APPROVED
updated_at: 2026-12-11T08:10:53Z
produced_by: spec-reviewer
inputs:
  - { path: docs/stories/epic-04/US-04-14-web/story.md, version: 2 }
  - { path: docs/stories/epic-04/US-04-14-web/context.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-14-web/clarification.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-14-web/spec.md, version: 3 }
  - { path: docs/stories/epic-04/US-04-05-api/spec.md, version: 1 }
verdict: PASS
---

# US-04-14-web — Specification review

## Verdict

PASS — spec v3 fixes the missing Project id (F3). It covers every story AC and every decision C1–C3, and it can be built and tested as written.

## Previous findings (v2)

- F3 (blocking, Contract): **resolved**. BFF and data → Row data adds `project.id` to `ContributionRow`, to `toRow` and to the browser guard `isContributionListItem`. Tests add the parser and guard cases. Out of scope now rules out only new routes and api changes. I checked the repo: `ContributionRow` is produced only by `lib/api/list-contributions.ts`. Its only consumers are `/api/contributions` and `/api/contributions/latest`. The latest route's fixture already sends `project.id: 'p-1'`, and `LatestContribution` picks no Project field, so nothing else breaks.
- F4 (non-blocking): **resolved**. Behavior step 4 now says that a stale visit drops only the refresh, the toast and the focus.

## Findings

| #   | Severity     | Area    | Spec location | Finding                                                                                                                                                                                                 | Fix                                                                                                                                    |
| --- | ------------ | ------- | ------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| F5  | non-blocking | Quality | Route         | The doc comment of `(list)/layout.tsx` lists the owners: Add, then Edit, then Delete as "the third owner". Adding `RestoreContribution` makes that comment stale (AGENTS.md §5: keep comments aligned). | Optional: the Route item can say the comment names `RestoreContribution` as the fourth owner. Otherwise IMPLEMENTATION does it anyway. |

## Checked

- **Coverage:** OK. Story AC-1 maps to spec AC-1, story AC-2 to spec AC-2, story AC-3 to spec AC-3/4/5, and story AC-4 to spec AC-6. C1 (re-read and pending edge), C2 (warning toast key) and C3 (accessible names) are in the spec, and so is every Spec-checklist item. The module map change is under Open points.
- **Testability:** OK. Each of these cases has its own AC and its own test row: success, an already-restored `200`, `409 project_archived`, other failures, the three session codes, a non-session `401`, finalized + archived, and the pending marker matched by `rowId` + `target`.
- **Context:** OK. I checked these quotes against their sources:
  - BRD FR-049 (l.641–646) and FR-015 (l.450)
  - D-02-22 (epic-02 decisions l.311–319; the packet quotes the success sentence, and the rest is about toast lifetime, which the existing toast already meets)
  - ADR-016 §6 (l.87–93)
  - EPIC-04 §3 Restoring archived entities (l.71–75) and CON-AC-26/27/28 (l.237–239)

  Every quote matches, and no binding rule next to them is missing from the packet. CON-AC-32 is about Edit/Delete dialogs and does not apply here.

- **Faithfulness:** OK. Nothing in the spec is invented. Project-first comes from §3, BR-011 and CON-AC-27. Finalized wins per CON-AC-28 and BR-015. Edit comes back for a Completed Goal per BR-014 D24. Disabling the other Restore buttons while one runs follows from the C1 lock.
- **Boundaries:** OK.
  - No business rule moves to the web. The restriction util only reads the api flags.
  - Nothing is imported from `features/goals` or `features/projects` (R10).
  - The owner Context is justified because the row unmounts before the refresh (pattern 05; precedent `DeleteContribution`).
  - File roles follow pattern 08, and the hooks read the context with `use()`.
  - `router.refresh()` in a transition follows pattern 13. The cited `use-router.md` exists.
  - Toasts use `showErrorToast` directly (pattern 07). Focus goes to `focusPageTitle()` once the trigger is gone (pattern 9a).
- **Security:** OK. No new route is added. Both restore routes are `withSameOrigin`, send no body and answer with `sessionFailureResponse`. Nothing is logged, and no token reaches the client.
- **Contract:** OK.
  - The api item has `project { id, name, archived }` (US-04-05-api AC-2 and response table).
  - The goal route can answer `409 project_archived` (`callGoalTransition`); the project route has no such code (`callProjectTransition`).
  - `useSessionEndedRedirect` takes `session_missing` as well.
  - No field is mirrored, so no vector set is needed.
- **Design (web):** OK. Mockup states 14, 15, 15 Restoring and 16 are covered. The README corrections are applied: Restricted rows, Restore at once, no success toast, `outline` action, `badge-neutral` with a label, Tab order, 320 px. The mockup's markup is overridden by `isLoading keepFocus`. Every new key has `en` and `uk`. The C2 toast copies `goals.details.restoreProjectArchived` (en l.510, uk l.515).
- **Ops:** n/a.
- **Conventions:** OK. The spec follows ADR-016 §4/§6, ADR-019 and ADR-001, and it adds no new convention.
- **Size and quality:** OK, apart from F5. The story is still small: one util, two requests, an owner with two hooks and two row parts, and the parser field. No rule text is copied.
- **Risk:** OK. `normal` in both the spec and story.md.
