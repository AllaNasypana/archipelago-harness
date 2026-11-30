---
artifact_type: review
story: US-00-15-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-11-30T12:28:41Z
produced_by: story-reviewer
inputs:
  - { path: docs/stories/epic-00/US-00-15-web/story.md, version: 2 }
  - { path: docs/stories/epic-00/US-00-15-web/context.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-15-web/spec.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-15-web/plan.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-15-web/tests.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-15-web/implementation.md, version: 1 }
verdict: PASS
---

# US-00-15-web — Review

## Verdict

PASS — every check passes, each spec AC has a passing test, the two source edits match the plan, and no dialog source changed (AC-7).

## Checks

| Command                                                         | Exit | Result                                                                                                               |
| --------------------------------------------------------------- | ---- | -------------------------------------------------------------------------------------------------------------------- |
| `pnpm db:up`                                                    | 0    | containers up                                                                                                        |
| `pnpm --filter @archipelago/api prisma:generate`                | 0    | generated                                                                                                            |
| `pnpm --filter @archipelago/web prisma:generate`                | 0    | generated                                                                                                            |
| `pnpm format:check`                                             | 0    | All matched files use Prettier code style                                                                            |
| `pnpm turbo run lint typecheck test build`                      | 0    | 12/12 tasks; api 1505 tests, web 279 files / 4180 tests passed                                                       |
| `pnpm --filter @archipelago/web test:int`                       | 0    | 12 files / 257 tests passed                                                                                          |
| plan Checks: `grep getAllByRole('cell')` in `features/projects` | —    | no name-cell read left; `cell[0]` at the "no row clickable" test is Priority, by intent                              |
| plan Checks: `git diff --stat 7f2e51c`                          | —    | 2 source files + 4 specs; `confirm-dialog.tsx`, `archive-project-dialog.tsx`, `unsaved-changes-dialog.tsx` unchanged |

Test file SHA-256: all four match `tests.md`; no test repairs.

## AC coverage

| AC   | Test                                                                                                                                                                                       | Passing          |
| ---- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------------- |
| AC-1 | `project-table.spec.tsx` → "ProjectTable semantics": named en/uk, row header `th scope=row`, name first + Archived badge, Priority/Goals/Actions cells, display rule; moved existing reads | yes              |
| AC-2 | `project-table-fallback.spec.tsx` → "semantics": named en/uk + 4 column headers; no row header, `td` skeletons, `aria-busy`                                                                | yes              |
| AC-3 | `project-table.spec.tsx` → Tab order per row (Archived row has no Edit); no row click, arrow keys move nothing                                                                             | yes              |
| AC-4 | `project-state-actions.spec.tsx` → "Archive dialog focus trap": Tab/Shift+Tab wrap, outside `aria-hidden`, outside `.focus()` pulled back; initial focus on Cancel: existing test          | yes              |
| AC-5 | `unsaved-changes-dialog.spec.tsx` → "focus trap and inert page": same three; initial focus on Stay: existing test                                                                          | yes              |
| AC-6 | existing `project-state-actions`, `confirm-dialog`, `unsaved-changes-dialog`, `use-leave-guard-state`, `leave-guard-provider` specs                                                        | yes (full suite) |
| AC-7 | no dialog source change; new dialog tests green on entry (`tests.md`)                                                                                                                      | yes              |

## Findings

| #   | Severity     | Part        | File:line                                          | Finding                                                                                                                                                                                                                      | Fix                                                                                             |
| --- | ------------ | ----------- | -------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------- |
| F1  | non-blocking | Correctness | `project-table.spec.tsx` (new "semantics" block)   | Spec AC-1 names `th scope="col"`; the new block asserts the column header count/name but not `scope=col` (the frame already has it, unchanged).                                                                              | Optional: assert `scope=col` on the four `columnheader`s when the Goals table copies this test. |
| F2  | non-blocking | Correctness | `project-table.spec.tsx` "makes no row clickable…" | Plan says the row click "keeps focus and URL"; the test asserts URL, no `onclick`, no `tabindex`, not focus. React handlers are not attributes, so `onclick === null` proves little; the URL check carries it.               | None needed now; the Goals table test may assert focus too.                                     |
| F3  | info         | Scope       | `unsaved-changes-dialog.spec.tsx:114`              | An `Outside` button was added to the existing rerender of the close test; needed so the rerender matches the new render tree. Expectation unchanged; this is the test-writer's file (hash matches `tests.md`), not a repair. | —                                                                                               |

Boundaries, security, contract: no BFF, api, session, message or schema change. Patterns: §8 file roles kept (components only, id from `../constants`); §9 no new class set, colour or style; §10 no new string (the name reuses `projects.list.heading`); §12 `pointerEventsCheck: 0` and `waitFor` used. No Next.js API in the diff.

## Promote

- **P1** — `apps/web/docs/patterns/09a-interactive-elements.md`, list after the "Semantics" bullet:
  `- A data table (NFR-005, D-03-08) is a native table named by aria-labelledby the heading of the page or section that shows it (no caption, no new string); headers are th scope="col", the item's name cell is th scope="row" that keeps the look of a body cell (text-left font-normal). Table elements keep their table display: a column is hidden only with hidden sm:table-cell. A row is never clickable and cells have no arrow keys. Loading skeleton cells stay td. (US-00-15-web)`
- **P2** — same file, after the "Keyboard" bullet:
  `- Dialogs are Radix modal (ConfirmDialog); its aria-hidden outside, looped focus trap and pointer block are the accepted inert page, no inert attribute (D-03-08). Every dialog has tests for: initial focus, Tab and Shift+Tab wrap, outside content aria-hidden, an outside .focus() pulled back inside, and focus return on close. (US-00-15-web)`
- Index `apps/web/docs/web-patterns.md`, row 9a, column "Read it when the story…": `adds a button, a link, an input or any focusable element` → `adds a button, a link, an input, any focusable element, a data table or a dialog`.
- Module map: none (no feature, module or contract added).

## For the human

- Look at: `project-table.tsx` (`td` → `th scope="row"`) and `project-table-frame.tsx` (`aria-labelledby`). The look should be unchanged; a quick visual check of the list at 320 px and ≥ 640 px confirms `text-left font-normal` undoes the `th` defaults.
- Residual risk: jsdom proves classes and ARIA, not Safari's table rendering or real keyboard use — covered by US-00-18-ops (NFR-005 Browsers), and the 320 px pass by US-00-16-web.
- The row header's accessible text includes the Archived badge and, below `sm`, the "Goals: 0" line (spec Open points), accepted as drawn.
- Follow-up: the Goals table (US-03-04-web) and Goal dialogs (US-03-07/08-web) apply P1/P2; on Project Details the page title is the Project name, so a table there is labelled by its section heading.
