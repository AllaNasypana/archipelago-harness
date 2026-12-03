import { z } from 'zod';
import { descriptionField, nameField, priorityField } from '@/lib/utils/form-fields';

export const createProjectSchema = z.object({
  name: nameField,
  priority: priorityField,
  description: descriptionField,
});

/** BFF body: an absent or `null` description is blank; unknown keys (`workspaceId`) are stripped. */
export const createProjectRequestSchema = z.object({
  name: nameField,
  priority: priorityField,
  description: z.preprocess((value) => value ?? '', descriptionField),
});
