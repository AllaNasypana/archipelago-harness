---
artifact_type: test_report
story: US-00-15-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-11-30T14:40:00Z
produced_by: test-writer
inputs:
  - { path: docs/stories/epic-00/US-00-15-web/story.md, version: 2 }
  - { path: docs/stories/epic-00/US-00-15-web/spec.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-15-web/plan.md, version: 1 }
---

# US-00-15-web — Tests

Paths are under `apps/web/src/`. All tests extend existing specs (plan rows 3-6); no stub, no new file.

## Tests

| AC | Test file | Test name | Level |
| -- | --------- | --------- | ----- |
| AC-1 | features/projects/components/project-table.spec.tsx | "is named by the en/uk page title"; "makes the name cell ... a row header"; "starts each row header with the Project name ... Archived badge"; "keeps Priority and Actions as cells and Goals hidden ... th and td"; "gives no table element a display utility ..." | component |
| AC-1 | same (existing reads moved to `rowheader` / `cell[1]`) | "keeps the given order ..."; the five "Goals count under the name below sm" cases | component |
| AC-2 | features/projects/components/project-table-fallback.spec.tsx | "is named by the en/uk page title with four column headers"; "has no row header: skeleton cells stay td, and aria-busy is kept" | component |
| AC-3 | project-table.spec.tsx | "visits the name link, View, then Edit of each row with Tab ..."; "makes no row clickable and moves nothing with the arrow keys" | component |
| AC-4 | features/projects/components/project-state-actions.spec.tsx | "wraps Tab ... and Shift+Tab ..."; "hides everything outside the dialog ..."; "does not keep the focus on a control outside the dialog" (focus on Cancel on open: existing test) | component |
| AC-5 | components/ui/unsaved-changes-dialog.spec.tsx | same three cases (focus on Stay on Page on open: existing test); an `Outside` button is added to the render | component |
| AC-6 | existing specs | not edited; run in the full suite, pass | component / unit |
| AC-7 | dialog sources | no test; see Green on entry | n/a |

## Stubs

None.

## Red run

`pnpm exec vitest run` in `apps/web` (full suite): exit 1; 13 failed, 4167 passed; only the files above fail.

- project-table.spec.tsx, "is named by the en/uk page title": no `table` named "Projects"/"Проєкти" (no `aria-labelledby`).
- project-table.spec.tsx, "makes the name cell ...", "starts each row header ...", "keeps the given order ...", the four "Goals count" cases that read the name cell: no `rowheader` (name cell is `td`).
- project-table.spec.tsx, "keeps Priority and Actions ..." and "hides the Goals header and cells ...": `cell[1]` is still Priority, Goals not yet there (row header missing).
- project-table-fallback.spec.tsx, "is named by the en/uk page title ...": no named `table`.

## Green on entry

Expected under AC-7 (the delivered code is the unit under test); all assert behavior that already holds.

- project-table-fallback.spec.tsx "has no row header ...": the skeleton cells are already `td`; guards the later change.
- project-table.spec.tsx "gives no table element a display utility ...", "visits the name link, View, then Edit ...", "makes no row clickable ...": AC-1 display rule and AC-3 already hold; they guard the `td` -> `th` edit.
- project-state-actions.spec.tsx (3 cases) and unsaved-changes-dialog.spec.tsx (3 cases): Radix `FocusScope` loop, `hideOthers` and the focus pull-back work in jsdom, so no dialog source changes (AC-7). The outside `.focus()` check ran with the primary method (plan Decisions, F4); no fallback and no unverified item.
- The `aria-hidden` check on Project Details uses the outside Archive button and the h1 (each has an `aria-hidden` ancestor-or-self), not every `body` child: the Toaster's `aria-live` region keeps its container visible (Radix skips live regions). Focus guards and live regions are excluded.

## Test file hashes

| Test file | SHA-256 |
| --------- | ------- |
| apps/web/src/features/projects/components/project-table.spec.tsx | bd044cf93c46b52255302838760b13c228452fc41b10de73b8005744827d76f2 |
| apps/web/src/features/projects/components/project-table-fallback.spec.tsx | c48483bc2b74c7699fc902251307af3f9d12b9259510ea52924afe705a8aa743 |
| apps/web/src/features/projects/components/project-state-actions.spec.tsx | de5a0e0e31a3579e5719cc8108c9b0ae96e819494a49acf8a17de9e1fc12b06a |
| apps/web/src/components/ui/unsaved-changes-dialog.spec.tsx | f3c250dfd4d48eec7239d7af98e483e359b041610a38e43186ef58436d499eb9 |
