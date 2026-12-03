import { z } from 'zod';
import { PROJECT_VERSION_MAX } from '../constants';
import { descriptionField, nameField, priorityField } from '@/lib/utils/form-fields';

/** The Create fields, not a fork (PRJ-AC-017); `version` is a prop of the form, not a field. */
export const updateProjectSchema = z.object({
  name: nameField,
  priority: priorityField,
  description: descriptionField,
});

/** BFF body: an absent or `null` description is blank; unknown keys (`workspaceId`) are stripped. */
export const updateProjectRequestSchema = z.object({
  name: nameField,
  priority: priorityField,
  description: z.preprocess((value) => value ?? '', descriptionField),
  version: z.number().int().min(1).max(PROJECT_VERSION_MAX),
});
