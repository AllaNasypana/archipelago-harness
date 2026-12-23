---
artifact_type: specification_review
story: US-07-02-web
layer: web
version: 2
status: APPROVED
updated_at: 2026-12-23T14:13:08Z
produced_by: spec-reviewer
verdict: PASS
inputs:
  - { path: docs/stories/epic-07/US-07-02-web/story.md, version: 2 }
  - { path: docs/stories/epic-07/US-07-02-web/context.md, version: 1 }
  - { path: docs/stories/epic-07/US-07-02-web/clarification.md, version: 1 }
  - { path: docs/stories/epic-07/US-07-02-web/spec.md, version: 2 }
  - { path: docs/stories/epic-07/US-07-01-api/spec.md, version: 2 }
---

# US-07-02-web — Specification review

## Verdict

PASS — the four blocking findings of version 1 are resolved in the Tests table and nothing next to
them broke; F5 is a choice for the owner, F6 and F7 are optional.

## Earlier blocking findings

| # | State | Evidence in spec v2 |
| --- | --- | --- |
| F1 | resolved | "AC-3: re-read, whole page" is a browser row that re-reads the page with Original chosen; "bare URL ↔ `?period=current`" cites the delivered test, whose case `undefined` → `current` keeps the old content |
| F2 | resolved | "section order" asserts cards before comparison in `DashboardGate`, with and without a plan, and in `DashboardFallback` |
| F3 | resolved | Session ended, Try again and the delivered 320 px states cite tests that exist. The 320 px Load error points to the manual row already deferred in `US-07-01-web/tests.md` (the block is unchanged). The no-plan row has both weeks, each with and without time |
| F4 | resolved | the keyboard row names every stop, with Original Plan between Current Plan and the Goal links, and agrees with the Tab order under Accessibility |

## Findings

| # | Severity | Area | Spec location | Finding | Fix |
| --- | --- | --- | --- | --- | --- |
| F5 | non-blocking | Design | Route → "What happens to the choice"; Open points | Two cases keep Original with no rule deciding it: (a) the page stays open past Monday 00:00, so Original stays chosen for a new week, while Weekly Focus resets there (`key={view.weekStart}` in `comparison-body.tsx`); (b) the user returns from Weekly Focus. Epic §11 speaks only of a change of the period | Owner's choice. (a): key the sections by `weekStart`, as Weekly Focus does (suggested), or accept. (b): accept as stated, or ask for a reset |
| F6 | non-blocking | Accessibility | Accessibility → Names; Components → `comparison-section.tsx` | The mockup names the `section` by its `h2`; the spec names only the table. The Summary section of the page is a named region | Name the section by its `h2`, or leave it |
| F7 | non-blocking | Tests | Route → "What happens to the choice", rows "A re-read fails, later succeeds" and "The page is left and opened again" | Neither has a Tests row; the first review did not say so. The first follows from replacing the component, the second is the router's behaviour and is open in F5 (b), so the story does not fail without them | PLANNING may add the first to the component row of the re-read; the second waits for F5 (b) |

## Checked

- **Coverage:** story AC-1…AC-5 are spec AC-1…AC-6; C1–C4, D-07-08 and every Spec-checklist item have a
  place. AC-7 comes from D-07-06 and R10.
- **Testability:** OK. Each AC is observable; no plan, no time and the failed read have their own.
- **Tests:** F1–F4 resolved, F7 open. The existing tests the spec now cites exist and assert what the rows
  say: `period-boundary/index.spec.tsx`, `dashboard-load-error.spec.tsx`, `require-dashboard.spec.ts`,
  `rounding-info.spec.tsx`, `comparison-table.spec.tsx`, `no-horizontal-scroll.browser-spec.ts`.
- **Context:** OK; packet unchanged since version 1 of this review, which opened at the source: BRD BR-019, BR-020, BR-024…BR-027, FR-035, NFR-005, NFR-006;
  epic §4, §5 (layout, states), AD-AC-01…54, §11; ADR-021 Decision; D-05-18; D-07-01…08; design README
  EPIC-07. The quotes match. The §5 state of a Previous Week before the first week of use (D69) is not
  in the packet, but it adds nothing here: such a week has no plan (BR-020), so AC-5 covers it, and
  its status belongs to US-07-07-web.
- **Faithfulness:** OK. "Not compared" for the Unplanned Δ without time departs from the wording of R6;
  the spec says why, and BR-025 and the mockup agree with it. "That week" in the no-plan text
  follows story AC-4 and C3.
- **Boundaries:** OK. Shares and Δ come from the api, the web adds up only stored Planned integers; the
  moves out of `focus` follow §8, and `weeklyFocusHref` goes through `index.ts`.
- **Security:** OK. No new route, request, cookie or log; the read stays server-side, `no-store`, and
  only listed fields are returned.
- **Contract:** OK. Every field used is in the dependency spec and in `DashboardVersionResponseDto`;
  both versions are `null` together. No mirrored validation, so no vector set.
- **Design (web):** F5, F6. All mockup panels of the story and the README corrections are used; each new
  key has `en` and `uk`, and the reused keys exist with the mockup's words. From the tokens, `info`
  and `warning-text` reach 4.5:1 on `card` and on `muted`.
- **Ops:** n/a.
- **Conventions:** OK. The percentage-point format is a named style as ADR-020 asks; no new ADR needed.
- **Size and quality:** OK. One section and one link; the shared parts are moved, not copied.
- **Risk:** OK. `normal`, as in the story: web only, one read that exists, no write.
