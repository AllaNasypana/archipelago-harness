/** Lookups use the normalized form (D-01-15): trimmed and lower-cased, no Unicode normalization. */
export function normalizeEmail(raw: string): string {
  return raw.trim().toLowerCase();
}

/** WHATWG HTML `type=email`: ASCII only, no dot required (D-01-11). The web form uses the same string. */
export const EMAIL_PATTERN =
  /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)*$/;

export function isEmailAddress(value: string): boolean {
  return EMAIL_PATTERN.test(value);
}
