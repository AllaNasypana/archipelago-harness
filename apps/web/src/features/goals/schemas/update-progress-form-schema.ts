import { z } from 'zod';
import { NOTE_MAX } from '@/lib/utils/description-length';
import { boundedTextField } from '@/lib/utils/form-fields';
import type { UpdateProgressFormInput } from '../types';
import { parseProgressText } from '../utils/parse-progress-text';

/** Messages are api error codes (pattern 10a); a blank Note becomes `null`. */
export const updateProgressFormSchema: z.ZodType<
  { progress: number; note: string | null },
  UpdateProgressFormInput
> = z.object({
  progress: z
    .string()
    .refine((text) => parseProgressText(text) !== null, 'progress_range')
    .transform(Number),
  note: boundedTextField(NOTE_MAX),
});
