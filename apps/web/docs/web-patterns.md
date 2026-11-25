# Web patterns — `apps/web`

How recurring problems are solved in `apps/web`. Read together with [`AGENTS.md`](../AGENTS.md);
root [`AGENTS.md`](../../../AGENTS.md) wins on conflict. Implementation and review of `web` stories
check code against this document; §8 is the file layout and §9 the style layout every web story follows. Next.js API details: `apps/web/node_modules/next/dist/docs/01-app/`. §10 is how UI text and the locale work.

## 1. React Compiler

`reactCompiler: true` is enabled in `next.config.ts` (`babel-plugin-react-compiler`) —
[ADR-003](../../../docs/adr/ADR-003-react-compiler.md).

- Do not add `useMemo`, `useCallback` or `React.memo` for render performance; the compiler
  memoizes automatically.
- Follow the Rules of React: pure render, no mutation of props/state, hooks only at the top level.
  Code that breaks them is skipped by the compiler silently.
- `"use no memo"` only as a temporary opt-out for a proven compiler issue, with a comment linking
  the issue.

## 2. `proxy.ts` — optimistic redirects only

`src/proxy.ts` (Next 16 replacement for `middleware.ts`) centralizes redirects:

- no locale prefix → redirect to the same path under `/<cookie locale or en>` (D-01-10); this
  runs first, and the redirects below work on the locale-stripped path and keep the prefix;
- no session cookie on a page outside the public allowlist (`PUBLIC_PATHS` in `features/auth/constants.ts`: `/`, `/login`, `/register`, `/session-expired`, `/terms`, `/privacy`, `/verify-email`, `/forgot-password`, `/reset-password`; non-auth public pages live in the `(public)` route group, which renders them in `AuthLayout` and leaves them out of `AUTH_PATHS` (US-01-03-web, D-01-28)) → redirect to `/<locale>/login`;
  everything else is protected, so a new public page adds itself to the list;
- session cookie on `/login` or `/register` (`AUTH_PATHS`) → redirect to `/<locale>/dashboard`.
- `/session-expired` is in both `PUBLIC_PATHS` and `AUTH_PATHS`: it renders without a session cookie, and a request with one is sent to Dashboard with the query dropped. Every route into Session Expired must end the session (delete the cookie) first, or the user bounces to Dashboard. (US-01-04-web, C4, D-01-26)
- `/forgot-password` is in both `PUBLIC_PATHS` and `AUTH_PATHS`: it renders without a session cookie, and a request with one is sent to Dashboard. (US-01-09-web, D-01-13)
- `/reset-password` is in `PUBLIC_PATHS` only (not `AUTH_PATHS`): it renders with or without a session cookie and carries `Referrer-Policy: no-referrer` from `next.config.ts` `headers()`, like `/verify-email`. (US-01-10-web, D-01-13)

The session redirects live in `redirectBySession(request, locale)`
(`features/auth/utils/redirect-by-session.ts`, exported from `@/features/auth`); `proxy.ts`
only runs the locale redirect and then calls it. Proxy logic goes into feature utils, not into
`proxy.ts`.

Rules:

- Proxy checks only that the opaque session cookie **exists**. No database, no NestJS call, no
  token handling — it runs on every matched request.
- On a page it passes through, the proxy forwards the request header `x-return-to` (`RETURN_TO_HEADER` in `features/auth/constants.ts`) = `pathname + search` via `NextResponse.next({ request: { headers } })`, always overwriting a browser-sent value and never echoing it to the client. A present cookie may belong to an ended session; the BFF, not the proxy, tells them apart. (US-01-15-web)
- Proxy is not a security boundary. The server-only session lookup in `lib/auth` runs wherever
  protected data is loaded, and NestJS authorizes every resource.
- Do not put auth checks in `layout.tsx`: layouts do not re-render on navigation and do not stop
  child segments from rendering.
- Limit the `matcher` to page routes; exclude `api`, `_next/*` and static files.
- Per-page security response headers live in `next.config.ts` `headers()` (e.g. `Referrer-Policy: no-referrer` for `/:locale/verify-email`), tested in `apps/web/next.config.spec.ts` (included in the unit Vitest config). (US-01-06-web)

