---
artifact_type: review
story: US-03-16-web
layer: web
version: 4
status: APPROVED
updated_at: 2026-12-07T13:07:21Z
produced_by: story-reviewer
inputs:
  - { path: docs/stories/epic-03/US-03-16-web/story.md, version: 4 }
  - { path: docs/stories/epic-03/US-03-16-web/context.md, version: 1 }
  - { path: docs/stories/epic-03/US-03-16-web/spec.md, version: 4 }
  - { path: docs/stories/epic-03/US-03-16-web/plan.md, version: 1 }
  - { path: docs/stories/epic-03/US-03-16-web/tests.md, version: 4 }
  - { path: docs/stories/epic-03/US-03-16-web/implementation.md, version: 5 }
verdict: PASS
---

# US-03-16-web — Review

## Verdict

PASS — every check passes, F7 is resolved and confirmed in real Chrome with React 19.3 + TanStack Query 5.107.1, F1 and F5 hold; only non-blocking findings and three manual checks for HUMAN_ACCEPTANCE remain.

## Previous findings (v3)

| # | Status | Evidence |
| --- | --- | --- |
| F7 (blocking) | **resolved** | `use-goal-list.ts:90-96` `onFocusOut` queues a microtask and marks the plan moved only if the target is still connected. Spec "moves the focus … blurred as it leaves the DOM …, as in Chrome (F7)" simulates Chrome's order (focusout while connected, then removal) and passes; red against v4 code per `tests.md`. Chrome probe below: focus lands on the first new row |
| F2, F3, F6 | still open (non-blocking) | below |
| F4 | still open (non-blocking) | below, "Before accepting" |

## Checks

Base `3e517e5`; `git diff 3e517e5 -- apps packages infra .github` 40 files + 34 untracked `apps/web` files, the same set as v3. Since v3 only `use-goal-list.ts` (`onFocusOut`) and its spec changed.

| Command | Exit | Result |
| --- | --- | --- |
| `pnpm db:up` | 0 | up |
| `pnpm --filter @archipelago/api prisma:generate` | 0 | generated |
| `pnpm --filter @archipelago/web prisma:generate` | 0 | generated |
| `pnpm format:check` | 0 | all files clean |
| `pnpm turbo run lint typecheck test build` | 0 | 12/12 tasks (8 cached); api 102 files / 2088 tests, web 403 files / 6890 tests passed; web lint 0 errors, 3 pre-existing warnings outside the diff |
| `pnpm --filter @archipelago/web test:int` | 0 | 14 files, 280 tests |
| Chrome 158 headless probe (scratch bundle, not in repo): real `useInfiniteQuery` + a copy of the hook's focus plan and effect | — | A focused Load more, last page → `A#g4` (log: focusout connected=true, effect movedAway=false, microtask connected=false); B blur to body during load → BODY; C row link focused, click → link keeps focus (no plan); D focus moved to a row link during load → that link |

Test files: all 30 SHA-256 hashes equal `tests.md` v4. Test repairs (`goal-filter-gate.spec`, `goal-list-create-action.spec`: mock gains `parsed`) technical, as v2/v3.

## AC coverage

| AC | Test (under `apps/web/src/`) | Passing |
| --- | --- | --- |
| AC-1 | `app/api/goals/route.spec.ts`, `lib/api/list-goals.spec.ts`, `use-goal-list.spec.tsx`, `goal-list.spec.tsx`, `(list)/layout.spec.tsx` | yes |
| AC-2 | `use-goal-list.spec.tsx` (append, pending, blocked, 6 focus cases incl. F7), `goal-list-load-more.spec.tsx`; keyboard: manual | yes (manual open) |
| AC-3 | `use-goal-list.spec.tsx`, `goal-list-key-filters.spec.ts`, `use-goal-list-empty-when.spec.tsx`, `route.spec.ts`; throttled filter change: manual | yes (manual open) |
| AC-4 | `use-goal-list.spec.tsx`, `goal-list-load-more.spec.tsx`, `parse-goal-list-query.spec.ts`, `route.spec.ts`, `query-provider.spec.tsx` | yes |
| AC-5 | `route.spec.ts`, `route.int-spec.ts`, `use-session-clear-redirect.spec.tsx`, `session-clear-path.spec.ts`, `use-goal-list.spec.tsx`, `goal-list.spec.tsx` | yes |
| AC-6 | `goal-list-empty-gate.spec.tsx`, `goal-list-empty-when.spec.tsx`, `require-no-goals-yet.spec.ts`, `(list)/page.spec.tsx`, `goal-list-error.spec.tsx`; 320 px: manual | yes (manual open) |
| AC-7 | `use-goal-state`, `use-create-goal-form`, `use-edit-goal-form`, `use-edit-project-form`, `use-project-state` specs | yes |
| AC-8 | `use-goal-list.spec.tsx`, `goal-list-error.spec.tsx` | yes |

Approval (HUMAN_PLAN_APPROVAL 2026-12-07): (1) "focus only if it was on Load more" — holds: positive half (F7 spec, probe A), negative half (row name/Edit link F1, Other control, body F5; probes B–D). (2) "`session_ended` on the first page → skeleton" — `view()` (`:58`) returns `loading` while `hasEnded && !data`; hook "replaces the page and stays in the loading view…" and component "shows the skeleton table…" pass.

## Findings

