import type { BffError } from '@/types/bff-error';
import { saveAnswersBodySchema } from '../schemas/save-answers-body-schema';
import type { WeekAnswers } from '../types';

/** Rebuilds the body from the known keys; a failure has no field errors. */
export function parseSaveAnswersBody(
  json: unknown,
): { ok: true; data: WeekAnswers } | { ok: false; error: BffError } {
  const result = saveAnswersBodySchema.safeParse(json);
  return result.success
    ? { ok: true, data: result.data }
    : { ok: false, error: { code: 'validation_failed' } };
}
