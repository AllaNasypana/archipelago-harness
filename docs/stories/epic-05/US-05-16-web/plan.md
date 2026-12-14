---
artifact_type: implementation_plan
story: US-05-16-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-14T19:31:00Z
produced_by: implementation-planner
inputs:
  - { path: docs/stories/epic-05/US-05-16-web/story.md, version: 2 }
  - { path: docs/stories/epic-05/US-05-16-web/context.md, version: 3 }
  - { path: docs/stories/epic-05/US-05-16-web/spec.md, version: 2 }
  - { path: docs/stories/epic-05/US-05-16-web/spec-review.md, version: 2 }
  - { path: docs/stories/epic-05/US-05-13-api/spec.md, version: 3 }
risk: high
---

# US-05-16-web — Implementation plan

## Approach

The new BFF `GET /api/workspace/revision` copies the `weeks/today` route and the `get-today.ts`
adapter one-to-one: token from `getLiveAccessToken`, `bffErrorResponse`, `no-store`. In the
browser, the existing `PageRereadListener` gains a 5 s poll (`useRevisionPoll`) and a baseline.
One pure transition function, `nextBaseline`, decides the outcome of every poll answer (spec →
Baseline table). `usePageReread` lifts its trigger body out of the listener effect into a
hook-scope `startReread(): boolean`. Both the DOM triggers and a `'changed'` answer call it. The
hold, the marks and `useBackgroundFailure` are reused unchanged. The poll is a plain `fetch`, not
a query, so the re-read never invalidates or marks it. Every failure of the poll becomes `null`:
no redirect, no toast (D-05-28).

## Changes

Paths under `apps/web/src/`; `L/` = `components/layout/page-reread-listener/`. Work in this order.

| #   | File (create / modify)                         | What and why                                         | AC              |
| --- | ---------------------------------------------- | ---------------------------------------------------- | --------------- |
| 1   | `lib/utils/is-revision.ts` (create)            | util `isRevision`, the shared shape check; see 1     | AC-6, AC-7      |
| 2   | `L/revision-baseline.ts` (create)              | util `nextBaseline`, the spec Baseline table; see 2  | AC-1–AC-4, AC-7 |
| 3   | `L/get-revision.ts` (create)                   | request `getRevision`, every failure → `null`; see 3 | AC-7            |
| 4   | `L/network-online.ts` (create)                 | browser util, the online store; see 4                | AC-5            |
| 5   | `L/use-revision-poll.ts` (create)              | hook, the spec Timer table; see 5                    | AC-5, AC-7      |
| 6   | `L/use-page-reread.ts` (modify)                | hook, baseline + `startReread`; see 6                | AC-1–AC-5, AC-7 |
| 7   | `lib/api/get-workspace-revision.ts` (create)   | server adapter, as `get-today.ts`; see 7             | AC-6            |
| 8   | `app/api/workspace/revision/route.ts` (create) | route handler, as `weeks/today`; see 8               | AC-6            |

1. `isRevision(value: unknown): value is string` returns true for a string matching `^[0-9]+$`.
   It is the one home for the check that #3 and #7 both need, like `isDateShape`. Pure, so no
   `server-only`.
2. Exports these types and one function:
   - `type RevisionState = { baseline: string | null; generation: number }`
   - `type RevisionEvent = { type: 'reset' } | RevisionAnswerEvent`, where
     `RevisionAnswerEvent` is `{ type: 'answer'; revision: string | null; generation: number;`
     `canCompare: boolean; isIdle: boolean }`
   - `type RevisionOutcome = 'adopted' | 'same' | 'changed' | 'ignored'`
   - `nextBaseline(state: RevisionState, event: RevisionEvent): RevisionStep`, where
     `type RevisionStep = { state: RevisionState; outcome: RevisionOutcome }`

   `reset` sets the baseline to `null`, adds 1 to the generation and gives `'ignored'`. An
   `answer` is checked in this order:
   1. Older generation, or `!canCompare` → `ignored`.
   2. `null` → `ignored`.
   3. No baseline → `adopted`.
   4. `===` baseline → `same`.
   5. Differs and `isIdle` → baseline set, `changed`.
   6. Differs and not idle → `ignored`, baseline kept (AC-4).

   No React. `Phase` stays in `mark-active-queries.ts`.

