---
artifact_type: specification
story: US-06-31-web
layer: web
version: 2
status: APPROVED
updated_at: 2026-12-22T19:49:20Z
produced_by: spec-writer
risk: normal
inputs:
  - { path: docs/stories/epic-06/US-06-31-web/story.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-31-web/context.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-31-web/clarification.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-09-web/spec.md, version: 6 }
feedback:
  - { at: 2026-12-22T19:48:19Z, from: SPEC_REVIEW, key: changes_required }
---

# US-06-31-web — Make the hold-release test of the carried draft wait for the release

## Summary

One component test reads the release of the page re-read hold before it lands and fails at random.
That assertion, and every other one in the same file that reads a change of the hold, waits for the
change and still fails when it never comes. Only a test file changes; the product behaves correctly.

## Terms

- **Test file:** `apps/web/src/features/focus/components/week-tab-gate/weekly-plan-create.spec.tsx`.
- **Hold-release test:** its test "holds it after the first edit and releases it when the edit is
  undone (AC-2)".
- **F10:** the finding of `docs/stories/epic-06/epic-review.md`, quoted in `context.md`.
- **Old / new version:** the test file at the base commit 9eb48b2 / with this story's change.
- "(AC-n)" inside a quoted test title belongs to an earlier story, not to this spec.

## Acceptance criteria

- **AC-1** Given the hold-release test, when the release lands shortly after the last key, then the
  test waits for it and passes; when the hold is set but never released (a local change, not
  committed), then the test fails on its last assertion, the release, after the two before it (not
  held at first, held after the first edit) have passed. _(F10; D-05-19; AGENTS.md §5.2 Tests)_
- **AC-2** Given the `isHeld()` assertions of the test file, then each one that reads a change of the
  hold made by an edit, a click or a re-render waits for it, and each one that reads a hold still
  set, never set or at first render stays synchronous, as listed in Design → Assertions; the result
  is recorded per assertion. No case is removed or skipped, no expected value and no test title
  changes. _(F10; C1)_
- **AC-3** Given the hold-release test repeated under parallel load, then the old version fails at
  least once on the release assertion and the new version, under the same load and the same number of
  runs, never fails; both counts of runs and failures are recorded. _(F10, Probe)_
- **AC-4** Given `pnpm turbo run test --force --continue` run at least 10 times in a row from the
  repository root, then no test of the test file fails in any run; the exit code and the web test
  counts are recorded for each run. _(F10)_

## Out of scope

- Product code: the plan form, its hooks and the hold. BR-021, FR-029, WF-AC-21, D-05-19 and D-06-32
  are behaviour this story consumes unchanged, so the US-06-30-ops results stay valid.
- `isHeld()` assertions in other test files.
- A failure of a test of another file in a run of AC-4: reported with its file and title, not fixed
  here; it does not fail AC-4 and the count goes on. A failure in the test file is Tests → "A failure
  in the test file".
- Vitest configuration: no `retry`, no changed timeout.

## Design — web

**Files.** Changed: the test file only. Nothing of the local change (AC-1) or of the repeat (AC-3) is
committed or left in the working tree.

**Route, Components, Form, UI states, Design, Strings, BFF and data, Accessibility:** no change.

### Assertions

A waiting assertion uses the idiom the file already has, `await waitFor(() => expect(isHeld()).toBe(…))`,
with the default timeout: no helper, no option. Line numbers are in `context.md` → "Every
`isHeld()` assertion of the test file"; here a row is named by its test and the action before it.

| Test | After | Expects | Kind | Result |
| --- | --- | --- | --- | --- |
| "holds the page re-read while the form is open and releases it on Cancel (AC-6)" | Create | true | change | waits |
| same | Cancel | false | change | waits |
| "refreshes the page once on a 201, stays Saving, shows no notification (AC-3)" | Confirm stored | true | still set | stays |
| "moves the focus to the page title once the confirmed view replaces the form (AC-3)" | the confirmed view replaces the block | false | change, on unmount | waits |
| "keeps the form and refreshes nothing on a failed save (AC-4)" | Confirm failed | true | still set | stays |
| "re-reads the Goals once, keeps the draft and shows no toast (AC-4)" | Confirm refused, new Goals rendered | true | still set | stays |
| "Cancel from the carried draft shows the Empty state with Create and Carry Forward Last Plan, in this order, and focuses Create in %s (AC-4)" | Cancel, untouched page-opened draft | false | never set | stays |
| "Carry Forward Last Plan opens the carried draft again with banner, Start from Empty Plan and rows, focus on Add a goal, no request (AC-4)" | Carry Forward Last Plan | true | change | waits |
| hold-release test | first edit | true | change | waits |
| same | edit undone | false | change (the failing one) | waits |
| "holds it while Confirm is in flight (AC-1)" | Confirm | true | change | already waits, unchanged |
| "holds it in a form opened by a click: Carry Forward Last Plan and Start from Empty Plan (AC-3, AC-4)" | first Cancel, untouched page-opened draft | false | never set | stays |
| same | Carry Forward Last Plan | true | change | waits |
| same | second Cancel | false | change | waits |
| same | Start from Empty Plan on a click-opened draft | true | still set | stays |

The four assertions made with no user action before them (first render) stay synchronous.

**Reasons**, recorded with each result:

- _change waits:_ the hold is on while any owner has it (`setRereadHold`,
  `lib/utils/page-reread-store.ts`), and it moves in effects after the action. In the
  hold-release test both owners of "Owners of the hold" are the reason. In the other "change" rows no
  leave guard is armed when the change is read, and the reason is the effect of `useRereadHold`, or its
  cleanup on unmount; Cancel also awaits `leave()` first (`handleCancel`,
  `features/focus/hooks/use-plan-form.ts`).
