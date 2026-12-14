---
artifact_type: test_report
story: US-05-16-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-14T19:50:00Z
produced_by: test-writer
inputs:
  - { path: docs/stories/epic-05/US-05-16-web/story.md, version: 2 }
  - { path: docs/stories/epic-05/US-05-16-web/spec.md, version: 2 }
  - { path: docs/stories/epic-05/US-05-16-web/plan.md, version: 1 }
  - { path: docs/stories/epic-05/US-05-13-api/spec.md, version: 3 }
---

# US-05-16-web — Test report

Paths under `apps/web/src/`; `L/` = `components/layout/page-reread-listener/`.

## Tests

| AC              | Test file                                      | Test name (topic)                                                                                                                                                                                                                                                                             | Level          |
| --------------- | ---------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------- |
| AC-6, AC-7      | `lib/utils/is-revision.spec.ts`                | digits accepted (`0`, `123`, 20 digits); `''`, `1a`, ` 1`, `1\n`, `-1`, `1.0`, number, null, undefined rejected                                                                                                                                                                               | unit           |
| AC-1–AC-4, AC-7 | `L/revision-baseline.spec.ts`                  | every Baseline row: reset, adopted, same, changed (idle), ignored (not idle, older generation, `canCompare` false, `null`); `'10'`/`'9'`/`'007'` vs `'7'` as strings                                                                                                                          | unit           |
| AC-5            | `L/network-online.spec.ts`                     | reads `navigator.onLine`; server `true`; subscriber on `online`/`offline` until unsubscribed                                                                                                                                                                                                  | unit           |
| AC-1, AC-7      | `L/get-revision.spec.ts`                       | good 200 → string (path, `no-store`); 3×401, 500, number/`''`/`1a`/missing revision, JSON null, unreadable JSON → `null`; rejected `fetch` → `null`; no redirect, no log                                                                                                                      | unit           |
| AC-1–AC-5, AC-7 | `L/use-page-reread.spec.tsx`                   | existing cases untouched; setup `vi.mock('./get-revision')` (never resolves) and `getRevision` reset; new `describe` "revision poll" (24 cases, fake timers): timing, adopt, same, changed, mark, hold, due/dropped trigger, mutation, in flight, hidden/offline, failure, re-render, unmount | hook, `update` |
| AC-6            | `lib/api/get-workspace-revision.spec.ts`       | request shape (path, Bearer, `no-store`, 5000 ms, no body, no `X-Client-Ip`); extras dropped; bad `revision` ×10 → unexpected; `401` codes; `500`/abort; `absent`/`ended` without `fetch`; no log                                                                                             | unit           |
| AC-6            | `app/api/workspace/revision/route.spec.ts`     | `200 { revision }` + `no-store`; one NestJS call with the stored token; no leak, log or cookie; `401` codes, no row change; 8 failures → `500 unexpected`; thrown adapter → `500 unexpected`                                                                                                  | route handler  |
| AC-6            | `app/api/workspace/revision/route.int-spec.ts` | live session 200, no `Set-Cookie`; 401 `session_*` keep the row; no cookie → `session_missing`, no NestJS call; cookie without row → `session_expired`; renewal ok (row updated, no cookie); renewal refused (401, row kept, no revision call)                                                | integration    |

`server-only.spec.ts` covers `lib/api/get-workspace-revision.ts` as is (stub starts with `import 'server-only'`). The `update` on `use-page-reread.spec.tsx` is setup only (plan → Impact), no existing expectation changed.

## Stubs

Each throws `not implemented` (planned signature). IMPLEMENTATION fills them; `use-revision-poll.ts` and the `use-page-reread.ts` change are not stubbed (the hook spec reaches its assertions without them).

- `lib/utils/is-revision.ts`: `isRevision`
- `L/revision-baseline.ts`: `nextBaseline` and the types of plan #2
- `L/get-revision.ts`: `getRevision`
- `L/network-online.ts`: `subscribeOnline`, `getOnline`, `getServerOnline`
- `lib/api/get-workspace-revision.ts`: `getWorkspaceRevision`
- `app/api/workspace/revision/route.ts`: `GET`

## Red run

