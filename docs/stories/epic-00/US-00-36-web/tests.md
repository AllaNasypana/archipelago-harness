---
artifact_type: test_report
story: US-00-36-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-19T22:23:07Z
produced_by: test-writer
inputs:
  - { path: docs/stories/epic-00/US-00-36-web/story.md, version: 2 }
  - { path: docs/stories/epic-00/US-00-36-web/spec.md, version: 2 }
  - { path: docs/stories/epic-00/US-00-36-web/plan.md, version: 1 }
---

# US-00-36-web — Tests

Paths are under `apps/web/src/`. Offline cases use `new QueryClient({ defaultOptions: QUERY_DEFAULTS })`,
`goOffline()` (TanStack `onlineManager` and `navigator.onLine` both false), a `fetch` that rejects with
`TypeError`, and `resetOnline` in `afterEach`. Hook actions are started with `void` inside `act` and
awaited with `waitFor`: a paused mutation never resolves, so the red run fails at an assertion, not by timeout.

## Tests

| AC | Test file | Test name | Level |
| -- | --------- | --------- | ----- |
| AC-5 | providers/query-provider/index.spec.tsx | runs mutations at once offline instead of pausing them | component, new |
| AC-1, AC-2, AC-3 | features/focus/hooks/use-plan-form.spec.tsx | fails the save at once with the save toast, keeps the values and sends nothing when the connection returns (incl. `handleCancel`) | unit, update |
| AC-1, AC-3 | features/focus/hooks/use-plan-form.spec.tsx | sends a second PUT when the user submits again | unit, update |
| AC-5 | features/focus/hooks/use-plan-form.spec.tsx | saves a changed edit once online under the shared defaults | unit, update |
| AC-1, AC-2, AC-3 | features/contributions/hooks/use-contribution-form.spec.tsx | fails at once inside the dialog, keeps the values and sends nothing when the connection returns | unit, update |
| AC-2 | features/contributions/hooks/use-contribution-form.spec.tsx | asks before any exit but Cancel, which leaves without a question | unit, update |
| AC-1, AC-3 | features/contributions/hooks/use-contribution-form.spec.tsx | sends a second save when the user submits again | unit, update |
| AC-1, AC-3 | features/goals/hooks/use-update-progress-form.spec.tsx | fails at once without a page re-read, keeps the values and sends nothing when the connection returns | unit, update |
| AC-2 | features/goals/hooks/use-update-progress-form.spec.tsx | keeps the guard armed: Cancel leaves without a question, Dismiss asks | unit, update |
| AC-1, AC-3 | features/goals/hooks/use-update-progress-form.spec.tsx | sends a second PATCH when the user saves again | unit, update |
| AC-4 | features/projects/hooks/use-project-state.spec.tsx | fails Archive at once with the alert in the open dialog, no re-read, and sends nothing when the connection returns | unit, update |
| AC-4 | features/projects/hooks/use-project-state.spec.tsx | accepts a second Archive after the failure and sends it | unit, update |
| AC-4 | features/projects/hooks/use-project-state.spec.tsx | fails Restore at once with the destructive toast, no re-read, and sends nothing when the connection returns | unit, update |
| AC-4 | features/goals/hooks/use-goal-state.spec.tsx | fails %s at once with the alert in the open dialog (archive, complete), second call sends | unit, update |
| AC-4 | features/goals/hooks/use-goal-state.spec.tsx | fails %s at once with the destructive toast (restore, reopen), second call sends | unit, update |
| AC-4 | features/contributions/hooks/use-restore-contribution-state.spec.tsx | fails Restore %s at once with the destructive toast, no re-read, the focus kept (goal, project) | unit, update |
| AC-4 | features/auth/hooks/use-log-out.spec.tsx | fails at once with the unexpected toast, stays on the page and sends nothing when the connection returns | unit, update |
| AC-4 | features/auth/hooks/use-log-out.spec.tsx | sends a second sign-out when the user logs out again | unit, update |
| AC-5 | the four existing online-failure specs of plan row "kept" (project, goal, restore, update-progress) | unchanged, still pass | unit, existing |
| AC-1…AC-4 | real browser | deferred, see below | manual, deferred |

"update" = a new `describe` added to an existing file. Existing cases are untouched; no existing test
needed a new expectation (`navigator.onLine` is `true` in jsdom).

## Stubs

None (the change is one config key and four inline guards; no signature to stub).

Test-only support changed:
- `test/offline.ts` (new): `goOffline`, `goOnline`, `resetOnline`, `networkDown`, `writeCalls`, `flush`.
- `test/contribution-form-harness.tsx`: `renderAddContribution` takes an optional `defaultOptions`
  (default unchanged), so the dialog can run under `QUERY_DEFAULTS`. Not listed in the plan; needed
  because the harness builds its own client.
