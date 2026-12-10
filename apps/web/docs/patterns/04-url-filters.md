# 4. Filters and list state in the URL

Filters, sorting and selected week live in URL search params, so a view is shareable and survives
refresh. A pagination cursor is query state, never a URL parameter (ADR-013).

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
- A filter value that the bar rejects (From later than To) is not a filter. It is a local draft `{ search, field, value }`, valid only while `search` is the current URL search, and cleared during render when the search changes. A URL with such a pair sends no request (`enabled: false`), and the BFF `GET` refuses it with `400` before NestJS. (US-04-09-web, D-04-02)
- The parsed object goes straight into the TanStack Query key. Do not copy filters into Context,
  Zustand or `useState`, and do not sync them with `useEffect` — the URL is the only source.
- Update the URL with `router.replace` (or `push` when Back should step through filters) inside
  `startTransition` (§6).
- Server Components read the same schema from the page's `searchParams` prop.
- Whether a list is read on the server or with TanStack Query is decided by
  [ADR-019](../../../../docs/adr/ADR-019-list-reads.md), not per story.
- A paged list (ADR-013): `useInfiniteQuery` keyed `[<feature>, 'list', schemaParsedFilters]`; the BFF `GET` fixes `limit` and refuses an empty or repeated `cursor` (`400 cursor`) through `parseListCursor` (`src/lib/utils/parse-list-cursor.ts`), never a copy (US-04-05-web); `placeholderData: keepPreviousData` keeps the old rows dimmed (`aria-busy`) during a filter change; the list lives in a route-group `layout.tsx` so a filter navigation does not remount it; every mutation of a row's data invalidates the feature prefix (`[<feature>]`, not only `[<feature>, 'list']`) in `onSettled` except on `session_ended`, so reads beside the list, such as a total, refresh with it. (US-04-06-web) (US-03-16-web) A page part that depends on the list's rows, such as a header action, observes the same `infiniteQueryOptions` with `enabled: false` and `keepPreviousData`. It makes no second read, and placeholder data never decides emptiness. (US-03-17-web, D-03-45) Every paged list is read through `usePagedList` (`src/hooks/use-paged-list.ts`). Its feature wrapper passes the list's `infiniteQueryOptions`, a focus key (the parsed filters) and an `isSessionEnded(error)` predicate, then renames `items`. A first page with no row is `loading` while it is placeholder data and after an ended session. It is never Empty, and there is no per-list option. (US-00-26-web, D-04-19)
- A list read on the server (no TanStack Query) changes its filter with `Link`s (a new history
  entry): its gate parses `searchParams`, its filter hook parses
  `searchParamsRecord(useSearchParams())` with the same schema, so a repeated key gives the same
  value on both sides. A `Select` filter of such a list calls `router.push(href, { scroll: false })` inside `startTransition`, where `href` is built from the normalized state by the same pure function as its `Link`s, so every change is one history entry. (US-03-05-web)
- Clear filters removes itself, so after it the focus moves to the first filter control of the bar (Status on the Goals List). When the cleared page has no bar (no item in the Workspace), the focus moves to the page title (`focusPageTitle()`). Clear is a `Link` with `scroll={false}` that marks the target on a plain click (not on a modified click, as `PillLink` does). The mechanism is shared: `ClearFiltersLink` (`components/ui`, `focusControl` = the bar's first `data-filter`), `markFilterFocus`/`takeFilterFocus` (`lib/utils/pending-filter-focus.ts`), `useFilterFocus(href)` (`src/hooks`, a pill target through `[aria-current]`) and `usePageTitleFocus(href, key?)` (`src/hooks`) for a page with no bar. The mark is taken once, only for the cleared `href`, so Back moves no focus. (US-00-24-web, US-04-09-web, D-03-48, D-04-15)
- A page that must return to where it was opened (an edit page) gets its origin as a query (`from=list` plus the list filter), parsed by a Zod schema with `.catch(undefined)` into one of a few fixed destinations. Unknown or tampered values fall back to the default page, and no query value becomes a path. (US-02-04-web, D-02-20)
