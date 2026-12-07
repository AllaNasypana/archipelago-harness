---
artifact_type: review
story: US-00-19-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-02T09:56:32Z
produced_by: story-reviewer
inputs:
  - { path: docs/stories/epic-00/US-00-19-web/story.md, version: 2 }
  - { path: docs/stories/epic-00/US-00-19-web/context.md, version: 2 }
  - { path: docs/stories/epic-00/US-00-19-web/spec.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-19-web/plan.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-19-web/tests.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-19-web/implementation.md, version: 1 }
verdict: PASS
---

# US-00-19-web — Review

## Verdict

PASS. Every check passes and every AC has a passing test (AC-5 is checked by reading the docs). The diff matches the spec's "Exact changes" and the plan. The three findings are minor wording issues in the docs.

## Checks

| Command                                           | Exit | Result                                                                                            |
| ------------------------------------------------- | ---- | ------------------------------------------------------------------------------------------------- |
| `pnpm db:up`                                      | 0    | up                                                                                                |
| `pnpm --filter @archipelago/api prisma:generate`  | 0    | generated                                                                                         |
| `pnpm --filter @archipelago/web prisma:generate`  | 0    | generated                                                                                         |
| `pnpm format:check`                               | 0    | clean                                                                                             |
| `pnpm turbo run lint typecheck test build`        | 0    | 12/12 tasks; web 279 files / 4191 tests passed; api 82 files / 1505 tests passed                  |
| `pnpm --filter @archipelago/web test:int`         | 0    | 12 files / 260 tests passed                                                                       |
| plan Checks: grep `ring-offset` in `apps/web/src` | —    | only `ring-offset-1` (utilities.css l.11, priority-field.tsx l.35); `-2` only in `not` assertions |

The web test count (4191) is the same as the implementor's, so no test was skipped.

## AC coverage

| AC    | Test                                                                                                                                                        | Passing              |
| ----- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------- |
| AC-1  | `theme.spec.ts` › focus-ring utility › draws a 2px --ring ring with a 1px offset and keeps outline-hidden                                                   | yes                  |
| AC-1b | `priority-field.spec.tsx` › rings the card with 2px --ring and a 1px offset on keyboard focus, not via focus-ring                                           | yes                  |
| AC-2  | `theme.spec.ts` › theme tokens › … softer #cf6a36 for --ring; two oranges › keeps --primary #c2410c and makes --ring #cf6a36                                | yes                  |
| AC-3  | `theme.spec.ts` `it.each`: `ring` on all 10 listed surfaces, ≥ 3                                                                                            | yes                  |
| AC-4  | existing `field-focus` tests in `theme.spec.ts`, `input.spec.tsx`, `password-input.spec.tsx` (unchanged)                                                    | yes                  |
| AC-5  | review: 09a Focus row, 09-styles "Two oranges" bullet and `focus-ring` example, `theme.css` `--ring` comment all say `#cf6a36`, not `--primary`, 1px offset | yes (F1, F2 wording) |

Visible ring, mouse click, forced colors and Safari: by plan, US-00-18-ops proves these in a browser (D-03-09). This story has no manual row.

**AC-3 completeness.** `bg-*` surfaces in `apps/web/src`: `card`, `background`, `muted`, `primary-soft`, `success-soft`, `info-soft`, `warning-soft`. All of them are asserted pairs. `bg-primary`, `-hover` and `-active` are button fills, and the ring sits outside the fill behind the white offset (context R8). No control sits on an unlisted surface.

**Test repairs.** SHA-256 of `theme.spec.ts` (`4cf2d348…`) and `priority-field.spec.tsx` (`5f07f7a1…`) match `tests.md`. There are none.

**Boundaries, security, contract, framework.** Not touched: the story changes no data, BFF, session, string or Next.js API.

**Scope.** Only the seven web files planned. `docs/design/` was not touched.

## Findings

| #   | Severity     | Part        | File:line                                  | Finding                                                                                                                                                                    | Fix                                                                                                                                |
| --- | ------------ | ----------- | ------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------- |
| F1  | non-blocking | Readability | `apps/web/docs/patterns/09-styles.md` l.15 | The edit left "accents on the canvas and sidebar on every surface". "On every surface" belonged to the removed ring clause and now says something wrong about the accents. | Delete "on every surface" after "sidebar".                                                                                         |
| F2  | non-blocking | Readability | `apps/web/docs/patterns/09-styles.md` l.15 | The 1px offset of the buttons' and links' `focus-ring` is cited to D-03-12. D-03-12 is the Priority card decision; the button/link offset is D-03-11.                      | "`--ring` `#cf6a36` (a third, muted orange) is the 2px focus ring of buttons and links with a 1px offset (D-03-11, US-00-19-web)". |
| F3  | non-blocking | Readability | `apps/web/src/styles/theme.css` l.4–5      | The header still says "two oranges: --primary … and --accent-bright", but `--ring` is now a third orange. spec-review F2 left this optional.                               | Add "; --ring (focus ring of buttons and links, muted)" to the header sentence.                                                    |

## Promote

No new pattern rule. The 9 and 9a edits are AC-5 itself. No module-map row: the story adds no module, feature or workflow.

The design sync that D-03-11 and D-03-12 schedule for this story's HUMAN_ACCEPTANCE applies these strings verbatim (design README "Preparing an epic's mockups", step 1). The mockups load the real `theme.css` (`_shared/mockup.js` l.4), so the `--ring` value follows automatically and needs no edit.

- `P1` — `docs/design/mockups/_shared/mockup.js` l.54: `focus-visible:ring-offset-2` → `focus-visible:ring-offset-1`.
- `P2` — `docs/design/mockups/epic-02-projects/projects.js` l.45 (Priority card label): `has-focus-visible:ring-offset-2` → `has-focus-visible:ring-offset-1`.
- `P3` — `docs/design/mockups/epic-03-goals/goals.js` l.284 (Priority card label): `has-focus-visible:ring-offset-2` → `has-focus-visible:ring-offset-1`.

## For the human

- No manual row in `tests.md`, so there is no "Before accepting" block. The visible 2px/1px ring, "no ring on mouse click", forced colors and Safari are unproved until US-00-18-ops runs its keyboard pass. That pass must run on this final ring.
- Look at: `09-styles.md` l.15 (F1, F2) and the reflowed 9a table (content changed in the Focus row only).
- Residual risk: `globals.css` `outline-ring/50` now draws a lighter outline (`#cf6a36` at 50%) on programmatically focused elements such as `h1 tabIndex={-1}`. This is out of scope (spec Open points), but the keyboard pass should look at it.
- The working tree also holds US-00-18-ops files (`docs/runbooks/keyboard-verification.md`, its story artifacts) and workflow/epic-03 doc edits. They are outside this story's diff and were not reviewed here.
