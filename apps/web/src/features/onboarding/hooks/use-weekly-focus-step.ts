'use client';

import { useRouter } from 'next/navigation';
import { useRef } from 'react';
import { useI18n } from '@/features/i18n';
import { useMountEffect } from '@/hooks/use-mount-effect';

/**
 * The step ends in the Dashboard, replacing itself so Back never reopens it. A Confirm that
 * lands after the user left the step navigates nowhere. A refused Goal keeps the step as it is,
 * and a discard follows the link that asked: neither navigates here.
 */
export function useWeeklyFocusStep() {
  const { locale } = useI18n();
  const router = useRouter();
  const isShown = useRef(true);

  useMountEffect(() => {
    isShown.current = true;
    return () => {
      isShown.current = false;
    };
  });

  function toDashboard() {
    if (isShown.current) router.replace(`/${locale}/dashboard`);
  }

  return {
    onConfirmed: toDashboard,
    onPlanExists: toDashboard,
    onGoalsRefused() {},
    onDiscard() {},
  };
}
