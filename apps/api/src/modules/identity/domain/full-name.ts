/** BR-006: a Full Name may not contain control characters (Unicode `Cc`). */
export function hasControlCharacter(value: string): boolean {
  return /\p{Cc}/u.test(value);
}
