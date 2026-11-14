---
artifact_type: test_report
story: US-01-01-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-11-14T16:10:00Z
produced_by: test-writer
inputs:
  - { path: docs/stories/epic-01/US-01-01-web/story.md, version: 2 }
  - { path: docs/stories/epic-01/US-01-01-web/spec.md, version: 1 }
  - { path: docs/stories/epic-01/US-01-01-web/plan.md, version: 1 }
  - { path: docs/stories/epic-01/US-01-12-api/spec.md, version: 2 }
  - { path: docs/adr/ADR-001-web-testing.md, commit: db980bbea522 }
  - { path: docs/adr/ADR-004-shared-validation-vectors.md, commit: 5c0a4d0d2b9d }
  - { path: docs/adr/ADR-008-api-error-format.md, commit: d62ca60c074a }
  - { path: AGENTS.md, commit: 045b378da44d }
  - { path: apps/web/AGENTS.md, commit: e417318873ab }
  - { path: apps/web/docs/web-patterns.md, commit: ba721481b907 }
---

# US-01-01-web — Tests (TEST_FIRST)

Paths are under `apps/web/`. Texts asserted are the spec "Strings" values verbatim (not read from
`messages/*.json`, which do not have the keys yet), so the tests also prove the strings are added.

## Tests

| AC | Test file | Test name (summary) | Level |
| -- | --------- | ------------------- | ----- |
| AC-1 | `src/app/[locale]/(auth)/login/page.spec.tsx` | h1 + subtitle en/uk, `SignInForm` present, tab title en/uk, unknown locale -> `notFound` | page |
| AC-1 | `src/features/auth/components/sign-in-form.spec.tsx` | en/uk fields, button, links; Show/Hide; no Remember Me / Google; empty always-mounted alert | component |
| AC-2 | `sign-in-form.spec.tsx` | "Signing In…" disabled, second Enter + click -> one `fetch` with `('/api/auth/sign-in', POST, {email,password})`; `204` -> `router.replace('/<locale>/dashboard')`, stays loading | component |
| AC-2, AC-4 | `src/features/auth/hooks/use-sign-in-form.spec.tsx` | D7 guard: two sync submits -> one fetch; no fetch after `ok`; no fetch during a wait | hook |
| AC-2 | `src/app/api/auth/sign-in/route.int-spec.ts` | `204` empty body, one `bff.session` row (`user_id` = `sub`, `expires_at`), one `__Host-session` write; 40-day cap; api URL/method/once | route handler |
| AC-2 | `src/lib/api/sign-in.spec.ts` | one POST, JSON body, headers, no cookie/authorization, four string fields, each missing/non-string -> unexpected, no retry | unit |
| AC-2 | `src/lib/auth/access-token.spec.ts` | `sub` of valid token; 7 malformed cases -> `null` | unit |
| AC-2 | `src/lib/api/config.spec.ts` | `parseApiBaseUrl` accepts 2, rejects 6 naming `API_BASE_URL`, never the value | unit |
| AC-2 | `src/providers/query-provider.spec.tsx`; `src/app/[locale]/layout.spec.tsx` (modified) | `QueryProvider` gives a client; layout nests it in `I18nProvider` around children | unit |
| AC-3 | `sign-in-form.spec.tsx` | `401` -> notice en/uk, email kept, password empty + focused, no redirect | component |
| AC-3 | `route.int-spec.ts` | `401 invalid_credentials` passes through, no row, no cookie | route handler |
| AC-3, AC-4, AC-6 | `src/lib/api/errors.spec.ts` | mapper rows (400 pass-through/unexpected, 401, 429 + `Retry-After`, 403/500/503/non-JSON), `bffErrorResponse` | unit |
| AC-3, AC-4, AC-6 | `src/features/auth/utils/sign-in-failure.spec.ts` | mapping by `code`; `errorText` known/unknown (`is_string`) | unit |
| AC-4 | `src/features/auth/utils/parse-retry-after.spec.ts` | `'30'`, `'1'` accepted; 7 rejects -> `null` | unit |
| AC-4 | `src/features/auth/utils/remaining-seconds.spec.ts` | -1 ms, exact, +1 ms, 29 001 ms, 30 000 ms | unit |
| AC-4 | `src/features/auth/hooks/use-retry-countdown.spec.ts` | 3,2,1,0 ticks; timer cleared at 0 and on unmount; clock jump uses deadline | hook |
| AC-4 | `src/features/i18n/utils/format-message.spec.ts` | one/two placeholders, unknown kept, none | unit |
| AC-4 | `sign-in-form.spec.tsx` | countdown, disabled button label, F3 constant announced text without digits, visible text `aria-hidden`, no submit during wait, alert empty at 0, unknown-N fallback (visible, no duplicate), uk | component |
| AC-4 | `route.int-spec.ts` | `429` with / without `Retry-After`; no row, no cookie | route handler |
| AC-5 | `sign-in-form.spec.tsx` | no `w-[Npx]`, `w-full` button, `flex-wrap` alert and registration line | component |
| AC-5 | manual (plan) | 360 px en/uk with rate-limited notice; jsdom cannot measure overflow (AGENTS.md §8.7) | manual |
| AC-6a | `src/features/auth/schemas/sign-in-schema.spec.ts` | `it.each` over every accept/reject of `signInEmailVectors` and `signInPasswordVectors` (imported from `@archipelago/shared/validation-vectors`, ADR-004), trim/no-trim, `is_string` | unit |
| AC-6a | `sign-in-form.spec.tsx` | blank email, 1025-char password: text under field, `aria-describedby`, no per-field alert, no fetch, values kept | component |
| AC-6b | `sign-in-form.spec.tsx`; `route.int-spec.ts` | BFF `400` field error under Email, focused, password cleared; route passes `fieldErrors` through | component, route handler |
| AC-6c | `sign-in-form.spec.tsx` | BFF `500` and rejected `fetch` -> unexpected notice, email kept, password empty + focused | component |
| AC-6c | `route.int-spec.ts` | 8 cases (api 503, 400 w/o fieldErrors, fetch rejects, missing `refreshToken`, bad `sessionExpiresAt`, no string `sub`, 500 ms deadline, non-UUID `sub`) -> `500 unexpected`, no row, no cookie | route handler |
| AC-7a | `route.int-spec.ts` | no / foreign `Origin` -> `403 origin_not_allowed`, api not called | route handler |
| AC-7b | `src/lib/api/client-ip.spec.ts` | rightmost entry, spaces, empty, missing, not validated | unit |
| AC-7b | `route.int-spec.ts` | `X-Client-Ip` from `X-Forwarded-For`; browser `X-Client-Ip` never forwarded; absent when no header | route handler |
| AC-7c | `src/features/auth/utils/parse-sign-in-body.spec.ts` | non-objects, `{}`, non-string email, rebuilt output | unit |
| AC-7c | `route.int-spec.ts` | non-JSON, `[]`, `{}`, numeric email, blank email -> 400 and no api call; outgoing body exactly `{"email","password"}` | route handler |
| AC-7d | `route.int-spec.ts` | 204/400/401/429/500/403 bodies and headers contain no token, `sub`, `sessionExpiresAt` | route handler |
| AC-7d | `src/lib/auth/server-only.spec.ts` (modified) | `../api` added to `roots` | unit |
| AC-2, AC-7d | manual (plan) | one end-to-end sign-in against a running api | manual |

