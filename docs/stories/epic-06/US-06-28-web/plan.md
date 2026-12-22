---
artifact_type: implementation_plan
story: US-06-28-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-22T12:23:50Z
produced_by: implementation-planner
inputs:
  - { path: docs/stories/epic-06/US-06-28-web/story.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-28-web/context.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-28-web/spec.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-28-web/spec-review.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-15-web/spec.md, version: 2 }
---

# US-06-28-web — Implementation plan

## Approach

Rename `.notice-line-icon` to `.line-icon` in place, delete `.warning-icon`, and give each of the
four callers its tone as a plain utility (spec → Components, Tones). No component, prop, type, token
or string is added: two callers already compose the tone this way, so this is the smallest change
that leaves one definition of the box.

## Changes

Paths under `apps/web/src/`. No file is created apart from tests (AC → test matrix).

| # | File (modify) | What and why | AC |
| --- | --- | --- | --- |
| 1 | `styles/components.css` | `.notice-line-icon` → `.line-icon`, same place and body; comment: leading icon of a `.notice-line` or `.hint-line`, the caller adds the tone (comment lines ≤ 100). Remove `.warning-icon` and its comment | AC-2 |
| 2 | `features/contributions/components/contribution-form-view/day-total-warning.tsx` | icon classes `line-icon text-warning` | AC-1, AC-3 |
| 3 | `features/focus/components/plan-form/plan-notice-line.tsx` | `cn('line-icon', icon)`; `TONES` unchanged | AC-1, AC-3 |
| 4 | `features/focus/components/plan-form/plan-form-row.tsx` | hint icon classes `line-icon text-warning` | AC-1, AC-3 |
| 5 | `features/focus/components/week-tab-gate/plan-review-lines.tsx` | icon classes `line-icon text-warning` | AC-1, AC-3 |

## Impact

- Rows 3 and 4 also render in the onboarding wizard's weekly-focus step through `PlanForm`; no
  change there.
- On rows 4 and 5 `text-warning` moves from the component class to a utility on the same `svg`:
  same declaration, same look. Markup, text, roles, `aria-hidden`, field descriptions and live
  regions do not change.
- No existing test expectation changes and no existing test needs new setup: no spec names either
  old class. There are no `update` rows.
- Spec review F1 (no browser check, no deferred manual row): accepted as the approved spec states it
  (Tests → "The look"); no row is added and US-06-27-ops takes none from this story.
- Queries, requests, locks, retries: nothing to note.

## Patterns

| § | Topic | How the plan follows it (Changes #) |
| --- | --- | --- |
| 8 | File roles | No file changes role or folder (#2–#5). The new `plan-notice-line.spec.tsx` sits beside its part |
| 9 | Styles | One home for the box in `components.css`, tone added with a utility and `cn()` for the conditional one (#1–#5). `09-styles.md` names the two old classes until `HUMAN_ACCEPTANCE` (spec → Promotion), not edited in IMPLEMENTATION. The raw copies of the box elsewhere stay by owner decision C1 |
| 12 | Tests | Component and source-reading unit specs only; no time, mock, toast or browser check is involved |

## Migration

None.

## Decisions

No library, pattern, Next.js API or ADR is introduced or needed. The class name `line-icon` is the
spec's.

## AC → test matrix

Paths under `apps/web/src/`. One locale is enough for the class cases: no string changes.

| AC | Test level | Test file | Cases (incl. boundaries) |
| --- | --- | --- | --- |
| AC-1, AC-3 | component | `features/contributions/components/contribution-form-view/day-total-warning.spec.tsx` | new: with a text, the icon holds `line-icon` and `text-warning` |
| AC-1, AC-3 | component | `features/focus/components/plan-form/plan-notice-line.spec.tsx` (new) | each of the four tones: icon `aria-hidden="true"`, holds `line-icon`; `warning` → `text-warning`; `success` → `text-success`; `destructive`, `neutral` → no `text-*` token. Rendered directly, cheaper than driving `PlanForm` into each state |
| AC-1, AC-3 | component | `features/focus/components/plan-form/index.spec.tsx` | new, edit form with a retained inactive Goal: the icon inside the hint's own line is `aria-hidden`, holds `line-icon` and `text-warning` |
| AC-1, AC-3 | component | `features/focus/components/week-tab-gate/plan-table.spec.tsx` | new, both reasons: the icon inside each reason line is `aria-hidden`, holds `line-icon` and `text-warning` |
| AC-2 | unit | `styles/theme.spec.ts` | new `describe`: `.line-icon` body is exactly `@apply mt-0.5 size-4 shrink-0;`; it is the only rule of `components.css` applying all three utilities; no non-spec file under `src/` holds `notice-line-icon` or `warning-icon` (existing `sourceFiles()`) |
| AC-3 | component | `features/contributions/components/contribution-form-view/day-total-warning.spec.tsx` | existing, unchanged: status element kept; icon `aria-hidden` |
| AC-3 | component | `features/focus/components/plan-form/index.spec.tsx` | existing, unchanged: one status region (swap and reorder lines), refused rows' accessible description, retained warning |
| AC-3 | component | `features/focus/components/week-tab-gate/plan-table.spec.tsx` | existing, unchanged: "shows the unallocated line first, then the inactive line, …" |

Constraints for the new cases:

- Find the line by its text, then the `svg` inside it (ADR-001): a highlighted plan table row has
  another `TriangleAlert`.
- Assert whole class tokens (`toHaveClass`, `classList`): `line-icon` is a substring of
  `notice-line-icon`.
- The "only rule" check reads `components.css` rules (comments stripped), never TSX: the C1 copies
  stay.

## Checks

Beyond the baseline: `pnpm --filter @archipelago/web build` (compiles `components.css`; `jsdom` does
not) and `node scripts/pattern-check.mjs --gate`. No `test:browser`.