- _still set / never set stays:_ a wait passes on its first look, proves no more than today, and
  would hide a wrong value that corrects itself later.

**Owners of the hold.** The hold-release test has two, and the hold ends only when both let go:

| Owner | Sets it on the first edit | Releases it on the undo |
| --- | --- | --- |
| leave guard: `syncHold` in `providers/leave-guard-provider/use-leave-guard-state.ts`, called through `useUnsavedChangesGuard` (`hooks/use-unsaved-changes-guard.ts`) | first, in a layout effect (`arm`) | when its `leave()` has stepped back in the history: `popstate`, then one macrotask (`popSentinel`) |
| block: `useRereadHold` (`hooks/use-reread-hold.ts`) in `useWeeklyPlanCreate` (`features/focus/hooks/use-weekly-plan-create.ts`) | after it: the `onDirtyChange` effect of `usePlanForm`, `setGuard`, a render, then its own effect | through the same chain |

The guard holds on purpose while it steps back (D-05-19; the comment on `syncHold`), so the late
release is no product defect. In the three probe runs of `spec-review.md` (not under load) the guard
let go last; that order is not proven under load, and the wait does not depend on it.

**Order that must stay.** A wait for a release proves it only when the hold was seen set before.
In the hold-release test, in the Create → Cancel test and in the click-opened test, the "true"
assertion stays, and stays before the action that releases. In the confirmed-view test no such
assertion exists and none is added: the open Create form holds (`isHeldBlock`,
`features/focus/utils/create-guard.ts`).

**No false release.** In the hold-release test `retype` clears, then types `60`. `planChangeOf`
(`features/focus/utils/plan-change.ts`) finds the empty field and `6` changed against the carried
`60` (`CARRIED` in the test file), so both owners hold until the `0` is typed. Then the guard drops
its hold (`disarm`, the effect's cleanup) and takes it again (`leave()`) within one run of layout
effects, while the block still holds: its release comes in a later effect. The wait after the undo
therefore cannot catch a passing release.

## Tests

Levels per ADR-001 (Decisions 1, 2): component tests in jsdom.

| Case | Level | The test asserts |
| --- | --- | --- |
| AC-1: release lands late | component | the hold-release test passes: not held, held after the first edit, released after the undo; one pass does not show a late release, the evidence is the AC-3 comparison |
| AC-1: hold set, never released | component, run once with the local change | the hold-release test, run alone, fails on the release assertion and on no earlier one |
| AC-2: "change" rows | component | each named test passes with its wait and the same expected value |
| AC-2: "still set", "never set", first render | component | the existing tests pass with these assertions unchanged; the diff of the test file touches only the rows marked "waits" |
| AC-3 | component, repeated by command | old version: at least 1 failure, on the release assertion; new version: 0 failures; same command, load and number of runs |
| AC-4 | full unit run, by command | at least 10 runs in a row with no failure in the test file; exit code and web counts per run |

- AC-1, negative: the hold lives in a module-level store (`lib/utils/page-reread-store.ts`), so
  depending on where the local change is made, a hold that is never released can leak into the next
  test of the file. The test therefore runs alone (by its name), so that no earlier assertion fails
  instead.
- AC-3: if the old version does not fail, the load or the number of runs is raised and **both**
  versions run again with the new values.
- **A failure in the test file** (AC-4) breaks the row of runs, whichever test it is; its title and
  cause are recorded.
  - Cause in an assertion marked "waits": corrected there, within AC-2, by the stage that may edit the
    test (stage-contract → Test repairs); any other stage returns `CHANGES_REQUIRED` + `test_gap`. The
    count starts again from zero.
  - Any other cause outside product code (another line of the test file, shared test setup, a time limit): the stage changes nothing for it and returns
    `CHANGES_REQUIRED` + `specification_gap` with the title and the cause. This spec is revised before
    the diff grows; then the count starts again from zero.
  - A cause in product code: `BLOCKED` (this story changes no product code).
- All counts are recorded in the artifact of the stage that makes the run. No check is deferred to
  the epic's verification pass, and none needs a browser.

## Open points

For PLANNING:

- The load and the number of runs of AC-3 (F10's probe: 2400 runs, 16 parallel processes, 153 late
  releases), and how the throwaway copy resolves the test file's relative imports and Vitest's
  `include` while leaving nothing in the tree.
- The local change of AC-1: it must stop the release only, not the setting of the hold; keeping the
  hold of one owner is enough. Stages may not use `git restore` or `git stash`, so it is undone by
  hand or made in a copy.
- Which stage edits the test file. The deliverable is a test, which TEST_FIRST writes, while
  IMPLEMENTATION may only repair a test technically (stage-contract → Test repairs); the red run is
  the old version under AC-3.
- The per-assertion record of AC-2 may refer to the table above; it states the result found, not
  only the plan.

For the story commit: trailers `Story: US-06-09-web` and `Defect: escaped`, no `Missed-by`.

## Feedback addressed

| Finding | Change |
| --- | --- |
| F1 | Design → Assertions: new "Owners of the hold" names the leave guard and the block, who sets the hold first and what each release waits for; Reasons and "No false release" rest on both. Table results, waits and ACs unchanged |
| F2 | Out of scope covers tests of other files only; Tests → "A failure in the test file" gives the outcome per cause, so AC-2's limit on the diff and AC-4 agree |
| F3 | Tests, "AC-1: release lands late" names the AC-3 comparison as its evidence |
