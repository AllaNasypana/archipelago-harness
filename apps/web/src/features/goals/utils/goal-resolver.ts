import { zodResolver } from '@hookform/resolvers/zod';
import type { Resolver } from 'react-hook-form';
import { createGoalSchema } from '../schemas/create-goal-schema';
import type { CreateGoalFormInput, CreateGoalValues } from '../types';
import { deadlineValue } from './deadline-value';

/**
 * The Zod resolver plus the partly typed Deadline (`badInput`, D-03-19), which the input's value
 * cannot show: its `calendar_date` joins the errors of the same submit.
 */
export function createGoalResolver(
  readDeadline: () => { value: string; badInput: boolean },
): Resolver<CreateGoalFormInput, unknown, CreateGoalValues> {
  const resolve = zodResolver(createGoalSchema);
  return async (values, context, options) => {
    const result = await resolve(values, context, options);
    if (deadlineValue(readDeadline()).ok) return result;
    return {
      values: {},
      errors: { ...result.errors, deadline: { type: 'calendar_date', message: 'calendar_date' } },
    };
  };
}
