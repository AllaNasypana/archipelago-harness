---
artifact_type: test_report
story: US-01-03-web
layer: web
version: 2
status: APPROVED
updated_at: 2026-11-19T14:50:00Z
produced_by: test-writer
inputs:
  - { path: docs/stories/epic-01/US-01-03-web/story.md, version: 2 }
  - { path: docs/stories/epic-01/US-01-03-web/spec.md, version: 1 }
  - { path: docs/stories/epic-01/US-01-03-web/plan.md, version: 1 }
  - { path: docs/stories/epic-01/US-01-03-api/spec.md, version: 2 }
  - { path: docs/adr/ADR-001-web-testing.md, commit: db980bbea522 }
  - { path: docs/adr/ADR-002-google-sign-in.md, commit: e9c4b124a4ff }
  - { path: docs/adr/ADR-003-react-compiler.md, commit: db980bbea522 }
  - { path: docs/adr/ADR-004-shared-validation-vectors.md, commit: 5c0a4d0d2b9d }
  - { path: docs/adr/ADR-005-id-strategy.md, commit: 70980302ed3d }
  - { path: docs/adr/ADR-006-date-time-handling.md, commit: 70980302ed3d }
  - { path: docs/adr/ADR-007-logging-format.md, commit: 70980302ed3d }
  - { path: docs/adr/ADR-008-api-error-format.md, commit: 67528c7c4569 }
  - { path: docs/adr/ADR-009-password-hashing.md, commit: d62ca60c074a }
  - { path: docs/adr/ADR-010-session-generation.md, commit: 67528c7c4569 }
  - { path: AGENTS.md, commit: 045b378da44d }
  - { path: apps/web/AGENTS.md, commit: e417318873ab }
  - { path: apps/web/docs/web-patterns.md, commit: 8b515b92c709 }
feedback:
  - {
      at: 2026-11-19T12:47:18Z,
      from: IMPLEMENTATION,
      key: test_gap,
      path: docs/stories/epic-01/US-01-03-web/implementation.md,
      version: 1,
    }
---

# US-01-03-web — Test report

Paths are relative to `apps/web/src/`. Vector sets come from `@archipelago/shared/validation-vectors` (no case is copied, ADR-004).

## Tests

