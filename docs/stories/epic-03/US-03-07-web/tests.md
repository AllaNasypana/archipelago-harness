---
artifact_type: test_report
story: US-03-07-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-03T20:49:00Z
produced_by: test-writer
inputs:
  - { path: docs/stories/epic-03/US-03-07-web/story.md, version: 2 }
  - { path: docs/stories/epic-03/US-03-07-web/spec.md, version: 2 }
  - { path: docs/stories/epic-03/US-03-07-web/plan.md, version: 1 }
  - { path: docs/stories/epic-03/US-03-07-api/spec.md, version: 1 }
---

# US-03-07-web — Tests

Paths under `apps/web/src/`. The BFF is covered by unit and route specs with `fetch` mocked, as for
projects (plan D6). Message strings are literal in the specs (spec → Strings), not read from the
messages files.

## Tests

Level and AC per file; each test name carries its AC tag.

- AC 1,2,3,4,5,6 · component · `features/goals/components/goal-state-actions.spec.tsx`: actions per state (Archive outline + icon only; Restore default + icon only; none for Project archived; both archived → `aria-disabled`, focusable, described by `GOAL_BANNER_ID`, no call); dialog opens on Cancel, Cancel / Esc / outside click → no fetch and focus on Archive, Tab wrap, outside `aria-hidden`, focus pulled back; confirm POST, busy and non-dismissible, close + title focus + no toast, one fetch, 500 alert (en, uk), 500 + Archived → toast, 409 → warning toast after close (en, uk); Restore POST, keepFocus + busy, failure toast, 409 → warning toast with focus kept on the disabled button (en, uk), keyboard
- AC 1,2,5 · component · `archive-goal-dialog.spec.tsx`: title, intro with name, four bullets (en, uk); Cancel focused, outline / default + hidden icon; alert on `hasError`; busy: Cancel `aria-disabled`, Esc ignored
- AC 1,3,4 · component · `goal-details.spec.tsx` (modified): Edit then Archive in the header (en, uk); Completed → Archive; archived → Restore only; both archived → disabled Restore described by the banner; Project archived → no action and an empty `empty:hidden` wrapper; the old "no button" test now expects only Archive; a local render helper adds `QueryClientProvider`
- AC 4 · component · `goal-banner.spec.tsx` (modified): only the both-archived banner has `id` = `GOAL_BANNER_ID`; `components/ui/banner.spec.tsx` (modified): `id` lands on the root, absent by default
- AC 2,3,5,6 · hook · `features/goals/hooks/use-goal-state.spec.tsx`: every row of the spec rules table (done / project_archived / unexpected for archive and restore; 400, 403, 404, 500, network), toast order and focus at toast time, `onCloseFocus` (user close, hook close, no button), lock, no invalidation, 401 x3 redirect, next call dismisses the toast, Activity reset and late outcome dropped
- AC 2,3,5,6 · unit · `features/goals/requests/post-goal-transition.spec.ts`: POST, no body, encoded id; 200 → done; 409 `project_archived`; 401 with / without redirect; other 409, 400, 403, 404, 5xx, bad body, throw → unexpected
- AC 2,3,6 · route · `app/api/goals/[id]/archive/route.spec.ts`, `restore/route.spec.ts`: origin check; body not read; forwarding with token; 200 `{ id }`; failures → `{ code: 'unexpected' }`; 409 `project_archived` passes; other 409 → unexpected; 401 codes; no log
- AC 2,3,6 · unit · `lib/api/call-goal-transition.spec.ts`: request shape, 200 `{ id }` / bad body, token failure, 401 and 409 `project_archived` expected, others unexpected, no retry, no log
- AC 2,3 · unit · `lib/api/archive-goal.spec.ts`, `restore-goal.spec.ts`: each calls `callGoalTransition` with its path
- AC 2,3,6 · unit · `lib/utils/focus-page-title.spec.ts`: focuses `PAGE_TITLE_ID`; none → no throw
- AC 5 · unit · `features/i18n/utils/messages.spec.ts` (existing, unchanged): en / uk parity of the 13 new keys
- AC 5 · manual · M-1 below

## Manual checks

| ID  | AC  | Steps                                                                                                                                                                                                                                                                               | Evidence                                  | Result  |
| --- | --- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------- | ------- |
| M-1 | 5   | `pnpm dev`, sign in, open an Active Goal at a 320 px viewport in `en` and `uk`: no horizontal scroll with Edit + Archive; open the dialog, no horizontal scroll; Tab / Shift+Tab stay inside; Esc returns focus to Archive; confirm lands focus on the title; Restore Goal likewise | screenshots (page, dialog) and step notes | not met |

## Stubs

Created only so tests compile; IMPLEMENTATION fills or replaces each (all throw `not implemented`
except the type and constant lines, which are final).

