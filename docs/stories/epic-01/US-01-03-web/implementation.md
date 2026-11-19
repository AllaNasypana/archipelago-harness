---
artifact_type: implementation_report
story: US-01-03-web
layer: web
version: 3
status: APPROVED
updated_at: 2026-11-19T14:58:00Z
produced_by: next-implementor
inputs:
  - { path: docs/stories/epic-01/US-01-03-web/story.md, version: 2 }
  - { path: docs/stories/epic-01/US-01-03-web/spec.md, version: 1 }
  - { path: docs/stories/epic-01/US-01-03-web/plan.md, version: 1 }
  - { path: docs/stories/epic-01/US-01-03-web/tests.md, version: 2 }
  - { path: docs/stories/epic-01/decisions.md, version: 22 }
  - { path: docs/stories/epic-01/US-01-03-api/spec.md, version: 2 }
  - { path: docs/design/README.md, commit: db980bbea522 }
  - { path: AGENTS.md, commit: 045b378da44d }
  - { path: apps/web/AGENTS.md, commit: e417318873ab }
  - { path: apps/web/docs/web-patterns.md, commit: 8b515b92c709 }
feedback:
  - {
      at: 2026-11-19T12:54:32Z,
      from: REVIEW,
      key: implementation_issues,
      path: docs/stories/epic-01/US-01-03-web/review.md,
      version: 1,
    }
---

# US-01-03-web — Implementation

Plan row numbers in brackets; paths relative to `apps/web/src/`. The 21 test files hashed in `tests.md` are untouched (SHA-256 re-checked, all equal). Every `TEST_FIRST stub` is replaced. **Result: `PASS`**. Version 2 re-runs every check against `tests.md` v2, which fixed the two test gaps reported in v1 without touching production code; no production code changed in that re-entry. Version 3 answers `review.md` v1: blocking F1, F2 and non-blocking F3–F5 are fixed as pure refactors (see "Review fixes"); F6 and F7 are left as instructed.

## Changes

| File | Change | AC |
| --- | --- | --- |
| `features/i18n/messages/en.json`, `uk.json` [1] | `auth.register.*`, `legal.*` and the seven new `errors.*` keys, spec texts, both locales | AC-1..7 |
| `features/auth/constants.ts` [2] | `/terms`, `/privacy` in `PUBLIC_PATHS` only; `EMAIL_PATTERN` (verbatim from the api spec); `REGISTER_FIELDS` (one list of the five fields, see Deviations) | AC-2, 7 |
| `features/auth/types.ts` [3] | `RegisterFormInput`, `RegisterValues` (D2), `RegisterField`, `RegisterRequest`, `RegisterFieldErrors`, `PasswordChecks`, `RegisterFailure`, `RegisterOutcome` | AC-2..6 |
| `features/auth/utils/password-checks.ts` [4] | `passwordChecks`, `meetsPasswordPolicy`; stub type removed | AC-2 |
| `features/auth/schemas/register-schema.ts` [5] | `registerFieldsSchema` (not exported), `registerSchema`, `registerRequestSchema`; length checks by UTF-16 units; confirmation refine with `when` that reads `payload.value` only after an object and two-string check | AC-2, 4 |
| `features/auth/utils/parse-register-body.ts` [6] | Rebuilds the body from the seven keys; first code per field; non-field issue gives no `fieldErrors` | AC-2, 4 |
| `features/auth/utils/browser-time-zone.ts` [7] | `Intl` read, `undefined` on throw or non-string | AC-4 |
| `features/auth/utils/register-failure.ts`, `register-toast.ts` [8, 9] | Mapping by `code`; toast content per failure | AC-3, 5, 6 |
| `features/auth/hooks/use-error-toast.ts` [10] | Toast-id ref, `show` (dismisses previous), `clear`, dismiss on unmount | AC-6 |
| `features/auth/hooks/use-sign-in-form.ts` [11] | Uses `useErrorToast`; no behavior change | regression |
| `features/auth/hooks/use-register-form.ts` [12] | RHF + `zodResolver`, clearing `register` wrapper, `useMutation`, submit lock, countdown, server field errors with focus on the first, focus Full name then toast, panel focus effect | AC-2..6 |
| `components/ui/field.tsx` [13] | `error?: ReactNode`, `describedBy?` appended after hint and error ids | AC-1..3 |
| `features/auth/components/password-checklist.tsx` [14] | `<ul id aria-label>`, `Check`/`Circle` + sr text, `text-success` on met icon only | AC-1, 2 |
| `features/auth/components/terms-consent.tsx` [15] | Native checkbox, label with two new-tab links (`rel`, `target`, sr text), error `<p>` | AC-1, 2 |
| `features/auth/components/registration-incomplete.tsx` [16] | Panel with focusable message and Sign in `ButtonLink` | AC-5 |
| `features/auth/components/register-form.tsx` [17] | One `useRegisterForm()`; panel replaces the form; Email error holds the Sign in link when taken | AC-1..6 |
| `features/auth/index.ts` [18] | Exports `RegisterForm`, `parseRegisterBody` | AC-1, 2 |
| `app/[locale]/(auth)/register/page.tsx` [19] | Metadata, heading, subtitle, `<RegisterForm />` | AC-1 |
| `app/[locale]/(public)/layout.tsx`, `terms/page.tsx`, `privacy/page.tsx`; `.gitkeep` deleted [20, 21] | `AuthLayout`; placeholder pages | AC-7 |
| `lib/auth/establish-session.ts` [22] | Server-only credentials-to-session step, returns `boolean` | AC-4, 5 |
| `app/api/auth/sign-in/route.ts` [23] | Uses `establishSession`; still answers `unexpected` | regression |
| `lib/api/register.ts` [24] | Adapter per spec: rebuilt body, `X-Client-Ip` only when set, timeout, 201 shape check, `apiFailure`, 409 adds `fieldErrors.email` | AC-3..5 |
| `app/api/auth/register/route.ts` [25] | `withSameOrigin`; parse, register, `establishSession`; `204`, or `bffErrorResponse(sessionNotEstablished)` (`500 session_not_established`) | AC-2..6 |
| `styles/theme.spec.ts` [26] | Already contains the pair (TEST_FIRST); nothing to change | AC-1 |

