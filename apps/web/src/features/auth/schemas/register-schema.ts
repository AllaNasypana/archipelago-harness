import { z } from 'zod';
import { emailField } from './email-field';
import {
  confirmationParams,
  isConfirmed,
  passwordConfirmationField,
  passwordField,
} from './password-fields';

/** Messages are api error codes, so `errors.<code>` is the one text lookup. */
const registerFieldsSchema = z.object({
  fullName: z
    .string({ error: 'is_string' })
    .trim()
    .refine((value) => value.length >= 2, 'min_length')
    .refine((value) => value.length <= 100, 'max_length')
    .refine((value) => !/\p{Cc}/u.test(value), 'control_characters'),
  email: emailField,
  password: passwordField,
  passwordConfirmation: passwordConfirmationField,
  acceptTerms: z.boolean({ error: 'equals' }).refine((value): value is true => value, 'equals'),
});

export const registerSchema = registerFieldsSchema.refine(isConfirmed, confirmationParams);

/** BFF body: `.extend` must come before the object refinement (Zod 4). */
export const registerRequestSchema = registerFieldsSchema
  .extend({
    timeZone: z.string().optional().catch(undefined),
    locale: z.enum(['en', 'uk']).optional().catch(undefined),
  })
  .refine(isConfirmed, confirmationParams);
