---
artifact_type: specification
story: US-05-16-web
layer: web
version: 2
status: APPROVED
updated_at: 2026-12-14T19:16:27Z
produced_by: spec-writer
inputs:
  - { path: docs/stories/epic-05/US-05-16-web/story.md, version: 2 }
  - { path: docs/stories/epic-05/US-05-16-web/context.md, version: 3 }
  - { path: docs/stories/epic-05/US-05-16-web/clarification.md, version: 1 }
  - { path: docs/stories/epic-05/US-05-13-api/spec.md, version: 3 }
feedback:
  - { at: 2026-12-14T19:15:45Z, from: SPEC_REVIEW, key: changes_required }
risk: high
---

# US-05-16-web — Re-read the visible page when the Workspace revision changes

## Summary

While a `(protected)` tab is visible and online, `PageRereadListener` reads the caller's
Workspace revision every 5 s through a new BFF `GET /api/workspace/revision`. When the value
differs from the tab's baseline, it runs the existing return re-read of US-05-15-web: queries at
once, `router.refresh()` under the D-05-19 hold. A change made in another tab, browser or device
shows up without the user leaving the tab. The tab's own writes and a failed poll re-read nothing
(D-05-18 (2), D-05-19, D-05-24, D-05-28, C1).

## Acceptance criteria

- **AC-1** Given a visible, online tab with a baseline, when a poll returns a revision that
  differs from it (as an opaque string), then the listener re-reads exactly as on return (every
  query invalidated at once with the background marks, one `router.refresh()` once no hold is
  left) and the new value becomes the baseline. A poll returning the baseline re-reads nothing.
  _(story AC-1; D-05-18 (2); D-05-19; D-05-22; US-05-13-api Response DTO)_
- **AC-2** Given no baseline (after the listener mounts, after a return trigger that starts a
  re-read, or after the tab's own mutation, see Design → Baseline), then the first poll that
  counts is adopted as the baseline without a re-read. A return trigger that the listener drops
  (a re-read already due or running) keeps the baseline, so a change it hides re-reads per AC-4.
  _(story AC-1; C1; story Notes)_
- **AC-3** Given a mutation of the tab is pending, then no poll is sent and an answer that
  arrives then is not compared. When the last mutation has settled, the next poll is adopted
  without a re-read. So the tab's own write never causes a second re-read. _(story Notes;
  context R7; US-05-13-api AC-7)_
- **AC-4** Given a poll shows a change while the listener's re-read is already due or running,
  then nothing is triggered and the baseline stays as it was. The first poll after that re-read
  ends still differs and re-reads once. _(story AC-1; D-05-19)_
- **AC-5** Given the tab is visible and online, then a poll is sent every 5 s, the first one 5 s
  after the listener mounts. Given the tab is hidden or offline, none is sent. When it is
  visible and online again, the next poll is 5 s later, never at once. At most one poll is in
  flight; a tick while one is in flight sends nothing. _(story AC-2; D-05-24)_
- **AC-6** Given `GET /api/workspace/revision`, then it reads NestJS with the server-side
  session's access token only. It answers `200 { revision }` with `Cache-Control: no-store`,
  with no other field, token or session data. An ended or missing session gets `401 { code }`
  (`session_missing`, `session_expired`, `session_invalid`) with no session row or cookie
  change. Any other failure (NestJS `5xx`, timeout, a 200 body whose `revision` is not
  `^[0-9]+$`) gets `500 { code: 'unexpected' }`. _(story AC-3; NFR-002; D-03-41; patterns 07, 11)_
- **AC-7** Given a poll fails (network error, any non-200 including `401 session_*`, an
  unreadable body or one whose `revision` is not `^[0-9]+$`), then the page does not redirect,
  no toast appears, nothing on the page or in the query cache changes, the baseline is kept,
  and the next poll follows 5 s later. _(story AC-3; D-05-28; D-05-22; FR-049)_

## Out of scope

- Checks across windows, browsers and devices: deferred rows of `tests.md` for US-05-20-ops
  (story Notes; stage contract → Manual checks).
- A revision in mutation responses (US-05-13-api Out of scope; clarification).
- Any change to `QueryProvider` defaults: `refetchOnWindowFocus` stays `false` (D-05-18, D-03-42).
- An immediate poll on return (D-05-24) or on mount (AC-5).
- Changes to the hold, the marks or `useBackgroundFailure` (US-05-15-web, reused unchanged).
- Sources met by the design: NFR-002, D-03-41 (AC-6); D-05-18, D-05-19 (AC-1, AC-4); D-05-22,
  FR-049 failure (AC-7, AC-1 marks); D-05-24 (AC-5); D-05-28 (AC-7); ADR-011 Resolution (no
  parameter, Route); ADR-008 (codes, AC-6); ADR-001 (Tests); D-05-20 (read only, no change).
  NFR-003 and FR-049 success: no write, no notification; nothing to add. D-03-42: unchanged.

