# Web patterns — `apps/web`

How recurring problems are solved in `apps/web`. This file is the **index**: one row per topic,
the rule in one line, and when a story needs the whole topic. The rules themselves are in
[`patterns/`](patterns/). Read together with [`AGENTS.md`](../AGENTS.md); root
[`AGENTS.md`](../../../AGENTS.md) wins on conflict. Next.js API details:
`apps/web/node_modules/next/dist/docs/01-app/`.

`CONTEXT` lists, in the story's `context.md`, the topics the story needs; every later stage reads
those in full. Section numbers (§8, §9a) are stable: code comments, ADRs and reviews cite them.

| §   | Topic                                                                   | In one line                                                                                                                                                                            | Read it when the story…                                                |
| --- | ----------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------- |
| 1   | [React Compiler](patterns/01-react-compiler.md)                         | The compiler memoizes: no `useMemo` / `useCallback` / `React.memo` for performance; follow the Rules of React                                                                          | adds a component or a hook with derived state                          |
| 2   | [`proxy.ts`](patterns/02-proxy.md)                                      | Locale and optimistic session redirects live in `src/proxy.ts`; it is never the authorization                                                                                          | adds a route, a redirect or a public path                              |
| 3   | [Dialogs with their own URL](patterns/03-url-dialogs.md)                | A linkable dialog is an intercepting + parallel route; a confirmation stays local state                                                                                                | opens a dialog                                                         |
| 4   | [Filters and list state](patterns/04-url-filters.md)                    | Filters, sorting and selected week live in URL search params, parsed by a Zod schema; a pagination cursor is query state; a server-read list filters with `Link`s                      | shows a list with filters, sorting, a period or pages                  |
| 5   | [Context and Providers](patterns/05-context.md)                         | `use(Context)`; Providers only for cross-cutting client state, never server data                                                                                                       | adds or reads a Provider                                               |
| 6   | [Suspense and transitions](patterns/06-suspense.md)                     | A static frame at once, every read in a gate inside `<Suspense>`; no `loading.tsx` under `(protected)` / `(onboarding)`; filter changes are transitions or `Link`s                     | loads data on a page, adds a loading state or a pending transition     |
| 7   | [BFF error format](patterns/07-bff-errors.md)                           | NestJS errors are mapped once in `lib/api` to `BffError`; the browser never sees the NestJS body                                                                                       | calls the api, adds a route handler or a mutation, shows an api error  |
| 8   | [File roles](patterns/08-file-roles.md)                                 | One role per file under `features/<feature>/`; UI files only render; imports go through `index.ts` (`server.ts` for `proxy.ts` and route handlers)                                     | **every web story**                                                    |
| 9   | [Styles](patterns/09-styles.md)                                         | Every reused style has one home; a class set used twice moves there; tokens, never raw colors                                                                                          | **every web story with UI**                                            |
| 9a  | [Interactive elements](patterns/09a-interactive-elements.md)            | Buttons, links and inputs take their states from the shared variants; WCAG 2.2 AA                                                                                                      | adds a button, a link, an input, any focusable element or a data table |
| 10  | [Localization](patterns/10-localization.md)                             | Routes under `app/[locale]/`; every string from the `en` / `uk` message files; links keep the prefix                                                                                   | shows text, links or redirects                                         |
| 10a | [Form primitives](patterns/10a-form-primitives.md)                      | Fields compose `Field` with `Input` / `PasswordInput` / `Textarea`; errors and ARIA come from the primitive; a form hidden by Activity after success resets in a layout-effect cleanup | has a form                                                             |
| 11  | [BFF session and state-changing handlers](patterns/11-bff-session.md)   | Session state changes only in `app/api` route handlers; every mutating handler is wrapped with `withSameOrigin`                                                                        | adds or changes a BFF route handler, touches the session or a cookie   |
| 12  | [Tests](patterns/12-tests.md)                                           | Time is a parameter; how `server-only`, `next/headers` and toasts are mocked; `*.int-spec.ts` needs the database and stubs `fetch` to NestJS                                           | **every web story**                                                    |
| 13  | [Browser APIs vs Next.js navigation](patterns/13-browser-navigation.md) | `next/navigation` by default; `window.location` / `history` only for session end, side-effect GETs and URL cleanup                                                                     | navigates, redirects, refreshes a page or changes the URL from a hook  |

## Adding to the patterns

A rule is added at a story's acceptance (`review.md` → Promote) and only when a story of
**another feature** must follow it. How one feature works belongs to its code and to the
[module map](../../../docs/architecture/module-map.md), not here. Prefer changing an existing
rule over adding one; a new rule gets at most five lines in its topic and, if it is a new topic,
one row above. `EPIC_REVIEW` checks that the files stayed lean.
