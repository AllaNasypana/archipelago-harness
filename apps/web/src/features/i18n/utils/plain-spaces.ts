/**
 * Every whitespace character as a plain space. ICU versions differ in the spaces they emit
 * (U+2009, U+202F, U+00A0: Node 24 puts U+202F before "р."; Safari gives plain spaces), so
 * server-rendered text would not match the browser's and hydration would break.
 */
export function plainSpaces(text: string): string {
  return text.replace(/\s/g, ' ');
}