| AC | Test file | Test name (summary) | Level |
| --- | --- | --- | --- |
| AC-1 | `app/[locale]/(auth)/register/page.spec.tsx` | en/uk heading and subtitle, form rendered, `generateMetadata` titles, `notFound` | component |
| AC-1 | `features/auth/components/register-form.spec.tsx` | labels en/uk, four required inputs, Show/Hide per field, DOM order (D1), checklist 5 not met, consent unchecked, Terms/Privacy links (href, target, rel, sr text, no toggle), Sign in link, no Google | component |
| AC-1 | `components/ui/field.spec.tsx` | ReactNode error in described-by `<p>`; `describedBy` appended after hint/error; alone | unit |
| AC-1 | `features/auth/components/password-checklist.spec.tsx` | 5 rules in order; met = Check + sr "met"; not met = Circle + sr "not met"; id, aria-label; no live region; uk | unit |
| AC-1 | `proxy.spec.ts` | `/en/register` with cookie redirects to dashboard | unit |
| AC-1 | `styles/theme.spec.ts` | `success` on `card` >= 3:1 | unit |
| AC-2 | `features/auth/schemas/register-schema.spec.ts` | `fullNameVectors`, `emailVectors`, `passwordVectors`, `passwordConfirmationVectors` accept/reject; code per case; consent (true / false / missing / "true" / 1 / null); combined errors; trimming; `registerRequestSchema` timeZone/locale `.catch` | unit |
| AC-2 | `features/auth/utils/password-checks.spec.ts` | empty, length 7/8/128/129, emoji units, each class alone (Cyrillic, `١`, `²`, space, lone surrogate), `meetsPasswordPolicy` ignores length | unit |
| AC-2 | `features/auth/utils/parse-register-body.spec.ts` | non-object bodies, `{}` five fieldErrors, first code per field, consent cases, rebuild from seven keys, bad timeZone/locale | unit |
| AC-2 | `features/auth/components/register-form.spec.tsx` | no fetch on invalid submit, errors + aria-invalid, focus first failing field, mismatch + consent together, edit clears error, no blur revalidation, live checklist, consent clears, uk texts | component |
| AC-2 | `app/api/auth/register/route.int-spec.ts` | invalid bodies give 400 (fieldErrors / none), api not called, no row, no cookie; 403 origin | route handler |
| AC-2 | `features/auth/utils/session-paths.spec.ts`, `proxy.spec.ts` | (see AC-7) | unit |
| AC-3 | `lib/api/register.spec.ts` | 409 gives exact body with `fieldErrors.email`; 409 other code is unexpected | unit |
| AC-3 | `features/auth/utils/register-failure.spec.ts` | field_errors by code, unknown fields dropped, malformed give unexpected, rate_limited seconds, session_not_established | unit |
| AC-3 | `features/auth/components/register-form.spec.tsx` | 409: text + Sign in link in described-by `<p>`, Email focused, no toast, values kept, edit clears; 400 fieldErrors | component |
| AC-3 | `app/api/auth/register/route.int-spec.ts` | NestJS 409 gives BFF 409 exact body, nothing written | route handler |
| AC-4 | `lib/api/register.spec.ts` | URL/POST/headers, seven-field body, optional keys omitted, `X-Client-Ip` present/absent, timeout signal, 201 four fields, 400 passthrough / unknown field, network/timeout | unit |
| AC-4 | `features/auth/utils/browser-time-zone.spec.ts` | Intl value, throw, non-string | unit |
| AC-4 | `lib/auth/establish-session.spec.ts` | createSession args and `true`; null subject / bad dates / rejecting or throwing createSession give `false`; no logging | unit |
| AC-4 | `app/api/auth/register/route.int-spec.ts` | 204, one row, one cookie; rebuilt body; rightmost XFF, browser header ignored; D3 cookie replacement | route handler |
| AC-4 | `features/auth/components/register-form.spec.tsx` | posted JSON with trimmed fields + timeZone + locale (en/uk); `router.replace` welcome; loading stays; double submit | component |
| AC-4 | `features/auth/hooks/use-register-form.spec.tsx` | two sync submits send one; none after success; none while counting down | unit (hook) |
| AC-5 | `lib/api/register.spec.ts` | 201 with bad/missing/non-string body gives `500 session_not_established` | unit |
| AC-5 | `app/api/auth/register/route.int-spec.ts` | no sub, non-UUID sub, bad dates, past expiry, bad body each give `500 session_not_established`, nothing written | route handler |
| AC-5 | `features/auth/components/register-form.spec.tsx` | panel replaces form, text en/uk, Sign in link, focus on text, no toast | component |
| AC-5 | `features/auth/hooks/use-register-form.spec.tsx` | `isSessionNotEstablished`, no toast | unit (hook) |
| AC-6 | `features/auth/utils/register-toast.spec.ts` | rate_limited with/without wait line (en/uk), unexpected, field_errors and session_not_established give null | unit |
| AC-6 | `features/auth/hooks/use-error-toast.spec.ts` | show replaces previous, clear, unmount | unit (hook) |
| AC-6 | `features/auth/components/register-form.spec.tsx` | 429 countdown, constant accessible name, blocked Enter keeps toast node, no-header variants, uk; unexpected variants (5), focus Full name before toast, one toast per attempt, new submit / unmount dismiss | component |
| AC-6 | `app/api/auth/register/route.int-spec.ts` | 429 with/without Retry-After; 500/503/unknown/network give `500 unexpected`; nothing sensitive in responses | route handler |
| AC-7 | `app/[locale]/(public)/terms/page.spec.tsx`, `privacy/page.spec.tsx` | en/uk heading and line, `generateMetadata`, `notFound` | component |
| AC-7 | `app/[locale]/(public)/layout.spec.tsx` | AuthLayout around children | component |
| AC-7 | `features/auth/utils/session-paths.spec.ts` | `/terms`, `/privacy` public, not auth | unit |
| AC-7 | `proxy.spec.ts` | `/en|uk/terms|privacy` pass through with and without cookie | unit |

## Stubs

Each throws `not implemented` and is replaced by IMPLEMENTATION (all carry a `TEST_FIRST stub` comment). Server-only stubs start with `import 'server-only';` so `server-only.spec` keeps passing.

