---
artifact_type: specification_review
story: US-03-09-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-04T08:45:00Z
produced_by: spec-reviewer
inputs:
  - { path: docs/stories/epic-03/US-03-09-web/story.md, version: 2 }
  - { path: docs/stories/epic-03/US-03-09-web/context.md, version: 2 }
  - { path: docs/stories/epic-03/US-03-09-web/clarification.md, version: 1 }
  - { path: docs/stories/epic-03/US-03-09-web/spec.md, version: 1 }
  - { path: docs/stories/epic-03/US-03-09-api/spec.md, version: 1 }
verdict: PASS
---

# US-03-09-web — Specification review

## Verdict

PASS — every story AC, clarification decision (C1, D-03-31) and Spec-checklist item is in the
spec, testable, faithful to the quoted rules and consistent with the US-03-09-api contract; only
non-blocking wording and design notes remain.

## Findings

| #   | Severity     | Area         | Spec location                    | Finding                                                                                                                                                                                                                                                                                | Fix                                                                                                                                                                                               |
| --- | ------------ | ------------ | -------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| F1  | non-blocking | Testability  | AC-3                             | "Empty state whatever the counts read returned" and "`session_*` on either read redirects" overlap: with `[]` Projects and a `session_expired` counts read, `Promise.all` + `requireGoalCounts` redirects, not Empty. The later clause wins in the design, but the AC reads both ways. | Plan/tests: treat the redirect as taking precedence (Empty applies to a non-session counts failure); add that gate case, or reword at the next revision.                                          |
| F2  | non-blocking | Design       | Components → `project-table.tsx` | Mockup 17 puts `numeric` (tabular figures) on the mobile count line; the spec keeps the line's classes unchanged (`data-table-meta sm:hidden`), as AC-4 asks. Visual difference is negligible for a short line.                                                                        | None required; the implementor keeps AC-4's "classes unchanged" unless the human wants the mockup's `numeric` added at acceptance.                                                                |
| F3  | non-blocking | Contract     | Components → `count-goals.ts`    | Shape check accepts `goalCount ≥ 0`; the api contract says `minimum: 1`. Lenient, harmless (the join treats absent as `0` anyway).                                                                                                                                                     | None required; keep the test vector "negative count → `unexpectedFailure`" as specified.                                                                                                          |
| F4  | non-blocking | Size/quality | Open points                      | `merge` behaviour for a partial `uk` plural object (missing `few`, or empty `other`) is described in two places (Components, Tests) with slightly different words ("fall back to `other` at format time" vs "falls back to `en`").                                                     | Plan states one rule: override's non-empty categories over `en`'s; no non-empty `other` → whole `en` object. The parity test keeps such a file from shipping, so this is an edge of `merge` only. |

## Checked

- **Coverage:** OK — story AC-1…AC-4 → spec AC-1…AC-4; C1 → AC-3 + UI states; D-03-31 → AC-2 and
  `format-plural.ts`; every Spec-checklist line (adapter, `require…` twin, join and branch order,
  table, i18n functions, merge, types, parity, copy, vectors, tests, Promote) is present.
- **Testability:** OK — each AC observable by a named spec; error and edge cases (absent id → 0,
  unknown id ignored, counts failure, C1, session codes) have their own clauses and tests; F1.
- **Context:** OK — every Sources quote is met or named under Out of scope. Opened and confirmed:
  BRD FR-013 (Goals Count includes archived), ADR-020 Plurals / Numbers / Existing strings stay
  (Status Accepted), design README EPIC-03 "Projects (D-02-01)", decisions D-03-31; the text next
  to them binds nothing the packet lacks (README's Project Details text is US-03-04-web).
- **Faithfulness:** OK — nothing added without an AC, rule or decision; `formatInteger` is
  required by ADR-020 Numbers, the copy change by ADR-020 "Existing strings stay", the `uk`
  `other` text comes from mockup `goals.js` `GOALS_COUNT` (verified).
- **Boundaries:** OK — read in the server gate through `lib/api` (ADR-019, D-03-04), no BFF route,
  no TanStack Query; `server-only` adapter modelled on `list-projects.ts`; utils/components/i18n
  file roles per §8; `Intl` only in `features/i18n` (`intl-scan.spec.ts`); no business rule in web.
- **Security:** OK — no token or counts reach the client (rendered HTML only), nothing logged,
  session codes go through `redirectIfSessionEnded`; no cookie or CSRF change.
- **Contract:** OK — `CountGoalsData` (`/api/v1/goals/counts`, no query), `GoalCountsResponseDto`,
  `ProjectGoalCountResponseDto` exist in `packages/api-client/src/generated/types.gen.ts`; `401`
  codes match the api spec; no mirrored form field, so no vector set; F3.
- **Design (web):** OK — mockup 17 (Active, All) and EPIC-02 built states, README EPIC-03 Projects,
  Foundations Tables/Mobile; all four UI states; `en` + `uk` for the one changed key with the
  locale's CLDR categories; F2.
- **Conventions:** OK — follows ADR-019, ADR-020 and D-03-31; no new project-wide convention; the
  plural rule is promoted to pattern 10 at acceptance (R10).
- **Size and quality:** OK — one feature, one read, one formatter set; no speculative option; F4.
- **Risk:** OK — `normal` in story and spec.
