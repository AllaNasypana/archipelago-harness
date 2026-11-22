import { z } from 'zod';

/** NestJS owns the token's length bound; the BFF only needs a string. */
export const verifyEmailBodySchema = z.object({ token: z.string() });
