---
artifact_type: test_report
story: US-05-15-web
layer: web
version: 4
status: APPROVED
updated_at: 2026-12-14T18:54:13Z
produced_by: test-writer
inputs:
  - { path: docs/stories/epic-05/US-05-15-web/story.md, version: 2 }
  - { path: docs/stories/epic-05/US-05-15-web/spec.md, version: 3 }
  - { path: docs/stories/epic-05/US-05-15-web/plan.md, version: 1 }
feedback:
  - { at: 2026-12-14T18:31:24Z, from: IMPLEMENTATION, key: test_gap }
  - { at: 2026-12-14T18:39:45Z, from: REVIEW, key: test_gap }
  - { at: 2026-12-14T18:51:24Z, from: HUMAN_ACCEPTANCE, comment: "F8: варіант (b) — у dropPendingMarks pending-позначка з isKept стає знову settled, а не видаляється; тест на мутацію під час повторного повернення. F5: перенести імпорт @/hooks/use-refresh-transition у групу @/. F7 і F6 не чіпати. Обмеження D-05-19 приймаю" }
---

# US-05-15-web — Test report

Paths are under `apps/web/src/`. Level `add` = new cases in an existing file; `update` = an
existing expectation changed.

## Feedback addressed

Round 4 (owner comment on review v2).

| Finding | Change |
| --- | --- |
| F8 (b) | Two tests, both red: `page-reread-store.spec.ts` — `dropPendingMarks()` turns an `isKept` pending mark into `{ phase: 'settled', dataUpdatedAt, errorUpdateCount }` (no `isKept`) and drops a plain one; `use-paged-list.spec.tsx` — kept rows, second return with its refetch in flight, the tab starts a mutation (held pending): rows stay; the refetch fails → `'error'` (AC-5 "until that query's next fetch settles"). The helper's `mutationFn` now awaits an optional `mutationGate` (null by default, reset in `afterEach`); no existing expectation changed |
| F5 | Production import order only (`use-goal-state.ts`, `use-project-state.ts`, `use-progress-reread.ts`, `use-restore-contribution-state.ts`): IMPLEMENTATION's; no test change |
| F6, F7 | Not touched (owner) |
| Limit of D-05-19 | Accepted by the owner; no test change |

## Tests

| AC | Test file | Test name (describe) | Level |
| --- | --- | --- | --- |
| 1 | `components/layout/page-reread-listener/use-page-reread.spec.tsx` | triggers: visibilitychange, focus, online, pageshow persisted re-read once (`invalidateQueries(undefined, { cancelRefetch: false })` + one refresh); hidden, pageshow not persisted, element focus: nothing; joined; next after idle; unmount removes listeners | unit (hook) |
| 1 | `components/layout/page-reread-listener/index.spec.tsx` | renders nothing | component |
| 1 | `app/[locale]/(protected)/layout.spec.tsx` | children `[SignedOutListener, PageRereadListener, child]`, no Suspense (AC-6, AC-1) | update |
| 1 | `providers/query-provider/index.spec.tsx` (l.32) | `refetchOnWindowFocus: false` kept | existing |
| 2 | `use-page-reread.spec.tsx` | holds: one, two, triggers merged in a hold, pending mutation | unit (hook) |
| 2 | `lib/utils/page-reread-store.spec.ts` | holds: idempotent, unknown release, identity, server snapshot; marks: replace, settle, drop, dropPending; **kept pending → settled on dropPending** (round 4, AC-5) | unit |
| 2 | `hooks/use-reread-hold.spec.tsx` | active, inactive, unmount, two instances | unit (hook) |
| 2 | `hooks/use-refresh-transition.spec.tsx` | pending holds, settled releases | unit (hook) |
| 2 | `components/ui/dialog-overlay/index.spec.tsx` | ConfirmDialog open/closed, Sheet open/closed, DropdownMenu not held | component |
| 2 | `providers/leave-guard-provider/use-leave-guard-state.spec.tsx` | hold: arm/disarm, not armed, leave() until pop, no leak, unmount | add |
| 3 | `lib/utils/form-focus-key.spec.ts` | formFocusKey (6 keys, 2 null), findFormFocusTarget (6 keys, first radio, missing) | unit |
| 3 | `hooks/use-remount-focus.spec.tsx` | one case per row of Focus after remount; outside, `body`, window switch, first mount, Activity re-show, `isStale`, focus elsewhere | unit (hook) |
| 3 | `features/goals/components/edit-goal-gate/edit-goal.spec.tsx` | fresh values + focus on Description, no banner/toast; back link kept, then the field | add |
| 3 | `features/projects/components/edit-project-gate/edit-project.spec.tsx` | same for Name; checked Priority radio; back link then Name | add |
| 4 | `hooks/use-background-failure.spec.tsx` | no mark, other key, pending changed/unchanged, settled match/later, follows store | unit (hook) |
| 4 | `hooks/use-paged-list.spec.tsx` | rows + Load More + total kept; Empty kept; two failures in a row; `session_*` over Empty → `'loading'` | add |
| 4 | `features/goals/hooks/use-goal-list-empty-when.spec.tsx` | stays true on a failed return; two in a row | add |
| 4 | `features/contributions/hooks/use-goal-contributions.spec.tsx` | populated kept (both fail, entries fail); `count 0` stays `'empty'`; **two failed returns in a row keep populated, no `'error'` seen; successful return after a kept failure, no `'error'` seen** (round 3) | add |
| 4, 5 | `use-page-reread.spec.tsx` | marks: pending, settled then dropped, re-marked kept data, error block / fetching / mutation-pending not marked, removed, mutation added, unmount | unit (hook) |
| 5 | `use-paged-list.spec.tsx` | own mutation fails → `'error'`, return fails → still `'error'`; kept rows survive a mutation until settle; **kept rows survive a mutation started during a second return's refetch, until it settles** (round 4) | add |
| 5 | `use-goal-list-empty-when.spec.tsx` | own mutation then failure → false | add |
| 5 | `use-goal-contributions.spec.tsx` | own mutation → failed → `'error'`, again after a return | add |
| 6 | `use-page-reread.spec.tsx` | `remarkSentinel` once after the refresh; not while held; not when none ran | unit (hook) |
| 6 | `use-leave-guard-state.spec.tsx` (`remarkSentinel`) | marker back while armed | existing |

