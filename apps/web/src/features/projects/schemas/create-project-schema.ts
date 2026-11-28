import { z } from 'zod';
import { DESCRIPTION_MAX, PRIORITIES } from '../constants';
import { normalizeName } from '../utils/normalize-name';

/** Messages are api error codes. Lengths use `refine`: Zod's `min`/`max` count code points, the api UTF-16 units (ADR-004). */
export const nameField = z
  .string({ error: 'is_string' })
  .transform(normalizeName)
  .refine((value) => value.length >= 2, 'min_length')
  .refine((value) => value.length <= 100, 'max_length')
  .refine((value) => !/\p{Cc}/u.test(value), 'control_characters');

export const descriptionField = z
  .string({ error: 'is_string' })
  .trim()
  .refine((value) => value.length <= DESCRIPTION_MAX, 'max_length')
  .refine((value) => !/[^\P{Cc}\t\n\r]/u.test(value), 'control_characters')
  .transform((value) => (value === '' ? null : value));

export const priorityField = z.enum(PRIORITIES, { error: 'is_in' });

export const createProjectSchema = z.object({
  name: nameField,
  priority: priorityField,
  description: descriptionField,
});

/** BFF body: an absent or `null` description is blank; unknown keys (`workspaceId`) are stripped. */
export const createProjectRequestSchema = z.object({
  name: nameField,
  priority: priorityField,
  description: z.preprocess((value) => value ?? '', descriptionField),
});
