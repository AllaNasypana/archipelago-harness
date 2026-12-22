import { registerDecorator } from 'class-validator';
import {
  MAX_PLANNED_ATTENTION,
  MAX_TOTAL_PLANNED_ATTENTION,
  MIN_PLANNED_ATTENTION,
} from '../domain/weekly-plan.js';

function allocationOf(item: unknown): number {
  const value = (item as { plannedAttention?: unknown } | null)
    ?.plannedAttention;
  return Number.isInteger(value) &&
    (value as number) >= MIN_PLANNED_ATTENTION &&
    (value as number) <= MAX_PLANNED_ATTENTION
    ? (value as number)
    : 0;
}

/**
 * Registered as `maxTotal`, so the `fieldErrors` code is `max_total` (BR-019). Only the
 * `plannedAttention` values that pass their own rule are summed, and a non-array passes: those
 * rules report themselves.
 */
export function MaxPlannedAttentionTotal(): PropertyDecorator {
  return (target, propertyName) =>
    registerDecorator({
      name: 'maxTotal',
      target: target.constructor,
      propertyName: propertyName as string,
      validator: {
        validate: (value: unknown) =>
          !Array.isArray(value) ||
          value.reduce<number>((sum, item) => sum + allocationOf(item), 0) <=
            MAX_TOTAL_PLANNED_ATTENTION,
      },
    });
}
