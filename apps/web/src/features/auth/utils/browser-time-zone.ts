/** The browser's IANA time zone, or `undefined` when it cannot be read. */
export function browserTimeZone(): string | undefined {
  try {
    const { timeZone } = Intl.DateTimeFormat().resolvedOptions();
    return typeof timeZone === 'string' ? timeZone : undefined;
  } catch {
    return undefined;
  }
}
