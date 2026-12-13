---
artifact_type: review
story: US-05-11-web
layer: web
version: 2
status: APPROVED
updated_at: 2026-12-13T21:15:11Z
produced_by: story-reviewer
inputs:
  - { path: docs/stories/epic-05/US-05-11-web/story.md, version: 2 }
  - { path: docs/stories/epic-05/US-05-11-web/context.md, version: 1 }
  - { path: docs/stories/epic-05/US-05-11-web/spec.md, version: 1 }
  - { path: docs/stories/epic-05/US-05-11-web/plan.md, version: 1 }
  - { path: docs/stories/epic-05/US-05-11-web/tests.md, version: 2 }
  - { path: docs/stories/epic-05/US-05-11-web/implementation.md, version: 3 }
  - { path: docs/stories/epic-05/US-05-09-web/spec.md, version: 4 }
verdict: PASS
---

# US-05-11-web — Review

## Verdict

PASS: all checks pass, every AC has a passing test, the diff matches the spec and plan, and the
blocking findings of v1 (F1, F3) are resolved.

## Previous findings (v1)

| #   | Status   | Evidence                                                                                                                                                                                           |
| --- | -------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| F1  | resolved | `use-update-progress-form.ts`: `const isStale = status === 'stale'` beside `isLocked`. It is used in `handleDisabledMouseDown` and in the returned `isStale`                                       |
| F3  | resolved | `update-progress-states.spec.tsx`: the local `wrapper(el)` throws on a `null` parent. The four presses use it, with no `!` left on new lines and the same element, `toBe(false)` and focus asserts |

## Checks

Base `b3f6c3f`. The diff has 6 files under `apps/web/src` (3 production, 3 spec): +112 / −19.

| Command                                          | Exit | Result                                                                                                                                       |
| ------------------------------------------------ | ---- | -------------------------------------------------------------------------------------------------------------------------------------------- |
| `pnpm db:up`                                     | 0    | services up                                                                                                                                  |
| `pnpm --filter @archipelago/api prisma:generate` | 0    | generated                                                                                                                                    |
| `pnpm --filter @archipelago/web prisma:generate` | 0    | generated                                                                                                                                    |
| `pnpm format:check`                              | 0    | All matched files use Prettier code style                                                                                                    |
| `pnpm turbo run lint typecheck test build`       | 0    | 12/12 tasks (11 cached). api: 131 files / 3053 tests. web: 585 files / 10611 tests passed                                                    |
| lint warnings in diff files                      | n/a  | none. The 3 web warnings are in `priority-field/index.tsx`, `edit-goal.spec.tsx` and `edit-project.spec.tsx`, which the story does not touch |
| `pnpm --filter @archipelago/web test:int`        | 0    | 20 files, 340 tests passed                                                                                                                   |
| `node scripts/pattern-check.mjs b3f6c3f`         | 0    | nothing found, 0 lines                                                                                                                       |

## AC coverage

| AC   | Test                                                                                                                                                                                                                                                                                                                                                                                                | Passing |
| ---- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------- |
| AC-1 | `theme.spec.ts` "takes no pointer events and no 60% on the input itself". `update-progress-states.spec.tsx` stale "keeps the focus on Reload…" and locked "keeps the focus on Close…": `mousedown` on each wrapper is prevented, the focus stays, both wrappers have the cursor class, `field()` has `disabled:pointer-events-none`, both controls are `toBeDisabled()`. Real browsers are deferred | yes     |
| AC-2 | `theme.spec.ts` "draws the disabled %s as a solid --input circle" (webkit, moz) plus the no-`disabled:opacity-60` assertion. The stale test checks that the bar wrapper keeps `in-disabled:opacity-60`. The look is deferred                                                                                                                                                                        | yes     |
| AC-3 | `update-progress-dialog.spec.tsx` "does not prevent a press on the enabled slider or field" and "focuses the enabled field on a click". The existing cases in spec → Tests → Existing pass unedited, because the dialog and states diffs only add tests                                                                                                                                             | yes     |

## Findings

| #   | Severity     | Part        | File:line                                         | Finding                                                                                                                                                                                                                | Fix                                                                         |
| --- | ------------ | ----------- | ------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------- |
| F2  | non-blocking | Correctness | `update-progress-states.spec.tsx` (stale, locked) | Carried from v1. In jsdom `fireEvent.mouseDown` never moves the focus, so the proof is `toBe(false)`. The mutation check in `tests.md` shows it fails without `preventDefault`                                         | None. The real focus move is checked in the deferred PR-17 / PR-19 rows     |
| F4  | non-blocking | Readability | `update-progress-states.spec.tsx` (class asserts) | The `toHaveClass` lines still read `slider().parentElement` / `field().parentElement` next to the new `wrapper(...)`. These lines have no `!` and no type error. Using `wrapper(...)` everywhere would be more uniform | Optional. The owner can ask for it at acceptance; it changes no expectation |

Test hashes: `theme.spec.ts` and `update-progress-dialog.spec.tsx` match `tests.md`.
`update-progress-states.spec.tsx` (`d0951e67…`) matches the post-repair hash in
`implementation.md` → Test repairs. That repair is technical: it adds a helper and swaps four
arguments, with no expectation changed and no case removed, skipped or loosened.

Patterns:

- §8: the side-effect handler is in the form's hook, and the component only wires it.
- §9: the styles stay in `@utility range-slider` and use tokens only. There is no hex, `style={{}}` or `!important`.
- §9a: the control itself takes no pointer events, and there is no `transition`. The wrappers have no role, click or key handler. The thumb's departure from 9a "60% opacity" comes from D-05-14, and P1 records it.
- §10a: `Input` props are unchanged apart from `className`.
- §12: elements are queried by role.

No Next.js API is used. Scope: only the 3 planned files and their specs. There is no BFF, string, token or `fieldSurface` change. Security: no data, session or request path is touched.

## Promote

- `P1`: `apps/web/docs/patterns/09a-interactive-elements.md` → States table, Disabled row. Append:
  "Exception: a range input (`range-slider`) keeps a solid `--input` thumb over its fill at 60%
  and takes no pointer events; its row draws the not-allowed cursor and cancels `mousedown`, so
  the focus stays (D-05-14, US-05-11-web)." This is not a new rule, so there is no index line.

Module map: no change to the `goals` row. The story changes a look and pointer behavior, not a contract or flow.

## For the human

- Deferred to the epic's verification pass: 4 check(s), `tests.md` → Deferred manual checks
  (PR-17, PR-19, PR-24 (5)/(6), PR-17 after Reload; Chrome, Firefox, Safari). Only these show
  whether D-4 and D-5 are fixed in a real browser.
- Residual risk: the fix assumes the focus move is the default action of `mousedown` on the
  wrapper. If D-4 shows on hover alone (C2 says only on a press), the cause is elsewhere and needs a new story.
- To look at: the % field now sits in a wrapper `div` that took over `xs:max-w-28`. Its width
  should be unchanged at every breakpoint (spec → Out of scope, PR-23 not re-run).
- Still open outside the workflow: `docs/design/` still shows the old `accent-primary` slider
  (D-05-13, D-05-14 waivers).
