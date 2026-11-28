import { z } from 'zod';
import { defaultLocale, locales } from '@/features/i18n/server';
import { emailField } from './email-field';

export const forgotPasswordSchema = z.object({ email: emailField });

/** BFF body: a locale is never rejected, anything but `en` or `uk` becomes `en`. */
export const passwordResetBodySchema = forgotPasswordSchema.extend({
  locale: z.enum(locales).catch(defaultLocale),
});
