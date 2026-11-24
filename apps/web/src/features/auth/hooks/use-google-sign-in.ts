'use client';

import { useEffect, useRef, useState } from 'react';
import { useI18n } from '@/features/i18n';
import type { GoogleSignInOrigin } from '../types';
import { browserTimeZone } from '../utils/browser-time-zone';
import { googleStartPath } from '../utils/google-start-path';

export function useGoogleSignIn({ from, reason, returnTo }: GoogleSignInOrigin) {
  const { locale } = useI18n();
  const [isRedirecting, setIsRedirecting] = useState(false);
  const isLocked = useRef(false);

  useEffect(() => {
    // A page restored from the back-forward cache keeps its state, but the navigation is over.
    function handlePageShow(event: PageTransitionEvent) {
      if (!event.persisted) return;
      isLocked.current = false;
      setIsRedirecting(false);
    }
    window.addEventListener('pageshow', handlePageShow);
    return () => window.removeEventListener('pageshow', handlePageShow);
  }, []);

  function start() {
    if (isLocked.current) return;
    isLocked.current = true;
    setIsRedirecting(true);
    window.location.assign(
      googleStartPath({ from, locale, timeZone: browserTimeZone(), reason, returnTo }),
    );
  }

  return { isRedirecting, start };
}
