---
artifact_type: specification_review
story: US-04-22-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-11T13:21:34Z
produced_by: spec-reviewer
inputs:
  - { path: docs/stories/epic-04/US-04-22-web/story.md, version: 2 }
  - { path: docs/stories/epic-04/US-04-22-web/context.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-22-web/clarification.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-22-web/spec.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-27-web/spec.md, version: 1 }
verdict: PASS
---

# US-04-22-web — Specification review

## Verdict

PASS. The spec covers all four story ACs and every clarification decision (D-04-39, D-04-40, C1,
C2). I checked its Move table, importer claims, `vi.mock` list and date-shape callers against the
tree at 7a400c5, and they match.

## Findings

| #   | Severity     | Area         | Spec location                  | Finding                                                                                                                                                                                                                                                                                                           | Fix                                                                                                                                                                           |
| --- | ------------ | ------------ | ------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| F1  | non-blocking | Testability  | `isDateShape` → Proof          | AC-4's "no other copy left" is proven by a one-off `grep` that is recorded in `implementation.md`, not by a test. The grep only catches the `\d{4}-` spelling. Today that is the only spelling in `src/` (`[0-9]{4}` and similar forms: none). The approach is acceptable, but no command run can check it later. | Planning lists the grep as a check row in the AC → test matrix with its exact command and its expected single file (stage-contract → Manual checks), so REVIEW can re-run it. |
| F2  | non-blocking | Faithfulness | Move table → Rules, 4th bullet | "Importers in … `hooks/` specs do not count" goes past D-04-40, which exempts only `src/test/` harnesses. It has no effect: D-04-40 counts only importers that are component folders, so a `hooks/` file is not one either way. The classification is unchanged.                                                  | Optional: reword it as "only importers inside `components/` count (D-04-40)".                                                                                                 |

## Checked

- **Coverage:** OK.
  - Story AC-1 to AC-4 map to spec AC-1 to AC-4.
  - Q1 → D-04-39 (Out of scope). Q2 → C1. Q3 → C2. Q4 → D-04-40.
  - Every Spec-checklist item is present: move table, import rules, guard, `isDateShape` users and the server.ts removal, AC-3 proof, Promote list.
- **Testability:** OK; see F1.
  - The guard fixture cases and the real-root cases prove AC-2.
  - AC-3 is proven by the unchanged specs plus `lint typecheck test build`.
- **Context:** OK.
  - Each quote under Sources is met or placed Out of scope: D-04-29 kept; NFR-005/006/007 under AC-3; ADR-006 and ADR-014 under AC-4; ADR-001 (specs move beside their files); D-04-37 (contexts flat).
  - I verified D-04-35, D-04-36 item 2, D-04-37, D-04-39 and D-04-40 in `decisions.md` (lines 519–615). The packet quotes match, and D-04-38 (providers) does not bind this story.
- **Faithfulness:** OK; see F2.
  - Code check, Move table: 49 `.tsx` components = 20 mains + 29 parts. Specs: 45 `.spec.tsx` = 19 + 22 + 4. The 4 flat contexts are as stated.
  - Code check, shared mains: each of the 6 "two-folder" mains has importers in exactly the two or three folders named.
  - Code check, parts: every part's non-spec importers sit in its folder.
  - The context's `delete-contribution.spec.ts` drift is correctly fixed to `.tsx`.
- **Boundaries:** OK.
  - `lib` imports only `lib/utils`, never a feature (pattern 08).
  - The route handler imports `@/lib/utils/is-date-shape`. `server-entries.spec.ts` only constrains `@/features/` imports.
  - `features/contributions/index.ts` is unchanged. No `server-only` is needed in `lib/utils`, since `lib/auth/server-only.spec.ts` covers only auth, db and api.
- **Security:** OK. No route, session, cookie or logging change. `weeks/of` keeps its `400 validation_failed`.
- **Contract:** OK. No api call, field or error changes; there is no mirrored validation rule.
- **Design (web):** OK. No visible change and no `en`/`uk` key (story "UI: no visible change. Strings: none.").
- **Conventions:** OK.
  - Import rules follow pattern 08 ("files inside the feature import each other directly").
  - The guard keeps US-00-27-web's mechanism. Re-rooting it at `src/` is needed because the guard's root is `src/components/` today.
  - `git mv` is used for the moves.
- **Size and quality:** OK. It is a mass rename under the story's size exception, with no speculative options.
  - Code check, `vi.mock` list: the same-folder mocks that need no change (`./contribution-range-total`, `./add-contribution-dialog`, `./edit-contribution`, `./contribution-saved-line`, `./goal-contributions-view|-locked|-dialog`, `./contribution-filter-bar|-clear-focus`) stay valid after the move. The ones listed as changing are complete.
  - Code check, harness imports: the six harness import changes match the importer grep.
- **Risk:** OK. `normal` in both the story and the spec.
