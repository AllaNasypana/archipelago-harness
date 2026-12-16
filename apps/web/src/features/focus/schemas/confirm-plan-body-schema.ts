import { z } from 'zod';

/** BFF body: unknown keys are stripped; the Planned text is shape-checked, not bounded. */
export const confirmPlanBodySchema = z.object({
  version: z.number().int(),
  goals: z.array(
    z.object({ goalId: z.string(), plannedAttention: z.union([z.number(), z.string()]) }),
  ),
});
