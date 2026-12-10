import { z } from 'zod';
import { isCalendarDate } from '@/lib/utils/is-calendar-date';

const calendarDate = z.string().refine(isCalendarDate);
const id = z.uuid().transform((value) => value.toLowerCase());

/** Anything malformed is no filter, so the api only gets valid values (D-04-06); the order is checked apart. */
export const contributionFiltersSchema = z.object({
  from: calendarDate.optional().catch(undefined),
  to: calendarDate.optional().catch(undefined),
  projectId: id.optional().catch(undefined),
  goalId: id.optional().catch(undefined),
});

/** The total read: the four filters plus the entry Edit leaves out of its day's total (US-04-06-api AC-2). */
export const contributionTotalQuerySchema = contributionFiltersSchema.extend({
  excludeId: id.optional().catch(undefined),
});