## Design — web

### Route

- **BFF route** `GET /api/workspace/revision`: `src/app/api/workspace/revision/route.ts`,
  `export async function GET(): Promise<Response>` (Route Handler:
  `node_modules/next/dist/docs/01-app/01-getting-started/15-route-handlers.md`,
  `…/01-app/03-api-reference/03-file-conventions/route.md`).
- **Parameters:** none, no path, query or body (ADR-011 Resolution; US-05-13-api Request DTO).
- **Same-origin:** not wrapped; a `GET` that changes nothing (pattern 11).
- **UI route:** none new. The poll runs in `PageRereadListener`, already rendered by
  `app/[locale]/(protected)/layout.tsx` (unchanged).
- **Server/Client:** route and adapter server-only; listener and its helpers client.

### Components (pattern 08)

Paths under `apps/web/src/`; `L/` = `components/layout/page-reread-listener/`.

- `lib/api/get-workspace-revision.ts` (new, server adapter):
  `getWorkspaceRevision(): Promise<Result<{ revision: string }>>`, `import 'server-only'`,
  template `get-today.ts`; its path constant
  `satisfies GetWorkspaceRevisionData['url']` (`'/api/v1/workspace/revision'`).
- `app/api/workspace/revision/route.ts` (new, route handler): template
  `app/api/weeks/today/route.ts`. `200` + `no-store`, else `bffErrorResponse(result)`; a throw →
  `bffErrorResponse(unexpectedFailure)`; never `sessionFailureResponse`.
- `L/get-revision.ts` (new, request helper): `getRevision(): Promise<string | null>`.
  `fetch('/api/workspace/revision', { cache: 'no-store' })`; `200` with `revision` matching
  `^[0-9]+$` → the string, anything else → `null`. Never rejects, logs or redirects.
- `L/revision-baseline.ts` (new, pure util): the Baseline table as a transition function
  `nextBaseline(state, event) → { state, outcome }`, outcome
  `'adopted' | 'same' | 'changed' | 'ignored'`; the hook keeps `state` in a ref; no React.
- `L/network-online.ts` (new, browser util): `subscribeOnline`, `getOnline`
  (`navigator.onLine`), `getServerOnline` (`true`) over `online`/`offline`, shaped like
  `lib/utils/document-hidden.ts`.
- `L/use-revision-poll.ts` (new, hook): the Timer table; hidden via `lib/utils/document-hidden.ts`
  and online via `network-online.ts` with `useSyncExternalStore`; calls `getRevision` and
  reports each answer to its caller through a latest-callback ref set in an effect (no
  `useCallback`, pattern 01).
- `L/use-page-reread.ts` (change, hook): owns the baseline; the trigger body returns whether it
  started a re-read; a return trigger that started one and the mutation cache `added` event
  reset the baseline (a dropped return trigger does not);
  calls `useRevisionPoll`.
- `L/index.tsx`: unchanged.

All new files sit in the listener's folder: only that component uses them (pattern 08, a helper
of one `components/layout` component). The poll is a plain `fetch`, not a TanStack query, so the
re-read's `invalidateQueries` and `markActiveQueries` never touch it. No `useMemo`/`useCallback`
(pattern 01); state the effects need between renders is kept in refs, read only in effects and
handlers.

### Baseline and trigger (state machine)

State: `baseline: string | null` (null = none) and a `generation` counter. A poll records the
generation at its start; an answer from an older generation is `ignored`.

| Event                                                                                                                            | Effect on baseline                     | Re-read                                                        |
| -------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------- | -------------------------------------------------------------- |
| Listener mounts (full document load; a client navigation keeps the listener and the baseline)                                    | none                                   | —                                                              |
| Return trigger (`visibilitychange` → visible, window `focus`, `online`, `pageshow` persisted), phase `idle`: it starts a re-read | reset to none, `generation + 1`        | as today (US-05-15-web)                                        |
| Return trigger, phase `due` or `running`: dropped by `onTrigger`                                                                 | unchanged, generation unchanged        | — (the next idle poll that differs re-reads, AC-4)             |
| Mutation cache `added` (the tab starts a mutation)                                                                               | reset to none, `generation + 1`        | —                                                              |
| Poll answer, older generation, or a mutation pending at the answer, or tab hidden/offline then                                   | unchanged (`ignored`)                  | —                                                              |
| Poll answer `null` (failed poll, AC-7)                                                                                           | unchanged                              | —                                                              |
| Poll answer, baseline none                                                                                                       | set to the value (`adopted`)           | —                                                              |
| Poll answer equal to baseline                                                                                                    | unchanged (`same`)                     | —                                                              |
| Poll answer differs, listener phase `idle`                                                                                       | set to the value                       | the return re-read body: marks, invalidate, refresh under hold |
| Poll answer differs, phase `due` or `running`                                                                                    | unchanged (AC-4)                       | — (the next idle poll differs again)                           |
| Unmount                                                                                                                          | answers of in-flight polls are dropped | —                                                              |

