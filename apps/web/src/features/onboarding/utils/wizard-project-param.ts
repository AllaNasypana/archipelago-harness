import { z } from 'zod';
import type { WizardProjectParam, WizardQuery } from '../types';

/** One non-empty value is an id; an empty or repeated one is invalid (`.catch`, pattern 04). */
const idSchema = z
  .string()
  .min(1)
  .transform((id): WizardProjectParam => ({ kind: 'id', id }))
  .optional()
  .catch({ kind: 'invalid' });

const idParam = (value: WizardQuery[string]): WizardProjectParam =>
  idSchema.parse(value) ?? { kind: 'none' };

export const wizardProjectParam = (query: WizardQuery) => idParam(query.project);

export const wizardGoalParam = (query: WizardQuery) => idParam(query.goal);
