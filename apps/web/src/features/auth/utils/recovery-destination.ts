import { swapLocale, type Locale } from '@/features/i18n';
import { internalReturnPath } from './internal-return-path';
import { isAuthPath } from './session-paths';

/** Where to go after signing in on Session Expired; any rejected `returnTo` leads to Dashboard. */
export function recoveryDestination(returnTo: string | undefined, locale: Locale): string {
  const dashboard = `/${locale}/dashboard`;
  if (returnTo === undefined || returnTo.includes('\\')) return dashboard;

  const path = internalReturnPath(returnTo);
  if (path === null) return dashboard;

  const queryStart = path.indexOf('?');
  const pathname = queryStart === -1 ? path : path.slice(0, queryStart);
  const search = queryStart === -1 ? '' : path.slice(queryStart);
  if (isRedirectChain(pathname, search)) return dashboard;

  return swapLocale(pathname, locale) + search;
}

/** Auth pages and a nested `returnTo` would send the user round again. */
function isRedirectChain(pathname: string, search: string): boolean {
  const withoutLocale = `/${pathname.split('/').slice(2).join('/')}`;
  const normalized = withoutLocale.length > 1 ? withoutLocale.replace(/\/$/, '') : withoutLocale;
  return isAuthPath(normalized) || new URLSearchParams(search).has('returnTo');
}
