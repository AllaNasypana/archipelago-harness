---
artifact_type: test_report
story: US-00-07-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-11-26T12:50:00Z
produced_by: test-writer
inputs:
  - { path: docs/stories/epic-00/US-00-07-web/story.md, version: 2 }
  - { path: docs/stories/epic-00/US-00-07-web/spec.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-07-web/plan.md, version: 1 }
---

# US-00-07-web — Test report

Paths below are under `apps/web/src/`.

## Tests

| AC | Test file | Test name (abridged) | Level |
| --- | --- | --- | --- |
| AC-1 | `app/[locale]/(protected)/dashboard/page.spec.tsx` | wraps one banner gate in Suspense (null fallback) after the subtitle; no own `requireAccount` call; resolves while read never settles | unit |
| AC-2, AC-5 | same | same frame for ended session and failed read | unit |
| AC-1, AC-7 | `app/[locale]/(protected)/account/page.spec.tsx` | Suspense with `AccountEmailFallback` fallback wraps one `AccountEmailGate`; 0 calls; resolves while pending; h1 `tabIndex -1` en/uk | unit |
| AC-1, AC-2 | `app/[locale]/(onboarding)/welcome/page.spec.tsx` | Suspense (null) wraps last-child `SessionGate`; 0 calls; resolves while pending; source has no `requireAccount`/`verif` | component |
| AC-5 | same | existing render case with `null` account kept | component |
| AC-1 | `app/[locale]/(onboarding)/layout.spec.tsx` | `instant` test removed; composition cases kept | unit |
| AC-1, AC-4, AC-6 | `app/[locale]/session-gating.spec.ts` | no `instant` export except `(protected)/layout.tsx` (which keeps it); no page imports `requireAccount`; no `'use cache'` under `app/[locale]`, `features/auth`, `lib/api`, `lib/auth`; matcher self-tests | structural |
| AC-2, AC-5 | `features/auth/components/session-gate.spec.tsx` | locale once, `null`; `null` account; redirect propagates | unit |
| AC-2, AC-5 | `features/auth/components/account-email-gate.spec.tsx` | `AccountEmail {locale, account}`; `null` pass-through; redirect propagates | unit |
| AC-7 | `features/auth/components/account-email-fallback.spec.tsx` | `section.card` `aria-busy`, status en/uk, no heading/id/focusable | component |
| AC-3, AC-4, AC-6 | existing `redirect-by-session.spec.ts`, `(protected)/layout.spec.tsx`, `read-sidebar-collapsed.spec.ts`, `require-account.spec.ts` | unchanged, green | unit |

Manual Navigation Inspector row (plan) belongs to `implementation.md`.

## Stubs

- `features/auth/components/session-gate.tsx`, `account-email-gate.tsx`, `account-email-fallback.tsx`: throw `not implemented`, planned signatures.
- `features/auth/index.ts`: exports the three (so the page specs typecheck). `AccountEmail` export left for IMPLEMENTATION to remove (plan #4).
- Lint: 3 `no-unused-vars` warnings on stub `_props` vanish once filled.

## Red run

`pnpm exec vitest run` (apps/web) on the new/changed specs: exit 1, 36 fail (25 page/structural, 11 gate/fallback).

- Page specs (3): missing `Suspense`/gate in the tree, `requireAccount` still called by the page, page does not resolve while read pends; Account spec also fails on the old `AccountEmail` export missing from the mock.
- `session-gating.spec.ts`: 4 pages/layouts still export `instant`; 3 pages still import `requireAccount`.
- Gate/fallback specs: `not implemented` stubs (missing behavior).

## Green on entry

Guards that hold today by design: `(protected)/layout.tsx` keeps `instant`; no `'use cache'` found (AC-6); matcher self-tests; unchanged existing specs.

## Test file hashes

| Test file | SHA-256 |
| --- | --- |
| `app/[locale]/session-gating.spec.ts` | 2847ab4b21100451838df0de659672f4c891439d0343b76b12f6329cc1d4cbc4 |
| `app/[locale]/(protected)/dashboard/page.spec.tsx` | 3a8321e74deefe6d3cba5b5da7f58bc16ac99a572a670b60eb88898d6e123e38 |
| `app/[locale]/(protected)/account/page.spec.tsx` | 9fb8c10ca2d7d42c48f7fa91968ac2262a75c0b86ff1d06d2c0c994c467ec92f |
| `app/[locale]/(onboarding)/welcome/page.spec.tsx` | a17383a707b4abf39336a54d4c3fe52a0742bd8485eb367e2a2a85e9aaae19a3 |
| `app/[locale]/(onboarding)/layout.spec.tsx` | a51c79c829f6210be24c335ad975a0805b564029b7e42faeec9bac8168733ab4 |
| `features/auth/components/session-gate.spec.tsx` | 3bab55166f7b5600607e54b678162c79b14092990ef410c7cd32d3889ae43b57 |
| `features/auth/components/account-email-gate.spec.tsx` | cb6f485224b9329e7423e20c8b6851c08d3885a8b466818e049f9cbf1804bac7 |
| `features/auth/components/account-email-fallback.spec.tsx` | 6081ba04dee14f7c841ce5107cc283b587ad773bbd7a59ddebd804265175e11d |
