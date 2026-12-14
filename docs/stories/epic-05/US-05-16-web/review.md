---
artifact_type: review
story: US-05-16-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-14T19:38:35Z
produced_by: story-reviewer
inputs:
  - { path: docs/stories/epic-05/US-05-16-web/story.md, version: 2 }
  - { path: docs/stories/epic-05/US-05-16-web/context.md, version: 3 }
  - { path: docs/stories/epic-05/US-05-16-web/spec.md, version: 2 }
  - { path: docs/stories/epic-05/US-05-16-web/plan.md, version: 1 }
  - { path: docs/stories/epic-05/US-05-16-web/tests.md, version: 1 }
  - { path: docs/stories/epic-05/US-05-16-web/implementation.md, version: 1 }
  - { path: docs/stories/epic-05/US-05-13-api/spec.md, version: 3 }
verdict: PASS
---

# US-05-16-web — Review

## Verdict

PASS. Every check passes, all seven spec ACs have passing tests, the diff follows the plan and
patterns 01, 07, 08, 11, 12 and 13, and there are no blocking findings.

## Checks

Diff: `git diff ebd7a45 -- apps packages infra .github` plus untracked files. That is 2 modified
files (`use-page-reread.ts`, `use-page-reread.spec.tsx`) and 14 new files, all under `apps/web/src`.

| Command                                                                             | Exit | Result                                                                               |
| ----------------------------------------------------------------------------------- | ---- | ------------------------------------------------------------------------------------ |
| `pnpm db:up`                                                                        | 0    | up                                                                                   |
| `pnpm --filter @archipelago/api prisma:generate`                                    | 0    | generated                                                                            |
| `pnpm --filter @archipelago/web prisma:generate`                                    | 0    | generated                                                                            |
| `pnpm format:check`                                                                 | 0    | clean                                                                                |
| `pnpm turbo run lint typecheck test build`                                          | 0    | 12/12 tasks (11 cached, build included); web 600 files / 10824 tests, api 132 / 3057 |
| `pnpm --filter @archipelago/web test:int`                                           | 0    | 21 files, 347 tests                                                                  |
| `API_BASE_URL=http://localhost:3999 pnpm --filter @archipelago/web test:int` (plan) | 0    | 21 files, 347 tests (7 of `route.int-spec.ts`)                                       |
| `pnpm exec eslint` on the 16 story files (apps/web)                                 | 0    | no warning, no error                                                                 |
| `node scripts/pattern-check.mjs ebd7a45`                                            | 0    | nothing found (§8, §9, comment width)                                                |
| `node scripts/pattern-check.mjs --gate` (plan)                                      | 0    | 0 lines                                                                              |
| SHA-256 of the 8 test files vs `tests.md`                                           | —    | all 8 identical; no test repairs (`implementation.md` → None) is correct             |

## AC coverage

Paths under `apps/web/src/`. `L/` is `components/layout/page-reread-listener/`.

| AC   | Test                                                                                                                                                                                                                                                                                                                | Passing |
| ---- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------- |
| AC-1 | `L/use-page-reread.spec.tsx` "re-reads once…", "takes the new value…", "re-reads nothing when… equals", "marks an active query…", "…when the hold is released", "keeps the baseline of a poll-started re-read…"; `L/revision-baseline.spec.ts`                                                                      | yes     |
| AC-2 | hook "adopts the first answer as the baseline…", "adopts the answer after a return trigger that started a re-read…", "keeps the baseline when a return trigger is dropped…"; baseline spec (reset, adopted)                                                                                                         | yes     |
| AC-3 | hook "sends no poll while a mutation of the tab is pending…", "ignores a changed answer that arrives while a mutation is pending…"; baseline spec (`canCompare` false, older generation)                                                                                                                            | yes     |
| AC-4 | hook "keeps the baseline of a poll-started re-read, and re-reads a change that arrived while it was due, once", "…return trigger is dropped…"; baseline spec (not idle → ignored, baseline kept)                                                                                                                    | yes     |
| AC-5 | hook "first poll 5 s after mounting…", "no second request while one is in flight", hidden/offline `it.each`, "starts the 5 s count again on a return…", "keeps the interval through a re-render", "ignores an answer after the tab went hidden", "clears the timer on unmount"; `L/network-online.spec.ts`          | yes     |
| AC-6 | `lib/api/get-workspace-revision.spec.ts`, `app/api/workspace/revision/route.spec.ts`, `route.int-spec.ts` (live 200 no `Set-Cookie`, `session_missing` with no NestJS call, `session_expired` row kept, renewal ok/refused); `lib/utils/is-revision.spec.ts`; `lib/auth/server-only.spec.ts` covers the new adapter | yes     |
| AC-7 | `L/get-revision.spec.ts` (401s, 500, bad body, reject → `null`); hook failure `it.each` (no invalidate, refresh, toast, redirect), "keeps the baseline over a failed poll…", "adopts the first answer that counts…"                                                                                                 | yes     |