Next.js docs read for the choices (D6): `page.md`, `layout.md`, `route-groups.md`, `generate-metadata.md`, `route.md`, `use-router.md`, `link.md` under `apps/web/node_modules/next/dist/docs/01-app/03-api-reference/`; the page, layout and route-handler shapes match the existing login and sign-in files.

## Review fixes (v3)

All behavior-neutral; no test file touched.

| Finding | File | Change |
| --- | --- | --- |
| F1 | `features/auth/types.ts`, `utils/parse-register-body.ts` | `RegisterRequest = z.output<typeof registerRequestSchema>` moved to `types.ts`; imported type-only |
| F2 | `features/auth/types.ts`, `utils/register-failure.ts` | `RegisterFieldErrors = Partial<Record<RegisterField, string[]>>` in `types.ts`, used by `RegisterFailure`; the local `FieldErrors` removed |
| F3 | `app/[locale]/(public)/terms/page.tsx`, `privacy/page.tsx` | `LegalPageProps` renamed to `TermsPageProps` / `PrivacyPageProps` (the review's second option). The first option, `PageProps<'/[locale]/terms'>`, fails typecheck: the hashed `terms/page.spec.tsx:43` calls `generateMetadata({ params })` without `searchParams`, which `PageProps` requires |
| F4 | `features/auth/components/terms-consent.tsx` | `NewTabLinkProps` named next to the component (web-patterns §8: `<Component>Props` next to the component) |
| F5 | `lib/api/register.ts`, `app/api/auth/register/route.ts` | `sessionNotEstablished` exported; the route answers `bffErrorResponse(sessionNotEstablished)`. The constant has no `retryAfter`, so the response (500, `{ code: 'session_not_established' }`, no headers) is identical |
| F6, F7 | — | Not touched, as instructed (pre-existing Edge warning; root `README.md` is not this story's) |

## Deviations from the plan

| # | Deviation | Why |
| --- | --- | --- |
| 1 | `REGISTER_FIELDS` (const tuple in `constants.ts`) is the single list of the five field names; `RegisterField` derives from it. Plan row 3 had a hand-written union and rows 6, 8 their own arrays. | The list was needed three times (parse, failure mapping, server field errors); one home, and it avoids an `as keyof` cast. |
| 2 | `register-form.tsx` calls `register(...)` for the five fields in tab order before the JSX. | RHF focuses the first failing field in registration order. With `register('acceptTerms')` as a prop, it registered before the `Field` render props and an empty submit focused the consent, not Full name (AC-2). |
| 3 | The confirmation refine uses `refine(isConfirmed, confirmationParams)` instead of one shared `matchesPassword`. | Zod's `refine` typing rejects a `readonly` tuple spread (`path` must be a mutable array). |
| 4 | `registerFieldsSchema` is not exported. | Only the two schemas are used outside the file. |
| 5 | `isRegisterResponse` in `lib/api/register.ts` narrows with `in` checks, not a cast. | The plan's Checks forbid ` as ` in this file. |
| 6 | `styles/theme.spec.ts` row 26: no edit. | TEST_FIRST already added the pair and the file is hashed. |

## Test gaps

None. The two gaps of v1 (`use-register-form.spec.tsx` `renderFilled` consent event; `register-form.spec.tsx` checklist double Backspace) were fixed in the tests by TEST_FIRST (`tests.md` v2); the implementation was already correct.

## Green run

Environment: local PostgreSQL + Mailpit up, `apps/web/.env` present. v3 run from the repository root after the review fixes:

| Command | Exit | Result |
| --- | --- | --- |
| SHA-256 of the 21 files listed in `tests.md` v2 (`shasum -a 256 -c`) | 0 | 21 of 21 OK |
| `pnpm --filter @archipelago/web lint` | 0 | clean |
| `pnpm --filter @archipelago/web typecheck` | 0 | `next typegen` + `tsc --noEmit` clean |
| `pnpm --filter @archipelago/web exec vitest run` | 0 | 103 files, 1291 tests passed |
| `pnpm --filter @archipelago/web test:int` | 0 | 6 files, 147 tests passed |
| `pnpm --filter @archipelago/web build` | 0 | compiled; routes include `/[locale]/register`, `/terms`, `/privacy`, `/api/auth/register`; the 2 Turbopack warnings are the pre-existing Edge `BroadcastChannel` ones (F6) |

Not run: manual browser pass (no browser in this stage).

## Notes for review

- Sign-in regression guards pass unchanged: `use-sign-in-form.spec.tsx`, `sign-in-form.spec.tsx`, `sign-in/route.int-spec.ts`, `server-only.spec.ts`, `messages.spec.ts`.
- `acceptTerms` uses the type-predicate refine (D2); typecheck proves `body.data` flows into `register(...)` with no cast, and the 201 data into `establishSession` (D5).
- Empty submit shows four errors, not five (both passwords empty match), as the TEST_FIRST finding says; the form spec asserts four.
- jsdom: the Terms/Privacy link click does not toggle the checkbox (native label behavior for interactive content), and the test passes.
- The `.gitkeep` in `(public)` was deleted in the working tree only; nothing is staged or committed.
- Prettier was run over `src/app`, `src/lib` and `src/features/auth` once; it touched three unrelated files, which were restored with `git checkout` before finishing.
