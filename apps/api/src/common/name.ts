/** ADR-015: NFC, every whitespace run becomes one space, trimmed. The stored form of a Name. */
export function normalizeName(value: string): string {
  return value.normalize('NFC').replace(/\s+/g, ' ').trim();
}

/** ADR-015: the comparison key of a stored Name: lower case, typographic apostrophes folded to U+0027. */
export function nameKey(stored: string): string {
  return stored.toLowerCase().replace(/[’ʼ‘`]/g, "'");
}
