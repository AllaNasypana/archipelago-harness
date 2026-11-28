import { z } from 'zod';
import { defaultLocale, isLocale } from '@/features/i18n/server';
import { GOOGLE_FLOW_ORIGINS } from '../constants';
import type { GoogleStartQuery } from '../types';

const MAX_TIME_ZONE_UNITS = 64;

/** Every field falls back, so the route never fails on a hand-edited URL. */
export const googleStartQuerySchema = z
  .object({
    from: z.enum(GOOGLE_FLOW_ORIGINS).catch('login'),
    locale: z.string().refine(isLocale).catch(defaultLocale),
    // A BFF storage bound for the `time_zone` column, in UTF-16 units; NestJS resolves the zone itself.
    timeZone: z
      .string()
      .refine((value) => value.length >= 1 && value.length <= MAX_TIME_ZONE_UNITS)
      .optional()
      .catch(undefined),
    reason: z.enum(['expired', 'replaced']).optional().catch(undefined),
    returnTo: z.string().optional().catch(undefined),
  })
  .transform(({ from, locale, timeZone, reason, returnTo }): GoogleStartQuery => {
    const isRecovery = from === 'session-expired';
    return {
      from,
      locale,
      ...(timeZone === undefined ? {} : { timeZone }),
      ...(isRecovery && reason !== undefined ? { reason } : {}),
      ...(isRecovery && returnTo !== undefined ? { returnTo } : {}),
    };
  });
