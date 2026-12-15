---
artifact_type: test_report
story: US-05-03-web
layer: web
version: 2
status: APPROVED
updated_at: 2026-12-12T20:06:38Z
produced_by: test-writer
inputs:
  - { path: docs/stories/epic-05/US-05-03-web/story.md, version: 2 }
  - { path: docs/stories/epic-05/US-05-03-web/spec.md, version: 4 }
  - { path: docs/stories/epic-05/US-05-03-web/plan.md, version: 1 }
  - { path: docs/stories/epic-05/US-05-03-api/spec.md, version: 2 }
feedback:
  - { at: 2026-12-12T20:05:43Z, from: REVIEW, key: test_gap }
---

# US-05-03-web — Tests

Paths are under `apps/web/src/`. Test seam for every page re-read (hook and dialog specs): the
mocked `router.refresh` returns a promise the test holds, so the transition stays pending, as the
`use-stale-edit` specs do. The test sets the fresh Goal prop just before it settles (the dialog
spec also replaces the history entry's state, as Next does). **The implementor must start every
re-read as `startTransition(() => router.refresh())`, returning the call's value.**

## Tests

| AC | Test file | Test name (short) | Level |
| --- | --- | --- | --- |
| 1, 3 | `lib/api/update-goal-progress.spec.ts` | returns the 409 %s as is (4 codes); unexpected list gains `409 week_finalized`, unknown 409 | unit, update |
| 1, 3, 7 | `app/api/goals/[id]/progress/route.spec.ts` | answers 409 { code: %s } and keeps the session (4); `409 week_finalized` joins 500 rows | route, update |
| 1, 3, 7 | `app/api/goals/[id]/progress/route.int-spec.ts` | answers a NestJS 409 %s as 409 { code } (4); `week_finalized` joins 500 rows | integration, update |
| 1, 3 | `features/goals/requests/patch-update-goal-progress.spec.ts` | maps a 409 %s to stale / locked (4); unknown 409 stays unexpected | unit, update |
| 1, 3 | `features/goals/utils/to-update-goal-progress-outcome.spec.ts` | maps %s to stale / locked (4); `week_finalized`, bare string stay unexpected | unit, update |
| 3 | `components/ui/description-field/index.spec.tsx` | editable by default; readOnly keeps text, takes focus, not editable | component, update |
| 5 | `providers/leave-guard-provider/history-sentinel.spec.ts` | markSentinel keeps keys, no new entry; entry with no state | unit, update |
| 5 | `providers/leave-guard-provider/use-leave-guard-state.spec.tsx` | remarkSentinel: marks stripped sentinel; nothing after Back popped it; after Stay marks; not armed; after disarm; already marked writes nothing; never pushes | unit, update |
| 3 | `features/goals/components/goal-details-gate/goal-details-can-update.spec.tsx` | passes canUpdate for active / completed / archived Goal / archived Project | component, new |
| 4 | `features/i18n/messages/progress-dialog-strings.spec.ts` | the seven new keys in en and uk, same key set | unit, update |
| 1, 6 | `features/goals/hooks/use-update-progress-form.spec.tsx` | stale answer: busy while re-read then stale with `latestProgress`; one PATCH; guard armed and both invalidations (history, Goals List); blocked; already re-read page; same version after re-read (AC-6) | hook, update |
| 3 | same | locked for 3 lifecycle codes (forgetOpener, leave then refresh, disarm); locked by re-read (same / newer version, C3); nothing sent once locked; guard not re-armed | hook |
| 2 | same | Reload: only Reload pending, Cancel closes; adopts value + version, Note kept, same value blocked; next save sends new version; Reload finds locked; second stale vs reloaded version | hook |
| 5 | same | Reload baseline: guard left when only the reloaded value; Note keeps it armed; other value arms | hook |
| 7, 5 | same | after 500 / 400 field errors the re-read marks the sentinel again, blocks nothing; judges nothing even for `canUpdate` false | hook |
| 5 | same | popstate during a re-read restarts the same kind (answer, reload); none when no re-read | hook |
| 1, 4, 6 | `.../goal-details-gate/update-progress-states.spec.tsx` | stale: busy, banner + percent, Outdated, struck-through, disabled controls, Note editable, Save aria-disabled, focus on Reload, Ctrl+Enter, already re-read, uk; AC-6 banner | component, new |
| 2, 4 | same | Reload: Reloading label kept, Cancel closes, value taken, status text, focus on slider, next save version, uk, second conflict | component |
| 3, 4 | same | locked (3 codes): one warning, disabled fields, read-only Note, Close only, focus on Close; Note not editable; Ctrl+Enter; locked by re-read / Reload; Close focuses title; Close before re-read ends; Esc / outside / close control; uk | component |
| 5 | same | stale asks (3 closers); Cancel never; after Reload no Note: no question; kept Note asks; other value asks; Discard | component |
| 5 | same | Back asks during answer re-read, while Reloading, after Stay re-reads, while stale / after Reload with Note; Cancel and Close take exactly one entry off after a stripped marker | component |
| 7 | same | 409 `week_finalized`, unknown 409, 500, network, timeout: `saveFailed`, input kept, no stale / locked, one call | component |
| 1, 7 | `.../update-progress-dialog.spec.tsx`, `hooks/use-update-progress-form.spec.tsx` | the `a 409` row of "after %s …" dropped (spec → Changed existing tests); fixtures gain `canUpdate: true` | update |

Deviations from the plan matrix: dialog cases live in a new `update-progress-states.spec.tsx`
(the old file is 1090 lines; as `edit-contribution-states.spec.tsx`); the `goal-details` case is a
new spec with the real dialog wrapped to record its `goal` prop. "after %s the page re-read marks
the sentinel again" covers `unexpected` and `field_errors` only: spec → Dialog states says
`updated` refreshes "as today" and closes after `leave()`. Not tested, unreachable: stale
asking "none when unchanged" (a stale save always has a changed value). Focus targets (Reload,
slider, Close) are tested in the component spec, not the hook spec.

## Stubs

Only so tests compile and fail at the planned seam:

- `features/goals/types.ts`: `UpdateProgressGoal.canUpdate`; outcome kinds `stale`, `locked` (types).
- `features/goals/hooks/use-update-progress-form.ts`: returns `isStale`, `isLocked`, `isReloading` (false), `latestProgress` (0), `handleReload` (throws `not implemented`).
- `features/goals/components/goal-details-gate/goal-details.tsx`: `canUpdate: undefined as never` (to be `canUpdateGoalProgress(goal)`).
- `providers/leave-guard-context.ts`: `remarkSentinel` member; `use-leave-guard-state.ts` and `history-sentinel.ts` (`markSentinel`): throw `not implemented`.
- `components/ui/description-field/index.tsx`: `readOnly?` prop declared, not passed.
- `test/fake-leave-guard.tsx`: `remarkSentinel: vi.fn()` (test support, hashed below).

## Red run

Re-entry (REVIEW F1), production code present:
`pnpm exec vitest run src/features/goals/hooks/use-update-progress-form.spec.tsx` (in `apps/web`):
1 failed, 94 passed.

| Test | Fails at |
| --- | --- |
| hook "keeps the typed value and the guard armed, and invalidates the history and the Goals List" | `invalidateQueries` expected with `goalProgressEventsQueryKey('g-1')` → not called (F2: `onSettled` returns early for `stale`) |

Probe: with the `stale` early return dropped from `onSettled` (temporarily, restored
byte-identical), the hook and states specs pass 147/147, so the test fails only for F2.
`pattern-check --gate`: 0 lines; `eslint` on the spec: 0 warnings; prettier: clean.

First round (v1): 108 new or updated cases red at their AC assertions or stubs; see Git.

## Green on entry

None: the one changed test fails.

## Deferred manual checks

| AC | Steps | Expected | Evidence to capture |
| --- | --- | --- | --- |
| 4, 5 | In Chrome, Firefox and Safari open Goal Details, open Update Progress in two tabs, save 70 in one, then 80 in the other | Warning with the current percentage; focus on Reload Current Progress; after Reload focus on the slider | Per browser: observation of the focus target in each state |
| 3, 4 | Complete the Goal in another tab, press Save Progress, then Close | Locked warning, focus on Close; after Close focus on the page title, no Update Progress | Per browser: observation; whether the locked Note can be copied |
| 5 | In the stale state press browser Back, then Stay; repeat while Reloading and during the re-read after Save; later press Back once | Question each time; after Stay the dialog reaches stale, locked or the failure Banner with input kept; one Back leaves Goal Details (also after Cancel following a `saveFailed`) | Per browser: observation of the question and the leave |
| 3 | Open the locked or stale dialog at a 320 px viewport | No horizontal scroll | Screenshot or observation |

## Test file hashes

| Test file | SHA-256 |
| --- | --- |
| `app/api/goals/[id]/progress/route.int-spec.ts` | 40e99324e4c632018044afd3b5fb7199e3c3fb3916a175611f9039026e46ad5b |
| `app/api/goals/[id]/progress/route.spec.ts` | 93b7432368fd8c6d7394b7905ccfc13b148af156b5d284973c3a402ec85efd15 |
| `components/ui/description-field/index.spec.tsx` | 334db10649cfc535503d4c96b4fa1c7635779dc6db41d9a35aeb6d7969a25362 |
| `features/goals/components/goal-details-gate/update-progress-dialog.spec.tsx` | 4d997fc9d2222401e54b8031edcb329d1f5331c6988421b2cee07932cef24aee |
| `features/goals/hooks/use-update-progress-form.spec.tsx` | 2976858a21da77e37ec79cbc307541379db97c9c09fe8a9d03a477297f476728 |
| `features/goals/requests/patch-update-goal-progress.spec.ts` | a95c917b9bed9a1e2ed9a0700865ea018664d40344a5ea0b4f0fdca19589797f |
| `features/goals/utils/to-update-goal-progress-outcome.spec.ts` | 4f637e2c1821ae830fc61dd797cbfda47cda8e976a6a10f4e99bc80d90599564 |
| `features/i18n/messages/progress-dialog-strings.spec.ts` | 9651f9266c797907f3e2947141d2baf81332cc6ff173b188dc3fbd7cbccadd2f |
| `lib/api/update-goal-progress.spec.ts` | 9beced436b1f1c4a96ab3cece8f29350f17f6d4381169ff3cbf4f57112a2d1a4 |
| `providers/leave-guard-provider/history-sentinel.spec.ts` | e7692ee605d1ac21a7fb8a0c6fba3899b937d6ad6aa21634fc4a3338c8c6b2ba |
| `providers/leave-guard-provider/use-leave-guard-state.spec.tsx` | 80620a0c8fed989ac54f0de469f9ce56906f56275c1dfa86a38000b5e723477b |
| `features/goals/components/goal-details-gate/goal-details-can-update.spec.tsx` | f14dd5120a5e607df169bf669adf810fa6493a6bfa09fa4d99dc4c5d69cea33e |
| `features/goals/components/goal-details-gate/update-progress-states.spec.tsx` | ae53d2d2f63bb3ab473e6cc3f592b00d92b9c90856d11c510363f4bb328d90a2 |
| `test/fake-leave-guard.tsx` | 93bf66cb7f01939c622fef2bea6ea386fe7bb63e5aaec74dc2e95071f6429312 |

`update-progress-states.spec.tsx`: hash as left by the IMPLEMENTATION repair recorded in
`implementation.md` (teardown only); not changed in this round.

## Feedback addressed

- F1: hook spec case renamed to "keeps the typed value and the guard armed, and invalidates the
  history and the Goals List"; `invalidate` not called → called with
  `goalProgressEventsQueryKey('g-1')` and `GOAL_LIST_QUERY_KEY` (spec → Dialog states
  `onSettled`; ADR-012 Web; pattern 07). Other expectations of the case kept; red until F2.
- F2: production code, IMPLEMENTATION's (`implementation_issues`); not changed here.