## Findings

| #   | Severity     | Part        | File:line                                                      | Finding                                                                                     | Fix                                                                     |
| --- | ------------ | ----------- | -------------------------------------------------------------- | ------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------- |
| F1  | non-blocking | Readability | `L/get-revision.ts:12`, `lib/api/get-workspace-revision.ts:15` | Both unwrap `body.revision` before `isRevision`; follows plan #1 and the `toToday` template | Optional: one `revisionOf(body)` in `lib/utils/is-revision.ts`, or keep |

Checked with no finding:

- **Boundaries.** The route and adapter are server-only and read the api only through `getLiveAccessToken`. The browser calls only the same-origin BFF. No `bff` schema change. No business rule in the web: the revision is opaque and compared with `===`.
- **Security.** The route body is `{ revision }` only, built by `toRevision`, which drops extra fields. No token or session data in the body. The route never calls `sessionFailureResponse`, `endSession` or a cookie write, which pattern 11 allows for a GET. No logging. No `withSameOrigin`, which is correct for a GET. No secrets. `getRevision` never touches `window.location` (D-05-28).
- **Contract.** `GetWorkspaceRevisionData['url']` is used with `satisfies`, and `WorkspaceRevisionResponseDto` is imported type-only. `401` handling follows US-05-13-api → Errors. The `^[0-9]+$` check matches its Response DTO. There are no shared vectors (no input).
- **Patterns.**
  - §1: no `useMemo` or `useCallback`. Refs are read only inside effects and handlers.
  - §8: the single-owner helpers stay in the listener folder. `isRevision`, which has two users, is in `lib/utils`.
  - §12: the int spec stubs `fetch` and seeds `createSession`. Fake timers are advanced in `act`.
  - §13: browser events are subscribed in effects with cleanup.
  - Every row of `plan.md` → Patterns holds.
- **Framework.** A Route Handler `GET` export. Both doc paths cited in the plan exist, and neither marks the export as deprecated.
- **Scope.** Only `apps/web/src`, and only the plan's 8 files plus their tests. `index.tsx`, the layout, `QueryProvider`, the store and `mark-active-queries.ts` are unchanged.

## Promote

- **P1**: `apps/web/docs/patterns/13-browser-navigation.md`, the "Re-read on return" bullet. After "…`pageshow` persisted." insert:
  "While the tab is visible and online it also polls `GET /api/workspace/revision` every 5 s
  (`useRevisionPoll`, plain `fetch`, never a query) and re-reads the same way when the revision
  differs from its baseline. The first answer after mount, after a return re-read or after the
  tab's own mutation is adopted without a re-read. (D-05-24, US-05-16-web)"
- **P2**: `apps/web/docs/patterns/07-bff-errors.md`, the BFF `GET` read bullet. After the D-04-28 exception append:
  "Likewise the background revision poll of `PageRereadListener` treats every failure,
  `session_*` included, as no answer: no redirect, no toast, polling goes on. (D-05-28,
  US-05-16-web)"
- **Module map** `docs/architecture/module-map.md:79` (shared re-read line, not a feature row). Replace "US-05-16-web adds the revision poll to it." with:
  "Its revision poll (`use-revision-poll`, `get-revision`, BFF `GET /api/workspace/revision` →
  `lib/api/get-workspace-revision`; D-05-24, D-05-28) is delivered (US-05-16-web)."

## For the human

- Deferred to the epic's verification pass: 4 check(s), `tests.md` → Deferred manual checks.
- Residual risk (spec Open points 5, approved as open): the browser `fetch` in `getRevision` has
  no timeout. A poll that stalls on the network keeps the in-flight guard set, and polling
  stops until the page reloads. The return re-read still works. If you want to close it: use
  `AbortSignal.timeout(REVISION_POLL_MS)` and treat an abort as `null`. That is a small
  follow-up story.
- Residual risk (Open points 1): there are blind windows after load, after a return trigger and
  after the tab's own mutation. During them, a change made elsewhere is absorbed into the
  baseline. US-05-20-ops must not expect it to appear, and `tests.md` says so.
- Where to look in the diff:
  - `use-page-reread.ts` → `startPoll`: the generation is captured at tick time, and `canCompare`
    is re-checked at answer time.
  - The `[queryClient]` mutation subscription now also resets the baseline on `added`.
  - Load is one BFF request per visible tab every 5 s (Open points 3).
- F1 is optional and does not block.