- `features/auth/utils/password-checks.ts`, `parse-register-body.ts`, `browser-time-zone.ts`, `register-failure.ts`, `register-toast.ts`
- `features/auth/schemas/register-schema.ts` (a `z.custom` that throws on parse)
- `features/auth/hooks/use-error-toast.ts`, `use-register-form.ts`
- `features/auth/components/password-checklist.tsx`, `register-form.tsx`
- `lib/api/register.ts`, `lib/auth/establish-session.ts`
- `app/api/auth/register/route.ts`
- `app/[locale]/(auth)/register/page.tsx`, `(public)/layout.tsx`, `(public)/terms/page.tsx`, `(public)/privacy/page.tsx`

Stub types are loose placeholders: IMPLEMENTATION adds the planned types to `features/auth/types.ts` and removes them from stub files. `TermsConsent`, `RegistrationIncomplete`, i18n keys, `constants.ts`, `index.ts` and `Field` are not stubbed: they are covered through the form spec and the existing parity test.

## Red run

Environment: `pnpm --filter @archipelago/shared build` and `pnpm --filter @archipelago/web prisma:generate` run first.

- `cd apps/web && npx vitest run`: exit 1, 302 failed / 989 passed (the 989 are pre-existing). All 302 failures are in the files above. 295 fail with `Error: not implemented` from the stubs; the rest fail on missing behavior:
  - `proxy.spec.ts` (4): `/en|uk/terms|privacy` without cookie redirect to login.
  - `session-paths.spec.ts` (2): `/terms`, `/privacy` not in `PUBLIC_PATHS`.
  - `field.spec.tsx` (2): `describedBy` is not appended.
- `npx vitest run --config ./vitest.config.integration.ts src/app/api/auth/register`: exit 1, 33 failed, all `not implemented`.
- `pnpm lint` equivalent (`eslint src --quiet`): clean. `tsc --noEmit`: 3 errors, all in `field.spec.tsx` (`error` is `string`, no `describedBy` prop), which is the expected red for plan row 13.
- Reference check (not kept): the schema, checks, parse, failure and browser-time-zone specs were run against a throwaway implementation and passed, apart from `parse-register-body` with `undefined`/`null`, which exposed that a `when` callback must not read `payload.value.password` when the body is not an object. Specs reverted to stubs afterwards. `register-form`, hook, checklist, `register.ts`, `establish-session` and the route int-spec have not been run against an implementation.

## Re-entry (v2, test_gap from IMPLEMENTATION)

Only the two named tests were fixed; no other test and no production code changed.

- `features/auth/hooks/use-register-form.spec.tsx` `renderFilled`: the consent change event was
  `{ target: { type: 'checkbox', checked: true } }`. With a `type` on the target, react-hook-form
  reads the value from the registered DOM ref, which a DOM-less `renderHook` does not have, so
  `acceptTerms` stayed unset and the schema rejected every submit (all 6 tests failed before any
  `fetch`). It now sends `{ target: { name: 'acceptTerms', value: true } }`, the value a checked
  box gives (spec: consent must be `true`, plan D2). The tests' intent (AC-4 guard, AC-5, AC-6) is
  unchanged.
- `features/auth/components/register-form.spec.tsx` "marks the rules one by one while the password
  is typed (AC-2)": after `Abcdef1!` the test pressed Backspace twice (`Abcdef`, no digit) but
  expected the digit rule met. The expected states (length and special back to "not met", the
  other three still met) are those of `Abcdef1` (7 units, BR-002 length 8–128), so the step now
  presses Backspace once. This keeps the step's intent: removing characters un-marks rules live.

Run on re-entry (implementation present, local PostgreSQL + Mailpit up, `apps/web/.env` present):

- `pnpm --filter @archipelago/web lint`: exit 0.
- `pnpm --filter @archipelago/web typecheck`: exit 0.
- `pnpm --filter @archipelago/web exec vitest run`: 103 files, 1291 tests passed.
- `pnpm --filter @archipelago/web test:int`: 6 files, 147 tests passed.

## Green on entry

On the v2 re-entry both fixed tests pass, because the implementation already does what they test (the failures were in the tests, not the code). The table below is from the v1 red run.

| Test | Reason |
| --- | --- |
| `proxy.spec.ts` terms/privacy **with** cookie (4) and `/en/register` with cookie | Protected-path and `AUTH_PATHS` behavior already passes them; kept as guards (matrix: "asserted again"). |
| `session-paths.spec.ts` `/terms/x`, `/privacy/x` not public, `/terms`, `/privacy` not auth | True today; guard against putting them in `AUTH_PATHS`. |
| `styles/theme.spec.ts` `success` on `card` 3:1 | The token already reaches 3.3:1; pure guard. |
| `field.spec.tsx` ReactNode error renders in described-by `<p>` | A node renders at runtime already; it fails typecheck (TS2322), which is its red. |

