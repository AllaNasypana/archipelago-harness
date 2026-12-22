import { z } from 'zod';

/** The goals of a plan body: the Planned text is shape-checked, not bounded. */
export const planBodyGoalsSchema = z.array(
  z.object({ goalId: z.string(), plannedAttention: z.union([z.number(), z.string()]) }),
);

/** BFF body: unknown keys are stripped; the Planned text is shape-checked, not bounded. */
export const confirmPlanBodySchema = z.object({
  version: z.number().int(),
  goals: planBodyGoalsSchema,
});
