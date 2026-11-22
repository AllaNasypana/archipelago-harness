import { z } from 'zod';

/** The token is passed through unchanged; a missing, empty or repeated value becomes `undefined`. */
export const verifyEmailQuerySchema = z.object({
  token: z.string().min(1).optional().catch(undefined),
});
