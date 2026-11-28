import { z } from 'zod';
import { PROJECT_STATUS_FILTERS } from '../constants';

/** Anything but a known `status` shows Active, so the API always gets a known value. */
export const projectListFilterSchema = z.object({
  status: z.enum(PROJECT_STATUS_FILTERS).catch('active'),
});