## Stubs

Created only so tests compile; each throws `not implemented` (except the two type-only files).
IMPLEMENTATION fills or replaces them (planned signatures; implementation may widen types).

- `src/features/i18n/utils/format-message.ts`
- `src/features/auth/schemas/sign-in-schema.ts` (object with a throwing `safeParse`; the real one is a Zod schema)
- `src/features/auth/utils/parse-sign-in-body.ts`, `parse-retry-after.ts`, `remaining-seconds.ts`
- `src/features/auth/utils/sign-in-failure.ts` (also exports the `SignInFailure` type; plan row 6 moves it to `features/auth/types.ts`, update the import in the spec only if needed — specs import only `toSignInFailure` and `errorText`)
- `src/features/auth/hooks/use-retry-countdown.ts`, `use-sign-in-form.ts`
- `src/features/auth/components/sign-in-form.tsx`
- `src/providers/query-provider.tsx`
- `src/app/[locale]/(auth)/login/page.tsx`
- `src/app/api/auth/sign-in/route.ts`
- `src/lib/api/config.ts`, `client-ip.ts`, `errors.ts`, `sign-in.ts`, `src/lib/auth/access-token.ts`
- Type-only, final as written: `src/types/bff-error.ts`, `src/lib/api/types.ts`

Test configuration changed: `vitest.config.integration.ts` adds `test.env.API_BASE_URL`
(`env.API_BASE_URL ?? 'http://localhost:3001'`, plan row 30). `apps/web/.env` is not edited.

