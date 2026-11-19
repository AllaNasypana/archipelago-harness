import type { PasswordChecks } from '../types';

const MIN_LENGTH = 8;
const MAX_LENGTH = 128;

/** The one home of the password predicates; the schema and the checklist both use it (BR-002). */
export function passwordChecks(value: string): PasswordChecks {
  return {
    length: value.length >= MIN_LENGTH && value.length <= MAX_LENGTH,
    uppercase: /\p{Lu}/u.test(value),
    lowercase: /\p{Ll}/u.test(value),
    digit: /[0-9]/u.test(value),
    special: /[^\p{L}\p{N}]/u.test(value),
  };
}

/** The four character-class rules; length has its own error codes. */
export function meetsPasswordPolicy(value: string): boolean {
  const { uppercase, lowercase, digit, special } = passwordChecks(value);
  return uppercase && lowercase && digit && special;
}
