import { z } from 'zod';
import type { WizardProjectParam, WizardQuery } from '../types';

/** One non-empty value is an id; an empty or repeated one is invalid (`.catch`, pattern 04). */
const projectSchema = z
  .string()
  .min(1)
  .transform((id): WizardProjectParam => ({ kind: 'id', id }))
  .optional()
  .catch({ kind: 'invalid' });

export function wizardProjectParam(query: WizardQuery): WizardProjectParam {
  return projectSchema.parse(query.project) ?? { kind: 'none' };
}
