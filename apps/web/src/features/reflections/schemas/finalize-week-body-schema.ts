import { z } from 'zod';

/** The confirmation of Finalize Week. `reviewVersion` is the api's: its form is not checked. */
export const finalizeWeekBodySchema = z.object({
  reviewVersion: z.string(),
  answersVersion: z.number().int().min(0).max(2_147_483_647),
});
