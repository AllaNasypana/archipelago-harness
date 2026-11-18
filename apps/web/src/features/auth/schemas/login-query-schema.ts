import { z } from 'zod';

export const loginQuerySchema = z.object({
  'signed-out': z.literal('1').optional().catch(undefined),
});
