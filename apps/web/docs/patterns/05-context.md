# 5. `use(Context)` and Providers

- Read context with `use(SomeContext)`; it also works after an early return.
- A Provider is allowed only for cross-cutting client state (TanStack `QueryClient`, i18n, session
  view). Server data is not put in Context — it belongs to TanStack Query.
- A feature-local Provider is allowed for the Compound Components owner of parts rendered in different slots (a dialog slot and a page status): transient UI state of the user's own action, never server data; its hook throws without it (FormDialogContext; SavedContributionContext, US-04-19-web).
- Export a small hook per context (`useSessionView`) that throws when the Provider is missing.
- Sensitive values (tokens, session id) never reach a Provider: Server Components pass only
  display data (name, locale) as props.
- The TanStack `QueryClient` Provider is `src/providers/query-provider/index.tsx` (`useState(() => new QueryClient({ defaultOptions: QUERY_DEFAULTS }))`: queries `retry: false`, `refetchOnWindowFocus: false`; refetch on mount and invalidation kept; mutations unchanged, so they do not retry) (D-03-42, US-03-16-web), mounted in `[locale]/layout.tsx` inside `I18nProvider`. (US-01-01-web)
