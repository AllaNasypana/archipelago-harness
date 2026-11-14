---
artifact_type: implementation_report
story: US-00-04-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-11-14T21:30:00Z
produced_by: next-implementor
inputs:
  - { path: docs/stories/epic-00/US-00-04-web/story.md, version: 2 }
  - { path: docs/stories/epic-00/US-00-04-web/spec.md, version: 2 }
  - { path: docs/stories/epic-00/US-00-04-web/plan.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-04-web/tests.md, version: 1 }
  - { path: docs/stories/epic-01/decisions.md, version: 12 }
  - { path: docs/stories/epic-01/US-01-13-api/spec.md, version: 1 }
  - { path: docs/design/README.md, commit: db980bbea522 }
  - { path: AGENTS.md, commit: 045b378da44d }
  - { path: apps/web/AGENTS.md, commit: e417318873ab }
  - { path: apps/web/docs/web-patterns.md, commit: 7eb57fc0e3ef }
---

# US-00-04-web — Implementation

Paths are under `apps/web/src/` unless noted. All stubs from `tests.md` are replaced. No test
file differs from `tests.md`: SHA-256 of all 20 listed files re-checked after the last edit, all
equal (see Notes, item 1).

## Changes

| Plan row | File | Change | AC |
| -------- | ---- | ------ | -- |
| 1-3 | `lib/auth/constants.ts`, `session.ts`, `session-cookie.ts`, `features/auth/constants.ts`, `utils/redirect-by-session.ts`, `index.ts` | `SESSION_COOKIE` moved to `lib/auth`; `lib` imports no feature (I-1) | - |
| 4 | `features/i18n/messages/en.json`, `uk.json` | `appShell.*` and `dashboard.*`, spec Strings verbatim | AC-1..AC-5, AC-7 |
| 5 | `components/layout/nav-items.ts` | D17 list with icons and groups | AC-2 |
| 6, 7 | `lib/utils/initials.ts`, `active-path.ts` | pure helpers (C6; exact or `path/` prefix) | AC-1, AC-2 |
| 8 | `lib/api/get-account.ts` | authenticated adapter: Bearer, `no-store`, no client ip, never throws | AC-6, AC-7 |
| 9 | `features/auth/utils/require-account.ts` | `cache(getAccount)`; redirect to `clear` on `session_invalid`, `null` otherwise | AC-6, AC-7 |
| 10-14 | `features/app-shell/` (`constants`, `utils/sidebar-cookie`, `utils/read-sidebar-collapsed`, `actions/set-sidebar-cookie`, `index`) | sidebar cookie read and Server Function | AC-2 |
| 15-18 | `hooks/use-sidebar-collapse.ts`, `use-nav-items.ts`, `use-nav-drawer.ts`, `use-profile-menu.ts` | one-purpose hooks; no feature import | AC-1..AC-4 |
| 19, 20 | `components/ui/sheet.tsx`, `tooltip.tsx` | Radix Dialog / Tooltip, shadcn style | AC-2, AC-3 |
| 21 | `features/auth/components/shell-profile.tsx` | async Server Component | AC-1, AC-6, AC-7 |
| 22-27 | `components/layout/sidebar-nav.tsx`, `app-sidebar.tsx`, `nav-drawer.tsx`, `profile-menu.tsx`, `app-header.tsx`, `app-shell.tsx` | the shell | AC-1..AC-4, AC-6 |
| 28 | `app/[locale]/(protected)/layout.tsx` | `instant = false`, cookie read, profile in its own `Suspense`; `.gitkeep` removed | AC-2, AC-6 |
| 29 | `app/[locale]/(protected)/dashboard/page.tsx` | `requireAccount` first, then heading and line | AC-5, AC-6 |
| 30 | `app/api/session/clear/route.ts` | valid row + `session_invalid` ends the session | AC-6, AC-7 |
| 31 | `package.json`, `pnpm-lock.yaml` | `@radix-ui/react-dialog` 1.3.1, `@radix-ui/react-tooltip` 1.4.1 (exact, `-E`); peer range includes React 19, no peer warning | AC-2, AC-3 |
| 32 | `test/setup.ts` | already changed by TEST_FIRST (ResizeObserver stub); not edited, and needed | AC-2 |

