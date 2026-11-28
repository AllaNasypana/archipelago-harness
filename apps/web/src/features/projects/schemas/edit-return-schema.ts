import { z } from 'zod';
import { PROJECT_STATUS_FILTERS } from '../constants';

/** The list-row Edit link's origin; anything unknown becomes `undefined`, never a path (AC-3). */
export const editReturnSchema = z.object({
  from: z.enum(['list']).optional().catch(undefined),
  status: z.enum(PROJECT_STATUS_FILTERS).optional().catch(undefined),
});
