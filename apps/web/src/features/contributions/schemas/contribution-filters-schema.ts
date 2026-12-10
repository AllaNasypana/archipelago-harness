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