## Deviations from the plan

1. **`lib/auth/session.ts` clock** (not in the plan). `getSession` / `getSessionCredentials` had
   `now: Date = new Date()`. With Cache Components, `pnpm build` failed prerendering
   `/[locale]/dashboard` ("unstable value `new Date()`") because the clock was read before any
   request-time access. `now` is now optional and `findValidRow` reads the clock after
   `await cookies()` and the row lookup. Behavior and signatures for callers are unchanged;
   existing session tests stay green.
2. **Sheet focus** (row 19). Radix skips links when it picks the element to focus on open, so it
   focused the Close button. `SheetContent` handles `onOpenAutoFocus` and focuses the first
   `a[href], button` in DOM order, which is the first link (AC-3, tested).
3. **`aria-modal="true"`** is added on the Sheet content explicitly (Radix does not set it), as
   `tests.md` anticipated.
4. **`use-nav-drawer`** is reduced to `{ isOpen, setIsOpen, close }`; Escape and focus return come
   from Radix (as in plan row 17).
5. **`use-sidebar-collapse.toggle`** is synchronous (`void`) and persists through a private
   `persistQuietly`, so callers and `act()` see no promise.
6. **Profile panel** is rendered only while open (no `hidden` attribute).

## Green run

Environment: `pnpm --filter @archipelago/web prisma:generate`, `pnpm db:up` (containers healthy).

| Command | Exit | Result |
| ------- | ---- | ------ |
| `pnpm --filter @archipelago/web lint` | 0 | no findings |
| `pnpm --filter @archipelago/web typecheck` | 0 | clean |
| `pnpm --filter @archipelago/web test` | 0 | 60 files, 600 tests passed (was 18 files / 182 failing at red) |
| `pnpm --filter @archipelago/web test:int` | 0 | 3 files, 68 tests passed (was 3 failing at red) |
| `pnpm --filter @archipelago/web build` | 0 | compiled; `/[locale]/dashboard` dynamic; proxy bundled |
| `grep -rn "@/features" src/lib src/hooks` (non-spec) | - | nothing |
| `grep -rn "@/features/" src/components/layout` (non-spec) | - | only `@/features/i18n` |

The int tests green on entry (no redirect loop on 500 or a network error; no NestJS call for an
expired or unknown session) are still green.

## Notes for review

1. **Test files.** While formatting, a repo-wide `prettier --write` rewrote 7 test files from
   `tests.md` (`initials.spec.ts`, `require-account.spec.ts`, `set-sidebar-cookie.spec.ts`,
   `profile-menu.spec.tsx`, `app-sidebar.spec.tsx`, `nav-drawer.spec.tsx`, `route.int-spec.ts`) and 3 unrelated tracked files. The unrelated files were restored with `git checkout`.
   The 7 test files were restored byte for byte (from the transcript, and for `initials.spec.ts`
   and `route.int-spec.ts` by re-wrapping until the SHA-256 matched). The final hash check shows
   no difference. Nothing in them was changed semantically at any point.
2. **Manual checks (1), (2a), (2b), (3)** of plan.md are not run here (no real server, browser or
   NestJS); they stay with REVIEW. (2b) is the F9 risk: a painted shell is an AC-6 failure.
3. **jsdom noise.** Link clicks in the sidebar and drawer specs print "Not implemented:
   navigation to another Document"; tests pass.
4. **Promotions** at HUMAN_ACCEPTANCE are listed in plan.md Open points and I-4; the departures
   from web-patterns §6 and §11 are deliberate.
5. **F10** (NestJS call timeout) is still undecided; none is set.
