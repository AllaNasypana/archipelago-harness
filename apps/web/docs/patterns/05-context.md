# 5. `use(Context)` and Providers

- Read context with `use(SomeContext)`; it also works after an early return.
- A Provider is allowed only for cross-cutting client state (TanStack `QueryClient`, i18n, session
  view). Server data is not put in Context — it belongs to TanStack Query.
- Export a small hook per context (`useSessionView`) that throws when the Provider is missing.
- Sensitive values (tokens, session id) never reach a Provider: Server Components pass only
  display data (name, locale) as props.
- The TanStack `QueryClient` Provider is `src/providers/query-provider.tsx` (`useState(() => new QueryClient())`, no default options, so mutations do not retry), mounted in `[locale]/layout.tsx` inside `I18nProvider`. (US-01-01-web)