Seams the tests rely on (IMPLEMENTATION must keep them):

- `useSignInForm()` returns `register`, `isLoading`, `isWaiting`, `onSubmit`; the hook spec sets values through `register(name).onChange({ target: { name, value }, type: 'change' })`.
- `SignInForm` is rendered inside `I18nProvider` and a `QueryClientProvider`; it uses `useRouter().replace` from `next/navigation` and global `fetch('/api/auth/sign-in', …)`.
- The alert is `role="alert"`, always mounted; the rate-limited visible sentence is its own element with `aria-hidden="true"` (or inside one); the `sr-only` sentence is plain text.
- The route reads `process.env.API_BASE_URL` per call; `lib/api/sign-in.ts` calls global `fetch(url: string, init)` with `init.headers` as a `Headers`-compatible value.
- `apiFailure(response, { expected: [[status, code], …], fields })` and `bffErrorResponse(failure)` as in plan row 25.

## Red run

Environment: DB up (`archipelago-postgres-1`), `apps/web/.env` has no `API_BASE_URL` (the int config supplies the test value).

- `pnpm --filter @archipelago/web prisma:generate` ok; `pnpm --filter @archipelago/web typecheck`: exit 0 (tests and stubs compile).
- `pnpm --filter @archipelago/web test`: exit 1. 17 files failed, 25 passed; **154 failed**, 263 passed.
  - Failure reasons: 146 `Error: not implemented` (stub reached), 6 `config.spec` rejects expecting `/API_BASE_URL/` but got `not implemented`, 1 `layout.spec` `QueryProvider` not found in the tree (`expected undefined to be defined`), 1 `page.spec` notFound case got `not implemented`. No import, syntax or setup errors.
  - Every new test in the files above fails. Existing 263 tests pass unchanged.
- `pnpm --filter @archipelago/web test:int`: exit 1. `route.int-spec.ts`: **31 failed**, all `Error: not implemented`; the 2 existing int files (26 tests) pass.

## Green on entry

Not a re-entry. Two guard specs pass because the stubs comply, not because behavior exists:

- `src/lib/auth/server-only.spec.ts` (modified): with `../api` in `roots` it passes since every stub starts with `import 'server-only';`. It becomes a real guard for the files IMPLEMENTATION adds.
- `src/app/[locale]/layout.spec.tsx`: the 6 existing cases still pass; only the new QueryProvider case is red.

Not verified yet (all component/hook specs are red on stubs, so they were never run against a real
implementation): the fake-timer plus `userEvent` flow in the AC-4 component tests
(`shouldAdvanceTime: true`, countdown drift tolerance < 500 ms), and `register().onChange` value
injection in the hook spec. IMPLEMENTATION should report a test it believes is wrong back to REVIEW
as `test_gap`, not edit it.

