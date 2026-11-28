import { defaultLocale, isLocale, type Locale } from '@/features/i18n/server';
import { GOOGLE_FLOW_ORIGINS } from '../constants';
import type { GoogleErrorKind, GoogleFlowDestinationInput, GoogleFlowOrigin } from '../types';
import { recoveryDestination } from './recovery-destination';

function localeOf(flow: GoogleFlowDestinationInput): Locale {
  return isLocale(flow.locale) ? flow.locale : defaultLocale;
}

function isGoogleFlowOrigin(value: string): value is GoogleFlowOrigin {
  return (GOOGLE_FLOW_ORIGINS as readonly string[]).includes(value);
}

function originOf(flow: GoogleFlowDestinationInput): GoogleFlowOrigin {
  return isGoogleFlowOrigin(flow.origin) ? flow.origin : 'login';
}

export function googleSuccessPath(flow: GoogleFlowDestinationInput, isNewAccount: boolean): string {
  const locale = localeOf(flow);
  if (isNewAccount) return `/${locale}/welcome`;
  if (originOf(flow) === 'session-expired') {
    return recoveryDestination(flow.returnTo ?? undefined, locale);
  }
  return `/${locale}/dashboard`;
}

export function googleFailurePath(
  flow: GoogleFlowDestinationInput | null,
  kind: GoogleErrorKind,
  cookieLocale: Locale,
): string {
  const params = new URLSearchParams();
  if (flow === null) {
    params.set('google-error', kind);
    return `/${cookieLocale}/login?${params}`;
  }

  const origin = originOf(flow);
  if (origin === 'session-expired') {
    if (flow.reason !== null) params.set('reason', flow.reason);
    if (flow.returnTo !== null) params.set('returnTo', flow.returnTo);
  }
  params.set('google-error', kind);
  return `/${localeOf(flow)}/${origin}?${params}`;
}
