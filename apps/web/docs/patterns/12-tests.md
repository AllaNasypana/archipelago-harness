# 12. Tests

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
  An int spec never reaches NestJS: it stubs `fetch` (`vi.fn<typeof fetch>()`,
  `vi.stubGlobal('fetch', …)` in `beforeEach`, `vi.unstubAllGlobals()` in `afterEach`) and seeds
  its session with `createSession`. Proof against a real NestJS belongs to the api e2e tests.
  `API_BASE_URL=http://localhost:3999 pnpm --filter @archipelago/web test:int` must pass.
  Example: `app/api/auth/sign-out/route.int-spec.ts`. (US-00-17-web)
- Browser checks (ADR-021): `apps/web/e2e/*.browser-spec.ts`, run by `pnpm --filter @archipelago/web test:browser` in Chromium, Firefox and WebKit against the started `pnpm db:up` + `pnpm dev` (`APP_ORIGIN`); local only, not in CI or Vitest. A check that needs a user calls `signUp(page)` (`e2e/sign-up.ts`): a fresh user per test through the register page; never `storageState`, a seed or a table write; trace, video and screenshots stay off. Data a check needs is made through same-origin BFF calls from the signed-in page (`page.evaluate(fetch)`: cookie and `Origin` sent by the browser), each status checked, names unique per run; example `e2e/archived-contribution.ts`. Offline: `context.setOffline`, plus the trigger the manual pass raises (a window `focus`). (US-00-37-web) Locate by role and accessible name from the `en`/`uk` message files, never copied text. Example: `no-horizontal-scroll.browser-spec.ts` (NFR-006 at 320 px). (US-00-38-ops)
  - Browser checks need the Mac's display on: with it off, WebKit gets no pointer events, and `signUp`
    fails at the checkbox with `pointer check: not received`. On macOS run them as
    `caffeinate -d -u pnpm --filter @archipelago/web test:browser`, with the screen unlocked and the
    lid open. (US-00-40-web)
  - Past weeks: `moveBackWeeks(email, weeks)` (`e2e/past-weeks.ts`) with the email `signUp` returns,
    called while no signed-in page is open (`page.goto('about:blank')` first). It runs the api's local
    `test-account:move-back`, the one approved departure from "never a seed or a table write"
    (D-08-04). Data is made through the application first, then moved. (US-08-01-web)
- `sonner` keeps toasts in a module-level store: a spec that shows a toast dismisses all in `afterEach` (`act(() => { toast.dismiss(); })`) and waits with `waitFor`/`findBy`, because dismissal runs in an animation frame. A spec that switches back from fake timers first advances them (`act(() => vi.advanceTimersByTimeAsync(50))`), otherwise jsdom's animation-frame loop stops and later dismissals never reach the DOM. (US-00-05-web) A spec that waits for a toast to expire renders the real `<Toaster />` and uses `vi.useFakeTimers({ shouldAdvanceTime: true })`, advancing past 10 s and then 300 ms before `waitFor` its removal; a spec that crosses 10 s asserts its toast before then. (US-00-12-web)
- A spec of an open `DropdownMenu` (modal: `body` has `pointer-events: none`) clicks outside with `userEvent.setup({ pointerEventsCheck: 0 })`. It asserts the focus after a close with `waitFor`, because `onCloseAutoFocus` runs in a `setTimeout(0)`. Radix menus need no jsdom stub beyond `ResizeObserver`. (US-00-13-web)
- A `Select` spec uses `userEvent.setup({ pointerEventsCheck: 0 })`. Radix hides the rest of the page while the list is open, so the spec queries the trigger with `hidden: true`. Inside a `<form>`, option queries are scoped to the listbox, because Radix also renders native options. With more than 8 options the spec renders inside an `I18nProvider`. The jsdom stubs live in `src/test/setup.ts`. (US-03-18-web)
- An offline hook test uses `src/test/offline.ts` and `QUERY_DEFAULTS`. (US-00-36-web)
- A spec of a new or changed dialog asserts: the initial focus; Tab and Shift+Tab wrap; content
  outside is inside an `[aria-hidden="true"]` ancestor while the dialog content is not; `.focus()`
  on an outside control (wrapped in `act`) is pulled back inside (`waitFor`); on close the focus
  returns to the trigger, or to the page title when the trigger is gone. Render one focusable
  control outside the dialog for the last checks. Examples: `project-state-actions.spec.tsx`,
  `unsaved-changes-dialog.spec.tsx`. Existing dialog specs are not back-filled. (US-00-15-web)
- Keyboard rules: a jsdom spec proves the logic (key handling, focus moves, the focus trap); a
  browser check (ADR-021) proves where the focus is after each step, in Chromium, Firefox and
  WebKit. The keyboard pass (`docs/runbooks/keyboard-verification.md`) proves what still needs a
  person: the visible ring, browser Back and real Safari, once per epic.
