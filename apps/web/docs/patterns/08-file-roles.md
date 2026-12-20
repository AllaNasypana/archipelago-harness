# 8. File roles

Each file has one role. UI files render; logic, helpers and types live next to them in files
named by role. Subfolders are created only when they have a file.

```text
features/<feature>/
├── index.ts            # public API for app/ pages, layouts and components
├── server.ts           # server-safe public API (no components/, hooks/, 'use client'): the import path for proxy.ts, app/api route handlers and files reached from a server.ts
├── client.ts           # client-safe public API for another feature's 'use client' files (only when index.ts also exports server gates)
├── types.ts            # the feature's types and interfaces
├── constants.ts        # the feature's constants
├── components/         # UI only (+ <Component>Props next to the component)
├── hooks/              # use-<name>.ts: client state, effects, handlers with side effects
├── utils/              # pure functions; server helpers such as resolveLocale(params)
├── requests/           # post-<name>.ts: one browser → BFF call, failures returned as values
├── actions/            # Server Functions ('use server')
└── schemas/            # Zod schemas (§4)
```

| File                      | Contains                                                                                                                          | Does not contain                                    |
| ------------------------- | --------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------- |
| `page.tsx`, `layout.tsx`  | `await params` (not under a dynamic segment: §6), one feature helper call, feature components, static markup with message texts   | branching, data mapping, `if (…) notFound()` inline |
| component (`.tsx`)        | markup, one hook call (plus context hooks), `<Component>Props`, trivial inline handlers, `map`                                    | `useState`/`useEffect`, async handlers, navigation  |
| hook (`use-*.ts`)         | state, effects, router, Server Function / query / mutation calls, derived values beyond one expression; returns a small typed API | JSX                                                 |
| util (`utils/*.ts`)       | pure functions, tested without rendering (ADR-001)                                                                                | React hooks                                         |
| request (`requests/*.ts`) | one `fetch` to a same-origin BFF route, mapped to the feature's `<Name>Outcome` type; never rejects, never logs                   | React hooks, state, navigation                      |
| `types.ts`                | types and interfaces of the feature                                                                                               | runtime code                                        |

- A hook or component file declares only its hook or component (plus `<Component>Props` and
  constants). Every other function lives in a file named by its role: a pure or browser helper in
  `utils/` (e.g. `nextMacrotask`, `bffErrorCode`, `session-channel.ts`), a BFF call in `requests/`
  (e.g. `postSignIn`), and the hook imports it. A helper of `src/hooks`, or one shared by several
  components of `components/ui`, `components/layout` or `src/providers`, lives in
  `src/lib/utils/` (e.g. `focusFirstControl`, shared by `confirm-dialog` and `sheet`). A helper
  used by a single such component lives in its folder (e.g. `runQuietly` in `app-shell/`).
  The `YYYY-MM-DD` shape check is `isDateShape` (`lib/utils/is-date-shape.ts`); a real-day check
  is `isCalendarDate`. (US-04-22-web) Exception: the imperative API of a `components/ui`
  primitive that renders it (`showErrorToast`, `dismissErrorToast`) stays in its file, together
  with the private component it renders (`TimedErrorToast`), which would otherwise import it
  back. (US-00-12-web)
- An effect that must run once after the first render uses `useMountEffect` (`src/hooks`); no
  hook disables `react-hooks/exhaustive-deps` itself.
- Shared code: a hook, type or util used by ≥2 features moves to `src/hooks/`, `src/types/` or
  `src/lib/utils/` — not before.
- `components/ui` and `components/layout` hold generic primitives and import no feature, with
  one exception: they may import `@/features/i18n` (its `index.ts` only) for UI strings
  (`useI18n`), `LocaleToggle` and `LocaleMenu`, so callers never pass labels such as the loading text. A `components/ui` file may export the argument type of its render prop, and the argument and return types of its exported functions, next to it (e.g. `FieldControlProps` in `field/`, `ErrorToastContent` and `ToastId` in `error-toast/`). (US-00-03-web, US-00-05-web, US-00-13-web)
