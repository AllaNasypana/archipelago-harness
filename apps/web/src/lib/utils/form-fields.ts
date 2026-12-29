import { z } from 'zod';
import type { Priority } from '@/types/priority';
import { DESCRIPTION_MAX } from './description-length';
import { dropControlCharacters } from './drop-control-characters';
import { normalizeName } from './normalize-name';

export const PRIORITIES = ['P1', 'P2', 'P3'] as const satisfies readonly Priority[];

/** Messages are api error codes. Lengths use `refine`: Zod's `min`/`max` count code points, the api UTF-16 units (ADR-004). */
export const nameField = z
  .string({ error: 'is_string' })
  .transform(normalizeName)
  .refine((value) => value.length >= 2, 'min_length')
  .refine((value) => value.length <= 100, 'max_length')
  .refine((value) => !/\p{Cc}/u.test(value), 'control_characters');

/** Trimmed text of at most `max` UTF-16 units (ADR-004); a blank text is stored as `null`. */
export function boundedTextField(max: number) {
  return z
    .string({ error: 'is_string' })
    .trim()
    .refine((value) => value.length <= max, 'max_length')
    .refine((value) => dropControlCharacters(value) === value, 'control_characters')
    .transform((value) => (value === '' ? null : value));
}

export const descriptionField = boundedTextField(DESCRIPTION_MAX);

export const priorityField = z.enum(PRIORITIES, { error: 'is_in' });
