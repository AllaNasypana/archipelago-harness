export const SELECT_SEARCH_THRESHOLD = 8;

/** A select shows a search field when it lists more options than the threshold (P-1). */
export function isSearchable(options: readonly unknown[]): boolean {
  return options.length > SELECT_SEARCH_THRESHOLD;
}

/** Options whose label contains the trimmed query, ignoring case (P-3); an empty query keeps all. */
export function filterOptions<T extends { label: string }>(
  options: readonly T[],
  query: string,
): T[] {
  const needle = query.trim().toLowerCase();
  if (needle === '') return [...options];
  return options.filter((option) => option.label.toLowerCase().includes(needle));
}