## Findings

- Plan matrix AC-2 says an empty submit shows errors under five fields. With both passwords empty the confirmation equals the password, so the schema gives four (name, email, password, consent). The form spec asserts four for the empty submit and five for "password typed, confirmation empty". Non-blocking.
- jsdom risk: the Terms/Privacy link click test stops navigation with a document click listener.
- `when` hazard above is covered by `parse-register-body.spec.ts` (`undefined`, `null`).

## Test file hashes

| Test file | SHA-256 |
| --- | --- |
| `app/[locale]/(auth)/register/page.spec.tsx` | 10017b594cd7155cdfe964c99c20dd4da581d62b2b8f671a27eb8608d6a941fe |
| `app/[locale]/(public)/layout.spec.tsx` | 34a5837ee422e9ce31c27f8ccce79aba7c6a432709ceb67d9a4083420758fb68 |
| `app/[locale]/(public)/privacy/page.spec.tsx` | 40530c0e7b0fca26d93a1a29a1ab93e8fe83a63a6ab8b3492ed43304941dbc8c |
| `app/[locale]/(public)/terms/page.spec.tsx` | b6c31e8f482c48b54715b3d5328c313e8e21a2b7255ff974289fa5f93d154633 |
| `app/api/auth/register/route.int-spec.ts` | 95a948a4db86f56bce527c5a802abbd23e4c1ddf7494c9ce754637d163278d89 |
| `components/ui/field.spec.tsx` | 57ebfc53560705d3cbca0879251105273dec341fa6e106cb81c2d9ecf469cc79 |
| `features/auth/components/password-checklist.spec.tsx` | 3c6576e6c09bec9895155c48b3e9d230a3b55dd03184c3faf3b636067961b24a |
| `features/auth/components/register-form.spec.tsx` | 2511a348379ae010f9b5baab18e50c21fc69fce8b8e2fb022cfc0866dda3765f |
| `features/auth/hooks/use-error-toast.spec.ts` | 124336209e0009cfc8d9f85959415388768c4196126af2aa58a6169c3a7cf624 |
| `features/auth/hooks/use-register-form.spec.tsx` | f619d717add12de3629066c5977d1d0b23896d8e678ab19233e0203529c683a2 |
| `features/auth/schemas/register-schema.spec.ts` | e24d9a6e19733890d9896197700db5b5af61165abc36fd47e8fce0e83e1a389d |
| `features/auth/utils/browser-time-zone.spec.ts` | af35b6987a8ca788c9faafe3fb5cf50c767fefce04625e024dc749d588a90b9b |
| `features/auth/utils/parse-register-body.spec.ts` | d5f8951e7273b98a36581734586e7f90a3ddc2b889220a16d9b892a320a5c232 |
| `features/auth/utils/password-checks.spec.ts` | 86050b57c60be6670fb68b0d39e658cbbdc27af8ae98f41daf9fa25bfc1cc91d |
| `features/auth/utils/register-failure.spec.ts` | 2ab2cbcf1960425a369c65d0be778caf025965ab65311d17ffbeb5886553f1d4 |
| `features/auth/utils/register-toast.spec.ts` | 968cf3c94021c7a8df06122295177711db221ec943bfcbb5e63710665056189b |
| `features/auth/utils/session-paths.spec.ts` | 4d4d739a28ebac7fc2652c4337806f685ccb4e24f26e828a2c53024e2b172539 |
| `lib/api/register.spec.ts` | 76a62710284b70c634106f5d69e52d9cc486bd0c4b7b32433660315b7e73301d |
| `lib/auth/establish-session.spec.ts` | d1d27cd7b513ad9fa577fa87cf1417a03915a38c89de904d90a38f885174e060 |
| `proxy.spec.ts` | 5f38873a7a10fc3b03e959df6a31611baf435ec44d8226a2578a440fe1fcc14e |
| `styles/theme.spec.ts` | bf7931b4a4de4343e40fc1c014fcef77dac8f2f17d6a6e6f8feedb08f2f6c461 |
