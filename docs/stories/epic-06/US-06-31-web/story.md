---
id: US-06-31-web
epic: EPIC-06
layer: web
title: Make the hold-release test of the carried draft wait for the release
risk: normal
depends_on: US-06-09-web
brd_refs: [FR-029, BR-021]
epic_refs: [WF-AC-21, D-05-19, EPIC_REVIEW F10]
version: 2
---

# US-06-31-web — Make the hold-release test of the carried draft wait for the release

**As** the owner **I want** the test of the carried draft's re-read hold to wait for the release it
checks **so that** CI on `dev` fails only for a real defect.

- **AC-1** Given the test "holds it after the first edit and releases it when the edit is undone",
  when the release lands shortly after the last key, then the test waits for it and passes; when the
  hold is never released (a local change, not committed), then the test fails on that assertion.
  _(epic review F10; D-05-19; AGENTS.md §5.2, Tests)_
- **AC-2** Given every other `isHeld()` assertion of `weekly-plan-create.spec.tsx` that follows an
  edit or another user action, then each is checked for the same early read and the result is
  recorded per assertion: one that reads a change of the hold made by an edit, a click or a re-render
  waits for it, one that reads a hold that is still set or was never set stays as it is. No case is
  removed or skipped and no expected value changes. _(epic review F10; clarification C1)_
- **AC-3** Given the hold-release test repeated many times under parallel load, then the old version
  fails at least once and the new version, under the same load and the same number of runs, never
  fails; both counts are recorded. _(epic review F10, Probe)_
- **AC-4** Given no Turborepo cache is used, when `pnpm turbo run test --force --continue` runs at
  least 10 times in a row from the repository root (api and web together), then no test of
  `weekly-plan-create.spec.tsx` fails in any run; the exit code and the web test counts are recorded
  for each run. _(epic review F10)_

UI: no new state, no mockup. Corrections: none. Strings: none.

Notes:

- **Area:** feature `focus`, one test file,
  `apps/web/src/features/focus/components/week-tab-gate/weekly-plan-create.spec.tsx`. Test only: the
  plan form, its hooks and the hold do not change, so the results of US-06-30-ops stay valid.
- **Cause (epic review v3, F10):** line 1335 reads the hold right after the last key, but the release
  passes through a chain of effects (`onDirtyChange`, `setGuard`, `useRereadHold`) and can land one
  task later. In the review's probe the hold was still set at the assertion in 153 of 2400 runs under
  load; it was released within 2 ms every time. The product behaves correctly.
- **Where to look for AC-2:** line 1332 (held after the first edit) has the same chain. An assertion
  that the hold is still set, or was never set, must not simply become a wait: a wait passes on its
  first look and would hide a later wrong change.
- **Why 10 full runs and the load repeat:** the uncached full runs recorded lately failed here 4
  times in 18 (US-06-27-ops review 2 of 7, US-06-29-api implementation 0 of 4 and review 1 of 4, epic
  review v3 1 of 3), so 4 clean runs in a row happen with the defect present. AC-3 is the check that
  tells the old test from the new one, and gives `TEST_FIRST` its red run. `PLANNING` sets the
  number of repeats and the load; the repeat uses a throwaway copy or command, nothing of it is
  committed.
- **A fix of an accepted story:** its commit carries `Story: US-06-09-web` and `Defect: escaped`
  (AGENTS.md §8). No `Missed-by`: the review names no stage.
- "(AC-2)" in the test's name is AC-2 of the US-06-09-web `spec.md` (the re-read of an untouched
  draft), not a criterion of this story; the name stays.
- **Out of scope:** `isHeld()` assertions in other test files. A failure of another test in one of the
  runs is reported, not fixed here.
