import { z } from 'zod';

export const sessionExpiredQuerySchema = z.object({
  reason: z.enum(['expired', 'replaced']).catch('expired'),
  returnTo: z.string().optional().catch(undefined),
});
