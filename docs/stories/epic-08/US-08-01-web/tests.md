---
artifact_type: test_report
story: US-08-01-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-27T07:42:54Z
produced_by: test-writer
inputs:
  - { path: docs/stories/epic-08/US-08-01-web/story.md, version: 2 }
  - { path: docs/stories/epic-08/US-08-01-web/spec.md, version: 2 }
  - { path: docs/stories/epic-08/US-08-01-web/plan.md, version: 1 }
  - { path: docs/stories/epic-08/US-08-01-api/spec.md, version: 2 }
---

# US-08-01-web — Tests

## Tests

Paths are under `apps/web/`; `R/` = `src/features/reflections/`, `O` = `R/components/reflection-overview/index.spec.tsx`.

| AC | Test file | Test name | Level |
| --- | --- | --- | --- |
| 1, 2, 6 | src/lib/api/list-past-weeks.spec.ts | `listPastWeeks request` (3) | unit |
| 2, 5, 6 | src/lib/api/list-past-weeks.spec.ts | `listPastWeeks failures` (8) | unit |
| 1–3 | src/app/api/reflections/weeks/route.spec.ts | 200 and `no-store`; cursor only; empty and repeated cursor (4) | route handler |
| 6 | src/app/api/reflections/weeks/route.int-spec.ts | `with a stored session` (4) | integration |
| 2, 5, 6 | R/requests/get-past-weeks-page.spec.ts | `getPastWeeksPage` (10) | unit |
| 4 | R/utils/reflection-week-href.spec.ts | keeps the prefix, names the Monday (`en`, `uk`) | unit |
| 1 | O | `rows`: api order, names, badge by `status`, time in the item zone, headers (3) | component |
| 2 | O | `Load more`: next page; two presses, one request; failure and Try again (3) | component |
| 3 | O | `in the first week` (`en`, `uk`) | component |
| 4 | O | `line and links` (3); absence of the line is asserted in the AC-3 and AC-5 cases | component |
| 5 | O | `loading` (1); `load error`: `en`/`uk`, retry, later re-read (4) | component |
| 7 | O | `focus of Try again` (4) | component |
| 6 | O | `ended session`: first and next page (2) | component |
| 1, 5 | src/app/[locale]/(protected)/reflection/page.spec.tsx | header, `Suspense` fallback, tab title, `notFound` (5) | component |
| — | src/components/component-folders.spec.ts | `features/reflections/components` has no flat `.tsx` | update |
| 1, 7 | e2e/reflection-overview.browser-spec.ts | pages through a year of past weeks with the keyboard | browser |
| 7 | e2e/reflection-overview.browser-spec.ts | Try again of a failed next page; of a failed first page (2) | browser |
| 7 | e2e/no-horizontal-scroll.browser-spec.ts | 320 px `en`/`uk`: overview and Load more states; first week; loading, error, retrying (6) | browser, update |
| 1, 7 | e2e/no-horizontal-scroll.browser-spec.ts | table fits its card, one badge and time per row at 320, 640, 768 px (`en`, `uk`) | browser, update |
| 1, 7 | e2e/sign-up.ts, e2e/past-weeks.ts | support: `signUp` returns the email; move-back and stubbed pages | browser, update |

Existing tests the matrix names and leaves unchanged (green now): `messages.spec.ts` parity,
`use-load-more-focus.spec.tsx` and `use-paged-list.spec.tsx` cases. No other existing test broke.

## Stubs

| File (under `apps/web/`) | Stub |
| --- | --- |
| src/lib/api/list-past-weeks.ts, src/app/api/reflections/weeks/route.ts, R/requests/get-past-weeks-page.ts, R/utils/reflection-week-href.ts | planned signature, throws `not implemented`; the `void` lines only silence lint |
| R/components/reflection-overview/index.tsx, R/components/week-table-fallback/index.tsx | render `null` |
| R/index.ts | the two planned exports |
| src/app/[locale]/(protected)/reflection/page.tsx | renders `null`, empty metadata |
| src/features/i18n/messages/en.json, uk.json | the `reflections.overview` strings of spec.md → Strings, verbatim (final, the browser specs name controls by them) |

