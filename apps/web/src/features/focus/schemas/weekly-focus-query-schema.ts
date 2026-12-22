import { z } from 'zod';
import { isDateShape } from '@/lib/utils/is-date-shape';
import { WEEKLY_FOCUS_TABS } from '../constants';

/** `undefined` is no week; `null` is a value that is no date shape (replaced with no api call). */
const weekSchema = z
  .unknown()
  .transform((value) => (value === undefined ? undefined : isDateShape(value) ? value : null))
  .optional();

export const weeklyFocusQuerySchema = z.object({
  week: weekSchema,
  tab: z.enum(WEEKLY_FOCUS_TABS).catch('plan'),
});
