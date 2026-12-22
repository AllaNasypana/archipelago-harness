---
artifact_type: context
story: US-06-31-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-22T19:39:12Z
produced_by: context-builder
inputs:
  - { path: docs/stories/epic-06/US-06-31-web/story.md, version: 2 }
rules:
  - { path: AGENTS.md, commit: ad76d6fa7c15 }
  - { path: apps/web/AGENTS.md, commit: f50d890b4edd }
  - { path: apps/web/docs/web-patterns.md, commit: ad76d6fa7c15 }
  - { path: apps/web/docs/patterns/08-file-roles.md, commit: 103ee8ea68fd }
  - { path: apps/web/docs/patterns/12-tests.md, commit: 7fb603e2697f }
  - { path: apps/web/docs/patterns/13-browser-navigation.md, commit: 7fb603e2697f }
  - { path: docs/architecture/module-map.md, commit: 7fb603e2697f }
---

# US-06-31-web — Context

## Story in one line

One component test reads the release of the page re-read hold too early and fails at random; it must
wait for the release and still fail when the hold is never released. Only
`weekly-plan-create.spec.tsx` changes.

## Sources

No cross-cutting BRD row applies (forms, dialogs, visible elements, errors, data changes, logs): the
story changes no screen, text, request or product code.

### docs/product/archipelago-business-requirements.md

#### BR-021

> - **Rule:** Entering an unplanned current/future week prefills a client-only draft from the **immediately preceding** week's Current Plan (Goals + allocations); if that week has no confirmed plan, the draft is empty (older weeks not searched). Ineligible carried Goals stay visible with a warning and must be removed/replaced before first confirmation. Nothing is persisted or auto-confirmed.

#### FR-029

>   - Given the previous week has a Current Plan, when an unplanned current/future week is opened, then its Goals and allocations prefill an unsaved draft labelled with the source week/version.

### docs/epics/EPIC-06_Weekly_Focus_Planning.md

#### WF-AC-21

> - **WF-AC-21:** Carry Forward uses the immediately preceding week's latest confirmed plan.

### docs/adr/ADR-001-web-testing.md

#### Decision 1

> 1. **Vitest + Testing Library** for unit, hook and component tests in `apps/web`.
>    - Same runner, versions and conventions as `apps/api`: `*.spec.ts(x)` next to the code,
>      Vitest globals, `pnpm test`.

#### Decision 2 — components

> - components with behavior (validation messages, disabled states, empty/error states),
>      queried by role and accessible name, not by CSS class;

### docs/stories/epic-05/decisions.md

#### D-05-19

> - **Decision:** The `router.refresh()` of a re-read is held while the tab has unsaved changes
>   (the leave guard armed), any modal dialog is open (a form or a confirmation), or a mutation or
>   a hook's own re-read is pending; it runs once when all of them have ended. TanStack queries are
>   not held.

### docs/stories/epic-06/decisions.md

#### D-06-32

> - **Decision:** US-06-08-web measures a changed plan form against the rows the form opened with
>   (Create: none; Edit: the opened version) and adds no input for pre-filled rows. US-06-09-web
>   (Carry Forward) passes the carried rows as that opening and delivers and tests that an untouched
>   carried draft asks nothing on leaving (FR-050; README → Carry Forward).

### docs/stories/epic-06/epic-review.md

#### F10

> | F10 | blocking (was non-blocking) | Checks    | `apps/web/src/features/focus/components/week-tab-gate/weekly-plan-create.spec.tsx:1335`, "holds it after the first edit and releases it when the edit is undone" (US-06-09-web) | Fails at random in uncached full runs: 1 of 3 here, 1 of 4 in the US-06-29-api review, 2 of 7 in the US-06-27-ops review. v2 could not reproduce it and did not know the cause; both have changed, and a failing check blocks (`AGENTS.md` §5.2). The test reads the hold right after the last key, but the release passes through a chain of effects (`onDirtyChange`, `setGuard`, `useRereadHold`) and can land one task later. See "Probe" below | **Add a web story**, test only: wait for the release at line 1335, and check the other synchronous `isHeld()` assertions that follow an edit (line 1332 has the same chain). The test must still fail when the hold is never released. Done when several `pnpm turbo run test --force` runs in a row pass. Trailers `Story: US-06-09-web`, `Defect: escaped`. No plan form code changes, so the US-06-30-ops results stay valid |

#### Probe (F10)

> **Probe (F10).** A throwaway copy of the test outside the repository ran 2400 times under load (16 parallel processes) and polled the hold after the last key. In 153 runs the hold was still set at the point of the assertion. It was released within 2 ms every time and never stayed set.

## Existing code

Paths are under `apps/web/src/`; the test file is
`features/focus/components/week-tab-gate/weekly-plan-create.spec.tsx`.

