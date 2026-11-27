---
artifact_type: review
story: US-00-09-web
layer: web
version: 2
status: APPROVED
updated_at: 2026-11-27T16:24:45Z
produced_by: story-reviewer
inputs:
  - { path: docs/stories/epic-00/US-00-09-web/story.md, version: 3 }
  - { path: docs/stories/epic-00/US-00-09-web/context.md, version: 2 }
  - { path: docs/stories/epic-00/US-00-09-web/spec.md, version: 4 }
  - { path: docs/stories/epic-00/US-00-09-web/plan.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-09-web/tests.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-09-web/implementation.md, version: 2 }
verdict: PASS
---

# US-00-09-web — Review

## Verdict

PASS. All checks pass, every AC has a passing test, and the blocking finding from v1 is fixed.
Manual checks M1–M4 have no evidence yet. The human makes them before accepting.

**Previous findings (v1):** F1 (copied state-block class set): **resolved** by `.state-block`
and the scoped `.status-icon > svg` rule. F2 (copied page column): **resolved** by
`.page-column`. F3, F4, F5 were non-blocking manual items and stay open as M1/M2 (below).

## Checks

| Command | Exit | Result |
| --- | --- | --- |
| `pnpm db:up` | 0 | postgres, mailpit healthy |
| `pnpm --filter @archipelago/api prisma:generate` | 0 | generated |
| `pnpm --filter @archipelago/web prisma:generate` | 0 | generated |
| `pnpm format:check` | 0 | all files formatted |
| `pnpm turbo run lint typecheck test build` | 0 | 12/12 tasks. api 80 files, 1493 tests; web 221 files, 3183 tests. web lint 0 errors, 1 warning (`priority-field.tsx`, which this story did not touch). Build lists `◐ /en/[...rest]`, `/uk/[...rest]` |
| `pnpm --filter @archipelago/web test:int` | 0 | 11 files, 252 tests |

**Test hashes:** all 11 files in `tests.md` match their SHA-256. The moved
`components/ui/state-block.spec.tsx` is byte-identical to the base file. The `theme.spec.ts`
repair is listed in `implementation.md` and only changes paths (`logo.tsx` → `logo-mark.tsx`);
no expectation changed.

## AC coverage

| AC | Test | Passing |
| --- | --- | --- |
| AC-1 | `not-found-page.spec.tsx`; `active-path.spec.ts` (unknown → none, `/goals` → Goals); `[...rest]/page.spec.tsx` (throws, `instant === false`, `not-found.tsx` → `NotFoundPage`); `session-gating.spec.ts` allow-list; `theme.spec.ts` `.page-column`; M1, M4 | yes (+ manual) |
| AC-2 | `proxy.spec.ts` (`/en`, `/uk/unknown-page` → login); dotted path is M3 | yes (+ manual) |
| AC-3 | `global-not-found.spec.tsx`, `auth-frame.spec.tsx`, `logo-mark.spec.tsx`; M2 | yes (+ manual) |
| AC-4 | `not-found-page.spec.tsx` (uk); `[...rest]/page.spec.tsx` `generateMetadata` en/uk/unknown; `global-not-found.spec.tsx` title; messages parity; real tab title is M1/M2 | yes (+ manual) |
| AC-5 | `page-state-block.spec.tsx` (`tabindex=-1`, bare, wrapper `*:w-full sm:*:w-auto`, `state-block` root); `theme.spec.ts`; 360 px is M1/M2 | yes (+ manual) |
| AC-6 | Moved `state-block.spec.tsx`; projects specs; `logo.spec`, `auth-layout.spec`; `theme.spec.ts` (both blocks use `.state-block`, no `size-7`) | yes |

AC-6 markup: the old root `flex flex-col items-center px-6 text-center` is now `.state-block` +
`px-6`. The sentence `mt-1 max-w-sm text-sm text-muted-foreground` is now `.page-subtitle`
(`mt-1 text-sm text-muted-foreground`) + `max-w-sm`. The `size-7` icon is now the scoped rule.
The look is the same.

## Findings

