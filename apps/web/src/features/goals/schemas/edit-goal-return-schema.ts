import { z } from 'zod';

/** The list-row Edit link's origin; anything unknown becomes `undefined`, never a path. */
export const editGoalReturnSchema = z.object({
  from: z.enum(['list']).optional().catch(undefined),
});
