/** A positive whole number of seconds, else `null` (HTTP-dates and decimals are not used). */
export function parseRetryAfter(value: string | null): number | null {
  if (value === null || !/^\d+$/.test(value)) return null;
  const seconds = Number(value);
  return seconds > 0 ? seconds : null;
}
