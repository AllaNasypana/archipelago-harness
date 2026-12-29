import { z } from 'zod';
import { dropControlCharacters } from '@/lib/utils/drop-control-characters';
import { ANSWER_MAX } from '../constants';

/** Kept as typed: no trim, no `null`. The length is in UTF-16 units (ADR-004). */
const answer = z
  .string({ error: 'is_string' })
  .refine((value) => value.length <= ANSWER_MAX, 'max_length')
  .refine((value) => dropControlCharacters(value) === value, 'control_characters');

/** The body of a save, which a read of the answers has the shape of too. */
export const saveAnswersBodySchema = z.object({
  wentWell: answer,
  didNotGoAsPlanned: answer,
  willChangeNextWeek: answer,
  version: z.number().int().min(0).max(2_147_483_647),
});
