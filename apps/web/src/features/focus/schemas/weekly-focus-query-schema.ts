import { z } from 'zod';
import { weekSchema } from '@/lib/utils/week-schema';
import { WEEKLY_FOCUS_TABS } from '../constants';

export const weeklyFocusQuerySchema = z.object({
  week: weekSchema,
  tab: z.enum(WEEKLY_FOCUS_TABS).catch('plan'),
});
