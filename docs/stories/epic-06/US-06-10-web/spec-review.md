---
artifact_type: specification_review
story: US-06-10-web
layer: web
version: 2
status: APPROVED
updated_at: 2026-12-20T09:35:36Z
produced_by: spec-reviewer
inputs:
  - { path: docs/stories/epic-06/US-06-10-web/story.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-10-web/context.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-10-web/clarification.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-10-web/spec.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-10-api/spec.md, version: 2 }
verdict: PASS
---

# US-06-10-web — Specification review

## Verdict

PASS — F1 is resolved (the closed snapshot region carries `hidden` and the AC-3 Tests row asserts it), and the fix broke nothing next to it. Two judgement points remain for the human (F3, F4).

## Findings

| #   | Severity                             | Area    | Spec location                              | Finding                                                                                                                                                                                                                                                                                                                        | Fix                                                                                                                                              |
| --- | ------------------------------------ | ------- | ------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| F1  | blocking — resolved                  | Design  | Design → `VersionHistory`, last paragraph  | Was: the empty `#version-snapshot` div added a 16 px gap in `.section-card`. v2: closed, it has the `hidden` attribute and no layout classes (no `styles/` rule overrides `[hidden]`), `aria-controls` still resolves; open, it takes `flex flex-col gap-3 …`. AC-3 row asserts `not.toBeVisible()` before View and after Hide | —                                                                                                                                                |
| F2  | non-blocking — resolved              | Quality | Design → Gate, count sentence              | Now `formatPlural(locale, text.history.count, items.length)`; argument order matches `features/i18n/utils/format-plural.ts`                                                                                                                                                                                                    | —                                                                                                                                                |
| F3  | non-blocking — still open (accepted) | Tests   | Tests → AC-1                               | The heading count and the snapshot node are seen only in a gate render; the spec leaves the placement to PLANNING, which is acceptable                                                                                                                                                                                         | PLANNING puts those assertions in the gate spec                                                                                                  |
| F4  | non-blocking — still open            | Design  | Components → `plan-table.tsx` `isSnapshot` | Kept as specified so the Plan tab is unchanged (R6). A Current plan at 100 % with an inactive Goal can still show "Not allocated: 0 %" on the Plan tab                                                                                                                                                                         | Options for the human: (a) keep the flag; (b) key on `unallocated > 0` everywhere and drop the flag (a Plan-tab change, arguably US-06-20-web's) |

## Checked

- Coverage: OK. Story AC-1…3 map to spec AC-1…5; C1–C3 and every Spec-checklist item are covered (route/tab, adapter, table columns, disclosure, snapshot, states, 320 px, en + uk, tests).
- Testability: OK. Error, empty (both variants), one-version and Hide cases each have their own AC.
- Tests: OK. The AC-3 row now asserts the closed region is not displayed (F1). `plan-version-badges.spec.tsx` "shows the Needs Review badge with a hidden icon in %s (AC-2)" exists. `messages.spec.ts` checks plural categories (F3).
- Context: OK. Every Sources quote is met or listed under Out of scope. Sources checked: D-06-20 (`decisions.md`), README → EPIC-06 Tabs, Where the order lives, Needs Review, History (`docs/design/README.md`), BR-019 D44, WF-AC-13/18/19 and WF-AC-41 (the neighbour, correctly left to US-06-20-web). The quotes match, and nothing unquoted binds the story.
- Faithfulness: OK. The mockup overrides (button not link; `needsReview` from the api; "Not allocated" on `unallocated > 0`; badge in the below-`md` line) each cite R5/R6, Drift BR-019 D44 or README Mobile. All copy matches `weekly-focus.js` `historySection` / `noPlanTab`.
- Boundaries: OK. Server gate (ADR-019) through a server-only `lib/api` adapter, `satisfies ListWeeklyPlanVersionsData['url']`. No route handler, no client cache. File roles follow §8 (flat parts with one importer folder, a hook in `hooks/`, a util with `server-only`). Interleaving of server `ReactNode` cites the Next.js docs, which exist.
- Security: OK. No token reaches the client; `no-store`; `session_*` and `session_missing` go through `redirectIfSessionEnded` (verified).
- Contract: OK. Path, fields (`number`, `confirmedAt`, `original`, `current`, `goals`, totals, `needsReview`) and errors `400`/`401` exist in the US-06-10-api spec and `types.gen.ts`. `needsReviewReasons` / `causesNeedsReview` are dropped (C1). No mirrored field, so no vectors.
- Design (web): OK (F1 resolved). Badges, Tables, Mobile and the state blocks match the README and the mockup. The en + uk strings are complete, and the plural categories follow ADR-020. `formatDateTime` returns plain spaces, so client rendering is hydration-safe.
- Conventions: OK. No new convention.
- Size and quality: OK (F2 resolved). It is one feature folder and one adapter, with no speculative layer.
- Risk: OK (`normal`).
