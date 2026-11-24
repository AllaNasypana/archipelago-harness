'use client';

import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { EMAIL_VERIFIED_MESSAGE } from '../constants';
import { onSessionMessage } from '../utils/session-channel';

/** Re-renders the page from the server when another tab verifies the email. */
export function useEmailVerifiedRefresh(): void {
  const router = useRouter();

  useEffect(() => onSessionMessage(EMAIL_VERIFIED_MESSAGE, () => router.refresh()), [router]);
}
