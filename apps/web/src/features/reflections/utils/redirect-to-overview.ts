import 'server-only';
import { redirect, RedirectType } from 'next/navigation';
import type { Locale } from '@/features/i18n';
import { reflectionHref } from './reflection-href';

/** A week that cannot be shown is replaced by the overview, with no message. */
export function redirectToOverview(locale: Locale): never {
  redirect(reflectionHref(locale), RedirectType.replace);
}
