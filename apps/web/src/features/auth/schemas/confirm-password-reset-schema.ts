import { z } from 'zod';
import {
  confirmationParams,
  isConfirmed,
  passwordConfirmationField,
  passwordField,
} from './password-fields';

const confirmPasswordResetFieldsSchema = z.object({
  password: passwordField,
  passwordConfirmation: passwordConfirmationField,
});

export const confirmPasswordResetSchema = confirmPasswordResetFieldsSchema.refine(
  isConfirmed,
  confirmationParams,
);

/** BFF body: `.extend` must come before the object refinement (Zod 4). The token is never trimmed. */
export const confirmPasswordResetBodySchema = confirmPasswordResetFieldsSchema
  .extend({
    token: z
      .string({ error: 'is_string' })
      .refine((value) => value.length >= 1, 'is_not_empty')
      .refine((value) => value.length <= 1024, 'max_length'),
  })
  .refine(isConfirmed, confirmationParams);
