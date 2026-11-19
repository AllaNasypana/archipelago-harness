const FALLBACK_TIME_ZONE = 'UTC';

/** REG-05: the sent IANA name as is when `Intl` accepts it, otherwise UTC. Never an error. */
export function resolveTimeZone(value: unknown): string {
  if (
    typeof value !== 'string' ||
    value === '' ||
    value !== value.trim() ||
    value.startsWith('+') ||
    value.startsWith('-')
  ) {
    return FALLBACK_TIME_ZONE;
  }
  try {
    new Intl.DateTimeFormat('en', { timeZone: value });
    return value;
  } catch {
    return FALLBACK_TIME_ZONE;
  }
}
