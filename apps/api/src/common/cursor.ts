/** ADR-013: an opaque cursor is the base64url (no padding) of a JSON array of sort values. */
export function encodeCursor(values: readonly (string | number)[]): string {
  return Buffer.from(JSON.stringify(values)).toString('base64url');
}

/** `null` for anything but the canonical encoding of a JSON array; never throws. */
export function decodeCursor(raw: string): unknown[] | null {
  const bytes = Buffer.from(raw, 'base64url');
  if (bytes.toString('base64url') !== raw) return null;
  try {
    const parsed: unknown = JSON.parse(bytes.toString('utf8'));
    return Array.isArray(parsed) ? parsed : null;
  } catch {
    return null;
  }
}
