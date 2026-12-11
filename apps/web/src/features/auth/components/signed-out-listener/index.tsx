'use client';

import { useSignedOutListener } from '../../hooks/use-signed-out-listener';

export function SignedOutListener() {
  useSignedOutListener();
  return null;
}