Equality is plain string `===`; the value is never parsed as a number (US-05-13-api Response
DTO). The first poll that counts after a mutation is sent after the mutation settled, since no
poll goes out while one is pending (Timer). The bump happens at the mutation's commit, before
its response (US-05-13-api AC-7), so that poll already sees the tab's own write.

### Timer

| Condition                                                    | Behavior                                                                        |
| ------------------------------------------------------------ | ------------------------------------------------------------------------------- |
| Visible (`!document.hidden`) and online (`navigator.onLine`) | an interval of `REVISION_POLL_MS = 5_000` runs; first tick 5 s after it starts  |
| Hidden or offline                                            | interval cleared; no poll                                                       |
| Visible and online again                                     | a new interval starts; first tick 5 s later, no immediate poll (D-05-24)        |
| Tick while a poll is in flight                               | nothing sent (the BFF's own NestJS timeout is also 5 s)                         |
| Tick while `queryClient.isMutating() > 0`                    | nothing sent (AC-3)                                                             |
| A re-render (hold, `isMutating`, marks, pending refresh)     | interval kept: only the visible/online state and mount/unmount start or stop it |
| Unmount                                                      | interval cleared; a late answer is ignored                                      |

`REVISION_POLL_MS` is a constant in `use-revision-poll.ts`.

### Form

None.

### UI states

| State                        | What the user sees                                                             |
| ---------------------------- | ------------------------------------------------------------------------------ |
| Poll, unchanged or adopted   | nothing                                                                        |
| Poll, changed                | what a return re-read shows today (fresh rows; Edit page held while dirty)     |
| Failed poll (any cause)      | nothing: no toast, no redirect, no error block, data kept                      |
| Re-read after a change fails | data kept, no toast (D-05-22 background failure, `useBackgroundFailure` as is) |

### Design

No mockup, no new markup, token or class (story: no new screen).

### Strings

None.

### BFF and data

- **Token:** `getLiveAccessToken()` only. `absent` → `401 session_missing`, `ended` →
  `401 session_expired`, neither calls NestJS; renewal may update the `bff.session` row, never a
  cookie.
- **NestJS call:** `GET ${API_BASE_URL}/api/v1/workspace/revision`, `Authorization: Bearer`,
  `cache: 'no-store'`, `signal: AbortSignal.timeout(API_TIMEOUT_MS)`; no `X-Client-Ip`.
- **NestJS `200`:** body shape-checked, an object whose `revision` is a string matching
  `^[0-9]+$` → `{ revision }` only; else `unexpected`.
- **NestJS `401`:** `apiFailure` with `expected` `[401, 'session_invalid']` and
  `[401, 'session_expired']`, `fields: []` → BFF `401 { code }`.
- **Other status, network, abort:** `unexpected` → BFF `500 { code: 'unexpected' }`.
- **Session effect:** none; no `endSession`, no cookie written or cleared (D-03-41, pattern 11).
- **Logging:** none (AGENTS.md §7).
- **Browser:** `getRevision()` maps every outcome but a good `200` to `null`; no
  `useSessionClearRedirect`, no `useSessionEndedRedirect` (D-05-28).

### Accessibility

No focusable element, no visible text, no live region. A re-read keeps focus as the return
re-read does today (US-05-15-web).

### Tests (ADR-001, pattern 12)

Paths under `apps/web/src/`; `L/` as above.

- **AC-6** unit `lib/api/get-workspace-revision.spec.ts`: path, bearer, `no-store`, timeout
  signal; `200` good and bad `revision` (number, `''`, `'1a'`, missing); `401` both codes;
  `500`; abort → `unexpected`; `absent` / `ended` without `fetch`.
- **AC-6** unit `app/api/workspace/revision/route.spec.ts`: `200 { revision }` only +
  `no-store`; no token or NestJS field in the body; `401` codes via `bffErrorResponse`; no cookie
  set; a thrown adapter → `500 unexpected`.
- **AC-6** int `app/api/workspace/revision/route.int-spec.ts` (template
  `weeks/today/route.int-spec.ts`; `fetch` stubbed, `createSession`): live session `200`, no
  `Set-Cookie`; no cookie → `401 session_missing`, no NestJS call; near-expiry token renewed, row
  updated, no cookie; renewal refused → `401`, row kept. The existing `lib/auth/server-only.spec.ts`
  covers the new `lib/api` file.
- **AC-7** unit `L/get-revision.spec.ts`: good `200` → string; `401 session_*`, `500`, bad body,
  unreadable JSON, rejected `fetch` → `null`; `window.location` untouched.
- **AC-1–AC-4** unit `L/revision-baseline.spec.ts`: every row of the Baseline table.
- **AC-5** unit `L/network-online.spec.ts`: reads `navigator.onLine`; `true` on the server;
  subscriber called on `online` / `offline` until unsubscribed.
- **AC-1–AC-5, AC-7** hook `L/use-page-reread.spec.tsx`, new `describe` blocks with
  `vi.useFakeTimers()`, existing cases untouched: no poll before 5 s, one at 5 s and at 10 s;
  first answer adopted (no invalidate, no refresh); changed → one invalidate and one refresh;
  changed → an active query that shows data gets a pending mark with the state it had, as on
  return (the D-05-22 kept data of UI states row 4; `useBackgroundFailure` itself is US-05-15-web's
  and is not retested); same → none; a hold → refresh only after release; mutation pending → no
  poll, the next after it adopted; a mutation added while a poll is in flight → that answer,
  though changed, re-reads nothing, and the first poll after the mutation settled is adopted;
  change while `due` → no second re-read, the next idle poll re-reads; return trigger while
  idle then a changed value → adopted; return trigger while `due` (a hold set) and a changed
  value → no re-read while `due`, baseline kept, so the first idle poll after the refresh ended
  re-reads once; a poll still in flight at the next tick → no second `fetch` until it answered;
  hidden or offline → no poll, back → next at +5 s, none at once; failed poll → no invalidate,
  refresh, toast or `window.location` change, next poll at +5 s; a re-render at 4 s (a hold
  toggled) still polls at 5 s; unmount clears the timer; unmount with a poll in flight, then a
  changed answer → no invalidate, no refresh.
- **Deferred manual checks** (`tests.md`, for US-05-20-ops): two windows side by side, another
  browser, another device; a typed Edit form is not lost when another window writes.

## Open points

1. Accepted blind windows (C1 and the own-write rule share them): a change made elsewhere
   between a page read and the next adopted poll is absorbed into the baseline. That is the
   first 5 s after load, the time between a return trigger and the next poll, and a mutation
   and its next poll. It shows at the next change, the next return, or the next page read. With
   windows side by side, a click back into a window is a return trigger, so the gap is short.
   The US-05-20-ops rows should not expect a change in those windows to appear.
2. No api read path writes a Workspace row: `WeekLock.lockShared`'s week insert runs only in
   writes (`update-goal-progress`, `contribution-gate`), and the time zone insert only in
   `WeekCalendar.startHistory`, called by the registration workflows (`register-account`,
   `continue-with-google`). So a re-read never raises the revision and cannot loop. A future
   read that writes would cause one extra re-read per write. Revisit then.
3. Load: one BFF request per visible tab every 5 s, each a session lookup and one primary-key
   read in NestJS. Within NFR scale (20–100 users). No rate limit on the endpoint
   (US-05-13-api).
4. Promote at HUMAN_ACCEPTANCE (candidate): pattern 13's re-read line gains "and on a Workspace
   revision change (5 s poll, own writes and return re-reads adopt the next value silently)";
   pattern 07 gains the D-05-28 exception next to D-04-28.
5. For the owner at HUMAN_SPEC_APPROVAL (spec-review F3, F4, non-blocking): the browser `fetch`
   of `getRevision` has no timeout, so a poll stalled on the network leg would keep the in-flight
   guard and stop polling until reload; option: `AbortSignal.timeout(REVISION_POLL_MS)`, an abort
   → `null`. And confirm the own-mutation blind window of point 1.

## Feedback addressed

| Finding | Change                                                                                                                                                                                                                                                                                                                                           |
| ------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| F1      | Baseline table: the return trigger row split into "phase `idle`, starts a re-read" (reset, `generation + 1`) and "phase `due`/`running`, dropped" (baseline and generation unchanged); AC-2 and the `use-page-reread.ts` Components line say so; hook test added (return trigger while `due` → first idle poll after the refresh re-reads once). |
| F2      | Hook tests added for (a) the pending mark of a changed revision, (b) a poll in flight at the next tick, (c) unmount with a poll in flight, (d) a mutation added while a poll is in flight.                                                                                                                                                       |
| F3, F4  | Non-blocking: not decided here; Open points 5 for the owner.                                                                                                                                                                                                                                                                                     |
