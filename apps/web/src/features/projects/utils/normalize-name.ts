/** Stored form of a Project name: NFC, whitespace runs as one space, trimmed (ADR-015). */
export function normalizeName(value: string): string {
  return value.normalize('NFC').replace(/\s+/g, ' ').trim();
}
