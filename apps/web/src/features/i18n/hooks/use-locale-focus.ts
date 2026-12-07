import { useRef, type RefObject } from 'react';
import { useMountEffect } from '@/hooks/use-mount-effect';
import type { LocaleControl } from '../types';
import { takeLocaleFocus } from '../utils/pending-locale-focus';
import { useI18n } from './use-i18n';

/** Focuses the returned element on mount when a locale switch marked this kind and locale. */
export function useLocaleFocus(kind: LocaleControl): RefObject<HTMLButtonElement | null> {
  const { locale } = useI18n();
  const ref = useRef<HTMLButtonElement | null>(null);

  useMountEffect(() => {
    if (takeLocaleFocus({ kind, locale })) ref.current?.focus();
  });

  return ref;
}
