---
artifact_type: specification_review
story: US-03-16-web
layer: web
version: 4
status: APPROVED
updated_at: 2026-12-07T11:49:43Z
produced_by: spec-reviewer
inputs:
  - { path: docs/stories/epic-03/US-03-16-web/story.md, version: 4 }
  - { path: docs/stories/epic-03/US-03-16-web/context.md, version: 1 }
  - { path: docs/stories/epic-03/US-03-16-web/clarification.md, version: 1 }
  - { path: docs/stories/epic-03/US-03-16-web/spec.md, version: 4 }
verdict: PASS
---

## Verdict

PASS. Spec v4 addresses all three HUMAN_SPEC_APPROVAL comments in its ACs, Route, UI states and
tests. No blocking finding remains.

## Previous findings

v3 had no blocking finding. F5, F6, F7, F9 and F10 are carried over unchanged below.

## Human comments (HUMAN_SPEC_APPROVAL, 2026-12-07T11:46:56Z)

| Comment | Where the spec meets it | Check |
| --- | --- | --- |
| 1. Load More is disabled while the loaded pages refetch | AC-2: `aria-disabled` + `keepFocus` with no spinner during a mount, invalidation or AC-8 refetch and during a filter load, and activation is ignored. Also in UI states and the tests. | OK. `Button` (`components/ui/button.tsx`) sets `aria-disabled` for `keepFocus && disabled` but does not block `onClick`. Pattern 9a says "its handler ignores the click", so the handler must check. The spec says "ignores activation", which is testable. |
| 2. The empty block shows only when the server's filters match the list key | Route → Empty slot: `GoalListEmptyWhen` compares its filters with the key's filters through the same helper. The block shows only when that key's first page is loaded and empty; placeholder data does not count. AC-3 names the empty block. | OK, with one wording point (F11). |
| 3. A BFF `GET` may renew the access token; `endSession` and cookie changes are forbidden | AC-5, BFF → `401`, and the tests (no `endSession` / `Set-Cookie`) | OK. Pattern 11 allows credential renewal (a row update only, no cookie, no delete). `/api/session/clear` already renews through `getAccount` → `getLiveAccessToken`. See F12 for promotion. |

## Findings

| # | Severity | Area | Spec location | Finding | Fix |
| --- | --- | --- | --- | --- | --- |
| F5 | non-blocking | Conventions | Route → On a filter change | Carried over. Pattern 06 → Transitions dims the list with `isPending`, but the spec dims it with `isPlaceholderData`. | At HUMAN_ACCEPTANCE (D-03-39 Promote), word pattern 06 to match the settled mechanism. |
| F6 | non-blocking | Faithfulness | Out of scope → first-page prefetch | Carried over. C2 left this to PLANNING, and the spec settles it as a browser read (F1, A1). | PLANNING may treat it as settled. |
| F7 | non-blocking | Design | Strings | Carried over. `common.tryAgain` does not exist, so the spec reuses `goals.details.loadError.retry`. | None. Note it for US-03-17-web. |
| F9 | non-blocking | Design | Components → `goal-table.tsx`; BFF → `200` | Carried over. `GoalListItem` drops `project.id`, while `GoalTable` and `isGoalEditable` are typed on `Goal`. | PLANNING names the type change. |
| F10 | non-blocking | Design | BFF → Project match | Carried over. Every page request that has a `projectId` also reads every Project. | PLANNING may keep this cost; any change must keep the key F8-safe. |
| F11 | non-blocking | Design | Route → Empty slot | The slot builds its kind through `requireGoalListFilters`, which returns **Project-normalized** filters (`normalizeGoalFilters` drops an unknown id and replaces the id's case with the option's). The list key is the schema-parsed URL filters. If the slot passed its normalized filters, an unknown or differently cased `projectId` would never match, and the empty block would never show (blank list). The spec says "the schema-parsed filters it was built for", which is correct but easy to misread. | PLANNING states that `GoalListEmptyWhen` receives `goalListFilterSchema.parse(searchParams)`, taken before `normalizeGoalFilters`, and adds a test with an uppercase and an unknown `projectId`. |
| F12 | non-blocking | Conventions | AC-5; BFF → `401` | D-03-41 reads "changes no session state (pattern 11 unchanged)". Pattern 11's `GET` bullet names only two exceptions. Comment 3 settles that credential renewal is allowed in a BFF `GET` read, but nothing outside the spec records it. | When D-03-41 is promoted at HUMAN_ACCEPTANCE, word pattern 11 to say that a BFF `GET` read may renew credentials (no cookie, no delete) and never calls `endSession`. |

## Checked

- **Coverage:** OK.
  - Story ACs map to spec ACs: AC-1→1, AC-2→2, AC-3→3, AC-4→4+5, AC-5→6.
  - R5 maps to AC-7, and the C1 refetch failure to AC-8.
  - D-03-41…44, C1, C2 and A1 are covered, as are all three human comments and every
    Spec-checklist item (F7).
- **Testability:** OK.
  - Each new behaviour is observable: Load More disabled and ignoring activation during a refetch
    or filter load; the empty block gated on the key's filters and a loaded, empty first page;
    the `GET` making no `endSession` call and no `Set-Cookie`.
  - The Open points list tests for each.
- **Context:** OK. Confirmed against their sources:
  - `decisions.md` D-03-41 (l. 647), D-03-42 (l. 662) and D-03-44 (l. 689);
  - ADR-013 → Web (l. 56) and pattern 06 → Transitions (l. 54);
  - pattern 11 → credential renewal and the `GET` bullet.

  No binding rule is missing.
- **Faithfulness:** OK (F6).
  - The three v4 additions trace to the human comments.
  - Nothing contradicts D-03-41's "no new `GET` exception" except credential renewal, which the
    owner allowed (F12).
- **Boundaries:** OK.
  - The `GET` uses `bffErrorResponse`, not `sessionFailureResponse`, and has no `withSameOrigin`.
  - The NestJS query is rebuilt from parsed values, and the BFF fixes `limit=50`.
  - Client mapping is by `code` (pattern 07), and file roles follow pattern 08.
- **Security:** OK.
  - Renewal goes through `getLiveAccessToken` only, with no cookie written or deleted.
  - Items are narrowed and responses send `no-store`.
  - The exit goes through `/api/session/clear` with `internalReturnPath` (patterns 02, 11, 13).
- **Contract:** OK. The fields of `ListGoalsData` are used as they exist, and no mirrored
  validation rule needs vectors.
- **Design (web):** OK (F7, F9, F11). The mockup 01 states and the two losing mockup notes are
  named, all UI states are listed (including both disabled cases), and every new key has `en` and
  `uk`. 320 px is covered.
- **Conventions:** OK (F5, F12). Nothing project-wide is invented.
- **Size and quality:** OK. The spec is 17,962 bytes with no code.
- **Risk:** `high`, which matches the story.
