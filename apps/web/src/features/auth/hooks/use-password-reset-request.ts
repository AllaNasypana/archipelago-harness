'use client';

import { useMutation } from '@tanstack/react-query';
import { useI18n } from '@/features/i18n';
import { postPasswordReset } from '../requests/post-password-reset';

/** The one request path of the page: the form and Resend both send the locale through it. */
export function usePasswordResetRequest() {
  const { locale } = useI18n();
  return useMutation({ mutationFn: (email: string) => postPasswordReset({ email, locale }) });
}
