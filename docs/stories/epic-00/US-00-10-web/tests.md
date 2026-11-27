---
artifact_type: test_report
story: US-00-10-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-11-27T21:12:00Z
produced_by: test-writer
inputs:
  - { path: docs/stories/epic-00/US-00-10-web/story.md, version: 2 }
  - { path: docs/stories/epic-00/US-00-10-web/spec.md, version: 2 }
  - { path: docs/stories/epic-00/US-00-10-web/plan.md, version: 1 }
---

# US-00-10-web — Tests

Paths under `apps/web/src/`. Strings are literals from spec "Strings" (not read from the JSON), so
the specs fail until `errorPage` exists in `en.json`/`uk.json`.

## Tests

| AC | Test file | Test name (summary) | Level |
| --- | --- | --- | --- |
| AC-1, 5 | `components/layout/page-error-page.spec.tsx` | block en (heading, sentence, button, link `/en/dashboard`, no code, title); uk render; Tab order | component |
| AC-2 | same | idle: icon, no `aria-busy`; pending: `aria-busy`, `aria-disabled`, no icon, focus kept, one call, Dashboard enabled; second click and Enter ignored | component |
| AC-2 | `hooks/use-page-retry.spec.ts` | idle; pending and second call ignored; settles then next call goes through | unit |
| AC-3, 5 | `components/layout/app-error-page.spec.tsx` | no provider: logo, h1, sentence, one button, title; no toggle/link/nav/aside; click calls `onTryAgain`; uk messages | component |
| AC-3, 5 | `components/layout/app-error-boundary.spec.tsx` | en and uk in provider; one button, no link; click calls mocked `reloadPage` | component |
| AC-3 | `components/layout/global-error-document.spec.tsx` | `/uk/..` → uk `lang` + text; `/en/x`, `/xx/x`, `/`, `null` → en; `className` on `<html>`; one button | component (static markup) |
| AC-3 | `hooks/use-url-locale.spec.ts` | `/uk/a` → uk, `/fr/a` → en, `null` → en | unit |
| AC-3 | `features/i18n/utils/locale.spec.ts` (extended) | `localeFromPathname`: 9 vectors (`/uk`, `/uk/projects`, `/en/x`, `/xx/x`, `/`, `''`, `null`, `/UK/x`, `//uk`) | unit |
| AC-3 | `lib/utils/reload-page.spec.ts` | `window.location.reload` called once | unit |
| AC-1, 4 | `app/[locale]/(protected)/error.spec.tsx` | in `.page-column`, both actions; no message/digest; `console.error` not called | component |
| AC-3, 4 | `app/[locale]/error.spec.tsx` | uk app error, one button, no link; no message/digest; no `console.error` | component |
| AC-3, 4 | `app/global-error.spec.tsx` | `lang` and font class follow path; `/xx` → en; no message/digest; no `console.error` | component (static markup) |
| AC-4 | existing project gate specs | unchanged; run only (R8) | existing |
| AC-5 | `features/i18n/utils/messages.spec.ts` (exists) | `errorPage` en/uk parity; no edit, passes once both JSON files have the keys | unit |
| AC-1–5 | manual | see below | manual |

### Manual check (not met)

Steps, on `next build && next start` (spec "Tests → Manual"): throw in a protected page (shell and
sidebar item kept), in `(protected)/layout.tsx`, in an `(auth)` page and in `[locale]/layout.tsx`
(en and uk URLs); AC-2 (a) persistent throw: pending, block returns, button enabled; (b)
first-render-only throw: page shows; Tab/Enter path; 360 px no horizontal scroll. Evidence:
screenshots; restore the code afterwards. Status: **not met**. D2/D3 contingencies (`isPending`
with the real `retry`, `usePathname` in `global-error`) are proven only here.

## Stubs

All throw `not implemented`; IMPLEMENTATION fills them.

- `lib/utils/reload-page.ts`, `hooks/use-url-locale.ts`, `hooks/use-page-retry.ts`
- `components/layout/{page-error-page,app-error-page,app-error-boundary,global-error-document}.tsx`
  (`AppErrorPage` props type imports `Messages['errorPage']`, which fails typecheck until the JSON has it)
- `app/[locale]/(protected)/error.tsx`, `app/[locale]/error.tsx`, `app/global-error.tsx`
- `features/i18n/utils/locale.ts`: `localeFromPathname`; `features/i18n/index.ts`: its export (not a stub, final)

## Red run

`pnpm exec vitest run` over the new files plus `src/features/i18n`, `src/components/layout`,
`src/hooks`, `src/lib`, `src/app` (in `apps/web`): exit 1; 42 failed, 1395 passed (existing tests
unchanged and green). Every one of the 42 fails with `Error: not implemented` from a stub, i.e.
the behavior is missing. Failing groups: `page-error-page` 6, `app-error-page` 4,
`app-error-boundary` 3, `global-error-document` 6, `use-page-retry` 3, `use-url-locale` 3,
`locale` (`localeFromPathname`) 9, `reload-page` 1, `(protected)/error` 2, `[locale]/error` 2,
`global-error` 3.

Risks for IMPLEMENTATION (not provable red): the pending specs use a stub whose
`startTransition(async …)` never settles (plan D2); if `isPending` does not hold with it, use the
D2 contingency and report it. `document.title` in `page-error-page.spec.tsx` relies on React 19
hoisting `<title>`.

## Green on entry

None (first entry).

## Test file hashes

| Test file | SHA-256 |
| --- | --- |
| `apps/web/src/features/i18n/utils/locale.spec.ts` | 81cc03d8c95c3854d5f4a7293a5083a339b0811970dc649c1e4a4bb6ba63e17c |
| `apps/web/src/app/[locale]/(protected)/error.spec.tsx` | 8725101a0b11f06a90c09beb3dbed3edb3f9377a7969c1aaa31777ca2fe818f3 |
| `apps/web/src/app/[locale]/error.spec.tsx` | 3349884915b783949c2f3ac72c74a6f7b518ef9701787fd04b127f94ce03ff16 |
| `apps/web/src/app/global-error.spec.tsx` | b92b2bbc236bfae8964f6943c7ba0682aa1aeb0be2aca22f10e9509315ed29e1 |
| `apps/web/src/components/layout/app-error-boundary.spec.tsx` | 83ff16bec5b57a538e9b2ecde95251103df71e3f7ba222ff3513ce6bbcf53a15 |
| `apps/web/src/components/layout/app-error-page.spec.tsx` | 89af6a6c2d8ce025b2893ed7b188f12fef90d517e9d1d319a8192f078779b25f |
| `apps/web/src/components/layout/global-error-document.spec.tsx` | db2af55227b19279cfa98c06af6b37b5a13afbb58087e62c37144b3b3a206493 |
| `apps/web/src/components/layout/page-error-page.spec.tsx` | caa18f9f88f6f13cf145927e7fb5c4d2c4238265823cdefdd1f31b6d7f9cea62 |
| `apps/web/src/hooks/use-page-retry.spec.ts` | 8cfb5bea0fcd6e14689a4af82f6820e3d4d633edf072a37397779bda470417b7 |
| `apps/web/src/hooks/use-url-locale.spec.ts` | 91b20ddb2b32cb8a1d49df242ac5a7154eb279deee654608245c36d71fa05a0c |
| `apps/web/src/lib/utils/reload-page.spec.ts` | 24039863eb262fec01e35a8775f30f4ac0587c00ed1ff0b14c5aeeabc681edbf |
