import { z } from 'zod';
import { meetsPasswordPolicy } from '../utils/password-checks';

/** Lengths use `refine`: Zod's `min`/`max` count code points, the api counts UTF-16 units (ADR-004). */
export const passwordField = z
  .string({ error: 'is_string' })
  .refine((value) => value.length >= 8, 'min_length')
  .refine((value) => value.length <= 128, 'max_length')
  .refine(meetsPasswordPolicy, 'password_policy');

export const passwordConfirmationField = z.string({ error: 'is_string' });

export const isConfirmed = (value: { password: string; passwordConfirmation: string }) =>
  value.passwordConfirmation === value.password;

/** Checked even when the password is invalid (api A4), but only when both values are strings. */
export const confirmationParams = {
  error: 'matches_password',
  path: ['passwordConfirmation'],
  when: ({ value }: { value: unknown }) =>
    typeof value === 'object' &&
    value !== null &&
    'password' in value &&
    'passwordConfirmation' in value &&
    typeof value.password === 'string' &&
    typeof value.passwordConfirmation === 'string',
};
