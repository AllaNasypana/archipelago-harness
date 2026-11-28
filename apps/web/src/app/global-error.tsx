'use client';

import type { ComponentType } from 'react';
import { GlobalErrorDocument } from '@/components/layout/global-error-document';
import { fontVariables } from './fonts';
import './globals.css';

const GlobalError: ComponentType<{ error: unknown; retry: () => void }> = () => (
  <GlobalErrorDocument className={`${fontVariables} h-full`} />
);

export default GlobalError;