- `pnpm exec vitest run` (apps/web) on the 7 unit files above: exit 1, 100 failed, 28 passed.
  - `is-revision`, `revision-baseline`, `network-online`, `get-revision`, `get-workspace-revision`, `route.spec`: every case fails at the stub call (`Error: not implemented`), 1 case at "promise rejected … instead of resolving" (`get-revision` reject case).
  - `get-workspace-revision.spec.ts` → "takes no argument (AC-6)" passes on entry: the stub has zero parameters. Not a defect.
  - `use-page-reread.spec.tsx`: the 24 new cases fail at their assertions (`fetches` expected 1/2/3 → 0; `rereads` expected `{1,1}`/`{2,2}`/`{1,0}` → `{0,0}`/`{1,1}`; mark expected `pending` → undefined; invalidate expected 1 call → 0). The existing cases pass (28 passed).
- `API_BASE_URL=http://localhost:3999 pnpm --filter @archipelago/web test:int -- src/app/api/workspace`: exit 1, 7 failed of 347; all 7 cases of `route.int-spec.ts` fail at `GET` (`not implemented`) after a working `createSession` seed; the other 20 files pass.
- Checked before the red run: with a throwaway reference implementation (since removed; stubs restored, `use-page-reread.ts` byte-identical to HEAD), all 128 unit and 7 route int cases passed, so the red reasons are the missing behavior.
- `pnpm --filter @archipelago/web typecheck`: exit 0. `pnpm --filter @archipelago/web lint`: no warning on a file of this story. `node scripts/pattern-check.mjs --gate`: 0 lines. `prettier --check`: clean.

## Deferred manual checks

For the epic's verification pass (US-05-20-ops). Spec Open points 1: a change made in the blind windows (the first 5 s after load, between a return trigger and the next poll, between an own mutation and the next poll) is not expected to appear.

| AC         | Steps                                                                                                                                                                                                                                           | Expected                                                                                                                      | Evidence to capture                                  |
| ---------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------- |
| AC-1       | Sign in as one user in two windows side by side (same browser, then another browser, then another device), both on the Projects list. Wait 10 s, then rename or create a Project in window B. Do not touch window A (do not click or focus it). | Window A shows the change within about 5 s, with no reload; window B is not re-read a second time because of its own write.   | Short screen recording or two screenshots with times |
| AC-1, AC-7 | In window A open a Goal Edit page and type into a field without saving. In window B change the same Goal. Wait 10 s.                                                                                                                            | The typed text in A is kept; A re-reads once the form is no longer dirty or the hold ends, with no redirect and no toast.     | Screenshot of A before and after                     |
| AC-7       | In window A open DevTools, set the network offline for 15 s, then online. Then, in window B, end the session (sign out) and wait 10 s with A visible.                                                                                           | No redirect, no toast and no change in A while offline or after the ended session; the page is unchanged until the user acts. | Screenshot of A, Network tab showing the polls       |
| AC-5       | Switch window A to another tab for 30 s and come back.                                                                                                                                                                                          | No `/api/workspace/revision` request while hidden; the first poll after the return comes about 5 s later, not at once.        | Network tab with timestamps                          |

## Test file hashes

| Test file                                                                       | SHA-256                                                          |
| ------------------------------------------------------------------------------- | ---------------------------------------------------------------- |
| `apps/web/src/lib/utils/is-revision.spec.ts`                                    | 02d0f240a940d0efbef959df77c98e120982cd9c839b0d36d29deb0024cc5a44 |
| `apps/web/src/components/layout/page-reread-listener/revision-baseline.spec.ts` | 8c7f61fa535e0a835328ce2ae6165fcbb2c663bb81081ee329925d0cffbafb2f |
| `apps/web/src/components/layout/page-reread-listener/network-online.spec.ts`    | 28d28a47fa9185993309f9ee4883ebaf31bd06326eb318ad3873d0a055c607ef |
| `apps/web/src/components/layout/page-reread-listener/get-revision.spec.ts`      | b29a0d54cb52036fc371bbc3b884980fba0561f62b53f717492c543f6d32e2ab |
| `apps/web/src/components/layout/page-reread-listener/use-page-reread.spec.tsx`  | b01d9ba94b5520c2c3f3352ba1d491e044c3dd8ecae31381aba899ec6913ada0 |
| `apps/web/src/lib/api/get-workspace-revision.spec.ts`                           | 82e554835e92475013346aa07c1e099823baebf0e9184a968e7a628ee9d4e13c |
| `apps/web/src/app/api/workspace/revision/route.spec.ts`                         | a6c7f3a1da0ea600ebc36ad561a3ce7333973215c07731b5b1a34ce30ba8c912 |
| `apps/web/src/app/api/workspace/revision/route.int-spec.ts`                     | 7627327e9857dabbe12fe4587fe820dcc8956c5ed9833b3b241b64ee6e0d5522 |
