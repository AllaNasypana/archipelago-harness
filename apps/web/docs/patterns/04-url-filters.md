# 4. Filters and list state in the URL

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
