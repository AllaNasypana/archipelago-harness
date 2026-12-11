---
artifact_type: specification_review
story: US-04-10-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-10T14:00:40Z
produced_by: spec-reviewer
inputs:
  - { path: docs/stories/epic-04/US-04-10-web/story.md, version: 3 }
  - { path: docs/stories/epic-04/US-04-10-web/context.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-10-web/clarification.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-10-web/spec.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-06-api/spec.md, version: 1 }
verdict: PASS
---

# US-04-10-web — Specification review

## Verdict

PASS — every story AC, D-04-28 decision (Q1–Q4) and Spec-checklist item is covered by a testable
spec AC, the design reuses the delivered total read without a BFF or api change, and nothing
contradicts BR-012, CON-AC-09, epic §2/§6 or the design README.

## Findings

| #   | Severity     | Area             | Spec location                                      | Finding                                                                                                                                                                                                                                                                                                                                                                                | Fix                                                                                                                                                                                                      |
| --- | ------------ | ---------------- | -------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| F1  | non-blocking | Testability      | Components → "Failure persistence"                 | `providers/query-provider.tsx` sets only `retry: false` and `refetchOnWindowFocus: false`; `staleTime` is the default 0. Changing the Date back to an already-read Date (failed or not) shows the cached outcome and refetches it, so "stays failed until the Date changes to an uncached Date" is not exactly the behaviour. Harmless for the user (a cached `failed` shows nothing). | Plan and tests should not assert that a previously failed Date stays failed when it is chosen again; assert only "no warning while failed / loading" and "never the previous Date's total" (AC-5, AC-6). |
| F2  | non-blocking | Size and quality | Components → `hooks/use-contribution-day-total.ts` | The hook is named for the read but returns the warning text (`string \| null`); `useDayTotalWarning` would say what it returns. Naming only.                                                                                                                                                                                                                                           | Plan may rename; no spec change required.                                                                                                                                                                |
| F3  | non-blocking | Design (web)     | Design → `DayTotalWarning` markup                  | The box classes are mockup 06's verbatim and stay in one component's JSX (pattern 09, last row). They overlap `Banner`'s box (`flex items-start gap-3 rounded-lg border` + `border-warning bg-warning-soft`) but are not the same set (`p-3 text-sm`, no `h2`). Acceptable now; US-04-18-web must import the component, as the spec says, not copy the classes.                        | None now; a second compact notice of another kind would move the set to `components.css`.                                                                                                                |

## Checked

- **Packet verified at source:** BR-012 (BRD l.206–209), CON-AC-09 and CON-AC-04 (epic l.211, 216),
  design README → EPIC-04 → Daily total over 24 h (l.454–455), D-04-28 (decisions.md l.407–418, the
  clarification's record), mockup 06 state `day-total` (copy, `role="status"`, classes, note "of any
  Goal… a status, not an alert"). Quotes match; nothing next to them binds the story beyond the packet.
- Coverage: OK — story AC-1 → spec AC-1/AC-2/AC-3; AC-2 → AC-2/AC-4; AC-3 → AC-5; AC-4 → AC-7;
  Q1–Q4 and every Spec-checklist line (distinct key under `CONTRIBUTIONS_QUERY_KEY`, no previous
  Date's total, no redirect, 1440/1441, `role="status"`, position, `en`/`uk`, Save unchanged, unit /
  hook / component tests, two manual checks) are present.
- Testability: OK — each AC is observable on its own; boundaries, invalid Duration, unreadable total
  and loading have their own AC. F1 on one design sentence.
- Context: OK — FR-049 (warning is inline status, no toast), FR-050/FR-051 (AC-4), NFR-005/006/007
  (Accessibility, tokens), ADR-014 (no day computed in the browser), ADR-020 (formatters), BR-032 met.
- Faithfulness: OK — the strict `>` 1440 rule, "every Goal", and the copy trace to BR-012,
  CON-AC-09, R1/R2 and mockup 06; Edit is left to US-04-18-web (D-04-13).
- Boundaries: OK — no business rule in the web beyond the mirrored 1–1440 check already in
  `toDurationMinutes`; pattern 08 roles (util, request reused, hook, render-only component, one hook
  per component); no token reaches the client; no `bff`/`app` schema touch.
- Security: OK — a `GET` read through the existing BFF route; `session_*` mapped to `failed` via
  `redirectIfEnded = () => false` (verified in `requests/get-contribution-total.ts`); no cookie write,
  no logging.
- Contract: OK — `GET /api/v1/contributions/total` with `from = to` is US-04-06-api AC-2; `totalMinutes`
  exists; no `excludeId` for Add; no mirrored field, so no vector set needed.
- Design (web): OK — mockup state 09 and README correction; position after Note, before the
  `saveFailed` banner and `.form-actions` (matches `contribution-form.tsx`); `empty:-mt-5` matches the
  form's `gap-5` and the `ContributionSavedRegion` precedent; all UI states tabled; `en` + `uk` key. F3.
- Conventions: OK — no new convention; formatting via ADR-020; React Compiler (no memo hooks).
- Size and quality: OK — one util, one query-options util, one hook, one component, one key. F2.
- Risk: OK — `normal` in story and spec.
