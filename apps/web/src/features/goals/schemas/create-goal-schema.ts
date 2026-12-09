import { z } from 'zod';
import { descriptionField, nameField, priorityField } from '@/lib/utils/form-fields';
import { isCalendarDate } from '@/lib/utils/is-calendar-date';

/** Messages are api error codes (pattern 10a); the project must be a UUID the api's `@IsUUID()` accepts. */
const projectIdField = z.uuid({ error: 'is_uuid' });

const calendarDate = z.string({ error: 'calendar_date' }).refine(isCalendarDate, 'calendar_date');

/** The form holds the raw Deadline text; the empty text is no Deadline. */
export const createGoalSchema = z.object({
  name: nameField,
  projectId: projectIdField,
  priority: priorityField,
  description: descriptionField,
  deadline: z
    .string({ error: 'calendar_date' })
    .refine((value) => value === '' || isCalendarDate(value), 'calendar_date')
    .transform((value) => (value === '' ? null : value)),
});

/** BFF body: an absent or `null` description or Deadline is blank (`""` is not a date); unknown keys are stripped. */
export const createGoalRequestSchema = z.object({
  name: nameField,
  projectId: projectIdField,
  priority: priorityField,
  description: z.preprocess((value) => value ?? '', descriptionField),
  deadline: z.preprocess((value) => value ?? null, calendarDate.nullable()),
});
