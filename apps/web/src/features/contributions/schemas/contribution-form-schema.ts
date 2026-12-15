import { z } from 'zod';
import { NOTE_MAX } from '@/lib/utils/description-length';
import { boundedTextField } from '@/lib/utils/form-fields';
import { isCalendarDate } from '@/lib/utils/is-calendar-date';
import type {
  ContributionFormInput,
  CreateContributionBody,
  CreateContributionValues,
  UpdateContributionBody,
} from '../types';
import { toDurationMinutes } from '../utils/to-duration-minutes';

/** Messages are api error codes (pattern 10a). */
const goalIdField = z.uuid({ error: 'goal_required' });
const dateField = z.string({ error: 'calendar_date' }).refine(isCalendarDate, 'calendar_date');
const noteField = boundedTextField(NOTE_MAX);
const durationMinutesField = z
  .number({ error: 'duration_range' })
  .int({ error: 'duration_range' })
  .min(1, { error: 'duration_range' })
  .max(1440, { error: 'duration_range' });

/** The form holds the raw Hours and Minutes; one Duration error is reported for the pair (C4). */
export const contributionFormSchema: z.ZodType<CreateContributionValues, ContributionFormInput> = z
  .object({
    goalId: goalIdField,
    date: dateField,
    hours: z.string(),
    minutes: z.string(),
    note: noteField,
  })
  .check((context) => {
    const duration = toDurationMinutes(context.value.hours, context.value.minutes);
    if (!duration.ok) {
      context.issues.push({
        code: 'custom',
        message: duration.code,
        path: ['durationMinutes'],
        input: context.value,
      });
    }
  })
  .transform(({ goalId, date, hours, minutes, note }) => {
    const duration = toDurationMinutes(hours, minutes);
    return { goalId, date, durationMinutes: duration.ok ? duration.minutes : 0, note };
  });

/** BFF body: unknown keys are stripped, a blank or absent Note is `null`. */
export const createContributionRequestSchema: z.ZodType<CreateContributionBody, unknown> = z.object(
  {
    goalId: goalIdField,
    date: dateField,
    durationMinutes: durationMinutesField,
    note: z.preprocess((value) => value ?? '', noteField),
    requestId: z.uuid({ error: 'is_uuid' }),
  },
);

/** BFF PATCH body: `goalId` and `requestId` are not part of it and are stripped; `version` is the row's. */
export const updateContributionRequestSchema: z.ZodType<UpdateContributionBody, unknown> = z.object(
  {
    date: dateField,
    durationMinutes: durationMinutesField,
    note: z.preprocess((value) => value ?? '', noteField),
    version: z.number({ error: 'is_int' }).int({ error: 'is_int' }).min(1).max(2147483647),
  },
);