| # | Severity | Part | File:line | Finding | Fix |
| --- | --- | --- | --- | --- | --- |
| F1 | non-blocking | Patterns §6 | `[...rest]/page.tsx:5` | Pattern 06 "Signed-in pages" says `(protected)/layout.tsx` is the only file that exports `instant`. The page now exports `instant = false` too. The human asked for this (spec feedback, HUMAN_SPEC_APPROVAL), and `session-gating.spec.ts` allow-lists it. The pattern text must follow | Promote P2 at acceptance |
| F2 | non-blocking | Correctness AC-4 | `[...rest]/page.tsx:7-9` | The v1 probe found only `<title>Archipelago</title>` in the server HTML; the localized title was in the RSC data only. No browser check has been made since | M1 reads the tab title. If it shows "Archipelago", use the spec's fallback: `<title>` in `NotFoundPage`, and drop `generateMetadata` |
| F3 | non-blocking | Correctness AC-3 | route `[...rest]` | `/en.x/y` matches the catch-all (locale `en.x`). The spec expects `[locale]/layout.tsx` → `resolveLocale` → `global-not-found`. Only unit tests cover it | M2 confirms the auth-frame card shows, not the in-shell block |
| F4 | non-blocking | Readability | 5 `features/projects/components/*.tsx` | The `@/components/ui/state-block` import now sits after the relative `./` imports instead of with the other `@/` imports | Optional: move it up with the other `@/` imports |
| F5 | non-blocking | Report | `implementation.md` Changes | The first row says the move left content unchanged, but later rows change `state-block.tsx` classes. A blank line also splits the table in two | No code change needed |
| F6 | non-blocking | Manual checks | `tests.md` M1–M4 | Not made; no evidence | The human makes them before accepting (below) |

**Clean on review:**

- **Boundaries:** no BFF, session, token, api-client or proxy code changed. Nothing new is logged.
- **Imports:** `components/layout` and `components/ui` import only `@/features/i18n` (index), the §8 exception.
- **File roles:** `PageStateBlockProps` and `AuthFrameProps` are `<Component>Props` (§8). `page.tsx` is not async and calls `notFound()` unconditionally (§6, §8).
- **Styles and strings:** no raw colors, `style={{}}` or `@apply` in components (§9). `en` and `uk` keys are at parity (§10).
- **Next.js docs:** `03-file-conventions/not-found.md`, `dynamic-routes.md`, `02-route-segment-config/instant.md` ("Disabling instant") and `04-functions/generate-metadata.md` all exist. `instant = false` is documented for a page.
- **Scope:** `apps/web` only.

## Promote

- **P1**: `apps/web/docs/patterns/09-styles.md`, after the `.status-icon` line (38): "A state
  that replaces the whole page (404, 403, Error) uses `PageStateBlock` (`components/ui`: icon,
  optional code, `h1`, sentence, at most two actions it sizes full width below `sm`): a `.card`
  in the shell, `bare` inside `AuthFrame` (`components/layout`) without the shell. A state of
  one section (Empty, load Error) uses `StateBlock`. Both share `.state-block` (layout, `size-7`
  icon); callers add padding. A signed-in segment's page column is `.page-column`.
  (US-00-09-web)". No new index line: the §9 row covers it.
- **P2**: `apps/web/docs/patterns/06-suspense.md` "Signed-in pages". Replace the start of the
  bullet "`(protected)/layout.tsx` is the only file that exports `instant` (`= false`,
  `session-gating.spec.ts`)." with: "Only `(protected)/layout.tsx` and
  `(protected)/[...rest]/page.tsx` export `instant` (`= false`, the allow-list in
  `session-gating.spec.ts`). The catch-all page always calls `notFound()`, which dev cannot
  validate as an instant navigation. (US-00-09-web)". The rest of the bullet stays.

## For the human

**Before accepting.** Make these checks with `next dev`. Capture screenshots and the tab title.

1. **M1**: sign in. Open `/en/unknown-page` and `/uk/unknown-page` at 360 px and on desktop.
   Check:
   - the shell stays and no sidebar item is active;
   - no horizontal scroll;
   - Tab reaches **Go to Dashboard**, with a visible focus ring;
   - the tab title is "Page not found · Archipelago" / "Сторінку не знайдено · Archipelago" (F2).

   Then open `/en/goals`: Goals is highlighted. Look at one Projects empty or error block: it is
   unchanged.

2. **M2**: open `/en.x/y` at 360 px. Check:
   - the auth-frame card with the logo; no toggle, no shell;
   - `404`, and the link goes to `/en`;
   - the tab title is "Page not found · Archipelago" (F3).
3. **M3**: signed out, open `/en/unknown-page` and `/en/foo.bar`. Both end on Login with no user
   data shown.
4. **M4**: signed in, open `/en/unknown-page` in `next dev`. There is no dev overlay error and
   no issue badge.

**In the diff:** `AuthLayout` and `Logo` are now thin wrappers around `AuthFrame` and `LogoMark`,
with the same DOM. Every unbuilt sidebar link (`/goals`, …) now lands on this Not Found page
with its item active (clarification Q1). US-00-10-web and US-00-11-web reuse `PageStateBlock`
and `AuthFrame`.
