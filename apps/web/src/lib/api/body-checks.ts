import 'server-only';

export const isCount = (value: unknown): value is number =>
  Number.isInteger(value) && (value as number) >= 0;

/** A share is a finite number when time is tracked and `null` when it is not (BR-025). */
export const isShare = (value: unknown, hasTime: boolean): value is number | null =>
  hasTime ? typeof value === 'number' && Number.isFinite(value) : value === null;