| # | Severity | Part | File:line | Finding | Fix |
| --- | --- | --- | --- | --- | --- |
| F2 | non-blocking | Readability | `features/goals/hooks/use-goal-list.ts:46-53` | The document `focusin` and the control `focusout` listeners are removed only by the next effect run; an unmount during a load leaves them attached (a queued microtask after `stop()` is harmless). | Stop the pending plan in an unmount cleanup. |
| F3 | non-blocking | Readability | `features/goals/types.ts:86` | Doc comment keeps the marker `(STUB: US-03-16-web)`. | Drop the marker. |
| F4 | non-blocking | Correctness | `tests.md` → manual (AC-2, AC-3, AC-6) | Three manual checks have no evidence; automated tests cover the same ACs. | Human makes them at HUMAN_ACCEPTANCE (below). |
| F6 | non-blocking | Readability | `features/goals/hooks/use-goal-list.ts:13` | `isLoadMoreControl` finds the control structurally (any button in the root outside the table); widens silently if a button is added. | A ref on the Load More button, at the latest in US-03-17-web. |

Checked with no finding (as v2/v3): BFF `GET` has no `withSameOrigin`, never calls `endSession`/`sessionFailureResponse`, sets no cookie, rebuilds the NestJS query from parsed values, fixes `limit=50`, narrows items, `no-store`, logs nothing (NFR-001, AGENTS §7); client maps by `code`; session end via `/api/session/clear`; key = parsed URL filters; types in `types.ts`; `en` + `uk`; cited Next.js docs exist; the `hasMore` deviation is justified and tested. The F7 fix is robust to either order of React's passive effect and the microtask (probe A: effect first, microtask then sees the button detached).

## Promote

- **P1** — `apps/web/docs/patterns/05-context.md`, `QueryClient` bullet: replace "(`useState(() => new QueryClient())`, no default options, so mutations do not retry)" with "(`useState(() => new QueryClient({ defaultOptions: QUERY_DEFAULTS }))`: queries `retry: false`, `refetchOnWindowFocus: false`; refetch on mount and invalidation kept; mutations unchanged, so they do not retry) (D-03-42, US-03-16-web)".
- **P2** — `apps/web/docs/patterns/07-bff-errors.md`, after the "session ended" bullet: "- A BFF `GET` read (a TanStack list page) answers `session_*` with `bffErrorResponse` (`401 { code }`), never `sessionFailureResponse`: it may renew the access token but never ends the session or writes a cookie. The client replaces the page with `/api/session/clear?locale=&returnTo=<internal path>` (`useSessionClearRedirect`, moves to `src/hooks` with its second feature), never `useSessionEndedRedirect`; the view stays as it was (skeleton on the first page, pending control), no Error state. (D-03-41, US-03-16-web)"
- **P3** — `apps/web/docs/patterns/04-url-filters.md`, after the ADR-019 bullet: "- A paged list (ADR-013): `useInfiniteQuery` keyed `[<feature>, 'list', schemaParsedFilters]`; the BFF `GET` fixes `limit` and refuses an empty or repeated `cursor` (`400 cursor`); `placeholderData: keepPreviousData` keeps the old rows dimmed (`aria-busy`) during a filter change; the list lives in a route-group `layout.tsx` so a filter navigation does not remount it; every mutation of a row's data invalidates the list prefix in `onSettled` except on `session_ended`. (US-03-16-web)"
- **P4** — `apps/web/docs/patterns/09a-interactive-elements.md`, new bullet: "- Load More (D-03-44): `outline` `Button` with `keepFocus`, `isLoading` while the page loads (label kept), `aria-disabled` while loaded pages refetch, `w-full sm:w-auto`, centered under the table; a failure shows one `role="alert"` line above it and the label becomes Try again (`RefreshCw`), repeating the same request; after the last page the focus moves to the first new row's name link only if it was on the control when activated and did not leave it during the load (the control's own removal is not leaving). (US-03-16-web)"
- **P5** — `docs/design/README.md` → EPIC-03 → Load More (D-03-39 Promote): replace "**PROPOSAL** until the clarification of US-03-16-web: the label, the pending label, the failure copy and where the focus lands after loading." with "Settled (D-03-44): label "Load more" / "Завантажити ще"; pending = spinner, label kept, focus kept (pattern 9a); failure "Couldn't load more goals." / "Не вдалося завантажити більше цілей." and Try again; focus after the last page → first new row's name link, only if it was on the control." Mockups 01/17 notes follow it.
- **P6** — `docs/architecture/module-map.md`, web feature `goals` row: replace "Goals List page (read on the server, ADR-019, URL filters" with "Goals List page (TanStack `useInfiniteQuery` over BFF `GET /api/goals`, 50 rows with Load More, list in the `(list)` group layout, empty block from one server `hasAnyGoal` read, ADR-013/019 amendments, URL filters"; rest of the row unchanged, status `delivered`, EPIC-03, 05.

## For the human

**Before accepting** (manual checks of `tests.md`, no evidence yet; record browser, version and result per step):

1. 55+ Goals. In Chrome, Safari (Option+Tab) and Firefox: Tab to Load more, press Enter, then Space on the next page; focus stays on the control with a visible ring; after the last page the focus lands on the first new row's name link. Also: focus a row link, click Load more with the mouse until the last page — the focus stays on that link (approval 1).
2. Throttled network: after Load More, change a filter — old rows stay dimmed, no skeleton, then the new first 50 appear; open a Goal and go Back — the loaded rows are still there and refresh.
3. 320 px with Load More and its failure line visible: no sideways scroll (screenshot).

Look at: `features/goals/hooks/use-goal-list.ts` (view/Load More state machine, focus plan — F2, F6); `app/api/goals/route.ts` `GET`; the route move to `goals/(list)/`.

Residual risks: the Chrome probe used a copy of the focus logic, not the app page, so step 1 still confirms it in the real list and in Safari/Firefox; the empty block relies on the server slot and the client key agreeing (`GoalListEmptyWhen`). Follow-up: US-03-17-web reuses the mechanic and moves `useSessionClearRedirect` to `src/hooks`.
