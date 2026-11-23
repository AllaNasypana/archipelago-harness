import { z } from 'zod';
import { meetsPasswordPolicy } from '../utils/password-checks';
import { emailField } from './email-field';

/**
 * Messages are api error codes, so `errors.<code>` is the one text lookup. Zod's `min`/`max` count
 * code points; the api counts UTF-16 units (ADR-004 vectors), so lengths use `refine`.
 */
const registerFieldsSchema = z.object({
  fullName: z
    .string({ error: 'is_string' })
    .trim()
    .refine((value) => value.length >= 2, 'min_length')
    .refine((value) => value.length <= 100, 'max_length')
    .refine((value) => !/\p{Cc}/u.test(value), 'control_characters'),
  email: emailField,
  password: z
    .string({ error: 'is_string' })
    .refine((value) => value.length >= 8, 'min_length')
    .refine((value) => value.length <= 128, 'max_length')
    .refine(meetsPasswordPolicy, 'password_policy'),
  passwordConfirmation: z.string({ error: 'is_string' }),
  acceptTerms: z.boolean({ error: 'equals' }).refine((value): value is true => value, 'equals'),
});

const isConfirmed = (value: { password: string; passwordConfirmation: string }) =>
  value.passwordConfirmation === value.password;

/** Checked even when the password is invalid (api A4), but only when both values are strings. */
const confirmationParams = {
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

export const registerSchema = registerFieldsSchema.refine(isConfirmed, confirmationParams);

/** BFF body: `.extend` must come before the object refinement (Zod 4). */
export const registerRequestSchema = registerFieldsSchema
  .extend({
    timeZone: z.string().optional().catch(undefined),
    locale: z.enum(['en', 'uk']).optional().catch(undefined),
  })
  .refine(isConfirmed, confirmationParams);
