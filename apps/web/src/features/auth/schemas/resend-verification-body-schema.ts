import { z } from 'zod';
import { defaultLocale, locales } from '@/features/i18n/server';

/** Mirrors the api: a locale is never rejected, anything but `en` or `uk` becomes `en`. */
export const resendVerificationBodySchema = z
  .object({ locale: z.enum(locales) })
  .catch({ locale: defaultLocale });
