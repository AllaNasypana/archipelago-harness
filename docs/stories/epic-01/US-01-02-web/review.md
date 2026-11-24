---
artifact_type: review
story: US-01-02-web
layer: web
version: 1
status: APPROVED
verdict: PASS
updated_at: 2026-11-15T08:19:24Z
produced_by: story-reviewer
inputs:
  - { path: docs/stories/epic-01/US-01-02-web/story.md, version: 2 }
  - { path: docs/stories/epic-01/US-01-02-web/spec.md, version: 1 }
  - { path: docs/stories/epic-01/US-01-02-web/plan.md, version: 1 }
  - { path: docs/stories/epic-01/US-01-02-web/tests.md, version: 1 }
  - { path: docs/stories/epic-01/US-01-02-web/implementation.md, version: 1 }
  - { path: AGENTS.md, commit: 045b378da44d }
  - { path: apps/web/AGENTS.md, commit: e417318873ab }
  - { path: apps/web/docs/web-patterns.md, commit: 02fa901579cf }
---

# US-01-02-web — Review

## Verdict

PASS — all web checks exit 0, every test hash matches `tests.md`, every AC is covered by a passing
test (360 px and real Tab order are manual and not run), and no blocking finding.

## Checks

Run from the repo root on the working tree against base `02fa901`; logs in the reviewer scratchpad.

| Command | Exit | Result |
| --- | --- | --- |
| `pnpm --filter @archipelago/web prisma:generate` | 0 | Prisma Client 7.10.1 generated |
| `pnpm --filter @archipelago/web lint` | 0 | eslint, no output |
| `pnpm --filter @archipelago/web typecheck` | 0 | `next typegen` + `tsc --noEmit` clean |
| `pnpm --filter @archipelago/web test` | 0 | 68 files, 722 tests passed |
| `pnpm --filter @archipelago/web build` | 0 | compiled; `/[locale]/welcome` (`/en/welcome`, `/uk/welcome`) dynamic (ƒ), same as dashboard |
| `shasum -a 256` on the 8 test files in `tests.md` | — | all 8 match |
| `git diff --stat 02fa901 -- apps/web/src/components/ui/button.spec.tsx` | — | empty: `button.spec.tsx` unchanged (plan F2) |
| `grep -rli welcome apps/web/src` (non-spec) | — | only the page, `WelcomeFeature`, `features/auth/index.ts`, messages: nothing links to `/welcome` |
| `pnpm db:up`, api `prisma:generate`, api e2e | not run | web-only story with no DB, BFF or API change; not needed |
| 360 px no horizontal scroll; Tab order toggle → Skip; visible ring | not run | manual, no browser in this environment |

## AC coverage

| AC | Test | Passing |
| --- | --- | --- |
| AC-1 | `welcome/page.spec.tsx`: one h1 / subtitle / 3 `li` / one link / no nav, aside; no button, no "Go to Dashboard"; texts; title; `notFound()`; `(onboarding)/layout.spec.tsx` composes `AuthLayout`; `welcome-feature.spec.tsx` | yes |
| AC-2 | `page.spec.tsx`: Skip href `/<locale>/dashboard`, no form, no fetch; `button-link.spec.tsx` | yes |
| AC-3 | `page.spec.tsx`: no status/alert/verification text en/uk, renders with `null` account, no verification import | yes |
| AC-4 | `nav-items.spec.ts`, `profile-menu.spec.tsx` (closed and open), existing `sign-in-form.spec.tsx` (Dashboard redirect), `page.spec.tsx` direct render | yes |
| AC-5 | `proxy.spec.ts` `/en|uk/welcome` with/without cookie; `session-paths.spec.ts`; `page.spec.tsx` requireAccount once with locale, redirect propagates, no markup before it resolves; existing `require-account.spec.ts` (`session_invalid` → clear) | yes |
| AC-6 | `messages.spec.ts` parity; `page.spec.tsx` texts, icons `aria-hidden`, Skip the only focusable element with `focus-ring`; `button-link.spec.tsx`; `button.spec.tsx` unchanged | yes; 360 px and toggle→Skip Tab order manual, not run |

