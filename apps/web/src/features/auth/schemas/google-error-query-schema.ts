import { z } from 'zod';

export const googleErrorQuerySchema = z.object({
  'google-error': z.enum(['failed', 'rate-limited']).optional().catch(undefined),
});
