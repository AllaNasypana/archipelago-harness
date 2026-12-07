import { zodResolver } from '@hookform/resolvers/zod';
import type { FieldErrors, FieldValues, Resolver } from 'react-hook-form';
import type { z } from 'zod';
import { deadlineValue } from './deadline-value';

/**
 * The Zod resolver plus the partly typed Deadline (`badInput`, D-03-19), which the input's value
 * cannot show: its `calendar_date` joins the errors of the same submit.
 */
export function goalResolver<Input extends FieldValues, Output>(
  schema: z.ZodType<Output, Input>,
  readDeadline: () => { value: string; badInput: boolean },
): Resolver<Input, unknown, Output> {
  const resolve = zodResolver(schema);
  return async (values, context, options) => {
    const result = await resolve(values, context, options);
    if (deadlineValue(readDeadline()).ok) return result;
    // Both schemas have a `deadline` field; a generic `Input` cannot show that to the compiler.
    const errors = {
      ...result.errors,
      deadline: { type: 'calendar_date', message: 'calendar_date' },
    } as FieldErrors<Input>;
    return { values: {}, errors };
  };
}
