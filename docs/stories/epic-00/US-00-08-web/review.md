---
artifact_type: review
story: US-00-08-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-11-26T18:47:41Z
produced_by: story-reviewer
inputs:
  - { path: docs/stories/epic-00/US-00-08-web/story.md, version: 2 }
  - { path: docs/stories/epic-00/US-00-08-web/context.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-08-web/spec.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-08-web/plan.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-08-web/tests.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-08-web/implementation.md, version: 1 }
verdict: PASS
---

# US-00-08-web — Review

## Verdict

PASS. Every check passes, AC-1 to AC-3 are covered by passing tests, and the diff matches the spec and plan. Manual check M1 (AC-1 visual part, AC-4) has no evidence yet, so the human makes it before accepting.

## Checks

| Command | Exit | Result |
| --- | --- | --- |
| `pnpm db:up` | 0 | postgres and mailpit healthy |
| `pnpm --filter @archipelago/api prisma:generate` | 0 | generated |
| `pnpm --filter @archipelago/web prisma:generate` | 0 | generated |
| `pnpm format:check` | 0 | All matched files use Prettier code style |
| `pnpm turbo run lint typecheck test build` | 0 | 12/12 tasks; api 1311 tests passed; web 186 files, 2833 tests passed; web build compiled; lint 0 errors, 1 existing warning (`priority-field.tsx`, not in the diff) |
| `pnpm --filter @archipelago/web test:int` | 0 | 11 files, 252 tests passed |
| `grep -rn "top-center\|data-x-position" apps/web/src` (plan → Checks) | — | only the new `right` assertion in `toaster.spec.tsx:49` |
| `07-bff-errors.md` has no `top-center` and names `success` (plan → Checks) | — | confirmed in the diff |
| Test file SHA-256 against `tests.md` | — | both files match; no test repairs |

## AC coverage

| AC | Test | Passing |
| --- | --- | --- |
| AC-1 | `toaster.spec.tsx` "shows toasts at the top right with the header offsets on desktop and mobile": `data-y-position=top`, `data-x-position=right`, `--offset-top/right` and `--mobile-offset-top/right` = 4rem/1rem. Visual part: M1 (not made) | yes (automated part) |
| AC-2 | `error-toast.spec.tsx`: `success` row in the border `it.each`; "success tone: uses the success surface…"; "…stays after 10 minutes and is removed by Close"; "…removed by dismissErrorToast(id)" | yes |
| AC-3 | Existing destructive, warning and info tests, plus the region, Close, focus and lifecycle tests in both files and `use-error-toast.spec.ts`, pass unedited (the position test is the only edit, as the spec allows) | yes |
| AC-4 | Manual M1 only (C2, jsdom has no layout). No evidence yet | not made, see "For the human" |

## Findings

| # | Severity | Part | File:line | Finding | Fix |
| --- | --- | --- | --- | --- | --- |
| F1 | non-blocking | Correctness | `tests.md` → Manual check M1 | M1 (AC-1 visual, AC-4) was not made because no browser was available. The automated tests cover the AC-1 position and offsets, but nothing covers AC-4 or the possible 24rem box overflow (spec → Open points) | The human makes M1 at HUMAN_ACCEPTANCE (steps below). If the box overflows, send the story back to SPECIFICATION |
| F2 | non-blocking | Readability | `error-toast.spec.tsx` (success "removed by dismissErrorToast") | `id as NonNullable<typeof id>` is a cast that a narrowing check (`expect(id).toBeDefined()`) would make unnecessary. Cosmetic | Optional, in a later edit of this file |

Boundaries: no BFF, data, session or api code is touched. Security: nothing to check (no tokens, cookies or logging). Contract: no shared vectors (no validation rule). Patterns: §7 (lifecycle unchanged, doc bullet updated in the same change), §8 (`OFFSET` is a constant in a component file, which is allowed; `ErrorToastContent` stays in `error-toast.tsx`), §9 (only the existing `success` and `success-soft` tokens, no hex, no `style={{}}`), §10 (no new strings; `toast.region` and `toast.dismiss` are reused), §12 (sonner store: the fake timers are advanced before switching back to real timers). Framework: no Next.js API or file convention is used. Scope: 4 source and spec files in `apps/web` plus the §7 pattern topic, all listed in the plan.

## Promote

None. The convention this story settles (toast position and the `success` tone) is already written into `apps/web/docs/patterns/07-bff-errors.md` in this change. The `web-patterns.md` index line does not mention the position.

## For the human

**Before accepting — manual check M1** (AC-1 visual part, AC-4):

1. Run `pnpm dev`. Open a `(protected)` app-shell page and Login in a real browser.
2. Trigger a `destructive` toast (for example, a failed sign-in) and a `success` toast (a temporary dev call to `showErrorToast({ tone: 'success', title: 'Saved' })`; do not commit it).
3. Check at widths of 360, about 620 and 1440 px. It passes when the toast is at the top right, below the header (not over the profile button or the `LocaleToggle`), fully inside the viewport, about 16 px from the right edge, and the page has no horizontal scroll.
4. Evidence: one screenshot per width and page. If the 24rem box overflows (spec → Open points), reject the story to SPECIFICATION.

Also:

- Diff: `components/ui/toaster.tsx` (position and offsets) and the `TONES.success` entry in `error-toast.tsx`.
- Residual risk: the `4rem` top offset assumes the header stays about 57 px tall. A taller header needs this offset changed with it.
- Follow-ups outside the web layer (context → Drift): `docs/design/README.md` and `mockup.js` `ui.toast` still draw the toast over the header. The mockups' "top center" and "proposed" text and the stale `mockup.js` comment also need updating by whoever owns the design docs.
- First consumers: US-02-04-web (Save) and US-02-05-web (Restore). Before a navigation they call `showErrorToast` directly, not `useErrorToast` (§7).