- `lib` never imports a feature: features depend on `lib`, never the reverse.
  `SESSION_COOKIE` lives in `lib/auth/constants.ts`. (US-00-04-web)
  `src/hooks` may import `@/features/i18n` (its `index.ts` only), as `components/ui` does. A `lib/utils` helper that needs a feature check takes it as a parameter (`internalReturnPath(value, isLocale)`). A form that another page reuses renders no surface (`.card`); the page that places it owns the surface. (US-02-01-web)
  A create or edit page form arms the leave guard with `useUnsavedChangesGuard(hasChanges, onDiscard)` (`src/hooks`), where `hasChanges` compares the raw values with the opening ones. Its own exits (Cancel, the redirect after a save or a refusal) await `leave()` before navigating. An edit form answering `409 stale_write` awaits `dropSentinel()` before the re-read, and arms again if the re-read brings no new version. A form, on a page or in a dialog, whose re-read is `router.refresh()` keeps the sentinel instead and calls `remarkSentinel()` when the re-read ends, because the refresh strips the marker from the history entry. (US-05-03-web, US-06-08-web) Exits owned elsewhere consult `useLeaveGuard()`: links use `GuardedLink`, actions wrap their body in `request(...)`, and the application's own full-document exits call `disarm()` first. (US-02-07-web, US-02-08-web)
  - Hooks shared by several components of `components/ui`, `components/layout` or
    `src/providers` live in `src/hooks` and import no feature; a hook of one component lives in
    its folder. When a layout component needs a feature's Server Function, the route passes it in
    as a prop (`onCollapsedChange={setSidebarCookie}`), so the component never imports the
    feature. (US-00-04-web) Likewise a page section owned by a feature that already imports the
    receiving one is passed in by the `app/` page as a `ReactNode` slot prop
    (`<GoalDetailsGate contributions={<GoalContributions params={params} />} />`); the receiving
    feature renders it in place and never imports that feature. (US-04-11-web, D-04-29)
- `index.ts` exports only what other modules use; files inside the feature import each other
  directly, never through `index.ts`. No `index.ts` inside subfolders, except a component folder (below).
- Every component of `components/ui`, `components/layout`, `src/providers` and
  `features/<feature>/components` has its own kebab-case folder named after it: the component in
  `index.tsx`, its spec in `index.spec.tsx`, and beside them, under their own names, the parts,
  hooks and helpers only it uses, with their tests. (US-00-27-web, US-04-22-web, US-00-32-web;
  D-04-35, D-04-37…40)
  - `index.tsx` is the component, not a public API; callers import `@/components/ui/<name>`.
  - Only `toast-pause-context.ts` stays flat in `components/ui`; a shared class string goes to
    `src/styles/<name>.ts` (next to the CSS), a shared helper to `src/lib/utils/`; in
    `src/providers` the contexts stay flat (`form-dialog-context.ts`, `leave-guard-context.ts`).
    `component-folders.spec.ts` asserts the flat-file list of `components/ui`. (US-00-33-web,
    D-04-46)
  - A component whose importers are all in one component folder sits flat in it, also a part of
    a part (no nested folders); a component imported from two folders gets its own folder;
    `src/test/` harnesses do not count.
  - A feature's single-owner hooks and utils stay in its `hooks/` / `utils/`.
  - `src/components/component-folders.spec.ts` fails on a flat `.tsx`; a later area adds its
    `src/`-relative root to `GUARDED_ROOTS`.
- A feature used by `proxy.ts` or `app/api` route handlers adds `server.ts`, re-exporting only server or pure code; `proxy.ts`, route handlers and any file reached from a `server.ts` import a feature through its `server.ts`; pages and components keep `index.ts`. `src/features/server-entries.spec.ts` fails if a `server.ts` reaches client code. Not marked `server-only` (pure code also bundled for the client). (US-00-06-web)
- A feature whose `index.ts` also exports server-only components (gates) and whose client component another feature's `'use client'` file needs adds `client.ts`, re-exporting only client-safe components, never a gate; that client file imports the feature through `client.ts`, never `index.ts`. `next build` proves it reaches no `server-only` code. (US-06-13-web)
- Tests sit next to the file they test (`utils/locale.spec.ts`, `components/locale-toggle/index.spec.tsx`).

Example — `features/i18n`:

```tsx
// components/locale-toggle/index.tsx — UI only
export function LocaleToggle() {
  const { label, options, handleSelect } = useLocaleToggle('toggle');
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
