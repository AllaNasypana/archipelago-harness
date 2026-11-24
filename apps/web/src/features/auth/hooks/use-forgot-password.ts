'use client';

import { useEffect, useRef, useState } from 'react';

/** The email lives in memory only: never in the URL or a storage (C1). */
export function useForgotPassword() {
  const [email, setEmail] = useState('');
  const [isSent, setIsSent] = useState(false);
  const headingRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    if (isSent) headingRef.current?.focus();
  }, [isSent]);

  function handleSent(sentEmail: string) {
    setEmail(sentEmail);
    setIsSent(true);
  }

  function handleChangeEmail() {
    setIsSent(false);
  }

  return { email, isSent, headingRef, handleSent, handleChangeEmail };
}
