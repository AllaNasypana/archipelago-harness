# 6. Suspense, streaming and transitions

- Each route segment gets `loading.tsx` where data loading is visible; inside a page wrap
  independent slow parts in their own `<Suspense>` so the shell streams first.
- Exception, `(protected)`: no `loading.tsx`, and no `<Suspense>` around `children` in
  `(protected)/layout.tsx` or `[locale]/layout.tsx`; each page owns its boundaries and its static
  frame is the instant UI. (US-00-07-web, D-02-05)
  - `(protected)/layout.tsx` sets `export const instant = false`
    (`03-api-reference/03-file-conventions/02-route-segment-config/instant.md`). This lets it read
    the sidebar cookie outside `<Suspense>` and render the stored state with no flash. It awaits
    only that cookie, never the session. The profile part is `ShellProfile` in its own
    `<Suspense>` with a neutral `ProfileMenu` fallback. (US-00-04-web)
  - Pages never await the session or any NestJS read before their frame: every read sits in a
    gate (async Server Component) inside `<Suspense>`, and a `session_*` failure calls
    `redirectIfSessionEnded(locale, code)` (`@/features/auth`), the redirect `requireAccount`
    uses. No page exports `instant`. On a first load the frame may paint
    before the streamed redirect to Session Expired; no account or page data is rendered.
    (US-00-07-web, D-01-37, D-02-05)
  - A page under a dynamic segment without `generateStaticParams` (e.g. `projects/[id]`) is not
    `async` and reads no `params`. It passes the unawaited promise to its gate inside
    `<Suspense>`, which resolves locale and ID there; the fallback reads the locale from
    `useI18n()`. `generateMetadata` may await `params`. (US-02-03-web)
- `(onboarding)` (Welcome now, the EPIC-06 steps later) wraps pages in `AuthLayout` (no
  sidebar) and follows the same rule: no `loading.tsx`, no `<Suspense>` around `children`, no
  `instant` export, the session read in a gate inside `<Suspense>`. The proxy treats its paths as
  protected (they are in neither `PUBLIC_PATHS` nor `AUTH_PATHS`), so a signed-in user is not
  bounced to Dashboard. (US-01-02-web, US-00-07-web)
- Session-dependent shell parts (profile menu) are a nested Server Component in `<Suspense>`;
  do not `await` the session at the top of a layout.
- Components that call `useSearchParams` sit inside `<Suspense>`.
- A page that needs `searchParams` in a Client Component passes the unawaited promise into a `<Suspense>`-wrapped component that unwraps it with `use()` and parses it with a Zod schema using `.catch` (e.g. `session-expired/page.tsx`); the page itself never awaits it, so the static shell prerenders. (US-01-04-web)
- Filter changes run in `useTransition`: the current list stays visible while the next one loads,
  `isPending` dims it. Server mutations use TanStack `useMutation`, not hand-written transitions.
- Exception: a list read in a gate (no TanStack Query) whose read is uncached and session-bound changes its filter with `Link`s; during the change its `<Suspense>` fallback (skeleton rows) replaces the list instead of a dimmed list, since the read cannot be prefetched (`02-guides/optimizing-prefetching.md`). (US-02-02-web, Q5 a)
- Errors: `error.tsx` per segment where a failure must not break the whole page; `not-found.tsx`
  for missing resources.
- A missing or foreign resource read in a gate calls `notFound()` from its `require<Resource>`
  helper (403, 404 and 400 alike). The segment's `not-found.tsx` renders a localized client
  component inside the shell, and the status stays `200` + `noindex` after streaming. A page
  column shared by the page and its `not-found.tsx` lives in the nearest segment `layout.tsx`
  that covers them. (US-02-03-web, US-02-06-web)