Docs: `01-getting-started/16-proxy.md`, `02-guides/authentication.md` ("Optimistic checks with
Proxy", "Layouts and auth checks").

## 3. Dialogs with their own URL — intercepting + parallel routes

Use when a dialog should be linkable and close on browser Back (e.g. a Goal opened from a list).
Dialogs that are only a confirmation (archive, delete) stay local state. The epic's route table
decides which it is: a dialog the epic says has no route of its own or does not change the URL
(Add / Edit Contribution, EPIC-04 §5; Update Progress, EPIC-05 §3.2) is local state, not an
intercepted route.

```text
app/[locale]/(protected)/goals/
├── layout.tsx              # renders {children} and {modal}
├── page.tsx                # goals list
├── [goalId]/page.tsx       # full page: direct link, refresh
└── @modal/
    ├── default.tsx         # returns null — required, otherwise refresh renders 404
    └── (.)[goalId]/page.tsx  # same content inside a Dialog on client navigation
```

- Both pages render the same feature component; only the wrapper differs.
- Close with `router.back()`; the Dialog primitive from `components/ui` provides focus trap,
  `Esc` and focus return (WCAG 2.2 AA).
- The dialog primitive is `components/ui/sheet.tsx` (Radix Dialog: focus trap, Escape, outside
  click, focus return; `aria-modal="true"` is set explicitly), and tooltips use
  `components/ui/tooltip.tsx` (Radix Tooltip: hover and keyboard focus, Escape). Radix
  primitives are hand-written shadcn-style files, and each `@radix-ui/*` package is pinned
  exact. (US-00-04-web)

Docs: `03-api-reference/03-file-conventions/intercepting-routes.md`, `parallel-routes.md`,
`default.md`.

## 4. Filters and list state in the URL

Filters, sorting, selected week and pagination live in URL search params, so a view is shareable
and survives refresh.

```ts
// Illustrative: parameter names and defaults come from the owning epic (EPIC-04 §5: from, to, projectId, goalId).
// features/contributions/schemas/contribution-filters-schema.ts
export const contributionFiltersSchema = z.object({
  week: isoWeekSchema.optional().catch(undefined),
  projectId: z.uuid().optional().catch(undefined),
});
export type ContributionFilters = z.infer<typeof contributionFiltersSchema>;

// features/contributions/hooks/use-contribution-filters.ts
const searchParams = useSearchParams();
const filters = contributionFiltersSchema.parse(Object.fromEntries(searchParams));

// features/contributions/hooks/use-contributions.ts
useQuery({ queryKey: ['contributions', filters], queryFn: () => fetchContributions(filters) });
```

- Params are always parsed with a Zod schema; an invalid value drops only that filter (`.catch`), never `as`.
- The parsed object goes straight into the TanStack Query key. Do not copy filters into Context,
  Zustand or `useState`, and do not sync them with `useEffect` — the URL is the only source.
- Update the URL with `router.replace` (or `push` when Back should step through filters) inside
  `startTransition` (§6).
- Server Components read the same schema from the page's `searchParams` prop.

## 5. `use(Context)` and Providers

- Read context with `use(SomeContext)`; it also works after an early return.
- A Provider is allowed only for cross-cutting client state (TanStack `QueryClient`, i18n, session
  view). Server data is not put in Context — it belongs to TanStack Query.
- Export a small hook per context (`useSessionView`) that throws when the Provider is missing.
- Sensitive values (tokens, session id) never reach a Provider: Server Components pass only
  display data (name, locale) as props.
- The TanStack `QueryClient` Provider is `src/providers/query-provider.tsx` (`useState(() => new QueryClient())`, no default options, so mutations do not retry), mounted in `[locale]/layout.tsx` inside `I18nProvider`. (US-01-01-web)

## 6. Suspense, streaming and transitions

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

## 7. Error format: BFF → browser

NestJS errors are mapped in **one place** (`lib/api`) into the BFF contract; the browser never sees
the NestJS error body, stack traces or internal messages.

```ts
// Response body of a failed BFF Route Handler; HTTP status keeps its meaning (400, 401, 403, 404, 409, 422, 500)
type BffError = {
  code: string; // stable machine code, e.g. 'validation_failed', 'goal_not_found'
  fieldErrors?: Record<string, string[]>; // field → error codes, field names as in the form schema
};

// Server-side adapters in lib/api return a result instead of throwing for expected failures
type Result<T> = { ok: true; data: T } | { ok: false; status: number; error: BffError };
```

- A successful response returns the data directly with a 2xx status.
- `code` and field error codes are i18n keys on the client (`errors.<code>`); the BFF never sends
  translated text, so `en`/`uk` stay in the UI.
- Forms: `setError(field, { type: 'server', message: code })` for each field error; a `code` without fields is an error toast, never a form-level alert (D-01-20, US-00-05-web).
- Only `code: 'session_invalid'` or `code: 'session_expired'` means "session ended": clear client state and redirect to `/<locale>/session-expired?reason=expired|replaced&returnTo=<internal path>` (D-01-24, D-01-25); the BFF-only `session_missing` (the request carried no session cookie) redirects to `/<locale>/login`. Client code reacts with `useSessionEndedRedirect()` (`features/auth/hooks`, a full-page `location.replace`). A `401` with another code (e.g. `invalid_credentials`) is an ordinary failure. The client maps BFF failures by `code`, never by status. Unknown errors → generic `errors.unexpected`, details only in server logs (without tokens or personal data). (ADR-008, US-01-01-web)
- The NestJS error body itself is defined by `apps/api`; when it changes, only the mapper in
  `lib/api` and its tests change.
- `lib/api` layout (US-01-01-web): `config.ts` (`parseApiBaseUrl(env)`, server-only `API_BASE_URL`, validated in `instrumentation.ts`), one file per NestJS call using native `fetch` with type-only imports from `@archipelago/api-client` (no retry, never throws, never logs), and `errors.ts` as the one mapper: `apiFailure(response, { expected: [[status, code]…], fields })` → `ApiFailure`, `bffErrorResponse(failure)`, `unexpectedFailure`. `Result<T>` and `ApiFailure` live in `lib/api/types.ts`; `BffError` lives in `src/types/bff-error.ts`. An adapter whose outcome no caller branches on (best-effort revoke, `lib/api/sign-out.ts`) returns `Promise<void>` instead of `Result<T>`; it still never throws. (US-01-05-web, C7) A BFF code that a form must tell apart from `unexpected` is produced by the adapter, the one mapping place: e.g. `lib/api/register.ts` turns an unreadable `201` into `500 session_not_established`, and adds `fieldErrors: { email: ['email_already_registered'] }` to the `409`. An anonymous call needs no session (`lib/api/request-password-reset.ts`, `POST /api/auth/password-reset`). Its route is still `withSameOrigin`, rebuilds the body from the parsed fields, forwards `X-Client-Ip` and answers `204` or `bffErrorResponse(result)`. (US-01-09-web) Credentials from NestJS become a BFF session only through `establishSession(credentials)` (`lib/auth/establish-session.ts`, server-only, returns `boolean`, never throws or logs); each route maps `false` to its own code. (US-01-03-web)
- Authenticated adapters (US-00-04-web, US-01-15-web): the access token comes only from `getLiveAccessToken()` (`lib/api/live-access-token.ts`), the one renewal entry point. `absent` (no cookie) → `401 session_missing`; `ended` (cookie without a valid row) → `401 session_expired`; both are the exported `sessionMissingFailure` / `sessionExpiredFailure` of `lib/api/errors.ts`, also used by `POST /api/auth/dismiss-unverified-banner` (US-01-07-web); both without calling NestJS. Fewer than 30 s left (or unknown expiry) → one `POST /api/v1/auth/refresh` under the row lock; a thrown storage error → `unexpected`. The call then sends `Authorization: Bearer <accessToken>` with `cache: 'no-store'`, and `X-Client-Ip` only for rate-limited endpoints (D-01-16). Every `fetch` to NestJS passes `signal: AbortSignal.timeout(API_TIMEOUT_MS)` (5 000 ms, `lib/api/config.ts`, D-01-25); an abort is `unexpected`, never a session end. A 200 body is shape-checked against the generated type, and only the fields the UI needs are returned. A protected route handler answers a failure with `sessionFailureResponse(failure)`, which runs `endSession()` first for `session_invalid`, `session_expired` and `session_missing`.
- No `'use client'` file imports `@/features/auth`: its `index.ts` re-exports server-only modules. Client code inside the feature imports hooks and utils by direct path; shared session codes live in the directive-free `lib/utils/session-ended.ts`. (US-01-15-web)
- A NestJS `429 rate_limited` becomes BFF `429 { code: 'rate_limited' }` with `Retry-After` copied verbatim when NestJS sent one (`ApiFailure.retryAfter`).
- Form mutations: the `mutationFn` returns failures as values (`{ ok: false, … }`) and never rejects; the hook then calls `setError(field, { type: 'server', message: code })` per field error and shows an error toast for a `code` without fields.
- Error toasts (US-00-05-web, D-01-20): one `<Toaster />` (`components/ui/toaster.tsx`, `sonner`, top-center, region named `toast.region`, polite live region mounted before any toast) after the page content in `[locale]/layout.tsx`. Forms call `showErrorToast(content)` / `dismissErrorToast(id)` from `components/ui/error-toast.tsx`; no hook renders JSX. A toast stays until its Close button (`toast.dismiss` key), the next submit or its replacement. A form shows at most one error toast and makes a **new** toast per failed attempt: it dismisses the previous id at submit and again right before showing the next, so an identical repeated error is announced again. On failure the form first resets and focuses the field, then shows the toast; the toast never takes focus. The hook dismisses its toast on unmount. Field errors stay text under the field. Form hooks get this lifecycle from `useErrorToast()` (`features/auth/hooks/use-error-toast.ts`: `show(content)` dismisses the previous id first, `clear()`, dismiss on unmount) instead of their own toast-id ref. (US-01-03-web) `ErrorToastContent.tone` is `destructive`, `warning` or `info`; `info` (`border-info bg-info-soft`, `Info` icon) is for a neutral notice that is not an error. A toast shown right before `router.refresh()` or a navigation that unmounts the calling component goes through `showErrorToast` directly, not `useErrorToast`, because that hook dismisses its toast on unmount. (US-01-08-web) A message for an outcome that arrives with a redirect (e.g. `?google-error=failed`) is not a toast. It is an inline dismissible alert above the control it concerns: `<div role="alert">` wrapping `ErrorToast` with `className="w-full"`, read from the unawaited `searchParams` in a Suspense-wrapped component. Its hook removes only its own query param with `window.history.replaceState` and keeps the others, and dismissing it moves focus to the related control. (US-01-11-web)

## 8. File roles

Each file has one role. UI files render; logic, helpers and types live next to them in files
named by role. Subfolders are created only when they have a file.

```text
features/<feature>/
├── index.ts            # public API: the only import path for app/, proxy.ts and other features
├── types.ts            # the feature's types and interfaces
├── constants.ts        # the feature's constants
├── components/         # UI only (+ <Component>Props next to the component)
├── hooks/              # use-<name>.ts: client state, effects, handlers with side effects
├── utils/              # pure functions; server helpers such as resolveLocale(params)
├── requests/           # post-<name>.ts: one browser → BFF call, failures returned as values
├── actions/            # Server Functions ('use server')
└── schemas/            # Zod schemas (§4)
```

| File                      | Contains                                                                                                        | Does not contain                                    |
| ------------------------- | --------------------------------------------------------------------------------------------------------------- | --------------------------------------------------- |
| `page.tsx`, `layout.tsx`  | `await params`, one feature helper call, feature components, static markup with message texts                   | branching, data mapping, `if (…) notFound()` inline |
| component (`.tsx`)        | markup, one hook call (plus context hooks), `<Component>Props`, trivial inline handlers, `map`                  | `useState`/`useEffect`, async handlers, navigation  |
| hook (`use-*.ts`)         | state, effects, router, Server Function / query / mutation calls; returns a small typed API                     | JSX                                                 |
| util (`utils/*.ts`)       | pure functions, tested without rendering (ADR-001)                                                              | React hooks                                         |
| request (`requests/*.ts`) | one `fetch` to a same-origin BFF route, mapped to the feature's `<Name>Outcome` type; never rejects, never logs | React hooks, state, navigation                      |
| `types.ts`                | types and interfaces of the feature                                                                             | runtime code                                        |

- A hook or component file declares only its hook or component (plus `<Component>Props` and
  constants). Every other function lives in a file named by its role: a pure or browser helper in
  `utils/` (e.g. `nextMacrotask`, `bffErrorCode`, `session-channel.ts`), a BFF call in `requests/`
  (e.g. `postSignIn`), and the hook imports it. A helper for `components/ui`, `components/layout`
  or `src/hooks` lives in `src/lib/utils/` (e.g. `focusFirstControl`, `runQuietly`). Exception:
  the imperative API of a `components/ui` primitive that renders it (`showErrorToast`,
  `dismissErrorToast`) stays in its file.
- An effect that must run once after the first render uses `useMountEffect` (`src/hooks`); no
  hook disables `react-hooks/exhaustive-deps` itself.
- Shared code: a hook, type or util used by ≥2 features moves to `src/hooks/`, `src/types/` or
  `src/lib/utils/` — not before.
- `components/ui` and `components/layout` hold generic primitives and import no feature, with
  one exception: they may import `@/features/i18n` (its `index.ts` only) for UI strings
  (`useI18n`) and `LocaleToggle`, so callers never pass labels such as the loading text. A `components/ui` file may export the argument type of its render prop, and the argument and return types of its exported functions, next to it (e.g. `FieldControlProps` in `field.tsx`, `ErrorToastContent` and `ToastId` in `error-toast.tsx`). (US-00-03-web, US-00-05-web)
- `lib` never imports a feature: features depend on `lib`, never the reverse.
  `SESSION_COOKIE` lives in `lib/auth/constants.ts`. (US-00-04-web)
  - Hooks used only by `components/layout` or `components/ui` live in `src/hooks` and import no
    feature. When a layout component needs a feature's Server Function, the route passes it in
    as a prop (`onCollapsedChange={setSidebarCookie}`), so the component never imports the
    feature. (US-00-04-web)
- Naming: `type` by default, `interface` only for a contract meant to be extended; no `I`/`E`
  prefixes; props types are `<Component>Props`.
- `index.ts` exports only what other modules use; files inside the feature import each other
  directly, never through `index.ts`. No `index.ts` inside subfolders.
- Tests sit next to the file they test (`utils/locale.spec.ts`, `components/locale-toggle.spec.tsx`).

Example — `features/i18n`:

```tsx
// components/locale-toggle.tsx — UI only
export function LocaleToggle() {
  const { label, options, handleSelect } = useLocaleToggle();
  return (
    <div role="group" aria-label={label}>
      {options.map((option) => (
        <button
          key={option.locale}
          aria-pressed={option.isActive}
          onClick={() => handleSelect(option.locale)}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}

// app/[locale]/page.tsx — composition only
export default async function Home({ params }: PageProps<'/[locale]'>) {
  const locale = await resolveLocale(params); // calls notFound() for an unknown locale
  const { home } = getMessages(locale);
  return <h2>{home.workspaceSetup}</h2>;
}
```

## 9. Styles

Every reused style has exactly one home. A utility set that appears a **second** time moves to
the home below; it is never copied.

| What repeats                                   | Home                                                | Example                               |
| ---------------------------------------------- | --------------------------------------------------- | ------------------------------------- |
| A value: color, radius, font                   | `src/styles/theme.css` (token + `@theme inline`)    | `--primary`, `--radius`               |
| A small utility that combines with variants    | `src/styles/utilities.css` (`@utility`)             | `focus-ring`                          |
| A non-interactive markup pattern               | `src/styles/components.css` (`@layer components`)   | `.card`, `.page-title`, `.badge-info` |
| An interactive element, possibly with variants | `src/components/ui/<name>.tsx` (variants via `cva`) | `Button variant="ghost"`              |
| A style used in one component only             | Tailwind classes in that component's JSX            | `flex items-center gap-1`             |

- Text sizes and spacing use the Tailwind scale; no custom typography tokens.
- Two oranges (D-01-19, D-01-21, D-01-22). `--primary` / `--ring` `#c2410c` is the AA-safe orange for button fills, links in every state, the required asterisk, the active nav item on `--primary-soft`, accents on the canvas and sidebar, and the one 2px focus ring of buttons and links on every surface. `--accent-bright` `#ff5a00` (3.13:1 on white, non-text only) is used only on white surfaces: the input focus border and the logo mark; it is never text. The resting input border `--input` `#868e96` reaches 3:1 on white (WCAG 1.4.11). `src/styles/theme.spec.ts` asserts the values and every used pair (4.5:1 text, 3:1 non-text). Orange is never an error color: errors use `destructive` plus text (NFR-007). (US-00-05-web)
- Conditional classes: `cn()` from `src/lib/utils/cn.ts` (`clsx` + `tailwind-merge`). It and
  `class-variance-authority` are added by the first story that creates a `components/ui`
  component; until then a template string is allowed.
- Not used: `style={{}}`, CSS Modules, `!important`, raw hex values, `@apply` inside component
  files.
- `globals.css` only imports `tailwindcss`, `theme.css`, `utilities.css`, `components.css` and
  holds `@layer base`.

```css
/* styles/utilities.css */
@utility focus-ring {
  @apply focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2;
}
```

```tsx
<button className={cn('focus-ring rounded-sm px-2 py-1', isActive && 'font-semibold underline')} />
```

- Inputs use `field-focus` (a 2px `accent-bright` border on `:focus-visible`, `destructive` when `aria-invalid`, left padding −1px so text does not move, no ring or shadow); a control inside a field (the Show/Hide button) is a plain `<button>` with no ring, and its wrapper is a `group` so the field shows the border. Buttons and links keep `focus-ring`. Text links use the `link` utility (`text-primary`, underline on hover only, `focus-ring`). Form buttons (`default`, `outline`) carry `shadow-sm`; `ghost` and icon buttons do not. (US-00-05-web)
- Navigation that looks like a button is a link, not a `<button>`: use `ButtonLink`
  (`src/components/ui/button-link.tsx`, `next/link` + `buttonVariants`, same `variant`/`size`).
  `buttonVariants` lives in the directive-free `src/components/ui/button-variants.ts`, so both
  `Button` (`'use client'`) and Server Components use it; never copy its classes onto a `Link`. Exception: a control that starts a GET with side effects (the Google start route writes a row and sets a cookie) is a `<button type="button">` that calls `window.location.assign(...)`, never a `Link` or `ButtonLink`, so it is never prefetched or navigated client-side. (US-01-11-web)
  (US-01-02-web)
- A round state icon above a page heading uses `.status-icon` (`components.css`: size, centring, `rounded-full`, no color); the caller adds the token pair with `cn()`, e.g. `cn('status-icon', 'bg-success-soft text-success')`. A decorative state icon is `aria-hidden` and the heading text names the state, so its pair is not asserted in `theme.spec.ts` (WCAG 1.4.11). (US-01-06-web)

## 9a. Interactive elements

Every interactive element follows the shared design system and reaches WCAG 2.2 AA. Its states
come from one place; a component never invents its own.

| Element                        | Home of its states                                                                                                                                                                                                                          |
| ------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Button, icon button, toggle    | `buttonVariants` (`components/ui/button-variants.ts`): `Button`, `ButtonLink`, or `cn(buttonVariants({ … }), …)` on a raw `<button>` that cannot be `Button`                                                                                |
| Text link, link-styled button  | the `link` utility                                                                                                                                                                                                                          |
| Text field                     | `Input` / `PasswordInput` (`field-focus`)                                                                                                                                                                                                   |
| Navigation item                | `components/layout/sidebar-nav.tsx`                                                                                                                                                                                                         |
| Header brand (logo + app name) | `BrandLink` (`components/layout/brand-link.tsx`): one `Link` to `/<locale>/dashboard` with the `ghost` variant; its name starts with the visible app name (WCAG 2.5.3). Only the signed-in shell uses it; auth pages show the plain `Logo`. |

`buttonVariants`: `variant` is `default` (primary fill), `outline`, `ghost` or `danger`
(destructive text action); `size` is `default` (40px), `sm` (32px), `icon` (36px) or `iconSm`
(24px, only inside a compact surface such as a toast). A new look is a new variant there, never
classes on one button.

States, the same for every element of a kind:

| State    | Rule                                                                                                                                                                                                            |
| -------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Hover    | Color only. Fill: `--primary-hover`. Neutral surface: `--muted`. Text link and `danger`: underline.                                                                                                             |
| Pressed  | Color only. Fill: `--primary-active`. Neutral surface: `--pressed`. Link: `--primary-active`; `danger`: `--destructive-active`.                                                                                 |
| Focus    | `focus-ring` on `:focus-visible` (2px `--ring`, 2px offset); fields use `field-focus`. Never `outline-none` without a replacement; `focus-ring` uses `outline-hidden`, so forced-colors mode still shows focus. |
| Disabled | `disabled` and `aria-disabled="true"` look the same: 60% opacity, no pointer events. `aria-disabled` (`Button keepFocus`) is used when the control must keep focus; its handler ignores the click.              |
| Loading  | `Button isLoading`: spinner, `aria-busy`, the visually hidden `common.loading`, disabled; the label stays, so the width does not change.                                                                        |

- No layout shift: hover, pressed and focus never change size, border width, font weight, padding
  or position. Only color, background, underline, ring and shadow may change. (`field-focus`
  thickens the border and gives the pixel back in padding, so text does not move.)
- Colors are semantic tokens (`theme.css`) through Tailwind utilities: no hex, `rgb()`, arbitrary
  color values (`bg-[#…]`) or opacity tricks (`hover:opacity-80`) for states. A new state color is
  a new token with its contrast pair in `src/styles/theme.spec.ts`.
- Contrast (WCAG 1.4.3, 1.4.11): text 4.5:1 and control borders, icons and focus rings 3:1, in
  every state. `muted-foreground` and `destructive` text do not reach 4.5:1 on `--muted` or
  `--pressed`; that is why `ghost` switches its text to `foreground` on hover and `danger` has no
  hover surface. Disabled controls are exempt.
- Target size (WCAG 2.5.8): at least 24×24 CSS px; standard controls are 32–40px. A checkbox or
  radio is always paired with a `<label htmlFor>`.
- Semantics: an action is a `<button type="button">`, navigation is a link (`Link`,
  `ButtonLink`); never a clickable `div` or `span`. An icon-only control has an accessible name
  (`aria-label` or `sr-only` text) and its icon is `aria-hidden`. State is exposed with
  `aria-pressed`, `aria-expanded`, `aria-current`, `aria-busy`, `aria-invalid`, never by color
  alone (WCAG 1.4.1).
- Keyboard (WCAG 2.1.1, 2.4.3, 2.4.11): everything works with Tab, Enter and Space, in visual
  order; a menu, dialog or tooltip closes on Escape and returns focus to its trigger; focus is
  never hidden behind a sticky header or panel.
- Motion: state changes use `transition-colors` only; nothing animates size or position.
- Exception: the Show/Hide control inside `PasswordInput` has no hover or ring of its own; the
  field border shows its focus (US-00-05-web AC-2).

## 10. Localization

Settled in EPIC-01 (D-01-10, US-00-01-web). Code: `src/features/i18n`, imported through its
`index.ts`.

**Locale in the URL.** Every UI route lives under `app/[locale]/` (`/en/...`, `/uk/...`). Links,
redirects and `returnTo` keep the current prefix. BFF route handlers under `app/api` are not
localized.

| Situation                   | Behavior                                                                                                                                                                                         |
| --------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| URL without a locale prefix | `proxy.ts` redirects (307) to the same path under the `locale` cookie's locale, else `/en`; this runs before any session redirect (§2)                                                           |
| First visit                 | `en`; no browser-language detection (a per-account preference is EPIC-09)                                                                                                                        |
| Unknown `[locale]` segment  | `resolveLocale(params)` calls `notFound()`; the 404 is `app/global-not-found.tsx` (`experimental.globalNotFound`: `dynamicParams` is not available with `cacheComponents`), rendered in `en`     |
| EN / УКР toggle             | `LocaleToggle` → `useLocaleToggle`: the Server Function `setLocaleCookie` writes the cookie (1 year, `sameSite: lax`), then a client navigation swaps the prefix; typed form values are not kept |
| `<html lang>` and metadata  | From the route locale: `[locale]/layout.tsx` and `getLocaleMetadata`                                                                                                                             |

**Messages.** No i18n library: hand-written JSON dictionaries `messages/en.json` and
`messages/uk.json`, nested by namespace (`common`, `home`, `localeToggle`, `notFound`, …).

- `en` is the source of the type: `Messages = typeof en`; `uk` is `DeepPartial<Messages>` and
  falls back to `en` per key at runtime (`getMessages(locale)`).
- A strict parity test fails when a key exists in one file only, so the fallback never ships.
- A new UI string adds the key to **both** files in the same change, with real `uk` text.
- Server Components call `getMessages(locale)`; Client Components read `useI18n()` from the one
  i18n Provider in `[locale]/layout.tsx` (§5).
- API error codes map to `errors.<code>` keys (§7).
- Placeholders `{name}` are filled with `formatMessage(template, values)` from `@/features/i18n` (`String(value)`, no `Intl`, no plurals); `uk` texts avoid plural forms (e.g. "{seconds} с"). (US-01-01-web)
- Not decided yet (AGENTS.md §5): locale-aware date, number and plural formatting. A story that
  needs it proposes an ADR (e.g. `Intl` vs `next-intl`) and keeps the key structure.

**Proxy matcher.** `['/((?!api|_next|.*\\..*).*)']`: page routes only, no BFF, Next internals or
files with an extension.

## 10a. Form primitives

Settled in US-00-03-web. Form fields compose `Field` with `Input` or `PasswordInput` from
`components/ui`: `<Field label={…} error={errors.email?.message}>{(c) => <Input {...c}
{...register('email')} />}</Field>`; the render prop carries `id`, `required`, `aria-invalid`
and `aria-describedby`, so a field never sets them itself. `Field` is a Client Component taking
a function child, so it is rendered from Client Components (the form) only. Every `<form>` sets
`noValidate` (`Field required` sets the native attribute), the submit `Button` gets
`isLoading={formState.isSubmitting}`, and the submit handler also guards against a double
submit; a disabled button alone is not the whole rule. Errors render as text under the field,
with no per-field `role="alert"`.

The submit guard is a `useRef` flag set synchronously in the handler (plus "waiting" and "succeeded" states); the button stays `isLoading` from submit until the route changes after success (`formState.isSubmitting || mutation.data?.ok === true`). A retry countdown is visible text on the disabled submit button ("Sign In (3s)") whose `aria-label` keeps the constant name while waiting, so it is not re-announced each second; the rate-limit toast carries no number. A submit blocked by the countdown sends nothing and leaves the toast. (US-01-01-web F3, US-00-05-web) A non-form action button that must keep focus while pending (Log out) uses `aria-disabled="true"` + `aria-busy="true"` with the synchronous `useRef` lock instead of the native `disabled` attribute, styled with `aria-disabled:opacity-50`; its label does not change. The action still runs through `useMutation` (§6); tests await the pending attributes, since TanStack renders them one macrotask after the click. (US-01-05-web D3, D8) The Account resend button (US-01-08-web) is the second such button. It adds a `LoaderCircle` spinner and `sr-only` `common.loading` while pending, so the accessible name reads 'label Loading…' (no `aria-label` while pending), sets a constant `aria-label` only while a countdown runs, and adds `aria-disabled:pointer-events-none`. From the third use on (Check Your Inbox Resend, US-01-09-web), the pattern is `Button keepFocus`: with `disabled` or `isLoading`, it sets `aria-disabled="true"` instead of the native `disabled`, adds `aria-disabled:pointer-events-none aria-disabled:opacity-50`, and keeps `aria-busy`, the spinner and the `sr-only` `common.loading` text. The caller still guards the click with its synchronous `useRef` lock and sets a constant `aria-label` only while a countdown runs. New non-form action buttons that must keep focus use `keepFocus` instead of hand-rolling the attributes.

Zod messages are the api's field error codes (`is_string`, `is_not_empty`, `max_length`), never Zod's English text, so `errors.<code>` is the one lookup for client and api errors; an unknown code shows `errors.unexpected`. A length bound mirrored from `@MaxUtf16Length` uses `.refine((v) => v.length <= N, 'max_length')`, because Zod 4's `.max` counts code points, not UTF-16 units. (US-01-01-web) Minimum lengths in UTF-16 units use `.refine((v) => v.length >= N, 'min_length')` for the same reason, after `.trim()` when the api trims. A cross-field rule (e.g. `matches_password`) is an object `.refine` with `path` and Zod 4's `when` (run only when both raw values are strings), so it is reported together with the other fields' errors; `.extend` comes before any object refinement. (US-01-03-web)

The D-01-11 email rule has one home: `emailField` in `features/auth/schemas/email-field.ts` (`trim`, `EMAIL_PATTERN` → `is_email`, ≤ 254 UTF-16 units → `max_length`, non-string → `is_string`). Every schema with an email field imports it, and its specs iterate `emailVectors` (ADR-004). (US-01-09-web)

A field error clears with its `aria-invalid` as soon as the field is edited (the hook wraps `register` so `onChange` calls `clearErrors(name)`), and `useForm({ reValidateMode: 'onSubmit' })` validates again only on the next submit. (D-01-20, US-00-05-web)

## 11. BFF session and state-changing route handlers

Settled in US-00-02-web (clarification C6, C7).

- The session store is `src/lib/auth/session.ts` (server-only): `createSession`, `getSession`,
  `getSessionCredentials` (returns `SessionLookup`: `absent` / `ended` / `active`), `getSessionState()` (the same state only, no row or credential, for routes that need no NestJS call; US-01-07-web), `renewSessionCredentials`, `endSession`, `requireSession(locale)`. The cookie's `Max-Age` is the row's 30-day cap plus `COOKIE_GRACE_SECONDS` (7 days), so a lapsed row is seen as `ended`, not `absent`; a refresh never changes either value. Renewal runs in `withLockedSession` (`lib/db/session-repository.ts`): one transaction (`maxWait` 5 s, `timeout` 15 s), `SELECT … FOR UPDATE` on the schema-qualified `"bff"."session"` via `lockSessionRow`, re-read, at most one NestJS refresh, then save of the credentials and `access_token_expires_at` only. (US-01-15-web)
  UI code sees only `SessionView` (no credential field); credentials are read only through
  `getSessionCredentials` by `lib/api`.
- Session or account state changes only in `app/api` route handlers, never in a Server Action. Exception: credential renewal (a `bff.session` row update only, no cookie, no delete) may run during a Server Component render (US-01-15-web).
  Server Actions are for harmless UI preferences only (e.g. `setLocaleCookie`). `setSidebarCookie` is the second such action. It writes the `sidebar_collapsed` cookie
  (`1`/`0`, `path=/`, `sameSite: 'lax'`, `secure` in production, 1 year, not HttpOnly) and
  ignores any value that is not a boolean. It lives in `features/app-shell`, the feature that
  owns the remembered sidebar state, which also exports `readSidebarCollapsed()` for the
  `(protected)` layout. (US-00-04-web)
- Every POST, PUT, PATCH and DELETE `app/api` route handler is wrapped with `withSameOrigin`
  (`lib/auth/same-origin.ts`): a missing, `null` or foreign `Origin` gets
  `403 { code: 'origin_not_allowed' }` and the handler does not run.
- Logout is `POST /api/auth/sign-out` (`withSameOrigin`): `signOutSession()` locks the `bff.session` row (`deleteLockedSession`, the same lock as `withLockedSession`, no expiry filter), reads its refresh token and deletes it in one transaction; the cookie is cleared in a `finally` on every path; only after the commit does `lib/api/sign-out.ts` revoke the token at NestJS. A storage error answers `500 { code: 'unexpected' }` without calling NestJS; every NestJS outcome answers `204`. The client treats `204` and any `5xx` as signed out, and any other status or a network error as a failure (toast, retry allowed). (US-01-05-web, C1, C4, C7)
- Password reset confirm is `POST /api/auth/password-reset/confirm` (`withSameOrigin`): a missing or malformed token answers `422 password_reset_link_invalid` without a NestJS call, and a NestJS `400` with a `token` field error maps to the same code. On NestJS `204` it ends the local session the Logout way (`signOutSession()` deletes the row and clears the cookies, then `lib/api/sign-out.ts` revokes the refresh token best-effort) and answers `204` whatever the revoke or a storage error does, because the password is already reset. A failed confirm never touches the session. The client then opens `/<locale>/login?password-updated=1` (`passwordUpdatedPath`). (US-01-10-web, AC-2, AC-7)
- Cross-tab messages go through `features/auth/utils/session-channel.ts` (`broadcastSignedOut`, `broadcastEmailVerified`, `onSessionMessage`) on `BroadcastChannel(SESSION_CHANNEL)`; no hook opens the channel itself. Email verified: the verifying tab posts `EMAIL_VERIFIED_MESSAGE`, the Unverified banner listens (`useEmailVerifiedRefresh`) and calls `router.refresh()`, and the BFF route calls `revalidatePath('/[locale]/(protected)/dashboard', 'page')`, which alone only affects the next visit.
- Cross-tab sign-out: the tab that signs out posts `SIGNED_OUT_MESSAGE` (`features/auth/constants.ts`) and replaces itself with `/<locale>/login?signed-out=1` (`signedOutPath`). `(protected)` and `(onboarding)` layouts render `<SignedOutListener />`; auth pages do not listen. A tab that misses the message is refused on its next protected request (`session_missing`). (US-01-05-web, C3)
- GET route handlers change no session or account state, with two exceptions:
  `GET /api/session/clear` makes one `getAccount()` probe: `session_missing` (no cookie) → `endSession()` → `/<locale>/login`; `session_invalid` / `session_expired` (NestJS, or a cookie without a valid row) → `endSession()` → `/<locale>/session-expired?reason=replaced|expired` plus `returnTo` when `internalReturnPath` accepts it; anything else (ok, 5xx, network, timeout) → `/<locale>/dashboard` with nothing deleted, so an outage cannot loop. It never ends a session NestJS accepts. No query flag ends a session. (US-00-04-web, US-01-15-web) `GET /api/auth/google/callback` is the second exception: Google returns with a top-level cross-site GET (ADR-002 §2), so `withSameOrigin` cannot apply. It is defended by a constant-time `state` check against a single-use `bff.google_auth_flow` row, which `takeGoogleFlow` deletes and reads in one `DELETE … RETURNING`, behind the `__Host-google-flow` cookie (`HttpOnly`, `Secure`, `SameSite=Lax`, `Path=/`, `Max-Age` 600, cleared on every callback path). `GET /api/auth/google/start` writes only that row and its cookie, purges expired rows first, and changes no session or account state. Every callback response is a `302` with `Cache-Control: no-store` and `Referrer-Policy: no-referrer`, and the handler logs nothing. (US-01-11-web)
- A protected page's Server Component first awaits `requireAccount(locale)` from
  `@/features/auth`. It returns `Account` (`{ fullName, email, emailVerified }`, `lib/api/get-account.ts`) on success (US-01-07-web, US-01-08-web), and `null` for any other failure, in which case the page still renders and the profile button is neutral. On `session_invalid`, `session_expired` or `session_missing` it redirects to `/api/session/clear?locale=<locale>&returnTo=<x-return-to>` (`returnTo` omitted without the header, `headers()` read only on that branch), because Server Components cannot delete cookies. The
  NestJS read is wrapped in React `cache` (once per request render, never `use cache`), and the
  redirect stays outside `cache`. Pages no longer call `requireSession`. (US-00-04-web)
- A per-browser-session UI dismissal (the Dashboard Unverified banner) is an `HttpOnly`, `SameSite=Lax`, `Path=/` cookie with no `Max-Age` (`Secure` in production), owned by one server-only file in `lib/auth` (`unverified-banner-cookie.ts`: `setBannerDismissed`, `clearBannerDismissed`, `isBannerDismissed`). It is set only by a `withSameOrigin` POST route that first checks `getSessionState()` (`lib/auth/session.ts`: returns `'absent' | 'ended' | 'active'` only, never a row or credential; for routes that need no NestJS call) and answers `absent` / `ended` through `sessionFailureResponse(sessionMissingFailure | sessionExpiredFailure)`. It is cleared, only when the request carries it, by `createSession`, `endSession` and `signOutSession`, so it never outlives the BFF session. The page reads it with `cookies()` in a Server Component gate; the client component hides itself optimistically and restores on failure. Nothing is stored in `bff.session`. (US-01-07-web, D-01-31)
- A BFF call to NestJS sends `X-Client-Ip` built from the rightmost `X-Forwarded-For` entry (`clientIpFrom` in `lib/api/client-ip.ts`), omitted when absent; a browser-sent `X-Client-Ip` is never forwarded, and the outgoing body is rebuilt from schema-parsed fields, never the raw body. (US-01-01-web, D-01-16)
- A post-sign-in return target is honoured only on Session Expired: `<SignInForm recovery={{ returnTo }} />` navigates to `recoveryDestination(returnTo, locale)` (internal path under a locale, no `\`, not an auth page, no nested `returnTo`; locale replaced by the current one; else Dashboard). Login renders `<SignInForm />`, never reads `returnTo`, and always opens Dashboard; it reads only the `signed-out` and `password-updated` flags (`loginQuerySchema`, each `z.literal('1')` with `.catch`) through a Suspense-wrapped `LoginNotice` that unwraps the unawaited `searchParams` (§6) and shows at most one notice, `password-updated` first (US-01-10-web). (US-01-05-web, C2) (US-01-04-web, LOGIN-02, D-01-26)
- A public page that adapts to the visitor but must never redirect (Verify Email) reads the viewer with a server-only helper that calls `getAccount()` and maps every failure to signed out (`readVerifyViewer`: no `requireAccount`, no `redirect`, no `endSession`, no `headers()`, never throws). It runs in a Suspense-wrapped async Server Component and passes only display booleans to the client. (US-01-06-web, C8)

- `internalReturnPath` is the one place that validates a `returnTo`: it refuses any value with a `\` (browsers read it as `/`), so callers add no check of their own.
- A redirect that carries one-time flow values (the Google start redirect with `state` and `nonce`, the callback) is sent with `Cache-Control: no-store` and `Referrer-Policy: no-referrer`.

## 12. Tests

- Time: a function that reads the current time takes `now: Date = new Date()` as its last
  parameter, and tests pass a fixed instant (the web counterpart of the api `Clock` port, ADR-006). Exception under Cache Components: a server function that also reads request data
  (`cookies()`, the database) takes `now?: Date` and reads `now ?? new Date()` only after those
  reads. A clock read before any request-time access fails prerendering (`lib/auth/session.ts`,
  US-00-04-web).
- `server-only`: both Vitest configs alias `server-only` to `src/test/server-only.ts` (the package
  throws outside the `react-server` condition); `src/lib/auth/server-only.spec.ts` checks that
  every `lib/auth`, `lib/db` and `lib/api` file starts with `import 'server-only';`.
- `next/headers` and `next/navigation` are mocked with `vi.mock` (cookie jar:
  `src/test/fake-cookies.ts`); no ports or DI for them.
- Integration tests (`*.int-spec.ts`) run with `pnpm --filter @archipelago/web test:int` against
  `archipelago_bff_test`, which Vitest global setup creates and migrates as `bff_user` from
  `apps/web/.env` `DATABASE_URL`; they need `pnpm db:up`.
- `sonner` keeps toasts in a module-level store: a spec that shows a toast dismisses all in `afterEach` (`act(() => { toast.dismiss(); })`) and waits with `waitFor`/`findBy`, because dismissal runs in an animation frame. A spec that switches back from fake timers first advances them (`act(() => vi.advanceTimersByTimeAsync(50))`), otherwise jsdom's animation-frame loop stops and later dismissals never reach the DOM. (US-00-05-web)
