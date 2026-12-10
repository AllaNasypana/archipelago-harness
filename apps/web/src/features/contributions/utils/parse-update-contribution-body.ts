import type { BffError } from '@/types/bff-error';
import { UPDATE_CONTRIBUTION_FIELDS } from '../constants';
import { updateContributionRequestSchema } from '../schemas/contribution-form-schema';
import type { UpdateContributionBody } from '../types';

/** Validates and rebuilds the request body from the four known keys only; a bad `version` has no field. */
export function parseUpdateContributionBody(
  json: unknown,
): { ok: true; data: UpdateContributionBody } | { ok: false; error: BffError } {
  const result = updateContributionRequestSchema.safeParse(json);
  if (result.success) return { ok: true, data: result.data };

  const fieldErrors: Record<string, string[]> = {};
  for (const issue of result.error.issues) {
    const field = issue.path[0];
    if (
      typeof field !== 'string' ||
      !(UPDATE_CONTRIBUTION_FIELDS as readonly string[]).includes(field)
    ) {
      return { ok: false, error: { code: 'validation_failed' } };
    }
    fieldErrors[field] ??= [issue.message];
  }
  return { ok: false, error: { code: 'validation_failed', fieldErrors } };
}
