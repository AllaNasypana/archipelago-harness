---
artifact_type: specification_review
story: US-04-05-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-09T21:15:36Z
produced_by: spec-reviewer
inputs:
  - { path: docs/stories/epic-04/US-04-05-web/story.md, version: 2 }
  - { path: docs/stories/epic-04/US-04-05-web/context.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-05-web/clarification.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-05-web/spec.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-05-api/spec.md, version: 1 }
verdict: PASS
---

# US-04-05-web — Spec review

## Verdict

PASS. Every story AC, clarification decision (C1, C2) and Spec-checklist item is covered by a
testable AC. The design matches mockup 01, `contributions.js` `table()` and the existing
Goals/Projects list code. No finding blocks.

## Findings

| #   | Severity     | Area             | Spec location                                         | Finding                                                                                                                                                                                                                                                                                                                                                                                           | Fix                                                                                                                                                                                                                                         |
| --- | ------------ | ---------------- | ----------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| F1  | non-blocking | Size and quality | Open points; `utils/parse-contribution-list-query.ts` | The cursor refusal (`INVALID_CURSOR` plus the empty/repeated check) already exists in `goals/utils/parse-goal-list-query.ts` and `projects/utils/parse-project-list-query.ts`. This would be a third copy. `apps/web/AGENTS.md` (Feature-based architecture, DRY) moves shared code to `lib/` once a second feature needs it, and that has already happened. The spec leaves the move as a "may". | The plan decides this and points it to one `lib/utils` home (for example a cursor parse helper used by all three). The contributions parser then only adds its own keys. Existing callers change only if the plan lists them under Changes. |
| F2  | non-blocking | Design           | Row layout → Actions                                  | The Actions cell is "an empty `td`" with no padding. The mockup cell is `px-2 py-1.5`. While the cell is empty this changes nothing visible, but US-04-07/08-web will put buttons in it.                                                                                                                                                                                                          | The implementor takes the cell classes from mockup `table()`.                                                                                                                                                                               |

## Checked

- **Coverage:** OK. Story AC-1 → spec AC-1. AC-2 → AC-2. AC-3 → AC-3 and AC-4. AC-4 → AC-5. AC-5 → AC-6. C1 → AC-7 and Out of scope. C2 → AC-3 and the strings. Every Spec-checklist line is covered (route, BFF, hook, table, duration style, states, strings, tests).
- **Testability:** OK. Error and edge cases have their own ACs: AC-4 for an ended session and AC-7 for each BFF failure branch. Layout at 320 px is a manual row with named evidence, and jsdom covers the hide classes.
- **Context:** OK. Every Sources quote is met or listed in Out of scope, including FR-023 filters, CON-AC-39, D-04-25, CF-08 item 3 and the README Empty "with Add". These quotes were checked against their sources and match:
  - BRD FR-023;
  - EPIC-04 CF-08, CON-AC-18/33/34/42;
  - design README EPIC-04 → List, Empty states, Restricted rows;
  - `decisions.md` D-04-19.

  The text next to them binds only later stories, and the spec's Out of scope names each one (Archived badge and Restore, Edit/Delete dialogs, Empty · filtered, Range/total). No `context_gap`.

- **Faithfulness:** OK. Nothing contradicts BRD → epic → PRD. Formatter cases that a list row never shows (0 and 60030 minutes) belong to the named-style contract of ADR-020, not to a new requirement.
- **Boundaries:** OK.
  - File roles follow pattern 08, with `server.ts` used for the route handler.
  - The `lib/api` adapter uses type-only api-client imports and is mapped through `apiFailure`/`bffErrorResponse` (pattern 07).
  - The `GET` never calls `sessionFailureResponse` and has no `withSameOrigin` (patterns 07 and 11).
  - Business rules stay in NestJS: there is no week or today in the web (ADR-014) and no re-sort (ADR-018).
- **Security:** OK. Tokens come only from `getLiveAccessToken` and stay server-side. The response is trimmed to the R9 fields and sent with `no-store`. Nothing is logged. The GET writes no cookie.
- **Contract:** OK. `GET /api/v1/contributions`, `limit`, `cursor`, the item fields, `400 cursor invalid_cursor` and the `401` codes all exist in the US-04-05-api spec. `ListContributionsData` and `ContributionListItemDto` exist in `packages/api-client/src/generated/types.gen.ts`. No field is mirrored, so no vector set is needed (`dateRangeVectors` belongs to US-04-09-web).
- **Design (web):** OK with F2.
  - Mockup states 01, Load More (with loading and error), 03, 04, 05 and 14 are mapped.
  - Corrections applied: README List, ADR-013 (Load More instead of page numbers), "Last 7 days" removed, Add deferred (C2).
  - The icons and tones of the empty and error blocks match the mockup.
  - Every key has `en` and `uk`. The `uk` error text follows the U+02BC variant of the mockup.
  - `formatCalendarDate` gives `dateStyle: 'medium'`.
  - The cited Next.js docs exist: `layout.md` → Query params, `route-groups.md`, `route.md`, `generate-metadata.md`, `dynamic-routes.md` → Catch-all Segments.
- **Ops:** N/A (web).
- **Conventions:** OK. The duration style is added in `features/i18n` as ADR-020 requires, with `en`/`uk` expectations. No convention is invented.
- **Size and quality:** OK with F1. The story is still one list read. There is no speculative option and no copied rule text.
- **Risk:** OK. `normal` in both the story and the spec.
