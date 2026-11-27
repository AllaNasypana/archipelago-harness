'use client';

import type { ComponentType } from 'react';
import { AppErrorBoundary } from '@/components/layout/app-error-boundary';

const LocaleError: ComponentType<{ error: unknown; retry: () => void }> = () => (
  <AppErrorBoundary />
);

export default LocaleError;
