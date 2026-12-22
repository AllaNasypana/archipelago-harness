import { z } from 'zod';
import { MAX_PLANNED_ATTENTION, MIN_PLANNED_ATTENTION } from '../constants';

/** The BR-019 rule of one Planned field: a whole number from 1 to 100 (the api decides). */
export const plannedAttentionSchema = z
  .string()
  .trim()
  .refine(
    (text) =>
      /^\d+$/.test(text) &&
      Number(text) >= MIN_PLANNED_ATTENTION &&
      Number(text) <= MAX_PLANNED_ATTENTION,
    { message: 'planned_attention_range' },
  )
  .transform(Number);
