'use client';

import { useDashboardRead } from '../../hooks/use-dashboard-read';
import type { DashboardRead } from '../../types';

type DashboardReadReporterProps = { read: DashboardRead };

export function DashboardReadReporter({ read }: DashboardReadReporterProps): null {
  useDashboardRead(read);
  return null;
}
