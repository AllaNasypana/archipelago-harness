import { defaultLocale, isLocale, type Locale } from '@/features/i18n';
import type { GoogleErrorKind, GoogleFlowOrigin } from '../types';
import { recoveryDestination } from './recovery-destination';

/** The part of the `lib` flow row the destinations need: plain strings, narrowed here. */
type GoogleFlowDestinationInput = {
  origin: string;
  locale: string;
  reason: string | null;
  returnTo: string | null;
};

const ORIGINS: readonly string[] = ['login', 'register', 'session-expired'];

function localeOf(flow: GoogleFlowDestinationInput): Locale {
  return isLocale(flow.locale) ? flow.locale : defaultLocale;
}

function originOf(flow: GoogleFlowDestinationInput): GoogleFlowOrigin {
  return ORIGINS.includes(flow.origin) ? (flow.origin as GoogleFlowOrigin) : 'login';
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
