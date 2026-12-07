export const DESCRIPTION_MAX = 1000;

/** The length the counter and the limit use: the trimmed text in UTF-16 units (D-02-07). */
export function descriptionLength(raw: string): number {
  return raw.trim().length;
}
