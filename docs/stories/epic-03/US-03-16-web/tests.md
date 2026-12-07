---
artifact_type: test_report
story: US-03-16-web
layer: web
version: 4
status: APPROVED
updated_at: 2026-12-07T13:01:53Z
produced_by: test-writer
inputs:
  - { path: docs/stories/epic-03/US-03-16-web/story.md, version: 4 }
  - { path: docs/stories/epic-03/US-03-16-web/spec.md, version: 4 }
  - { path: docs/stories/epic-03/US-03-16-web/plan.md, version: 1 }
feedback:
  - { at: 2026-12-07T12:45:04Z, from: REVIEW, key: test_gap }
  - { at: 2026-12-07T12:51:54Z, from: REVIEW, key: test_gap }
  - { at: 2026-12-07T12:59:01Z, from: REVIEW, key: test_gap }
---

# US-03-16-web — Tests

Paths are under `apps/web/src/`. Approval of 2026-12-07 (HUMAN_PLAN_APPROVAL) is covered by: focus cases in `use-goal-list.spec` (a Harness with real row name and Edit links: "moves the focus…", "leaves the focus where it is…", "leaves the focus on a row name/Edit link…", "leaves the focus on the page when it drops from Load more to the body…", "moves the focus … blurred as it leaves the DOM …, as in Chrome (F7)"), and `session_ended` on the first page stays `loading`, never `error`/`none` (hook: "replaces the page and stays in the loading view…"; component: "shows the skeleton table while loading…").

## Feedback addressed

