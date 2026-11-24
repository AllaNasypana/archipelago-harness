const firstLetter = (word: string) => Array.from(word)[0];

/** First letters of the first and last word of a name, uppercased for the locale (C6). */
export function initialsOf(fullName: string, locale: string): string {
  const words = fullName.split(/\s+/).filter(Boolean);
  const first = words.at(0);
  const last = words.at(-1);
  if (!first || !last) return '';

  const letters = words.length === 1 ? firstLetter(first) : firstLetter(first) + firstLetter(last);
  return letters.toLocaleUpperCase(locale);
}
