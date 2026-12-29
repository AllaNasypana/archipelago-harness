/** Removes every control character (`\p{Cc}`) except tab, LF and CR. */
export function dropControlCharacters(value: string): string {
  return value.replace(/[^\P{Cc}\t\n\r]/gu, '');
}
