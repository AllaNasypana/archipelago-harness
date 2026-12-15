/** The whole percent a text field holds, or `null` when the text is not a valid percent. */
export function parseProgressText(text: string): number | null {
  if (!/^\d{1,3}$/.test(text)) return null;
  const value = Number(text);
  return value <= 100 ? value : null;
}
