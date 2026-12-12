export const DESCRIPTION_MAX = 1000;

/** The longest Note of a Contribution or a Progress Event, in UTF-16 units (D-04-22). */
export const NOTE_MAX = 500;

/** The length the counter and the limit use: the trimmed text in UTF-16 units (D-02-07). */
export function descriptionLength(raw: string): number {
  return raw.trim().length;
}
