import { z } from 'zod';

const MAX_UTF16_UNITS = 1024;

/** Zod's `max` counts code points; the api counts UTF-16 units (ADR-004 vectors), so count them here too. */
const fitsUtf16Limit = (value: string) => value.length <= MAX_UTF16_UNITS;

/** Messages are api error codes, so `errors.<code>` is the one text lookup. */
export const signInSchema = z.object({
  email: z
    .string({ error: 'is_string' })
    .trim()
    .min(1, 'is_not_empty')
    .refine(fitsUtf16Limit, 'max_length'),
  password: z
    .string({ error: 'is_string' })
    .min(1, 'is_not_empty')
    .refine(fitsUtf16Limit, 'max_length'),
});