| What | Where | Use |
| --- | --- | --- |
| `isHeld()` | test file, line 113 | reads `getRereadSnapshot().isHeld` once, no wait |
| `retype(user, value)` | test file, line 1157 | `clear`, then `type` in the Read books field; every value on the way to `15` or `60` differs from the carried `60`, so the hold changes once per call |
| Wait idiom | test file, line 1345; `components/ui/dialog-overlay/index.spec.tsx`, lines 45, 60 | `await waitFor(() => expect(isHeld()).toBe(…))`; `waitFor` is already imported |
| The hold | `hooks/use-reread-hold.ts`, `lib/utils/page-reread-store.ts` | set and released in a `useEffect`; the store itself is synchronous |
| Who holds | `features/focus/utils/create-guard.ts` (`isHeldBlock`), `features/focus/hooks/use-weekly-plan-create.ts` | an untouched page-opened carried draft does not hold; an edited, saving or click-opened form does |
| Path of an edit | `features/focus/hooks/use-plan-form.ts` → `use-weekly-plan-create.ts` | `isDirty` → effect calls `onDirtyChange` → `setGuard` → render → effect of `useRereadHold` |
| Path of Cancel, Start from Empty Plan | same hooks (`handleCancel`, `startEmpty`) | `await leave()` first, then the block changes |
| Path of Create, Carry Forward Last Plan | `use-weekly-plan-create.ts` (`open`, `carryForward`) | the click sets the block; then the effect of `useRereadHold` |
| Vitest config | `apps/web/vitest.config.ts` | no `retry`; includes only `src/**/*.spec.{ts,tsx}` and `next.config.spec.ts`. The test file has relative imports, so a throwaway copy (AC-3) must resolve them; a copy left in the tree blocks the stage |
| Expected behaviour of the hold | US-06-09-web `spec.md` → Re-read (Held, Hold ends); Tests → "Re-read hold" | consumed unchanged; no endpoint, error or vector set is involved |

### Every `isHeld()` assertion of the test file (input for AC-2)

Read from the code, not measured. The hold's value before the action shows what a wait would prove.

| Line | Expects | After | Value before | Kind |
| --- | --- | --- | --- | --- |
| 152, 203, 589, 1329 | false | first render only | false | no user action: outside AC-2 |
| 206 | true | Create | false | change |
| 209 | false | Cancel | true | change |
| 278 | true | Confirm stored (`201`) | true | still set |
| 295 | false | the confirmed view replaces the block (`rerender`) | true | change, on unmount |
| 358 | true | Confirm failed (`500`) | true | still set |
| 385 | true | Confirm refused (`409`), new Goals rendered | true | still set |
| 818 | false | Cancel on an untouched page-opened draft | false | never set |
| 859 | true | Carry Forward Last Plan, after a wait for the focus | false | change |
| 1332 | true | first edit | false | change, path of an edit |
| 1335 | false | edit undone | true | change, path of an edit: the failing line |
| 1345 | true | Confirm in flight | false | change, already waits |
| 1352 | false | Cancel on an untouched page-opened draft | false | never set |
| 1355 | true | Carry Forward Last Plan | false | change |
| 1357 | false | Cancel | true | change |
| 1362 | true | Start from Empty Plan on a click-opened draft, after a wait for the empty form | true | still set |

- A wait at 1335 proves the release only because 1332 has seen `true` before the undo: 1332 must stay
  before it.
- A wait on a "still set" or "never set" row passes on its first look and proves no more than today.

## Answered by the repository

| # | Question | Answer | Source |
| --- | --- | --- | --- |
| R1 | Is the late release a product defect? | No: released within 2 ms every time, never stayed set | F10, Probe |
| R2 | May the plan form, its hooks or the hold change? | No, test only; the US-06-30-ops results then stay valid | story Notes, Area; F10 |
| R3 | Which local change makes AC-1 fail, and which load and number of repeats does AC-3 use? | `PLANNING` sets the load and the repeats; the local change is not committed | story AC-1, Notes |
| R4 | Another test fails in one of the 10 runs? | Reported, not fixed here; AC-4 is about this test file, and the exit code is recorded | story AC-4, Out of scope |
| R5 | `isHeld()` in other files (`use-weekly-plan-create.spec.tsx`, `weekly-plan-edit.spec.tsx`)? | Out of scope | story, Out of scope |
| R6 | Does "(AC-2)" in the test's name change? | No, it is AC-2 of US-06-09-web | story Notes |
| R7 | Browser check? | None: the test runs in jsdom | ADR-001 Decision 1 |
| R8 | Commit trailers | `Story: US-06-09-web`, `Defect: escaped`, no `Missed-by` | story Notes; AGENTS.md §8 |

## Questions for the human

### Q1 [acceptance] — not blocking

- **Question:** AC-2 makes an assertion wait when it "reads a change that can land later". Lines 206,
  209, 295, 859, 1355 and 1357 read a change made by a click or a re-render, not by an edit, and F10
  records no failure on them. Do they wait too, or only 1332 and 1335?
- **Why it matters:** it decides whether two or up to eight assertions change, and what the
  per-assertion record gives as the reason.
- **Recommended:** every row of kind "change" waits. The hold always moves in an effect after the
  action, Cancel also awaits `leave()`, and a wait still fails when the change never comes. "Still
  set" and "never set" rows stay as they are.

## Needs an ADR

None.

## Drift

None.

## Mockups (web)

None: no visible change.
