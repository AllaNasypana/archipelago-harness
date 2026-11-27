import type { BffError } from '@/types/bff-error';
import { CREATE_PROJECT_FIELDS } from '../constants';
import { updateProjectRequestSchema } from '../schemas/update-project-schema';
import type { UpdateProjectValues } from '../types';

/** Validates and rebuilds the request body from the four known keys only; a bad `version` has no field error. */
export function parseUpdateProjectBody(
  json: unknown,
): { ok: true; data: UpdateProjectValues & { version: number } } | { ok: false; error: BffError } {
  const result = updateProjectRequestSchema.safeParse(json);
  if (result.success) return { ok: true, data: result.data };

  const fieldErrors: Record<string, string[]> = {};
  for (const issue of result.error.issues) {
    const field = issue.path[0];
    if (
      typeof field !== 'string' ||
      !(CREATE_PROJECT_FIELDS as readonly string[]).includes(field)
    ) {
      return { ok: false, error: { code: 'validation_failed' } };
    }
    fieldErrors[field] ??= [issue.message];
  }
  return { ok: false, error: { code: 'validation_failed', fieldErrors } };
}
