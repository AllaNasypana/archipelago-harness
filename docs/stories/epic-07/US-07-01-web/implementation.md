---
artifact_type: implementation_report
story: US-07-01-web
layer: web
version: 2
status: APPROVED
updated_at: 2026-12-23T13:24:40Z
produced_by: next-implementor
inputs:
  - { path: docs/stories/epic-07/US-07-01-web/story.md, version: 2 }
  - { path: docs/stories/epic-07/US-07-01-web/spec.md, version: 2 }
  - { path: docs/stories/epic-07/US-07-01-web/plan.md, version: 1 }
  - { path: docs/stories/epic-07/US-07-01-web/tests.md, version: 1 }
  - { path: docs/stories/epic-07/US-07-01-api/spec.md, version: 2 }
feedback:
  - { at: 2026-12-23T13:22:26Z, from: REVIEW, key: implementation_issues }
---

# US-07-01-web — Implementation

## Feedback addressed

| Finding | What changed |
| --- | --- |
| F1 (blocking) | The first test of `e2e/no-horizontal-scroll.browser-spec.ts` calls `expectNoHorizontalScroll(page)`; its inline copy is gone. See Test repairs |
| F2, F3, F4 (non-blocking) | Not changed: this round fixes the blocking finding only |

## Changes

Paths are under `apps/web/src/`; **A/** = `features/analytics/`; **D/** = `app/[locale]/(protected)/dashboard/`.

| File | Change | AC |
| --- | --- | --- |
| `lib/api/body-checks.ts` (new), `lib/api/get-week-attention.ts` | `isCount`, `isShare` moved to the shared file | 2 |
| `lib/api/get-dashboard.ts` (new) | the Dashboard adapter with its body check; only the listed fields | 2, 3, 6 |
| `features/i18n/messages/{en,uk}.json` | `dashboard` strings per spec; `placeholder` removed | 1–6 |
| `A/types.ts`, `constants.ts`, `schemas/dashboard-query-schema.ts`, `index.ts`; `.gitkeep` deleted | feature types, period parsing, public API | 1, 7 |
| `A/utils/{dashboard-href,summary-shares,require-dashboard}.ts` | hrefs; values or reason; one cached read with the redirects | 2, 3, 6, 7 |
| `A/hooks/{use-period-pills,use-dashboard-retry}.ts` | pill state; Try again and its focus rule | 1, 6 |
| `A/components/period-boundary/`, `current-week-badge/`, `period-pills/`, `week-range-gate/`, `week-range-fallback/` | header parts, pills, the keyed Suspense | 1, 5, 6 |
| `A/components/summary-grid/`, `summary-gate/` (`summary-cards`, `summary-card`, `dashboard-load-error`), `summary-fallback/` | cards, Load error, skeletons | 2, 3, 5, 6 |
| `D/layout.tsx` (new), `D/page.tsx` | column and banner gate; header, pills, cards | 1, 4, 5 |
| `components/ui/page-header/` | `subtitleSlot` | 1 |
| `components/ui/pill-link-skeleton-row/` | `count` (default 3) | 5 |
| `features/auth/components/unverified-banner-gate/unverified-banner.tsx` | `mt-4` dropped | 4 |

All stubs of `tests.md` are replaced.

## Deviations from the plan

None.

## Green run

After the F1 edit:

| Command | Result |
| --- | --- |
| `pnpm turbo run lint typecheck test --filter=@archipelago/web` | exit 0; 5/5 tasks; 753 files, 13933 tests passed |
| `pnpm --filter @archipelago/web test:int` | exit 0; 22 files, 379 passed |
| `pnpm format:check` | exit 0 |
| `node scripts/pattern-check.mjs`, and with `--gate` | nothing found |
| `playwright test e2e/no-horizontal-scroll.browser-spec.ts --project=chromium --project=firefox` | 16 passed |
| same, `--project=webkit --workers=1` | 8 passed |

Not run again, since only that spec file changed; results of version 1: `pnpm --filter @archipelago/web build` exit 0; `e2e/dashboard.browser-spec.ts` passed in all three browsers.

## Test repairs

| File | What changed | Why it is technical |
| --- | --- | --- |
| `apps/web/e2e/no-horizontal-scroll.browser-spec.ts` | In "Dashboard has no horizontal scroll at 320 px" (`en`, `uk`) the inline `scrollWidth` / `clientWidth` block became a call of the file's `expectNoHorizontalScroll(page)` | Asked for by F1. The helper's body is the same code: same case, same expectation, nothing skipped |

Its SHA-256 is now `6d2c6967f49c6e763a12ed115eda9be13554f350f16cb41a78b683c0a2d73347`; the other 20 files match the hashes of `tests.md`.

## Notes for review

- WebKit: the `signUp` timeout recorded in `tests.md` did not occur in these runs; `e2e/sign-up.ts` is unchanged and the cause stays unknown.
- §9 greps: `numeric text-2xl font-semibold` also reads as the percentage in `goals/.../goal-progress.tsx`; two type utilities beside `numeric`, left in place. No other copy of the card grid or the icon circle.
- The deferred manual check (AC-6, Load error at 320 px) was not made.
- The untracked `apps/web/.agents/`, `.claude/`, `.windsurf/` and `skills-lock.json` were there before this stage and are not part of the story.
