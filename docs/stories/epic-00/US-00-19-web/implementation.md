---
artifact_type: implementation_report
story: US-00-19-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-02T11:10:00Z
produced_by: next-implementor
inputs:
  - { path: docs/stories/epic-00/US-00-19-web/story.md, version: 2 }
  - { path: docs/stories/epic-00/US-00-19-web/context.md, version: 2 }
  - { path: docs/stories/epic-00/US-00-19-web/spec.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-19-web/plan.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-19-web/tests.md, version: 1 }
---

# US-00-19-web — Implementation

## Changes

| File                                                                 | Change                                                                                                                | AC         |
| -------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------- | ---------- |
| `apps/web/src/styles/theme.css`                                      | `--ring: #cf6a36` with a new comment (muted orange, not `--primary`, 3:1 on control surfaces)                         | AC-2, AC-5 |
| `apps/web/src/styles/utilities.css`                                  | `focus-ring`: `ring-offset-2` to `ring-offset-1`                                                                      | AC-1       |
| `apps/web/src/features/projects/components/priority-field.tsx`       | label: `has-focus-visible:ring-offset-2` to `-1`                                                                      | AC-1b      |
| `apps/web/docs/patterns/09a-interactive-elements.md`                 | Focus row: 2px `--ring` `#cf6a36`, 1px offset, option card note (D-03-11, D-03-12)                                    | AC-5       |
| `apps/web/docs/patterns/09-styles.md`                                | "Two oranges" bullet: `--ring` split from `--primary`, `#cf6a36` third orange; `focus-ring` example `ring-offset-1`    | AC-5       |

Spec files (`theme.spec.ts`, `priority-field.spec.tsx`) are TEST_FIRST's; untouched. AC-3, AC-4 pass with no code change (guards, per `tests.md`).

## Deviations from the plan

None. The optional header sentence in `theme.css` (spec-review F2) was not changed.

## Green run

| Command                                                            | Result                                              |
| ------------------------------------------------------------------ | --------------------------------------------------- |
| `pnpm --filter @archipelago/web lint` (run in `apps/web`)          | exit 0, 0 errors, 2 warnings (existing, not in diff) |
| `pnpm typecheck`                                                   | exit 0                                              |
| `pnpm test`                                                        | exit 0, 279 files, 4191 passed, 0 failed            |
| `pnpm format:check` (root)                                         | exit 0                                              |
| `grep ring-offset-2` in `src`, `docs/patterns`                     | only `not` assertions in the two specs              |

Before the change: 4 failing tests (the red run of `tests.md`); after: none.

## Test repairs

None.

## Notes for review

- Lint warnings: `jsx-a11y/role-supports-aria-props` on `priority-field.tsx` (`aria-invalid` on radio) pre-exists; the line is only touched for the offset class.
- Visible ring, mouse click, forced colors and Safari are US-00-18-ops (D-03-09); no manual row.
- `globals.css` `outline-ring/50` follows the token; not edited (spec Open points).
