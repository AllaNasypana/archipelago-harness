---
artifact_type: review
story: US-00-07-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-11-26T12:39:36Z
produced_by: story-reviewer
inputs:
  - { path: docs/stories/epic-00/US-00-07-web/story.md, version: 2 }
  - { path: docs/stories/epic-00/US-00-07-web/context.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-07-web/spec.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-07-web/plan.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-07-web/tests.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-07-web/implementation.md, version: 1 }
verdict: PASS
---

# US-00-07-web — Review

## Verdict

PASS — all checks green, every spec AC covered by a passing test, diff matches spec and plan; the
manual Navigation Inspector check (plan Checks #6) is not recorded and is left to the human.

## Checks

| Command | Exit | Result |
| --- | --- | --- |
| `pnpm db:up` | 0 | postgres, mailpit healthy |
| `pnpm --filter @archipelago/api prisma:generate` | 0 | generated |
| `pnpm --filter @archipelago/web prisma:generate` | 0 | generated |
| `pnpm format:check` | 0 | all files formatted |
| `pnpm turbo run lint typecheck test build` | 0 | 12/12 tasks; web 171 test files passed, api 66; build: Welcome `◐`, Dashboard/Account `ƒ` |
| `pnpm --filter @archipelago/web test:int` | 0 | 11 files, 252 tests passed |
| Navigation Inspector record (plan Checks #6) | — | not run: no record in `implementation.md`, no browser in this stage |

## AC coverage

| AC | Test | Passing |
| --- | --- | --- |
| AC-1 | `dashboard`, `account`, `welcome` `page.spec.tsx` (Suspense wraps the gate, 0 `requireAccount` calls, resolves while read pends); `session-gating.spec.ts` (no `instant` except `(protected)/layout.tsx`, no page imports `requireAccount`); `(onboarding)/layout.spec.tsx` | yes (manual dev check not recorded, F1) |
| AC-2 | `session-gate.spec.tsx`, `account-email-gate.spec.tsx` (`NEXT_REDIRECT` propagates, nothing rendered); existing `require-account.spec.ts`, `unverified-banner-gate.spec.tsx`, `session/clear/route.int-spec.ts` | yes |
| AC-3 | existing `redirect-by-session.spec.ts` | yes |
| AC-4 | `(protected)/layout.spec.tsx`, `read-sidebar-collapsed.spec.ts`, `session-gating.spec.ts` "keeps instant = false" | yes |
| AC-5 | `account-email-gate.spec.tsx` null pass-through; `session-gate.spec.tsx` null; Welcome spec with `null` | yes |
| AC-6 | existing `require-account.spec.ts`; `session-gating.spec.ts` no `'use cache'` under `app/[locale]`, `features/auth`, `lib/api`, `lib/auth` | yes |
| AC-7 | `account-email-fallback.spec.tsx` (`section.card`, `aria-busy`, en/uk status, no heading/id/focusable); Account spec h1 `tabIndex -1` | yes |

Test repairs: 7 of 8 hashes match `tests.md`. `account-email-gate.spec.tsx` differs; rebuilding
it with the one-line arrow `beforeEach(() => account.mockReset().mockResolvedValue(unverified))`
reproduces the recorded hash `cb6f…bac7` exactly, so the only change is the listed block body —
technical, no expectation changed.

## Findings

| # | Severity | Part | File:line | Finding | Fix |
| --- | --- | --- | --- | --- | --- |
| F1 | non-blocking | Correctness | `implementation.md` → Green run | Navigation Inspector dev check (story Notes, plan AC→test last row, Checks #6) not recorded; AC-1 rests on structural tests only | Human runs the four observations before acceptance (For the human) |
| F2 | non-blocking | Correctness | `implementation.md` → Green run | Says "Welcome and Dashboard `◐`"; build shows Dashboard and Account `ƒ` (expected: `(protected)/layout.tsx` reads the sidebar cookie outside `<Suspense>`, `instant = false`). Only Welcome is `◐`, which confirms plan → Impact → Build | None for code; read the build table, not the report |

Reviewed and clean: gates follow the `UnverifiedBannerGate` / `VerifyEmailGate` precedent (§8);
no account field renders outside a gate; `AccountEmail` export removed from `index.ts` with no
outside importer (§8 "exports only what other modules use"); fallback uses `.card`, `sr-only`,
one-off `min-h-28`, `common.loading` (§9, §10); no new strings; no `'use client'`, token, cookie
or logging change; `requireAccount`, `proxy.ts`, `/api/session/clear` untouched. Next.js docs
cited (`02-route-segment-config/instant.md`, `04-functions/redirect.md`,
`02-guides/instant-navigation.md`, `02-guides/authentication-with-cache-components.md`) exist and
are not deprecated. §6 and §11 rewrites match spec → Pattern texts and do not contradict each
other.

Scope: diff under `apps packages infra .github` is the 11 modified + 7 new `apps/web` files the
plan lists. The implementor's root `pnpm format` incident left no trace in that diff, and
`format:check` passes.

## Promote

None — §6 and §11 are rewritten in this diff (D-02-05, plan #9, #10); approving the story needs no
further pattern edit.

## For the human

1. **Run the Navigation Inspector check before accepting** (`instant.md` "Inspecting loading
   states"), `pnpm --filter @archipelago/web dev`:
   - Dashboard ↔ Account: frame (h1, subtitle, Account card skeleton) paints before the verdict.
   - Welcome → Dashboard: waits only for the `(protected)` layout's cookie read.
   - Ended session (cookie kept, row deleted or expired), first load of `/en/dashboard`: brief
     frame paint, then Session Expired with `reason` and `returnTo`; no account data.
   - Account → Resend → `409`: focus lands on the Email heading, no fallback flash.
2. Behavior change accepted at C1: a first load with an ended session is HTTP 200 with a streamed
   meta-tag redirect, not a 307. The shell and static frame paint briefly; nothing from
   `Account` is rendered.
3. Story artifacts (`context.md` … `tests.md`) may carry prettier whitespace changes from the
   implementor's format run (`implementation.md` → Notes); content unchanged per that note.
4. Later Projects pages must follow the new §6 rule: every NestJS read in a gate inside
   `<Suspense>`; `session-gating.spec.ts` enforces the `instant` and `requireAccount` parts for
   any new `(protected)`/`(onboarding)` page.
