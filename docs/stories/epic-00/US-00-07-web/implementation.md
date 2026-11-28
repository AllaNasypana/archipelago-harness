---
artifact_type: implementation_report
story: US-00-07-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-11-26T13:10:00Z
produced_by: next-implementor
inputs:
  - { path: docs/stories/epic-00/US-00-07-web/story.md, version: 2 }
  - { path: docs/stories/epic-00/US-00-07-web/context.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-07-web/spec.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-07-web/plan.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-07-web/tests.md, version: 1 }
---

# US-00-07-web — Implementation

Paths under `apps/web/` unless noted.

## Changes

| File | Change | AC |
| --- | --- | --- |
| `src/features/auth/components/session-gate.tsx` | Stub filled: awaits `requireAccount(locale)`, returns `null` | 1, 2, 5 |
| `src/features/auth/components/account-email-gate.tsx` | Stub filled: awaits `requireAccount`, renders `AccountEmail` (incl. `null`) | 1, 2, 5 |
| `src/features/auth/components/account-email-fallback.tsx` | Stub filled: `section.card min-h-28` `aria-busy`, sr-only `<p role="status">` `common.loading`; no heading/id | 7 |
| `src/features/auth/index.ts` | `AccountEmail` export removed (no outside importer); three gates stay exported | 1 |
| `src/app/[locale]/(protected)/dashboard/page.tsx` | No `instant`, no `requireAccount`; `UnverifiedBannerGate` in `<Suspense fallback={null}>` | 1, 2, 5 |
| `src/app/[locale]/(protected)/account/page.tsx` | Same; `AccountEmailGate` in `<Suspense>` with `AccountEmailFallback` | 1, 2, 5, 7 |
| `src/app/[locale]/(onboarding)/welcome/page.tsx` | Same; `SessionGate` last child in `<Suspense fallback={null}>` | 1, 2, 5 |
| `src/app/[locale]/(onboarding)/layout.tsx` | `instant = false` and comment removed | 1 |
| `docs/patterns/06-suspense.md` | Rule rewritten (D-01-37, D-02-05); layout keeps `instant = false` for the sidebar cookie | 1, 2 |
| `docs/patterns/11-bff-session.md` | Page-read bullet reworded: session read in a gate inside `<Suspense>` | 2, 6 |

AC-3, AC-4, AC-6: no code change; covered by the unchanged specs.

## Deviations from the plan

None.

## Green run

| Command | Result |
| --- | --- |
| `pnpm --filter @archipelago/web lint` | exit 0 |
| `pnpm --filter @archipelago/web typecheck` | exit 0 |
| `pnpm --filter @archipelago/web test` | exit 0, 171 files, 2481 passed, 0 failed |
| `pnpm --filter @archipelago/web build` | exit 0; Welcome and Dashboard `◐` partial prerender |
| `prettier --check apps/web/src apps/web/docs` | clean |

Not run: `test:int` (needs DB; session-clear route untouched), the manual Navigation Inspector
check (plan: four observations; no browser here). REVIEW or the owner records it.

## Test repairs

| File | Change | Why technical |
| --- | --- | --- |
| `src/features/auth/components/account-email-gate.spec.tsx` | `beforeEach(() => account.mockReset()…)` now has a block body | The arrow returned the mock; vitest ran it as teardown, so the rejecting mock failed the last test outside its assertion. Expectations unchanged |

## Notes for review

- Incident: I ran root `pnpm format` once, which reformatted about 180 unrelated docs. I reverted
  every tracked file outside `apps/web` that was not already modified (reverse-applied diff).
  Not restorable exactly: the untracked story artifacts (`context.md`, `spec.md`, `plan.md`,
  `tests.md`, `clarification.md`, `spec-review.md`) and the already-modified `story.md`,
  `epic-02/backlog.md`, `decisions.md` may carry prettier whitespace changes (table padding
  only). Check `git diff` of those; no content was edited.
- Fallback `min-h-28` is the one-off height of spec §9; pages import no `requireAccount`.
