---
artifact_type: implementation_report
story: US-08-13-web
layer: web
version: 3
status: APPROVED
updated_at: 2026-12-28T15:56:44Z
produced_by: next-implementor
inputs:
  - { path: docs/stories/epic-08/US-08-13-web/story.md, version: 2 }
  - { path: docs/stories/epic-08/US-08-13-web/spec.md, version: 2 }
  - { path: docs/stories/epic-08/US-08-13-web/plan.md, version: 2 }
  - { path: docs/stories/epic-08/US-08-13-web/tests.md, version: 1 }
  - { path: docs/stories/epic-08/US-08-09-web/spec.md, version: 2 }
feedback:
  - { at: 2026-12-28T15:30:42Z, from: HUMAN_INPUT, comment: "перезапустив pnpm dev, web і api працюють" }
  - { at: 2026-12-28T15:53:45Z, from: REVIEW, key: implementation_issues }
---

# US-08-13-web — Implementation

All plan changes are made. This round changed test files only (F1 to F3); no production code moved.

## Changes

Paths under `apps/web/src/`. The A1 outcome is Red (tests.md), so plan Changes 4 and 5 are made.

| File | Change | AC |
| --- | --- | --- |
| `lib/utils/dashboard-save-store.ts` | `noteNavigationStart` (the count now; `0` for `traverse`), `getNavigationNote`; file comment | AC-2 |
| `features/analytics/utils/dashboard-read-store.ts` | `showDashboard` dates an unknown entry `getNavigationNote() ?? getDashboardSaves()` | AC-2 |
| `instrumentation-client.ts` | `onRouterTransitionStart` calls `noteNavigationStart`; the stub is gone | AC-2 |
| `features/auth/hooks/use-sign-in-form.ts` | after a success `disarm()`, then `window.location.replace` with the same path; `useRouter` gone | AC-1 |
| `features/auth/hooks/use-register-form.ts` | the same, to `/<locale>/welcome` | AC-1 |

AC-3 is delivered behaviour; no change.

## Deviations from the plan

None. The server on port 3000 is the human's: they restarted it after the changes were made (`next dev` started
17:29:21 local, the last source edit 17:12:32), as plan → Checks asks.

## Green run

Repository root. After the last edit of this round:

| Command | Result |
| --- | --- |
| `pnpm turbo run lint typecheck test --filter=@archipelago/web` | exit 0, 5 of 5 tasks; 817 files, 15109 tests passed; lint 0 errors, 3 warnings in files the story does not touch |
| `pnpm --filter @archipelago/web test:int` | exit 0; 23 files, 383 passed |
| `caffeinate -d -u pnpm exec playwright test dashboard-updated` (in `apps/web`) | exit 0; 27 passed, Chromium, Firefox, WebKit; matrix rows 1, 2 (AC-1) and 13 (AC-2) among them |
| `node scripts/pattern-check.mjs --gate`, and without `--gate` | 0 lines to fix |
| `pnpm format:check` | exit 0 |

Not repeated this round, because only `dashboard-updated.browser-spec.ts` changed among the browser files: the whole
`test:browser` suite (last run by REVIEW: 546 passed) and `build`.

## Test repairs

No expected value, call count or case changed. The hashes in tests.md no longer match for the eight existing files below.

| File (under `apps/web/`) | What changed | Why it is technical |
| --- | --- | --- |
| `src/features/auth/hooks/use-sign-in-form.spec.tsx`, `use-register-form.spec.tsx`; `src/features/auth/components/`: `sign-in-form`, `register-form`, `session-recovery`, `google-sign-in`, `google-sign-in-alert` (`index.spec.tsx`) | the `vi.mock('next/navigation', …)` line is deleted (F1) | setup of a mock nothing calls |
| the two hook specs above | the local `isUnloadPrevented` is imported from `src/test/is-unload-prevented.ts` (new, same body) (F3) | helper moved |
| `e2e/dashboard-updated.browser-spec.ts` | `markDocument(page)` sets the marker in both places; the AC-2 case ends with `expectSameDocument(page)`; its failure message and comment are worded for both uses (F2) | helper shared; the value asserted is the same |

## Feedback addressed

- **F1:** the dead mock line is deleted in all seven specs.
- **F2:** one `markDocument` and one `expectSameDocument`, each used in both places.
- **F3:** one `isUnloadPrevented` under `src/test/`, imported by both specs. Older inline copies in other specs stay, as
  the finding says.

## Notes for review

- **One browser failure not explained (earlier round).** The first full browser run after the restart of `pnpm dev`
  exited 1. The visible failure was Chromium, `reflection-week.browser-spec.ts:45`, "replaces the current week with the
  overview, and Back leaves (AC-5)". Its error text and part of that output were not kept, so other failures in that run
  cannot be excluded. The next full run, 60 repeats of the two AC-5 cases and REVIEW's own full run passed. The cause is
  not established.
- Sign-in and registration are full-document exits (D-08-21); web-patterns §13 does not list them yet (spec →
  Open points, promotion at acceptance).