The AC-4/5 reader specs mount the real `PageRereadListener` and trigger it with a `focus` event.

## Stubs

Round 1 stubs (store, hold, refresh transition, background failure, remount focus, focus key,
`usePageReread`, `lib/utils/not-implemented.ts`) are filled or removed by IMPLEMENTATION. Round 3
adds none. Round 4 adds none.

## Red run

Round 1: `pnpm --filter @archipelago/web test` → exit 1, 15 files / 106 tests failed, each at a
`not implemented` stub, except `edit-goal.spec.tsx` (2) and `edit-project.spec.tsx` (3):
`toHaveFocus` expected the field → received `body`. Cases red only through a stub while today's
code already does it: paged list `session_*` → `'loading'`; own mutation → `'error'` (three
readers); DialogOverlay closed / DropdownMenu.

Order note: in `use-leave-guard-state.spec.tsx` the hold `describe` sits before `remarkSentinel`
(its last test leaves a `leave()` pending; a block after it got a null `result.current`). Keep it.

Round 3: `pnpm --filter @archipelago/web test` → exit 1; 1 file / 2 tests failed, 593 files /
10717 tests passed.

| Test | Where it fails |
| --- | --- |
| keeps the populated section over two failed returns in a row, never the error block (AC-4) | after the second return: `toEqual(shown)` expected `{ view: 'populated', … }` → received `{ view: 'error', retry }` |
| never shows the error block on a successful return after a kept failure (AC-4) | new data shown, then `seenViews.has('error')` expected false → true |

Round 4: `pnpm --filter @archipelago/web test` → exit 1; 2 files / 2 tests failed, 592 files /
10719 tests passed.

| Test | Where it fails |
| --- | --- |
| turns a pending mark of kept data back into a settled one instead of dropping it (AC-5) | `marks.keys()` expected `['kept']` → received `[]` (`dropPendingMarks` deletes it, F8) |
| keeps kept rows when the tab starts a mutation during the refetch of a second return, until that refetch settles (AC-5) | l.397 after the mutation starts: view expected `'rows'` → received `'error'` |

A trial of option (b) in `dropPendingMarks` (reverted at once, file unchanged) turned both green
with the listener and store specs; the change is IMPLEMENTATION's.

## Green on entry

