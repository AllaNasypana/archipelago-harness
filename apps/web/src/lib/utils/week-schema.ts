import { z } from 'zod';
import { isDateShape } from './is-date-shape';

/** `undefined` is no week; `null` is a value that is no date shape (replaced with no api call). */
export const weekSchema = z
  .unknown()
  .transform((value) => (value === undefined ? undefined : isDateShape(value) ? value : null))
  .optional();
