import type { BffError } from '@/types/bff-error';
import { CREATE_CONTRIBUTION_FIELDS } from '../constants';
import { createContributionRequestSchema } from '../schemas/contribution-form-schema';
import type { CreateContributionBody } from '../types';

/** Validates and rebuilds the request body from the five known keys only. */
export function parseCreateContributionBody(
  json: unknown,
): { ok: true; data: CreateContributionBody } | { ok: false; error: BffError } {
  const result = createContributionRequestSchema.safeParse(json);
  if (result.success) return { ok: true, data: result.data };

  const fieldErrors: Record<string, string[]> = {};
  for (const issue of result.error.issues) {
    const field = issue.path[0];
    if (
      typeof field !== 'string' ||
      !(CREATE_CONTRIBUTION_FIELDS as readonly string[]).includes(field)
    ) {
      return { ok: false, error: { code: 'validation_failed' } };
    }
    fieldErrors[field] ??= [issue.message];
  }
  return { ok: false, error: { code: 'validation_failed', fieldErrors } };
}