## Findings

| # | Severity | Part | File:line | Finding | Fix |
| --- | --- | --- | --- | --- | --- |
| 1 | non-blocking | Correctness | `apps/web/src/features/auth/components/welcome-feature.tsx:12` | Row title is `font-medium` at base size; the spec (Components) says `text-sm font-semibold text-foreground`. `implementation.md` says "Deviations: none". Visual only, no test asserts it. | Use the spec's classes, or record the deviation and let the owner pick at acceptance. |
| 2 | non-blocking | Correctness (tests) | `apps/web/src/app/[locale]/(onboarding)/welcome/page.spec.tsx` (last test) | `imports.some(line => line.includes('requireAccount') \|\| source.includes('requireAccount'))` is true whenever the source mentions `requireAccount` anywhere; the verification-import half is the real check. AC-3 is still covered by the render tests. | Later cleanup only; tests are hash-locked here. |
| 3 | non-blocking | Framework | `apps/web/src/app/[locale]/(onboarding)/layout.tsx:3-4` | `instant = false` exists in `02-route-segment-config/instant.md` (opts the route out of static-shell validation) and the build passes with it; whether it is required was not shown (the build was not run without it). The comment says "as in (protected)", but `(protected)` sets it for the sidebar cookie, not the session. Harmless and consistent. | None required; the owner may confirm at acceptance. |

No security finding: no BFF route, api-client call, cookie or session change; no token or ID in
client code; no logging added. Boundaries fine: page is composition only (§8), `WelcomeFeature` is
UI only and exported via `features/auth/index.ts`, `components/ui` imports no feature, no raw hex,
no `style={{}}`, no copied class set (`buttonVariants` has one home). Every string is in `en` and
`uk` with the spec's texts.

## Promote

- `P1` — `apps/web/docs/web-patterns.md` §9 "Styles", append after the bullet ending "Form buttons
  (`default`, `outline`) carry `shadow-sm`; `ghost` and icon buttons do not. (US-00-05-web)":

  > - Navigation that looks like a button is a link, not a `<button>`: use `ButtonLink`
  >   (`src/components/ui/button-link.tsx`, `next/link` + `buttonVariants`, same `variant`/`size`).
  >   `buttonVariants` lives in the directive-free `src/components/ui/button-variants.ts`, so both
  >   `Button` (`'use client'`) and Server Components use it; never copy its classes onto a `Link`.
  >   (US-01-02-web)

- `P2` — `apps/web/docs/web-patterns.md` §6 "Suspense, streaming and transitions", append after the
  `(protected)` exception and its `instant` sub-bullet:

  > - `(onboarding)` (Welcome now, the EPIC-06 steps later) wraps pages in `AuthLayout` (no
  >   sidebar) and follows the `(protected)` rule: no `loading.tsx`, no `<Suspense>` around
  >   `children`, `export const instant = false` on its layout, and every page awaits
  >   `requireAccount(locale)` before any markup. The proxy treats its paths as protected (they are
  >   in neither `PUBLIC_PATHS` nor `AUTH_PATHS`), so a signed-in user is not bounced to Dashboard.
  >   (US-01-02-web)

## For the human

- Look at: the `buttonVariants` move (`button.tsx` → `button-variants.ts`, classes identical,
  `button.spec.tsx` untouched and green), the new `(onboarding)` group, and `page.tsx`.
- Manual, not run: at 360 px no horizontal scroll; Tab goes language toggle → Skip for Now with a
  visible ring; compare spacing (`mt-8`, `space-y-6`) with `onboarding-journey.png` panel 1
  (without illustration). The implementor chose spacing by judgment.
- Note (not a promote): the tab title stays plain "Welcome" / «Ласкаво просимо», unlike the
  " · Archipelago" suffix elsewhere, as the owner kept it in the clarification. Changing it is one
  key per language.
- Finding 1 (title weight vs spec) is the one item to decide: align the code or accept the
  deviation.
- Follow-ups: US-01-03-web and US-01-11-web add the redirects to `/welcome`; EPIC-06 adds Create
  First Project in the action slot next to Skip.
