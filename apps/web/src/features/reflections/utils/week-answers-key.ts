/**
 * The answers one opening of a week reads. The opening's own ID keeps it off cached data and off
 * the query of the same week in a hidden language page.
 */
export function weekAnswersKey(week: string, openingId: string) {
  return ['reflections', 'answers', week, openingId] as const;
}
