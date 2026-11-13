/** Lookups use the normalized form (D-01-15): trimmed and lower-cased, no Unicode normalization. */
export function normalizeEmail(raw: string): string {
  return raw.trim().toLowerCase();
}