- Existing `renderForm` / `renderState` / `renderOwner` / `renderLogOut` helpers of the specs gain an
  optional `defaultOptions` argument, default unchanged.

## Red run

`pnpm exec vitest run` on the 8 spec files, `apps/web`: exit 1, 20 failed, 318 passed (338). Each fails
at its first awaited assertion (the failure is never shown: the mutation is paused offline).

- query-provider: `mutations` default `{}` → expected `{ networkMode: 'always' }`.
- use-plan-form (2): `toast.getToasts()` length 0 → 1; `isSaving` true → false.
- use-contribution-form (3): `findByRole('alert')` not found.
- use-update-progress-form (3): `hasSaveFailed` false → true (`waitFor`).
- use-project-state (3): `hasArchiveError` false → true; Restore `showMock` 0 calls → 1.
- use-goal-state (4, `it.each`): `hasDialogError` false → true; `showMock` 0 calls → 1.
- use-restore-contribution-state (2, goal/project): `showMock` 0 calls → 1.
- use-log-out (2): `showErrorToast` 0 calls → 1.

`node scripts/pattern-check.mjs --gate`: nothing found. eslint on the 10 files: no output; `tsc --noEmit`: no output.

## Green on entry

Not a re-entry. By design one new case passes now: use-plan-form "saves a changed edit once online under
the shared defaults" (AC-5) guards that online behaviour does not change; it cannot fail before the code.
The queries half of AC-5 is the existing query-provider case.

Not testable at this level (no red test): the `navigator.onLine`-true branch of the four re-read guards
is covered by the four existing online-failure specs, which must stay green.

## Deferred manual checks

| AC | Steps | Expected | Evidence to capture |
| -- | ----- | -------- | ------------------- |
| AC-1, AC-2, AC-3 | Sign in; open a Weekly Plan edit, change a number; DevTools → Network → Offline; press Save Changes. Repeat for Add Contribution (dialog) and Update Progress (dialog). Then set Network back to No throttling | Each fails at once with its failure toast or in-dialog banner, no page load, values kept, Cancel leaves, other exit asks; after Online no POST/PUT/PATCH/DELETE appears | Network panel per action (filter Fetch/XHR) |
| AC-4 | Offline: Archive a Project (dialog), Restore a Goal from a Contribution row, Log out; then Online | Each fails at once (dialog alert or destructive toast), page not reloaded, action can be run again; no write request after Online | Network panel per action |
| R7 (Open points) | Offline: open Verify email page; dismiss the unverified-email banner | Both end at once in their failure state, nothing is sent later | Screenshot + Network panel |
| Pre-existing | Offline, focus the window with no dialog or changed form open | A full page load may happen (focus re-read, out of scope); record apart | Note |

## Test file hashes

| Test file | SHA-256 |
| --------- | ------- |
| providers/query-provider/index.spec.tsx | 0113163e02f66f44aea39ff5050c2e81aae907e5390c91e1b5da6b4fcac52a21 |
| test/offline.ts | e9318fb0f034362f847e1285d226b135f25d379f41dd390360e7b21f7aef7666 |
| test/contribution-form-harness.tsx | 802d0a64bdc768e95550c1fb0ebdb5fb35b7d3a934197d080ecae2d87f5d6f95 |
| features/focus/hooks/use-plan-form.spec.tsx | 4e63218d97dda9b9bd4debe76f01249f37b506f4e1dc5cbaa946fc63a2e2583b |
| features/contributions/hooks/use-contribution-form.spec.tsx | c2e70757dc3359762be8f0efba8c3ee8ca04d92e9a1ea9ee12ec959ae1e2f966 |
| features/goals/hooks/use-update-progress-form.spec.tsx | 37d4acf2b37ffe4ed645387336955d1354d0be53a43a638340b74cbbc75bac9d |
| features/projects/hooks/use-project-state.spec.tsx | 117771c21b144559133de0b64f29036bc092ecf294d6cde3d7aa4c6e7773706c |
| features/goals/hooks/use-goal-state.spec.tsx | 2cbd35cab844110965067e23a8495048c87628c2151af1aeb2a6a1961e39e895 |
| features/contributions/hooks/use-restore-contribution-state.spec.tsx | 5677a4bbe3bc0af9775f29623ed04e11f2c470bf27fbec097797c75428b060dd |
| features/auth/hooks/use-log-out.spec.tsx | c88f4c5e94be88a61088366542907366d178dcaf58eb9a8d89881c5461779f33 |