3. `getRevision(): Promise<string | null>` calls `fetch` on `/api/workspace/revision` with
   `cache: 'no-store'`. A `200` whose JSON `revision` passes `isRevision` returns that string. Every
   other outcome returns `null`: any non-200, `401 session_*` included, a throw, unreadable JSON
   or a bad shape. It never rejects, logs, redirects or touches `window.location` (D-05-28). It has
   no browser timeout (Impact → risks).
4. `subscribeOnline(onChange: () => void): () => void` listens to window `online` and `offline`.
   `getOnline(): boolean` reads `navigator.onLine`. `getServerOnline(): true`. It is shaped like
   `lib/utils/document-hidden.ts` and lives in the listener folder because it has one owner.
5. Exports `REVISION_POLL_MS = 5_000`, `type RevisionAnswer = (revision: string | null) => void`
   and `useRevisionPoll(startPoll: () => RevisionAnswer | null): void`.
   - **Interval.** Hidden comes from `document-hidden`, online from #4, both through
     `useSyncExternalStore`. One effect is keyed only on `isActive = !hidden && online`. It runs a
     `setInterval(REVISION_POLL_MS)` while active and clears it in its cleanup. A re-render keeps
     the interval. A return starts a new one whose first tick is 5 s later (spec → Timer).
   - **Tick.** While a poll is in flight (a hook-level ref), do nothing. Otherwise call the latest
     `startPoll`; if it returns `null`, stop there. Then set the in-flight ref, await
     `getRevision()`, and clear the ref.
   - **Answer.** Delivered only while that effect run is still active: a local flag, cleared by
     the cleanup, covers both unmount and hidden/offline.
   - **Callback.** The latest `startPoll` sits in a ref set by an effect; no `useCallback`.
6. Changes to the hook:
   - **(a)** The body of today's `onTrigger` moves into a hook-scope `startReread(): boolean`,
     next to `refreshIfFree`. If `phase !== 'idle'` it returns `false`. Otherwise it marks,
     invalidates, sets `due`, calls `refreshIfFree` and returns `true`.
   - **(b)** The DOM listeners call `startReread`. When it returns `true`, they apply
     `nextBaseline` with `reset`.
   - **(c)** A ref holds the `RevisionState`.
   - **(d)** The existing `[queryClient]` mutation-cache subscription also applies `reset` on
     `added`, next to `dropPendingMarks()`. No second subscription.
   - **(e)** It calls `useRevisionPoll(startPoll)`:
     - `startPoll` returns `null` while `queryClient.isMutating() > 0`.
     - Otherwise it returns a handler bound to the current `generation`. The handler applies an
       `answer` with `canCompare = isMutating() === 0` and `isIdle = phase === 'idle'`, then stores
       the state.
     - When the outcome is `'changed'`, the handler calls `startReread()`. A poll-started
       re-read keeps the new value as the baseline: it never applies `reset` (AC-1).
     - A hidden or offline answer never reaches the handler, because #5 drops it.

   The doc comment names the poll.

7. `import 'server-only'`. `getWorkspaceRevision(): Promise<Result<WorkspaceRevisionResponseDto>>`
   imports the DTO type-only from `@archipelago/api-client`, with no hand-written duplicate. The
   path is `'/api/v1/workspace/revision' satisfies GetWorkspaceRevisionData['url']`. The body is
   the one of `get-today.ts`:
   - `getLiveAccessToken`, Bearer, `no-store`, `AbortSignal.timeout(API_TIMEOUT_MS)`; no
     `X-Client-Ip`.
   - A non-200 goes to `apiFailure` with the two `401` codes and `fields: []`.
   - A `200` returns `{ revision }` only, and only when `isRevision` holds; otherwise
     `unexpectedFailure`.
   - A throw → `unexpectedFailure`. No logging.
8. `GET(): Promise<Response>` is a copy of `weeks/today/route.ts`: `200` JSON with
   `Cache-Control: no-store`, else `bffErrorResponse(result)`; a throw →
   `bffErrorResponse(unexpectedFailure)`. No `sessionFailureResponse` and no `withSameOrigin`. The doc comment cites D-03-41 and D-05-28.

These stay unchanged: `L/index.tsx`, `(protected)/layout.tsx`, `QueryProvider`,
`page-reread-store.ts`, `mark-active-queries.ts` and `useBackgroundFailure`.

## Impact

- **Behavior kept.** The four return triggers re-read as today. A trigger that is dropped
  (phase not `idle`) now also leaves the baseline alone (AC-2). `added` still drops pending
  marks. The hold and the sentinel re-mark are untouched.
