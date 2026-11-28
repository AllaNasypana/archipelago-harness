# 13. Browser APIs vs `next/navigation` and `next/cache`

Navigation and re-rendering use the Next.js APIs by default. A `window` API is used only in the
cases below; each has a reason a Next.js API cannot meet. Next.js guide:
`01-app/01-getting-started/04-linking-and-navigating.md` (Native History API).

| Need                                                                     | Use                                                                                                                       | Why                                                                                                                            |
| ------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| Open another page of the app                                             | `Link`, `router.push` / `router.replace`                                                                                  | Client navigation; the default                                                                                                 |
| Re-read server data of the current page                                  | `router.refresh()`; `revalidatePath` in the BFF route                                                                     | `revalidatePath` alone only affects the next visit (§11)                                                                       |
| The session ended (logout, cross-tab sign-out, `session_*` BFF codes)    | `window.location.replace(...)`                                                                                            | A full document load drops the Router Cache, the TanStack Query cache and all React state; a client navigation would keep them |
| The root layout or shell failed (App error Try again)                    | `window.location.reload()` via `reloadPage` (`lib/utils`)                                                                 | A full document load re-runs `proxy.ts` and every layout; `retry()` cannot recover a failed root layout                        |
| Start a GET that has side effects or leaves the origin (Google start)    | `<button>` + `window.location.assign(...)`                                                                                | Never prefetched, never a client navigation (§9)                                                                               |
| Remove a one-time value from the URL (token, `?google-error`)            | `window.history.replaceState(...)`                                                                                        | No server request and no re-render; Next.js keeps `usePathname` / `useSearchParams` in sync with it                            |
| Ask before leaving a page with unsaved changes (browser Back, tab close) | the leave guard (src/hooks/use-leave-guard-state.ts): popstate + one history.pushState sentinel, beforeunload while armed | Next.js has no API to block Back or unload; onNavigate misses router.push and Back                                             |
| Read the current query inside an event handler                           | `window.location.search`                                                                                                  | `useSearchParams` would need a Suspense boundary under `cacheComponents` for a value read on click                             |

- A `window` call lives in a hook or a `utils/` helper (§8), inside an event handler or an effect, never during render.
- `replaceState` that drops one query param keeps the rest and passes `window.history.state` through.
- Browser events with no Next.js counterpart (`pageshow`, outside `pointerdown`) are subscribed in an effect with cleanup.
- In-app links that a guarded page can reach are `GuardedLink` (`components/ui`). It holds the click in `onClick` with `isModifiedClick` (`lib/utils`), not in `onNavigate`, which does not fire outside the App Router. (US-02-07-web)
