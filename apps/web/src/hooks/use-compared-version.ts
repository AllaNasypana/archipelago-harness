'use client';

import { useState } from 'react';
import type { UseComparedVersion } from '@/types/compared-version';

/**
 * Whether the Original version is compared, Current at first; page state, not the URL
 * (US-06-11-web AC-2).
 */
export function useComparedVersion(): UseComparedVersion {
  const [isOriginal, select] = useState(false);
  return { isOriginal, select };
}
