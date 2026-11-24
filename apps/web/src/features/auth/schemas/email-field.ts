import { z } from 'zod';
import { EMAIL_PATTERN } from '../constants';

/** Length counts UTF-16 units like the api (ADR-004 vectors); messages are api error codes. */
export const emailField = z
  .string({ error: 'is_string' })
  .trim()
  .refine((value) => EMAIL_PATTERN.test(value), 'is_email')
  .refine((value) => value.length <= 254, 'max_length');