The request stub returns `Promise<never>`: `types.ts` (plan change 4) is not created. `R/.gitkeep` is
left for IMPLEMENTATION.

## Red run

| Command | Result |
| --- | --- |
| `pnpm --filter @archipelago/web test` | exit 1: 54 failed, 14323 passed; only the new cases fail |
| `pnpm --filter @archipelago/web test:int` | exit 1: 4 failed (the new file), 379 passed |
| `playwright test`, new cases and sign-up, 3 browsers, under `caffeinate`, running `pnpm dev` | exit 1: 33 failed, 3 passed (sign-up) |
| `playwright test sign-up-failure` (it exercises the changed `signUp`) | 39 passed |
| `pnpm typecheck`; `pattern-check --gate` | pass |

The whole `test:browser` suite was not run.

| Failing tests | Where it fails |
| --- | --- |
| adapter 11, route handler 4, request 10, href 2 | the stub call: `not implemented` (assertions on `resolves` report the rejection) |
| route int-spec 4 | `GET` stub: `not implemented` |
| page 3 header and title groups (4) | `undefined` → header props; `{}` → `{ title }` |
| page `notFound` (1) | resolved `null` → rejects `NEXT_NOT_FOUND` |
| O, all 22 | first `findBy…` of the state: no week link, table, heading, line or button |
| browser: year of past weeks | 0 week links → 25 (sign-up, move-back and the sidebar link passed) |
| browser: the other 10 cases | the first assertion on a row, heading, status or button of the page: not found |

`component-folders.spec.ts`: the updated case failed before the stub folders existed (`ENOENT` for
`features/reflections/components`) and passes with them; it is a structure guard.

The unit, route-handler, component and page cases (54) were also run against a throwaway
implementation in a scratch copy of `src/` (not in the repository): all passed. The int spec and the
browser cases have not passed against any implementation.

## Test file hashes

| Test file | SHA-256 |
| --- | --- |
| apps/web/src/lib/api/list-past-weeks.spec.ts | 6d1a1b875e9a11195bcc9768ec64a8d438b9f34a3b61659b0ac09c915fa381b0 |
| apps/web/src/app/api/reflections/weeks/route.spec.ts | 168f6375b60fbfb66241d41a32bdddfa4a3e70f5b366393e12b6cd3ee6330db1 |
| apps/web/src/app/api/reflections/weeks/route.int-spec.ts | f052150bfd08caf67b3d18de2f60fb4c27afe0c1af8f1cd5edc465ec1810ebed |
| apps/web/src/features/reflections/requests/get-past-weeks-page.spec.ts | c261c0d841c93044c76898274c029042f3e6b1270aa4bc648328447849203d9c |
| apps/web/src/features/reflections/utils/reflection-week-href.spec.ts | b8eda366a1816efacfb386dea112a5263c360751d34cc634712008f3f41f58e5 |
| apps/web/src/features/reflections/components/reflection-overview/index.spec.tsx | 8350c1166ac1274e938a478bbaa1af3733c01d96f10175634db76085b8b7973e |
| apps/web/src/app/[locale]/(protected)/reflection/page.spec.tsx | a71419e3d13480b0b06181f2800086ebccb3b76b6fd69fc35bdd1a156cd33bcc |
| apps/web/src/components/component-folders.spec.ts | cb7fe6914985977d46be9078dba3cfb3d133b55eb6156ae9d137086b14d47a3f |
| apps/web/e2e/sign-up.ts | 2171e6e05d43791c8aeafe70514e71819068bff33a20dba690f000d1910e1546 |
| apps/web/e2e/past-weeks.ts | e1ce591d5b2227d379d76b8ab736be36f9b048456bd66dcb19a92a5452039f4f |
| apps/web/e2e/reflection-overview.browser-spec.ts | 89fd02b25cf46d84452b2480f9ce43faffbeeb973f71132d52c81b41aced0c69 |
| apps/web/e2e/no-horizontal-scroll.browser-spec.ts | a3aef1862d0488f662132ec7756f368f3f3c93d19dac58a36a519395347e258a |
