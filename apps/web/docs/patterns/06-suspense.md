# 6. Suspense, streaming and transitions

A page renders its static frame (header, filters, skeletons) at once and streams every slow part
in its own `<Suspense>`. Next.js docs: `02-guides/instant-navigation.md`,
`03-api-reference/03-file-conventions/02-route-segment-config/instant.md`.

## Signed-in pages: `(protected)` and `(onboarding)`

- No `loading.tsx`, and no `<Suspense>` around `children` in `(protected)/layout.tsx`,
  `(onboarding)/layout.tsx` or `[locale]/layout.tsx`: either would let a page await before its
  frame. Each page owns its boundaries, and its frame is what a navigation shows at once.
  (US-00-07-web, D-02-05)
- Pages never await the session or any NestJS read before their frame: every read sits in a
  gate (async Server Component) inside `<Suspense>`, and a `session_*` failure calls
  `redirectIfSessionEnded(locale, code)` (`@/features/auth`), the redirect `requireAccount`
  uses (§11). On a first load the frame may paint before the streamed redirect to Session
  Expired; no account or page data is rendered. (US-00-07-web, D-01-37, D-02-05)
- Only `(protected)/layout.tsx` and `(protected)/[...rest]/page.tsx` export `instant` (`= false`,
  the allow-list in `session-gating.spec.ts`). The catch-all page always calls `notFound()`,
  which dev cannot validate as an instant navigation. (US-00-09-web)
- In the layout, `instant = false` lets it read the sidebar cookie outside `<Suspense>` and
  render the stored state with no flash; it awaits only that cookie, never the session. The
  profile part is `ShellProfile` in its own `<Suspense>` with a neutral `ProfileMenu` fallback.
  (US-00-04-web)
- That `instant = false` also switches off the build-time static-shell check for every route
  under `(protected)` (`instant.md` → Disabling static shell validation). A page there that
  awaits before its frame fails no build: the dev overlay warning and the review are the check.
- `(onboarding)` has no sidebar: Welcome wraps its page in `AuthLayout`, the wizard steps under
  `onboarding/` in `WizardFrame` (EPIC-06, module map). It exports no `instant`. The proxy treats its paths as protected (they are in neither
  `PUBLIC_PATHS` nor `AUTH_PATHS`), so a signed-in user is not bounced to Dashboard.
  (US-01-02-web, US-00-07-web)
- A section read in its own nested `<Suspense>` inside a gate's output starts its read from the
  outer gate with `preload<Resource>(...)` (`server-only`, a `void` call on the same
  `React.cache` read its `require<Resource>` uses) before the outer `await`, so both reads run
  together; the section gate then reuses the cached call. (US-03-10-web)

`(auth)` and `(public)` pages have no session gate and keep the same shape: a static frame and
`<Suspense>` per slow part. `loading.tsx` is for a segment that has no frame to show before its
data; none exists today.

## `params` and `searchParams`

- A page under a dynamic segment without `generateStaticParams` (e.g. `projects/[id]`) is not
  `async` and reads no `params`. It passes the unawaited promise to its gate inside
  `<Suspense>`, which resolves locale and ID there; the fallback reads the locale from
  `useI18n()`. `generateMetadata` may await `params`. A page whose only param is `[locale]`
  (it has `generateStaticParams`) awaits `resolveLocale(params)` as usual. (US-02-03-web)
- A page never awaits `searchParams`: it passes the unawaited promise into a
  `<Suspense>`-wrapped component, a gate or a Client Component that unwraps it with `use()`, and
  that component parses it with a Zod schema using `.catch` (e.g. `session-expired/page.tsx`).
  (US-01-04-web)
- Components that call `useSearchParams` sit inside `<Suspense>`.

## Transitions

Which list is which: [ADR-019](../../../../docs/adr/ADR-019-list-reads.md) — a list that shows every
row is read in a gate; a paged list, or one that changes in place after a mutation, is read with
TanStack Query.

- A list read with TanStack Query changes its filter in `useTransition`: the current list stays
  visible while the next one loads, and `isPending` dims it (§4).
- A view read in a gate (no TanStack Query), whose read is uncached and session-bound, changes its
  filter with `Link`s. Search params do not remount the page: a `<Suspense>` already on screen keeps
  the old content until the new read is ready. Where the skeleton must replace it, key the
  `<Suspense>` by the parsed filter inside an outer one that awaits `searchParams` (example:
  `features/analytics/components/period-boundary/`). (US-02-02-web, Q5 a; US-07-01-web)
- Server mutations use TanStack `useMutation`, not hand-written transitions.

## Errors and missing resources

- An expected read failure is a value, not a throw: the gate renders the page's Error state
  block in place of the content (e.g. `ProjectDetailsGate` → `ProjectLoadError`).
- `error.tsx` is only for thrown errors. Three boundaries exist (US-00-10-web):
  `(protected)/error.tsx` keeps the shell and shows `PageErrorPage`; `[locale]/error.tsx` and
  `global-error.tsx` show the no-shell `AppErrorPage` and reload. None reads or logs `error`.
- A missing resource read in a gate calls `notFound()` from its `require<Resource>` helper (404
  and 400); a foreign one (403) calls `forbidden()`, rendered by `(protected)/forbidden.tsx`
  (needs `experimental.authInterrupts`). The segment's `not-found.tsx` and that boundary render a
  localized client component inside the shell, and the status stays `200` + `noindex` after
  streaming. A page column shared by the page and its `not-found.tsx` lives in the nearest
  segment `layout.tsx` that covers them. (US-02-03-web, US-02-06-web, US-00-11-web)
