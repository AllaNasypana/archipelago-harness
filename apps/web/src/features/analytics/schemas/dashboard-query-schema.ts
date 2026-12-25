import { z } from 'zod';
import { DASHBOARD_PERIODS } from '../constants';

/** `undefined` is no period; `null` is any other value (replaced with no api call). */
const periodSchema = z
  .unknown()
  .transform((value) =>
    value === undefined
      ? undefined
      : (DASHBOARD_PERIODS.find((period) => period === value) ?? null),
  )
  .optional();

export const dashboardQuerySchema = z.object({ period: periodSchema });
