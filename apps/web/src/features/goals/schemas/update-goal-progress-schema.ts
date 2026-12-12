import { z } from 'zod';
import { GOAL_VERSION_MAX } from '../constants';

/** BFF body: unknown keys are stripped, an absent `note` is `null`, the Note is kept as sent. */
export const updateGoalProgressRequestSchema = z.object({
  progress: z.number().int().min(0).max(100),
  note: z.string().nullable().default(null),
  version: z.number().int().min(1).max(GOAL_VERSION_MAX),
});
