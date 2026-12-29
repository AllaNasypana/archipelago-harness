---
artifact_type: specification_review
story: US-08-03-web
layer: web
version: 2
status: APPROVED
updated_at: 2026-12-27T13:20:16Z
produced_by: spec-reviewer
inputs:
  - { path: docs/stories/epic-08/US-08-03-web/story.md, version: 1 }
  - { path: docs/stories/epic-08/US-08-03-web/context.md, version: 1 }
  - { path: docs/stories/epic-08/US-08-03-web/clarification.md, version: 1 }
  - { path: docs/stories/epic-08/US-08-03-web/spec.md, version: 2 }
  - { path: docs/stories/epic-08/US-08-03-api/spec.md, version: 2 }
verdict: PASS
---

# US-08-03-web — Specification review

## Verdict

PASS — F1 of version 1 is resolved in spec.md v2, and the fix broke nothing next to it. No open finding.

## Findings

| # | Severity | Area | Spec location | Finding | Fix |
| --- | --- | --- | --- | --- | --- |
| F1 | blocking in v1, **resolved** | Design | Design → "Under the Goal" | The line under the Goal stayed `muted-foreground` on a hovered `bg-muted` row (§9a → Contrast) | v2 gives the line `group-hover:text-foreground`, as `comparison-table/index.tsx` does; the arrow inherits the colour. The row is `group data-table-row`, so the class takes effect |

## Checked

Round 2 re-read the whole spec, and compared BR-030 (as D13, D14, D16, D29, D30), FR-041, WR-AC-11…16, 41,
42, 52 and both README corrections with their sources again.

- **Coverage:** OK. Story AC-1…4 are spec AC-1…4; AC-5 and AC-6 come from R10 and R11. C1 is in the
  Strings with the exact `en` and `uk` texts; the other texts match the mockup.
- **Testability:** OK. The load error, the empty list and the loading state have their own AC or row.
- **Tests:** OK. Widths, focus and scroll are browser rows, the rest unit or component. The existing
  tests named exist and assert what is said: `week-review-gate.spec.tsx` "stands under the back link and
  the title in %s (AC-6)", `messages.spec.ts` "en and uk have the same keys (AC-5)",
  `deviation-tone.spec.ts`. Load error and a finalized week have no 320 px row; the spec gives the
  reasons, the same as in US-08-02-web, and US-08-01-ops AC-2 does cover a finalized week.
- **Context:** OK. Compared with their sources: BR-030, FR-041; epic D06, D13–D16, D29, D30, §5.2, §10.1,
  WR-04, WR-AC-11…16, 41, 42, 52; D-08-02, D-08-11; README → EPIC-08 Goal Progress and EPIC-07 Δ;
  README → Foundations Tables and Mobile; NFR-005, NFR-006; ADR-021 Decision 2, 3. The quotes are right. FR-041's Weekly Attention criterion, beside them, belongs
  to other stories; no binding rule is missing.
- **Faithfulness:** OK. The departures from the mockup ("that week", one badge, the table's look) are
  listed with their source.
- **Boundaries:** OK. The web shows `change` and the order as given and computes no week. The file roles
  fit §8; `deviationTone` gets a second user, so its move to `lib/utils` is due. The `i18n` import of its
  spec is left to PLANNING, with the comparison kept.
- **Security:** OK. No new request, handler, cookie or log; the adapter passes named fields only.
- **Contract:** OK. All fields are in `WeekReviewGoalProgressResponseDto`, required and not nullable;
  the api has no vector set for this read and the web mirrors no rule.
- **Design (web):** OK, F1 resolved. All mockup states of the section are covered; the classes and reused message
  keys exist; `PlanGoalCell` accepts the item and shows one badge. The Tab order matches the comparison's
  markup with and without a plan. §6: the gate and its fallback stay as they are. §7: a `200` of another
  shape is `unexpected`, as AC-5 says. The muted 0 pp has its hover colour through `deviationTone`.
- **Conventions:** OK. The whole-pp style is a named function in `features/i18n` (ADR-020).
- **Size and quality:** OK. One section, one style and one shared check; no option or layer without a use.
- **Risk:** OK. `normal`, as in the story: a read-only page section.
