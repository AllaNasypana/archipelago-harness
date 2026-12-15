import { z } from 'zod';
import { NOTE_MAX } from '@/lib/utils/description-length';
import { boundedTextField } from '@/lib/utils/form-fields';
import { GOAL_VERSION_MAX } from '../constants';

/** BFF body: unknown keys are stripped, the Note is trimmed and a blank or absent one is `null`. */
export const updateGoalProgressRequestSchema = z.object({
  progress: z.number().int().min(0).max(100),
  note: z.preprocess((value) => value ?? '', boundedTextField(NOTE_MAX)),
  version: z.number().int().min(1).max(GOAL_VERSION_MAX),
});
