import { z } from 'zod';
import { planBodyGoalsSchema } from './confirm-plan-body-schema';

/** BFF body of a save: the Confirm body, with the opened `version` (at least 1). */
export const savePlanBodySchema = z.object({
  version: z.number().int().min(1),
  goals: planBodyGoalsSchema,
});