- **No existing expectation changes**, so there are no `update` rows. The first tick comes at
  5 s, which real-timer cases never reach.
- **Setup only.** `L/use-page-reread.spec.tsx` gets a file-level `vi.mock('./get-revision')`
  whose default never resolves. The existing `describe`s do not assert it. Four other specs
  render `PageRereadListener`: `use-goal-list-empty-when`, `use-goal-contributions`,
  `use-paged-list` and `L/index.spec`. None of them uses fake timers, and `getRevision` never
  rejects, so none needs a change.
- **Contract.** `GetWorkspaceRevisionData` and `WorkspaceRevisionResponseDto` are already
  generated. No regeneration and no api change.
- `lib/auth/server-only.spec.ts` covers #7 automatically.
- **Risks the owner left open** (spec Open points 1 and 5, spec-review F3 and F4):
  - The browser `fetch` has no timeout. A poll stalled on the network keeps the in-flight
    guard, and polling stops until reload. The spec does not add a timeout, so neither does
    this plan.
  - The blind windows: the US-05-20-ops rows must not expect a change that falls inside one.
- **Load:** spec Open points 3.
- **Deliberate departures from spec → Components:** the shared `lib/utils/is-revision.ts` (#1,
  pattern 08: the check has two users), and the adapter typed
  `Result<WorkspaceRevisionResponseDto>`, which is structurally the spec's
  `Result<{ revision: string }>` (no hand-written duplicate of a generated type).

## Patterns