## Test file hashes

| Test file | SHA-256 |
| --------- | ------- |
| `apps/web/src/app/[locale]/layout.spec.tsx` | `556b7545f49ff1626f3e4737be27b2a5f80dced615b46472f362c43137c0fa98` |
| `apps/web/src/lib/auth/server-only.spec.ts` | `c3d804f9ab7d97c566e3e486eda3177ce0f6dc5093a1246aef76e8c90032102a` |
| `apps/web/vitest.config.integration.ts` | `5727b10464d760d9635351fde7f01b410a8a297f9d18b7d9f5b39baf4da52fbd` |
| `apps/web/src/app/[locale]/(auth)/login/page.spec.tsx` | `4b8485a0611225b5db57cc8d2dc7016772021306a3f478e41182c4040b10ed2c` |
| `apps/web/src/app/api/auth/sign-in/route.int-spec.ts` | `57e95cc36a9c34dee1e2d05f3c03b80e08d35aba2293658e7e45de8efa9cafa9` |
| `apps/web/src/features/auth/components/sign-in-form.spec.tsx` | `b26924e82a3a9ac5e7580cf7c14dd9b563c1485b1e9c23f16a4328c97db7a095` |
| `apps/web/src/features/auth/hooks/use-retry-countdown.spec.ts` | `af2ceadf719baf7e608e7789221852d488f7f05d140d7ca20634edbca22608cb` |
| `apps/web/src/features/auth/hooks/use-sign-in-form.spec.tsx` | `fddf741ea86545b3dabb7c64629ff867ce60c8c6c2f4a846471cc0e56fc852d5` |
| `apps/web/src/features/auth/schemas/sign-in-schema.spec.ts` | `09631d6486eab0b2a71f1fa35c4dcf69d21ddfc78d749f0b5436877b8919a08a` |
| `apps/web/src/features/auth/utils/parse-retry-after.spec.ts` | `039231fd17979401dc062721504c4823bc52911dc923edd245f04eee1d0d17a2` |
| `apps/web/src/features/auth/utils/parse-sign-in-body.spec.ts` | `46535ce9ca1420162426336406b032e4b6fb7ef46137b33e619381e85399a60f` |
| `apps/web/src/features/auth/utils/remaining-seconds.spec.ts` | `45ea2e9a00b582823b17844051729b7480c60f19d954fd3c4f1e164e49ba14d1` |
| `apps/web/src/features/auth/utils/sign-in-failure.spec.ts` | `aae7ae9195bb8bb9a4673f7fda73b3a962241f8452ef17316c9070191db3d0b3` |
| `apps/web/src/features/i18n/utils/format-message.spec.ts` | `ecb8d0c566e1912db4e97dd67aff3d93cadbb1ec45968b4d44f7f8f4558afed3` |
| `apps/web/src/lib/api/client-ip.spec.ts` | `e096ffe223ed447e6aec6affb1aaa7d9855b7e5b16a577292c02bb0bb7288cda` |
| `apps/web/src/lib/api/config.spec.ts` | `10cc9cd020de416d209bd1a36e99b385819d10b2b5ddda11666139cb85be462e` |
| `apps/web/src/lib/api/errors.spec.ts` | `d8528d382f14e00385e80172075a84324535bdda57bcc8de53cee58fb8c42229` |
| `apps/web/src/lib/api/sign-in.spec.ts` | `c53e4e6085f63615934252ef474a59565f115fe2ccbb388ada4fb9a3f0a36a2f` |
| `apps/web/src/lib/auth/access-token.spec.ts` | `0488c927a42e88b060c6e9858e4df32b7fdef7d6bdf54fdc3f0a1d72378f66e9` |
| `apps/web/src/providers/query-provider.spec.tsx` | `f71bae9e8d4a73567b8a2208ffd59f2a162d1d7d4af07dfca92403aa00ed67d8` |
