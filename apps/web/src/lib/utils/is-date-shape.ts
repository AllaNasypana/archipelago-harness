const DATE_SHAPE = /^\d{4}-\d{2}-\d{2}$/;

/** The `YYYY-MM-DD` shape only; whether it is a real day is the api's to say. */
export function isDateShape(value: unknown): value is string {
  return typeof value === 'string' && DATE_SHAPE.test(value);
}