| §   | Topic              | How the plan follows it (Changes #)                                                                |
| --- | ------------------ | -------------------------------------------------------------------------------------------------- |
| 1   | React Compiler     | No `useMemo`/`useCallback`/`memo`; refs read only in effects and handlers: #5, #6                  |
| 7   | BFF errors         | Mapped once in `lib/api`, `bffErrorResponse`; client: D-05-28, no redirect: #3, #7, #8             |
| 8   | File roles         | One role per file; single-owner helpers in the listener folder; shared check in `lib/utils`: #1–#8 |
| 11  | BFF session        | `GET` changes no session or cookie (renewal only), no `withSameOrigin`: #7, #8                     |
| 12  | Tests              | Int spec stubs `fetch`, seeds `createSession`; fake timers advanced in `act`: matrix               |
| 13  | Browser navigation | No `window.location`; browser reads in hooks/utils; events with cleanup: #4–#6                     |

## Migration

None (no `bff` change).

## Decisions

- **Next.js:** a Route Handler `GET` export
  (`apps/web/node_modules/next/dist/docs/01-app/01-getting-started/15-route-handlers.md`,
  `…/01-app/03-api-reference/03-file-conventions/route.md`). `router.refresh()` is already in use.
- **Poll:** a `setInterval` in an effect, not a query with `refetchInterval`. The re-read would
  invalidate and mark a query (spec → Components).
- **Shape check:** one shared `isRevision` (#1) instead of two copies of the regex (pattern 08,
  `lib/utils`).
- No new library, convention or ADR.

## AC → test matrix

Each new hook `describe` sets up the following:

- `vi.useFakeTimers()`. Advance with `act(() => vi.advanceTimersByTimeAsync(ms))`, never
  `waitFor`. Restore real timers in `afterEach`.
- `document.hidden` and `navigator.onLine` getters, as in `document-hidden.spec.ts`. The
  existing `hidden()` helper sets only `visibilityState`.
- `getRevision` mocked with deferreds.

| AC              | Test level       | Test file                                      | Cases (incl. boundaries)                                               |
| --------------- | ---------------- | ---------------------------------------------- | ---------------------------------------------------------------------- |
| AC-6, AC-7      | unit             | `lib/utils/is-revision.spec.ts`                | digits true; `''`, `'1a'`, `'-1'`, number false                        |
| AC-1–AC-4, AC-7 | unit             | `L/revision-baseline.spec.ts`                  | every Baseline row; `'10'` vs `'9'` as strings                         |
| AC-5            | unit             | `L/network-online.spec.ts`                     | `onLine` read; server `true`; subscribe/unsubscribe                    |
| AC-7            | unit             | `L/get-revision.spec.ts`                       | good 200; 3×401, 500, bad shape, bad JSON, reject → `null`             |
| AC-1–AC-5, AC-7 | hook             | `L/use-page-reread.spec.tsx` (new `describe`s) | spec hook list + poll-started re-read keeps baseline                   |
| AC-6            | unit             | `lib/api/get-workspace-revision.spec.ts`       | request shape; good/bad 200; 401s; 500/abort; no token                 |
| AC-6            | route handler    | `app/api/workspace/revision/route.spec.ts`     | body `{ revision }` only; 401s no cookie; throw → 500                  |
| AC-6            | integration      | `app/api/workspace/revision/route.int-spec.ts` | live 200; no cookie; no row; renewal ok/refused                        |
| AC-1, AC-7      | manual, deferred | `tests.md` → Deferred manual checks            | windows/browsers/devices: change in ~5 s; Edit input kept; no redirect |

Cases, by file:

- **is-revision:** `'0'`, `'123'` and a 20-digit string → true. `''`, `'1a'`, `' 1'`, `'-1'`,
  `'1.0'`, `1`, `null` and `undefined` → false.
- **revision-baseline:** one case per spec Baseline row:
  - `reset`;
  - an older generation;
  - `canCompare` false;
  - `null`;
  - adopted, same and changed-while-idle;
  - changed while not idle (baseline kept);
  - `'10'` against `'9'` compared as strings.
- **network-online:** reads `onLine` as true and as false. The server snapshot is `true`. The
  subscriber is called on `online` and `offline`, and no longer after it unsubscribes.
- **get-revision** (`fetch` stubbed):
  - A good `200` → the string, from a call to the path with `no-store`.
  - `401` with each of the three `session_*` codes → `null`; `500` → `null`.
  - A `200` whose `revision` is a number, `''`, `'1a'` or missing → `null`.
  - Unreadable JSON → `null`. A rejected `fetch` → `null`, with no rejection.
  - `window.location` stays untouched.
- **use-page-reread:** exactly the list in spec → Tests "AC-1–AC-5, AC-7 hook":
  - Timing: nothing before 5 s; polls at 5 s and at 10 s.
  - Adopted, same and changed. Changed gives one invalidate and one refresh, and a pending
    mark with the state the query had before.
  - A hold → the refresh runs after release.
  - A pending mutation → no poll, and the next answer is adopted.
  - A mutation added while a poll is in flight → that answer is ignored, and the next one is
    adopted.
  - A change while the re-read is `due`.
  - A return trigger while idle, and while `due`.
  - A poll still in flight at the next tick.
  - Hidden or offline and back → the next poll at +5 s, none at once.
  - A failed poll → no invalidate, refresh, toast or `window.location` change; the next poll
    at +5 s.
  - A re-render at 4 s → still polls at 5 s.
  - Poll-started re-read keeps the baseline: A adopted; B → re-read with a hold set (`due`); a
    poll returning C is ignored; after the refresh ends, an idle poll returning C re-reads
    exactly once (a wrongful `reset` would adopt C instead).
  - Unmount clears the timer. Unmount with a poll in flight → its answer does nothing.
- **get-workspace-revision** (template `get-today.spec.ts`):
  - Path, Bearer, `no-store`, timeout signal, no `X-Client-Ip`.
  - A good `200` → `{ revision }` only (an extra field is dropped). A bad `revision` →
    `unexpected`.
  - The two `401` codes pass through. `500` and an abort → `unexpected`.
  - Token `absent` → `session_missing` and `ended` → `session_expired`, both without `fetch`.
- **route.spec** (template `weeks/today`):
  - `200 { revision }` only, with `no-store`, and no token or NestJS field.
  - The `401` codes go through `bffErrorResponse`: no cookie, no `endSession`.
  - A thrown adapter → `500 unexpected`.
- **route.int-spec** (template `weeks/today`):
  - A live session → `200` with no `Set-Cookie`, and the stored token is sent.
  - No cookie → `401 session_missing` with no NestJS call.
  - A cookie without a row → `401 session_expired`, with nothing deleted.
  - A near-expiry token is renewed: the row is updated, no cookie is set.
  - A refused renewal → `401`, with the row kept.
- **Deferred:** the steps are in the matrix row; US-05-20-ops runs them.

## Checks

- `pnpm --filter @archipelago/web prisma:generate`, then
  `pnpm turbo run lint typecheck test --filter=@archipelago/web`.
- `pnpm db:up`, then `API_BASE_URL=http://localhost:3999 pnpm --filter @archipelago/web test:int`.
- `pnpm format:check`, `node scripts/pattern-check.mjs --gate` and
  `pnpm --filter @archipelago/web build`.
