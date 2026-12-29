import { z } from 'zod';
import { weekSchema } from '@/lib/utils/week-schema';

export const reflectionQuerySchema = z.object({ week: weekSchema });
