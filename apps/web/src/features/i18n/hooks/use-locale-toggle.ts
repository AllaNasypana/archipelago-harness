'use client';

import { usePathname, useRouter } from 'next/navigation';
import { useLeaveGuard } from '@/hooks/use-leave-guard';
import { setLocaleCookie } from '../actions/set-locale-cookie';
import { locales } from '../constants';
import type { Locale, LocaleControl, LocaleOption } from '../types';
import { formatMessage } from '../utils/format-message';
import { swapLocale } from '../utils/locale';
import { markLocaleFocus } from '../utils/pending-locale-focus';
import { useI18n } from './use-i18n';
import { useLocaleFocus } from './use-locale-focus';

export function useLocaleToggle(kind: LocaleControl) {
  const { locale: current, messages } = useI18n();
  const pathname = usePathname();
  const router = useRouter();
  const { request } = useLeaveGuard();
  const focusRef = useLocaleFocus(kind);

  const options: LocaleOption[] = locales.map((locale) => ({
    locale,
    label: messages.localeToggle[locale],
    isActive: locale === current,
  }));

  async function select(next: Locale) {
    try {
      await setLocaleCookie(next);
    } catch {
      // The URL prefix still switches the page; only the remembered choice is lost.
    }
    markLocaleFocus({ kind, locale: next });
    router.push(swapLocale(pathname, next) + window.location.search);
  }

  function handleSelect(next: Locale) {
    if (next === current) return;
    request(() => void select(next));
  }

  const activeLabel = messages.localeToggle[current];
  const menuName = formatMessage(messages.localeToggle.menu, { language: activeLabel });

  return {
    label: messages.localeToggle.label,
    activeLabel,
    menuName,
    options,
    handleSelect,
    focusRef,
  };
}