- **F7** (approval 1, Chrome blurs the focused Load more as it leaves the DOM): `use-goal-list.spec.tsx` → `moves the focus to the first new row when the focused Load more is blurred as it leaves the DOM after the last page, as in Chrome (AC-2, approval 1, F7)`. A test helper `blurFocusedOnRemoval()` wraps `Node.prototype.removeChild` and `Element.prototype.remove` (restored by `onTestFinished`): when the removed node is or contains `document.activeElement`, it dispatches `blur` and a bubbling `focusout` (`relatedTarget: null`) on that element while it is still connected, then removes it, so the focus ends on `body` with no `focusin` — Chrome's order (review probe). The case focuses and clicks Load more (`user.click`), defers the last page, resolves it, and asserts only the outcome: Load more is gone and `Goal 4`'s name link has the focus. It does not depend on the hook's listeners or ref cleanup.
- Kept green by design: F1 (row name/Edit link, `fireEvent.click`) — the focused link is not removed, so no event is simulated; F5 (`button.blur()` while the button stays) and "Other control" — unchanged, no helper. All three cases (a)–(c) of the approval are asserted together in one file.
- Feasibility probe: with a `focusout` that defers the `isConnected` check to a microtask (the review's fix), all 28 cases of the file pass; the hook was restored byte-identical (SHA-256 checked). The fix itself is IMPLEMENTATION's.

## Tests

| AC | Test file | Cases | Level |
| --- | --- | --- | --- |
| 1-5 | `app/api/goals/route.spec.ts` | `GET /api/goals`: limit=50, browser limit ignored, rebuilt query, cursor, `""`/repeated cursor 400 no call, NestJS 400 cursor, 200 narrowed + no-store, Projects read only with `projectId`, unknown dropped, uppercase, fresh Project, failed Projects 401/500, 401 no endSession/no cookie, 500s, no logs | route (update) |
| 5 | `app/api/goals/route.int-spec.ts` | 401 row kept; no cookie; near-expiry renewed, no `Set-Cookie`; refused renewal | route int (new) |
| 1,2,4,5 | `lib/api/list-goals.spec.ts` | `listGoalPage`: limit=50, filters, cursor, one request, 400 cursor, token failure, 401, 500/throw/timeout, no log | unit (update) |
| 2,4 | `features/goals/utils/parse-goal-list-query.spec.ts` | none, one, `""`, repeated, filters, ignored keys | unit |
| 1 | `features/goals/utils/to-goal-list-item.spec.ts` | exact fields | unit |
| 3 | `features/goals/utils/goal-list-key-filters.spec.ts` | lower-case, unknown id kept, `same…` per field | unit |
| 2-5 | `features/goals/utils/goal-list-query.spec.ts` | key prefix, next param, cursor sent, error kind per outcome | unit |
| 3 | `features/goals/utils/goal-list-href.spec.ts` | `goalListSearchParams` = `goalListHref` query | unit (update) |
| 5 | `features/goals/utils/session-clear-path.spec.ts` | with/without `returnTo`, encoded | unit |
| 2 | `features/goals/utils/focus-row-link.spec.ts` | row link focused; missing no-op | unit |
| 2,4,5,8 | `features/goals/requests/get-goal-list-page.spec.ts` | URL, cursor, page, malformed, `401 session_*`, other failures | unit |
| 5 | `features/goals/hooks/use-session-clear-redirect.spec.tsx` | disarm then replace; false cases | hook |
| 1-5,8 | `features/goals/hooks/use-goal-list.spec.tsx` | rows, none, append, double activation, focus (7 cases: on Load more; on Load more blurred on removal as in Chrome (F7); elsewhere; on a row name or Edit link (F1); dropped to `body` (F5); more pages remain), failed, Try again, key change dimmed, refetch blocked, AC-8 error + retry, remount, session end (first/next/refetch) | hook |
| 3,6 | `features/goals/hooks/use-goal-list-empty-when.spec.tsx` | same filters, no request, rows/other filters/placeholder/error false, F11 | hook |
| 4,8 | `providers/query-provider.spec.tsx` | `retry: false`, `refetchOnWindowFocus: false` on the provider's client | unit (update) |
| 1-6,8 | `features/goals/components/goal-list.spec.tsx` | skeleton, rows, Load More, failed, none, error Try again, dimmed, badge, root ref | component |
| 2,4,6 | `features/goals/components/goal-list-load-more.spec.tsx` | idle/pending/blocked/failed, keys, `en`/`uk`, classes | component |
| 3,6 | `features/goals/components/goal-list-empty-when.spec.tsx` | children only when hook true | component |
| 6 | `features/goals/components/goal-list-empty-gate.spec.tsx` | filter kinds, one `hasAnyGoal`, `parsed`, redirects | component |
| 6,8 | `features/goals/components/goal-list-error.spec.tsx` | `retry` prop | component (update) |
| 1,3 | `features/goals/components/goal-table.spec.tsx` | list item row, `dimmed` | component (update) |
| 6 | `features/goals/utils/require-no-goals-yet.spec.ts` | one `hasAnyGoal`, no `requireGoals` (rows case removed, D-03-43) | unit (update) |
| 3 | `features/goals/utils/require-goal-list-filters.spec.ts` | `parsed` | unit (update) |
| 6 | `app/[locale]/(protected)/goals/(list)/page.spec.tsx` | moved from `goals/page.spec.tsx`: empty slot, no list, strings | route (update, moved) |
| 1,3 | `app/[locale]/(protected)/goals/(list)/layout.spec.tsx` | children, Suspense + `GoalList`, no read, `notFound` | route |
| 7 | `features/goals/hooks/use-goal-state.spec.tsx`, `use-create-goal-form.spec.tsx`, `use-edit-goal-form.spec.tsx`; `features/projects/hooks/use-edit-project-form.spec.tsx`, `use-project-state.spec.tsx` | invalidates `GOAL_LIST_QUERY_KEY`; not on `session_*` (4 old "invalidates no query" cases now expect it) | hook (update) |
| 6 | `features/goals/components/goal-list-gate.spec.tsx` | deleted (plan row: replaced by `goal-list` and `goal-list-empty-gate` specs) | delete |
| 2,3,6 | manual | HUMAN_ACCEPTANCE per plan (3 rows); steps and evidence as in plan.md matrix; status `not met` | manual |

## Stubs

Production code exists (IMPLEMENTATION v1). Round 1 stubs are in Git. No stub this round.

## Red run

Round 4 (F7), against the IMPLEMENTATION v3 code:

- `pnpm exec vitest run src/features/goals/hooks/use-goal-list.spec.tsx` (in `apps/web`): 1 failed, 27 passed.
- `pnpm --filter @archipelago/web test`: exit 1. 1 failed, 6889 passed of 6890; 402 of 403 files pass.
- The failure is the F7 case: `expect(firstNew).toHaveFocus()` fails, the focus stays on `body`. Cause: the simulated `focusout` fires while Load more is still connected, so `onFocusOut` (`use-goal-list.ts:86-88`) marks the plan moved and the effect skips `focusRowLink`. This is the missing behavior, not a setup error.
- `pnpm --filter @archipelago/web typecheck`: exit 0. `eslint` on the changed spec: exit 0. Prettier was run on it.

## Green on entry

Round 4: the new case does not pass. Every other test is unchanged and passes, the F1 and F5 cases included (they guard the negative half of approval 1). From round 1, guards that pass on entry by design (negative assertions): `does not touch the Goals List on a 401` (5 cases), and the unchanged page cases in `(list)/page.spec` (header, filter gate, no list, no h1, title, `notFound`).

## Test file hashes

| Test file | SHA-256 |
| --- | --- |
| `app/[locale]/(protected)/goals/(list)/layout.spec.tsx` | 40d76db1ab5d2d0c7af3c92012e73cf99cce63f21a341ec3cedc0f96908ee0aa |
| `app/[locale]/(protected)/goals/(list)/page.spec.tsx` | 10a5838b684dc83b56a0e10c3affe20a816a1a6c9b7d9bdf31c53f62b050f79a |
| `app/api/goals/route.int-spec.ts` | ce4d43d098fee707c6bfd0b05c7aeccb2bec1901c001eb724c5666571acaed82 |
| `app/api/goals/route.spec.ts` | 3faae1eaaaeb783ca09acf576465866564da264dcd573af33a52e49b8f725fcc |
| `features/goals/components/goal-list-empty-gate.spec.tsx` | d9154958dbed05d9512466623e222ed224aac05c0fdecdae086e81adcd5e97ac |
| `features/goals/components/goal-list-empty-when.spec.tsx` | 76712c5929bd912b4d99d2cd0101ee80b711e793b6763ded5b50bfdc2f8f66ee |
| `features/goals/components/goal-list-error.spec.tsx` | 0bc080e3bf6bee185c1bea179d3ce185f2d8e5801d61256d45215cf5ac70aff4 |
| `features/goals/components/goal-list-load-more.spec.tsx` | 0c4964ebeab095309b19313f0118df8007adc21dbb73863082aee0f3a08a56b0 |
| `features/goals/components/goal-list.spec.tsx` | 7f242d6557b39aae176df6b348aacdcabee99089353edcccbe3d60c54fe55824 |
| `features/goals/components/goal-table.spec.tsx` | 6d587a496acc0fe645226c4ed2566f7fde3f86cf1b814270b876342a163bd78f |
| `features/goals/hooks/use-create-goal-form.spec.tsx` | b61c5690d9758afb9ea64e74b5d970ff2edf22a1cfe4ac1bc67320240c5a64f7 |
| `features/goals/hooks/use-edit-goal-form.spec.tsx` | 8d189e7d8bfbe2452f24cf684786dc280e3ac069a5720be162968f4e986f27e5 |
| `features/goals/hooks/use-goal-list-empty-when.spec.tsx` | 72d6b18ac9201e0e56791722f6560064df35dcd94cd998f60f3a4ad2d40c497d |
| `features/goals/hooks/use-goal-list.spec.tsx` | a55612741ac8b57b4f2eeb4b9087caafe3622357b622538e9be5e5c8419923d5 |
| `features/goals/hooks/use-goal-state.spec.tsx` | 38108d8fc29e37f318bbf6d2209db48c6a5a0da6f11cc69d5092d90a7663c164 |
| `features/goals/hooks/use-session-clear-redirect.spec.tsx` | a88aacdf1b69bd50b1a99a812b6c86e391667b8a06406209f26544c57b1a20f6 |
| `features/goals/requests/get-goal-list-page.spec.ts` | 00747378ecf313869a64ef6e0be097f8542016188d2af74ba8a567cdbbffca07 |
| `features/goals/utils/focus-row-link.spec.ts` | 8d1c5683b1f8e1785a1d47d5a86cd462879bc8d337b8e05f85932aeaba2b64f5 |
| `features/goals/utils/goal-list-href.spec.ts` | 8ba66b9af6f83f3c1ed3b89454234bfdaac5eece87bbb92bea39216d2b01f083 |
| `features/goals/utils/goal-list-key-filters.spec.ts` | a592f27ddda6f41be9f90a1ffa92d13e27fa58f15a23ea9bcb4ce0a90d190750 |
| `features/goals/utils/goal-list-query.spec.ts` | 4bb8b372f394f64a616b1b75c944195e3ed903e7b9e6a00a9ac8b0b268e786ff |
| `features/goals/utils/parse-goal-list-query.spec.ts` | 0f7c046d751a502b7035119d63218d29ab87e3a1372f43739545b297c1af204e |
| `features/goals/utils/require-goal-list-filters.spec.ts` | 0ff6fb4827901a5fcbe71c7c6215362753d017bb4b1d84a7191667c6528aa7ac |
| `features/goals/utils/require-no-goals-yet.spec.ts` | c608405dcb61c8de0d346912b15c762b1c65af6bd3d3212228efbdcdf0b0bf5d |
| `features/goals/utils/session-clear-path.spec.ts` | c8e4efdd7b328c296e787a96d586ffeea358a71e0a28435aa286e444eb484cd1 |
| `features/goals/utils/to-goal-list-item.spec.ts` | 3ed49021cc5b0fbd29c37892bb3623466168b5950ea06b64f6dba7a5f68f4327 |
| `features/projects/hooks/use-edit-project-form.spec.tsx` | c462b200f5effe5fe4b8dc1b832a3d32311b24fe9c53ae4ba411520d4b184fb8 |
| `features/projects/hooks/use-project-state.spec.tsx` | 78eb31c13778d476e2ef4c50bf99b5d86323550b061aeec81fe7ea96a699a6d8 |
| `lib/api/list-goals.spec.ts` | 4ccba35d54059b1364827f69a1a6dfbad079336b521ce1f7ce2f055910ba3cb3 |
| `providers/query-provider.spec.tsx` | 6b9a2c8c7872f846af3f611be4926ea21c166816b5104ff07e51db79c2ce44d5 |
