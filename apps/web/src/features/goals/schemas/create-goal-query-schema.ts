import { z } from 'zod';

/**
 * The `projectId` of the Create Goal URL. Absent stays `undefined`; a present value that is not
 * one string (a repeated key) becomes `''`, which no Project has, so it is never "no value".
 */
export const createGoalQuerySchema = z.object({ projectId: z.string().optional().catch('') });
