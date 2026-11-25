# 6. Suspense, streaming and transitions

- Each route segment gets `loading.tsx` where data loading is visible; inside a page wrap
  independent slow parts in their own `<Suspense>` so the shell streams first.
- Exception, `(protected)`: no `loading.tsx`, and no `<Suspense>` around `children` in
  `(protected)/layout.tsx` or `[locale]/layout.tsx`. Otherwise the shell could paint before the
  page's `requireAccount` verdict (US-00-04-web AC-6). Slow parts inside a page still get their
  own `<Suspense>`.
  - `(protected)/layout.tsx` sets `export const instant = false`
    (`03-api-reference/03-file-conventions/02-route-segment-config/instant.md`). This lets it read
    the sidebar cookie outside `<Suspense>` and render the stored state with no flash. It awaits
    only that cookie, never the session. The profile part is `ShellProfile` in its own
    `<Suspense>` with a neutral `ProfileMenu` fallback. (US-00-04-web)
  - Every page under `(protected)` and `(onboarding)` that awaits `requireAccount(locale)` before
    any markup also sets `export const instant = false`: the layout's `false` does not exempt its
    pages from instant-navigation validation, and blocking on the verdict is intended here.
- `(onboarding)` (Welcome now, the EPIC-06 steps later) wraps pages in `AuthLayout` (no
  sidebar) and follows the `(protected)` rule: no `loading.tsx`, no `<Suspense>` around
  `children`, `export const instant = false` on its layout, and every page awaits
  `requireAccount(locale)` before any markup. The proxy treats its paths as protected (they are
  in neither `PUBLIC_PATHS` nor `AUTH_PATHS`), so a signed-in user is not bounced to Dashboard.
  (US-01-02-web)
- Session-dependent shell parts (profile menu) are a nested Server Component in `<Suspense>`;
  do not `await` the session at the top of a layout.
- Components that call `useSearchParams` sit inside `<Suspense>`.
- A page that needs `searchParams` in a Client Component passes the unawaited promise into a `<Suspense>`-wrapped component that unwraps it with `use()` and parses it with a Zod schema using `.catch` (e.g. `session-expired/page.tsx`); the page itself never awaits it, so the static shell prerenders. (US-01-04-web)
- Filter changes run in `useTransition`: the current list stays visible while the next one loads,
  `isPending` dims it. Server mutations use TanStack `useMutation`, not hand-written transitions.
- Errors: `error.tsx` per segment where a failure must not break the whole page; `not-found.tsx`
  for missing resources.
