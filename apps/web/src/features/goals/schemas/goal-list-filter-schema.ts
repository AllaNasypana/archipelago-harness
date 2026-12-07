import { z } from 'zod';
import { GOAL_PRIORITY_FILTERS, GOAL_STATUS_FILTERS, GOAL_VIEWS } from '../constants';

/** Anything but a known value is no filter (Active view), so the api only gets known values (D-03-20). */
export const goalListFilterSchema = z.object({
  view: z.enum(GOAL_VIEWS).catch('active'),
  status: z.enum(GOAL_STATUS_FILTERS).optional().catch(undefined),
  projectId: z
    .uuid()
    .transform((id) => id.toLowerCase())
    .optional()
    .catch(undefined),
  priority: z.enum(GOAL_PRIORITY_FILTERS).optional().catch(undefined),
});
