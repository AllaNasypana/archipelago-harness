/**
 * The prefix of every Contributions query; a Contribution or Goal mutation settles it so the rows
 * re-read (ADR-016 §6).
 */
export const CONTRIBUTIONS_QUERY_KEY = ['contributions'] as const;