- `layout.spec.tsx` (round 2 update): the layout already rendered the listener (plan #20).

Checks round 4: `pnpm exec eslint` on both changed specs → 0 problems; `node
scripts/pattern-check.mjs --gate` → 0 lines; both files formatted with prettier.

## Deferred manual checks

Run by US-05-20-ops in Chrome, Firefox and Safari. Start: signed in, a Goal "G" with a Project,
two tabs A and B of the same Workspace.

| AC | Steps | Expected | Evidence to capture |
| --- | --- | --- | --- |
| 1 | (1) Tab A: open Goal Details of G, the Goals list and Edit Goal (clean), one at a time. In B rename G and add a Contribution. Switch to A. | Each page shows the new name, total and entries within a second, no spinner, no toast | Screenshot per page, browser name |
| 2 | (2) Tab A: Edit Goal, type in Description (do not save). In B rename G. Switch to A. Then repeat with an open Delete confirmation instead of typing. Then Cancel / close. | Typed text and the open dialog stay; after Cancel/close the page shows the new values | Screenshot before and after |
| 1 | (3) Tab A: open Goal Details, navigate to another site, change G in B, press Back to A. | The restored page shows the new values | Screenshot, browser name |
| 3 | (4) Tab A: Edit Goal (clean), click into Description, switch to B, rename G, switch back. | The form shows the new values and the caret is still in Description; nothing is announced | Screenshot, note of the focused field |
| 1 | (5) Tab A: Goal Details, set the network offline, change G in B, set it online. | The page re-reads on `online` and shows the change | Screenshot, browser name |

## Test file hashes

| Test file | SHA-256 |
| --- | --- |
| `apps/web/src/app/[locale]/(protected)/layout.spec.tsx` | 8ac0f079732c01f9962ab89f2558327634e535eacf60f4045746d77f88bfd059 |
| `apps/web/src/lib/utils/page-reread-store.spec.ts` | 42b2285d6a7059b937ab9b7e3d5988dad93f4a67f3c3294980612ba14b589adc |
| `apps/web/src/hooks/use-reread-hold.spec.tsx` | 62ca5558af53b51020ac6f6efee09d85088732357d9d71ca4ed398861a734c98 |
| `apps/web/src/hooks/use-refresh-transition.spec.tsx` | 5682fc231971d47deb8cc565011e9e968eb648d38372c319fbee10c34d61652c |
| `apps/web/src/hooks/use-background-failure.spec.tsx` | 75db4dad03e7f95ee4c19234ffbf73fada6162a2ea301849774c4b10a7dfad29 |
| `apps/web/src/lib/utils/form-focus-key.spec.ts` | f3a97cdb734f481f668df051b226a73efb5d1759af7b5c114a612d8f1f02ec42 |
| `apps/web/src/hooks/use-remount-focus.spec.tsx` | d6cb65ac184d4afaf33dc9eb3d1d0561d03f74142aa677b6ba777b4c20c8bf37 |
| `apps/web/src/components/layout/page-reread-listener/index.spec.tsx` | 5ca2c9fa4537715a45eda871efcba6ece9d3a13281d8dc939e7a43ffafe27877 |
| `apps/web/src/components/layout/page-reread-listener/use-page-reread.spec.tsx` | 07f1cf71336cb6dea1ecb64d1c784199658aff94721b39d0a140d7cd0de26dff |
| `apps/web/src/components/ui/dialog-overlay/index.spec.tsx` | 35995d580887b23b3d84674ba88ad292e1a40667532630c809b4e0beb6dcc90f |
| `apps/web/src/providers/leave-guard-provider/use-leave-guard-state.spec.tsx` | 4dbc3b737a71f712af734273413c99f833639b52d3c1a9500901171611470236 |
| `apps/web/src/hooks/use-paged-list.spec.tsx` | 18ee4224934acd6d89b83c2534202f01d1539822209b68575fc2f32abb5b679c |
| `apps/web/src/features/goals/hooks/use-goal-list-empty-when.spec.tsx` | 421577a479e6c12c908a83dc22dbf3629eee8beedb03f0a0cd6b5a5fed6e6c88 |
| `apps/web/src/features/contributions/hooks/use-goal-contributions.spec.tsx` | 9793f85663340c640d3c1593e4e47f44cad63dbbbee3a0e6e79f7c5ea09886ef |
| `apps/web/src/features/goals/components/edit-goal-gate/edit-goal.spec.tsx` | 9a59ddd918b7443a99499532227b73da22daa697f7da1e1f8049a92dbf30faa4 |
| `apps/web/src/features/projects/components/edit-project-gate/edit-project.spec.tsx` | ab01f51444aab8e4bad3128585eb37b4bb1cdb322a8a0fb63fb558153bc088d2 |
