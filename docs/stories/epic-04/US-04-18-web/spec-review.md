---
artifact_type: specification_review
story: US-04-18-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-10T21:41:18Z
produced_by: spec-reviewer
inputs:
  - { path: docs/stories/epic-04/US-04-18-web/story.md, version: 2 }
  - { path: docs/stories/epic-04/US-04-18-web/context.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-18-web/clarification.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-18-web/spec.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-06-api/spec.md, version: 1 }
verdict: PASS
---

# US-04-18-web — Spec review

## Verdict

PASS — every story AC, clarification decision (C1–C3) and Spec-checklist item is covered by a
testable AC or design row, the `excludeId` path matches US-04-06-api AC-2 and the generated
client, and nothing contradicts a quoted rule; two non-blocking findings for the plan.

## Findings

| #   | Severity     | Area        | Spec location              | Finding                                                                                                                                                                                                                                                                                                                                                                                                                     | Fix                                                                                                                                                                 |
| --- | ------------ | ----------- | -------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| F1  | non-blocking | Quality     | Design → Types, Utils, BFF | Only the `types.ts` comment is named as becoming wrong. Three more public comments the story makes wrong (root AGENTS.md §5 "keep comments aligned"): `app/api/contributions/total/route.ts` ("Only the four filters are read … every other key is ignored"), `constants.ts` `CONTRIBUTION_DAY_TOTAL_QUERY_KEY` ("day-total reads of the Add dialog"), `useDayTotalWarning` / `contributionDayTotalQueryOptions` doc lines. | The plan lists these comments under Changes.                                                                                                                        |
| F2  | non-blocking | Testability | AC-3                       | "fails (… a `400`)": with `from` = `to` the BFF's own `400 date_range_order` cannot occur, and a NestJS `400` on `excludeId` reaches the browser as BFF `500 unexpected` (AC-6). The case is still right (no warning), but a test of "a `400`" must say which layer answers it.                                                                                                                                             | The plan's matrix tests AC-3 as: browser request gets a non-200 (e.g. `500 unexpected`), and the adapter maps a NestJS `400` on `excludeId` to `unexpected` (AC-6). |

## Checked

- Coverage: OK — story AC-1..AC-4 → spec AC-1..AC-4; D-04-28 order → AC-5; C2 → AC-6 and Design → Schemas/Requests/BFF; C3 → AC-4; Spec checklist (hook, key, BFF/adapter/request, UI states, six existing tests, `types.ts` comment, reused `dayTotalOver`) all present.
- Testability: OK, F2 — each AC observable by hook, component or BFF test; error/edge cases (unreadable total, locked, stale reload, save failed, malformed `excludeId`) each have their own AC.
- Context: OK — every quote under Sources is met (CON-AC-09, BR-012, FR-022, epic §2/§6/§12, D-04-13, D-04-28, D-04-27, design README Daily total / Edit, ADR-001/005/020) or named Out of scope (FR-024, FR-049, FR-050, FR-051, NFR-005/006/007, CON-AC-23, ADR-014). Verified against source: BR-012 (BRD), CON-AC-09 (epic), D-04-13 and D-04-28 (decisions.md), design README → Daily total over 24 h — quotes match; neighbouring CON-AC-08/10 and BR-013 add nothing binding here.
- Faithfulness: OK — C1 (warning on opening) and "stored values never counted on top" follow the clarification; no new field, limit or string.
- Boundaries: OK — rule stays in NestJS (web only sums for a hint, as Add); route handler is a `GET` without session change (pattern 07, 11); schema reached through `server.ts` (pattern 08); `contributionFiltersSchema` unchanged, so list URL filters never carry `excludeId` (pattern 04); no `useMemo` (pattern 01); hook called unconditionally (Rules of React). Next.js route doc cited and present.
- Security: OK — read only, no cookie/CSRF effect, nothing logged; `excludeId` validated as UUID and lower-cased (ADR-005) before it reaches NestJS; foreign IDs exclude nothing (US-04-06-api AC-2).
- Contract: OK — `excludeId` exists in US-04-06-api spec AC-2 and in `GetContributionTotalData.query.excludeId` (`packages/api-client/src/generated/types.gen.ts`); adapter keeps `fields` = four filters so a `400` on `excludeId` is `unexpected` (C2). No mirrored validation rule, so no vector set.
- Design (web): OK — mockup 10 Default and mockup 06 state 09, design README corrections, all UI states listed, `en` + `uk` reused key; no new token.
- Conventions: OK — none invented; key shape and locked-read skipping left to the plan within stated rules.
- Size and quality: OK, F1 — small single-layer story; no copied rule text or code.
- Risk: OK — `normal` in story and spec.
