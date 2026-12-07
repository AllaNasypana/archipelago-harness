---
artifact_type: implementation_plan
story: US-00-21-web
layer: web
version: 2
status: APPROVED
updated_at: 2026-12-06T22:10:00Z
produced_by: implementation-planner
inputs:
  - { path: docs/stories/epic-00/US-00-21-web/story.md, version: 3 }
  - { path: docs/stories/epic-00/US-00-21-web/context.md, version: 2 }
  - { path: docs/stories/epic-00/US-00-21-web/spec.md, version: 2 }
  - { path: docs/stories/epic-00/US-00-21-web/spec-review.md, version: 2 }
feedback:
  - { at: 2026-12-06, from: IMPLEMENTATION, key: STALE_INPUT }
---

# US-00-21-web — Plan

## Approach

The rule lives once in the shared `Select` primitive (D-03-37, spec R1). A pure helper
`openSelectOnEnter` in `lib/utils/` (web-patterns §8: a helper for `components/ui`) handles the
keydown; `Select` composes it after the caller's `onKeyDown` and becomes a Client Component. The
select stays native, no dependency, no style, no string. `goal-fields.tsx`, `goal-filter-bar.tsx`,
`use-goal-filters.ts` and `handleFormEnterKeyDown` do not change. The work is one helper, one edit
of a primitive and spec extensions. Safari opens no native select by script (C4, D-03-40): it runs
the same `showPicker()` path, the list stays closed and the keydown is still prevented, so there is
no browser branch and no code change from plan v1; only the manual check and its reading change.

## Changes

| # | File (create / modify) | What and why | AC |
|---|---|---|---|
| 1 | `apps/web/src/lib/utils/select-enter-keydown.ts` (create) | `openSelectOnEnter(event: KeyboardEvent<HTMLSelectElement>): void`, behavior table in spec "`openSelectOnEnter` behavior". Reads `event.currentTarget` (the select) for `showPicker`; feature-detects it (`typeof === 'function'`), wraps the call in `try/catch`. IME check as in `form-enter-keydown.ts`; no `stopPropagation`. | AC-1, AC-2, AC-4 |
| 2 | `apps/web/src/lib/utils/select-enter-keydown.spec.ts` (create) | Helper cases (matrix); written by TEST_FIRST. | AC-1, AC-3, AC-4 |
| 3 | `apps/web/src/components/ui/select.tsx` (modify) | `'use client'` first line. Destructure `onKeyDown` from props; pass `onKeyDown={handleKeyDown}` after `{...props}`; `handleKeyDown(event: KeyboardEvent<HTMLSelectElement>): void` calls `onKeyDown?.(event)`, then `openSelectOnEnter(event)`. No other attribute, class or prop changes. | AC-1, AC-2, AC-4 |
| 4 | `apps/web/src/components/ui/select.spec.tsx` (modify) | New `describe` for the keyboard rule; existing cases untouched. | AC-1, AC-3, AC-4 |
| 5 | `apps/web/src/features/goals/components/create-goal-form.spec.tsx` (modify) | New case: Enter on the Project select (see matrix). | AC-1 |
| 6 | `apps/web/src/features/goals/components/goal-filter-bar.spec.tsx` (modify) | New cases: Enter on each of the three selects. | AC-2, AC-3 |
| 7 | `apps/web/src/lib/utils/form-enter-keydown.spec.tsx` (modify) | One new case with a `Select` inside a form using `handleFormEnterKeyDown`: Ctrl/Cmd+Enter submits, plain Enter does not. Existing case at line 353 unedited. | AC-4 |

Rows 2, 4–7 are test files: TEST_FIRST writes them; IMPLEMENTATION changes only rows 1 and 3.

## Impact

- Every `Select` caller (Create Goal Project in `goal-fields.tsx`, three filters in
  `goal-filter-bar.tsx`) gets the rule; their code is unchanged. Edit Goal and the Project forms
  have no select (R8).
- `Select` becomes a Client Component; every caller already is one (R9), so no bundle or boundary
  change. `ref`, `register` and `{...props}` still reach the `<select>`; only `onKeyDown` is
  owned by the primitive and a caller's handler still runs first (R2).
- `handleFormEnterKeyDown`: unchanged. The select's handler runs first (React bubbling), then the
  form handler sees a plain Enter on a select and returns; Ctrl/Cmd+Enter is untouched by the
  helper and reaches `requestSubmit()` (R3).
