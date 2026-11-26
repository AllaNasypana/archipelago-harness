import type { BffError } from '@/types/bff-error';
import { CREATE_PROJECT_FIELDS } from '../constants';
import { createProjectRequestSchema } from '../schemas/create-project-schema';
import type { CreateProjectValues } from '../types';

/** Validates and rebuilds the request body from the three known keys only (AC-6). */
export function parseCreateProjectBody(
  json: unknown,
): { ok: true; data: CreateProjectValues } | { ok: false; error: BffError } {
  const result = createProjectRequestSchema.safeParse(json);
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
