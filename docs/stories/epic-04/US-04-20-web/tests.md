---
artifact_type: test_report
story: US-04-20-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-08T13:00:00Z
produced_by: test-writer
inputs:
  - { path: docs/stories/epic-04/US-04-20-web/story.md, version: 2 }
  - { path: docs/stories/epic-04/US-04-20-web/spec.md, version: 2 }
  - { path: docs/stories/epic-04/US-04-20-web/plan.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-02-api/spec.md, version: 1 }
---

## Tests

All paths under `apps/web/src/`. Spec files are `Level` unit unless noted; no existing test is `update`d.

| AC         | Test file                                                         | Test name (summary)                                                                                                                                                                                                                                          | Level       |
| ---------- | ----------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ----------- |
| AC-1       | `lib/api/get-today.spec.ts`                                       | returns the api answer unchanged; sends GET `/api/v1/weeks/today` with Bearer, no-store, 5000 ms timeout, no body; only the three fields with extras; dates unchanged under `vi.setSystemTime` on another day                                                | unit        |
| AC-2       | `lib/api/get-today.spec.ts`                                       | takes no argument                                                                                                                                                                                                                                            | unit        |
| AC-3       | `lib/api/get-today.spec.ts`                                       | token failure `session_missing` / `session_expired` passed through, no fetch; api 401 `session_invalid` / `session_expired` unchanged                                                                                                                        | unit        |
| AC-4       | `lib/api/get-today.spec.ts`                                       | unexpected for api 500 / 403 / 429 / 400 without code; 13 malformed 200 bodies (missing, number, null, `2026-1-5`, with time, trailing space/newline, empty, array, null, string); non-JSON; network failure and timeout, one call, no retry; nothing logged | unit        |
| AC-1, AC-4 | `app/api/weeks/today/route.spec.ts`                               | 200 with three fields and `no-store`; one NestJS call at the weeks path with the stored token; no token or NestJS field leaks, nothing logged, no cookie; 500/403/malformed 200/unreadable/network/timeout → `500 unexpected`                                | unit        |
| AC-3       | `app/api/weeks/today/route.spec.ts`                               | no cookie → `401 session_missing`, no fetch; no row → `401 session_expired`; api 401 `session_invalid` / `session_expired` pass through; `deleteSessionByHash` not called and no cookie write                                                                | unit        |
| AC-1, AC-3 | `app/api/weeks/today/route.int-spec.ts`                           | live session → 200, no-store, no cookie; api 401 codes keep the row; no cookie → `session_missing` without fetch; near-expiry token → one refresh, weeks call with new token, row updated, 200, no cookie; refused renewal keeps the row                     | integration |
| Guards     | `lib/auth/server-only.spec.ts`, `features/server-entries.spec.ts` | existing specs, no edit; both pass with the stub (stub starts with `import 'server-only';`, sits outside `features/`)                                                                                                                                        | unit        |

## Stubs

| File                                        | Content                                                                                      |
| ------------------------------------------- | -------------------------------------------------------------------------------------------- |
| `apps/web/src/lib/api/get-today.ts`         | `import 'server-only'`, exported `Today` type and `getToday()` that throws `not implemented` |
| `apps/web/src/app/api/weeks/today/route.ts` | `GET()` that throws `not implemented`                                                        |

IMPLEMENTATION replaces both.

## Red run

- `pnpm --filter @archipelago/web test` (whole suite): exit 1; 42 failed in the two new unit files, 7294 passed. Every failure is `Error: not implemented` from a stub (adapter: 29, route: 13).
- `pnpm --filter @archipelago/web test:int`: exit 1; 6 failed, all in `route.int-spec.ts` (`Error: not implemented`), 287 passed. Database was up.
- `tsc --noEmit` and `eslint` on the new files: clean.
- `API_BASE_URL=http://localhost:3999 test:int` not run in this stage (the new int spec sets no API URL itself; the plan lists it for IMPLEMENTATION).

## Green on entry

- `get-today.spec.ts` > "takes no argument (AC-2)": passes against the stub, because `getToday.length` is 0 for the stub signature. It is a signature guard, not behavior, and stays valid once the adapter is written.

## Test file hashes

| Test file                                            | SHA-256                                                          |
| ---------------------------------------------------- | ---------------------------------------------------------------- |
| `apps/web/src/lib/api/get-today.spec.ts`             | 2ce3bbbb4ea6179a0e50c274b1f128bd2466e7ce39fb62d23f4b2decfb72e265 |
| `apps/web/src/app/api/weeks/today/route.spec.ts`     | c81756f1778aaef4ba4aa7e0b0eb3d1fc4dbf690085cd0fb18222fbdb8d534b8 |
| `apps/web/src/app/api/weeks/today/route.int-spec.ts` | bf3daad22916dda02737c6e2f0eec7dca1d44bfa5dc5e40cd6bf53940cf6baf8 |