- `features/goals/types.ts`: `GoalTransition`, `GoalTransitionOutcome`, `PendingGoalCall` appended (final)
- `features/goals/constants.ts`: `GOAL_BANNER_ID` appended (final)
- `lib/utils/focus-page-title.ts`
- `features/goals/requests/post-goal-transition.ts`
- `features/goals/hooks/use-goal-state.ts` (carries the planned return type)
- `features/goals/components/archive-goal-dialog.tsx`, `goal-state-actions.tsx`
- `lib/api/call-goal-transition.ts`, `archive-goal.ts`, `restore-goal.ts` (start with `import 'server-only'`)
- `app/api/goals/[id]/archive/route.ts`, `restore/route.ts` (`POST(request, context?)`)

## Red run

`pnpm --filter @archipelago/web exec vitest run` (all web unit specs), exit 1: 193 failed, 6069
passed, 6262 total. All 193 failures are in the files below; no pre-existing test changed state.

- `use-goal-state.spec.tsx` 36, `goal-state-actions.spec.tsx` 27, `archive-goal-dialog.spec.tsx` 17,
  `post-goal-transition.spec.ts` 21, `call-goal-transition.spec.ts` 27, both route specs 26 each,
  `archive-goal` / `restore-goal` 1 each, `focus-page-title.spec.ts` 2: stub throws
  `not implemented`.
- `goal-details.spec.tsx` 7: no Archive / Restore button yet (`expected [] to deeply equal ['Archive']`,
  `Unable to find ... button "Restore Goal"`, no `empty:hidden` wrapper).
- `goal-banner.spec.tsx` 1: `id` missing on the both-archived banner.
- `banner.spec.tsx` 1: `id` prop not forwarded.

Passes on entry (new regression guards of unchanged behavior, not behavior to build): Banner "has no
id by default". The 34 old `goal-details` tests and 8 old `goal-banner` tests stay green.

Other commands: `pnpm exec tsc --noEmit` in `apps/web` reports one error, `Banner` has no `id` prop
(`banner.spec.tsx`), fixed by plan change #8; `eslint` on the changed files: 0 errors (stub
`_args` warnings only). Not run: integration tests (none planned, D6).

## Notes for IMPLEMENTATION

- `use-project-state.spec.tsx` is unchanged and must stay green after `focusPageTitle` replaces
  `focusProjectTitle`.
- `goal-details-gate.spec.tsx` mocks `GoalDetails`, so it needs no provider.
- Restore failure and 409: the toast is shown before the re-read ends; Archive 409: after it.

## Test file hashes

| Test file                                                             | SHA-256                                                          |
| --------------------------------------------------------------------- | ---------------------------------------------------------------- |
| `apps/web/src/components/ui/banner.spec.tsx`                          | 26c16e6f31f0bef65f73524bbce0ed1a9212cb4f84dc04c4c48bdc636cc5cfd2 |
| `apps/web/src/features/goals/components/goal-banner.spec.tsx`         | f8797c0308b6dbbb305b10665fdfbd74546d219824f3e36d2045e09aca8b9a82 |
| `apps/web/src/features/goals/components/goal-details.spec.tsx`        | 62db490187411cf22a2bfef509075fbe05162cbc0ce5244ed1ffa41286a48022 |
| `apps/web/src/app/api/goals/[id]/archive/route.spec.ts`               | d4aa8cb2e45577e3d1c9a6a12a22bfa76a780ca598f5668aa8ca6375c52afb7f |
| `apps/web/src/app/api/goals/[id]/restore/route.spec.ts`               | d8935c66b252b471658b9d5b4bc66d8177640693ac323439a502e93216da8992 |
| `apps/web/src/features/goals/components/archive-goal-dialog.spec.tsx` | d4d0c053b0bb442b5ef8429d27537b687de0bfd330a6a6319880cc0714c8b40a |
| `apps/web/src/features/goals/components/goal-state-actions.spec.tsx`  | bb01bb59a41b5d65c2cc3bb6987df2b46bbdbf08209b6d3a77b96f344af01479 |
| `apps/web/src/features/goals/hooks/use-goal-state.spec.tsx`           | b7e395c6e331990d3ad782c685ef9e85af1833d0462b42fb09c2548740fec558 |
| `apps/web/src/features/goals/requests/post-goal-transition.spec.ts`   | 0631409ea03e6ae118bc786ac1022784fcf71f3e270b77b74531ee337b638cdd |
| `apps/web/src/lib/api/archive-goal.spec.ts`                           | 4083bb513fa46ddf0ac16a003eb10e2d447f6124f8f6533fd4187b13ec83194f |
| `apps/web/src/lib/api/call-goal-transition.spec.ts`                   | 47d4fe19a63f4e885c3185dcb6f6de4c2a3e3e7e1625883163efdf1476cd26f5 |
| `apps/web/src/lib/api/restore-goal.spec.ts`                           | 9ffd6e3f784d4551b9094a3d8f134aedb3cc784037417eeebf0c3aa9caa1e11a |
| `apps/web/src/lib/utils/focus-page-title.spec.ts`                     | 89d1f2d3dcd71902a75c15cbd97179100514139597e90608c25e01bb14187703 |
