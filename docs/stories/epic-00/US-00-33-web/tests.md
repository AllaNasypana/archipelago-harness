---
artifact_type: test_report
story: US-00-33-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-12T09:00:00Z
produced_by: test-writer
inputs:
  - { path: docs/stories/epic-00/US-00-33-web/story.md, version: 2 }
  - { path: docs/stories/epic-00/US-00-33-web/spec.md, version: 2 }
  - { path: docs/stories/epic-00/US-00-33-web/plan.md, version: 1 }
---

# US-00-33-web — Tests

## Tests

| AC   | Test file                                           | Test name                                                                                                             | Level                                                        |
| ---- | --------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------ |
| AC-3 | `apps/web/src/components/component-folders.spec.ts` | leaves only the toast context flat in components/ui (US-00-33-web AC-3)                                               | unit (repository guard), new                                 |
| AC-1 | repository check (plan → Checks 3, 4)               | old-path grep empty; `git diff -M --stat` shows 3 renames at 100%                                                     | manual/command, IMPLEMENTATION                               |
| AC-2 | repository check (plan → Checks 3, 4)               | old-path grep empty; rename of `field-label-id.ts` at 100%                                                            | manual/command, IMPLEMENTATION                               |
| AC-4 | existing suite + build (plan → Checks 2, 5)         | every existing spec unchanged; Tailwind probe `size-6`, `placeholder:text-muted-foreground`, `shadow-md` in built CSS | existing suite + build check, `not met` until IMPLEMENTATION |

AC-1, AC-2 and the CSS probe of AC-4 are commands the plan names, not test files (no hash);
`typecheck` fails on a missed import. The describe title of the spec gained `US-00-33-web AC-3`.
The existing spec file is a row with `update`-like change: one `it` and a small `flatFiles` helper
(files only, `.`-prefixed ignored, sorted, no descent) added; existing cases unchanged.

## Stubs

None.

## Red run

`cd apps/web && pnpm exec vitest run src/components/component-folders.spec.ts` → exit 1, 13 pass, 1 fail:

- `leaves only the toast context flat in components/ui (US-00-33-web AC-3)`: fails at the
  `toEqual` assertion; received the four extra flat files `button-variants.ts`,
  `field-label-id.ts`, `field-surface.ts`, `popover-surface.ts` next to `toast-pause-context.ts`.

`node scripts/pattern-check.mjs --width`: 0 comment lines to rewrap.

## Green on entry

Not a re-entry.

## Test file hashes

| Test file                                           | SHA-256                                                          |
| --------------------------------------------------- | ---------------------------------------------------------------- |
| `apps/web/src/components/component-folders.spec.ts` | f6c05932d4fccfbae0aecc1ccb722f031534939f63656e9b3864622369657e97 |