- Existing tests: none changes an expectation, so no `update` row. `select.spec.tsx` (ref/props,
  class and `plainEmpty` cases) and `form-enter-keydown.spec.tsx` stay green. A spec that renders
  a `Select` with the `showPicker` stub needs only its own setup (rows 2, 4–6).
- After a `409 project_archived` (D-03-38) the Project select is the same `Select`: no case.
- Docs: design README and pattern 10a are rewritten by the orchestrator at HUMAN_ACCEPTANCE
  (D-03-37 Promote); runbook rows by US-03-15-ops. Not in this plan.

## Patterns

| § | Topic | How the plan follows it (Changes #) |
|---|---|---|
| 01 | React Compiler | No `useCallback`/`useMemo`/`memo`: `handleKeyDown` is a plain function in the component (#3). |
| 04 | URL filters | `onChange` / `handleSelect` untouched; the helper never navigates, the URL changes only on a choice (#1, #3, #6). |
| 08 | File roles | `openSelectOnEnter` is a browser helper for a `components/ui` primitive: own file in `lib/utils/` with its spec; `select.tsx` only renders and delegates (#1, #3). |
| 09 | Styles | No class, token or style added; the `cn(...)` set of `Select` is unchanged (#3). |
| 09a | Interactive elements | Native select keeps its label and focus ring; focus never moves; Enter, Shift+Enter, Alt+Enter open, Ctrl/Cmd+Enter submits (#1, #3). |
| 10a | Form primitives | Enter rule for forms stays in `handleFormEnterKeyDown`; the select exception moves to the primitive. Pattern text rewritten at HUMAN_ACCEPTANCE, not here (#3, #7). |
| 12 | Tests | jsdom specs prove key handling; `showPicker` stubbed on the prototype in `beforeEach`, deleted in `afterEach`; real opening is a manual row (#2, #4–#7, matrix). |

Patterns checked and not touched: `i18n` (no string), `context`, `suspense`, `bff-session`.
Search found no existing select keydown helper and no `showPicker` use in `src/`; no style repeated.

## Migration

None (no Prisma, no BFF schema).

## Decisions

| Topic | Choice |
|---|---|
| Native select, no library | Keep the native `select` with `showPicker()` (clarification Q1 option a, C1); no dependency. |
| `'use client'` on `Select` | Required once it carries an event handler. Doc: `apps/web/node_modules/next/dist/docs/01-app/01-getting-started/05-server-and-client-components.md`. |
| Composition (spec F4) | Plain: the caller's `onKeyDown` first, then `openSelectOnEnter` always. The spec's "unless the caller already called `preventDefault()`" clause is dropped: it needs extra code and a test no AC asks for, and no caller passes `onKeyDown` today (R2). A caller that must stop the rule is a later story's decision. |
| Safari (C4, D-03-40) | No sniffing, no branch: `showPicker` exists in Safari, opens nothing, the Enter stays prevented. Under spec F6 a Safari list that does open is an observation, not a failure; a failure is only a submit or a focus move. Spec F5 (two Design rows lack the Safari note) is wording, AC-1/AC-2 win. |
| Guard for Enter in an open list (spec F3, Open points) | No guard in code now, and it applies to Chrome and Firefox only (nothing can reopen in Safari). Chrome sends the Enter of an open list to the popup, not to the closed select; Firefox may differ and is unproven (A1). Manual step 2 is the deciding check and covers two failures: the list reopens, and the choice is not committed. If it fails in a browser, the implementor records it and REVIEW sends it to the owner (D-03-37 amendment or a guard such as skipping when `select.matches(':open')`); the plan does not add speculative code. |
| `repeat` and errors | A repeated Enter is prevented without `showPicker()`; a thrown `showPicker()` error (`NotAllowedError`) is swallowed, per spec table. |
| ADR | None needed: no project-wide convention, no boundary change. |

## AC → test matrix

jsdom has no `showPicker` (R5): every spec that checks the call defines a `vi.fn()` on
`HTMLSelectElement.prototype` in `beforeEach` and deletes it in `afterEach`. Fail-first evidence
(spec-review F2) is `defaultPrevented` / `fireEvent.keyDown` returning `false` and the
`showPicker` call count; "not submitted" assertions are regression guards, since jsdom does no
implicit submission from a select.

| AC | Test level | Test file | Cases (incl. boundaries) |
|---|---|---|---|
| AC-1 | unit | apps/web/src/lib/utils/select-enter-keydown.spec.ts | Enter, Shift+Enter, Alt+Enter → prevented, `showPicker` once; `repeat: true` → prevented, not called; `showPicker` absent → prevented, no throw; stub throws `NotAllowedError` → prevented, no throw; focus stays on the select |
| AC-1 | component | apps/web/src/components/ui/select.spec.tsx | same Enter/Shift/Alt cases through `Select` (`fireEvent.keyDown` returns `false`, one call); `showPicker` absent → prevented |
| AC-1 | component | apps/web/src/features/goals/components/create-goal-form.spec.tsx | Enter on the closed Project select: prevented, `showPicker` called once, focus on the select, submit not called (guard only) |
| AC-2 | component | apps/web/src/features/goals/components/goal-filter-bar.spec.tsx | Enter on Status, Project, Priority selects → `showPicker` called, `router.push` not called, focus stays on the select |
| AC-3 | component | apps/web/src/components/ui/select.spec.tsx | ArrowUp, ArrowDown, Space keydown → not prevented, `showPicker` not called; `userEvent.selectOptions` still fires `onChange` |
| AC-3 | component | apps/web/src/features/goals/components/goal-filter-bar.spec.tsx | existing change cases (lines 202–233) stay green: a chosen option still pushes the href through `handleSelect` |
| AC-4 | unit / component | apps/web/src/lib/utils/select-enter-keydown.spec.ts and `select.spec.tsx` | Ctrl+Enter, Cmd+Enter (`metaKey`) → not prevented, `showPicker` not called; `isComposing` and `keyCode 229` → not prevented; non-Enter keys (Tab, `a`) ignored; caller `onKeyDown` called once and the event bubbles to a parent `onKeyDown` (no `stopPropagation`) |
| AC-4 | component | apps/web/src/lib/utils/form-enter-keydown.spec.tsx | form with `handleFormEnterKeyDown` and a `Select`: Ctrl+Enter and Cmd+Enter call `onSubmit`; plain Enter does not |
| AC-4 | component | apps/web/src/lib/utils/form-enter-keydown.spec.tsx (existing, unedited) | "leaves a plain Enter in a native select alone" and the rest of the file stay green unedited |
| AC-1, AC-2, AC-3 | manual (A1, F1) | recorded in `tests.md` (browser rows) | Spec "Manual check" steps 1–4 on the dev server in current Chrome, Firefox and Safari, for the Create Goal Project select and the three filter selects: (1) Enter, then Escape: Chrome and Firefox open the list, Safari keeps it closed (C4); all three: no submit, URL unchanged, focus stays; same with Shift+Enter, Alt+Enter; held Enter does not reopen. (2) Open (Enter in Chrome and Firefox; Space or Arrow Down in Safari), choose with Arrow keys + Enter (or Space): select takes it, list closes, focus stays, filter changes URL and list; the list neither reopens nor loses the choice (F3). (3) Ctrl/Cmd+Enter on the Create Goal select submits. (4) Evidence per browser: name and version, opened yes/no; expected yes, yes, no (owner check 2026-12-06); a Safari list that opens is an observation (spec F6), only a submit or a focus move fails. Recorded `not met` until performed; non-blocking when the jsdom rows pass (stage contract → Manual checks); re-run by US-03-15-ops GF-7, GL-4. |

## Checks

- `pnpm --filter @archipelago/web prisma:generate`, then `pnpm --filter @archipelago/web test -- select-enter-keydown select form-enter-keydown goal-filter-bar create-goal-form` (the touched specs)
- Baseline for `@archipelago/web`: `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm format:check`.
- `grep -rn "showPicker" apps/web/src` shows the helper only (the rule has one home).
- `pnpm build` is not required by the story; run it if `'use client'` raises a boundary error.

## Feedback addressed

- STALE_INPUT (story v3, context v2, spec v2 with C4 / D-03-40, spec-review v2): inputs repinned; Approach, Decisions and the manual matrix row now state that Safari prevents the Enter and keeps the list closed. Changes, Patterns, Impact and the jsdom matrix are unchanged because spec v2 keeps the design, helper table and tests. Spec F4 stays dropped (Decisions); F5, F6 carried in Decisions.
