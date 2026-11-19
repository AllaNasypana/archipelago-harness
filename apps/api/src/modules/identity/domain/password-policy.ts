/** BR-002: an upper-case letter, a lower-case letter, an ASCII digit and one character that is neither letter nor number. */
export function meetsPasswordPolicy(value: string): boolean {
  return (
    /\p{Lu}/u.test(value) &&
    /\p{Ll}/u.test(value) &&
    /[0-9]/.test(value) &&
    /[^\p{L}\p{N}]/u.test(value)
  );
}
