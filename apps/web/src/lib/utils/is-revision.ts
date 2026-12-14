const REVISION_SHAPE = /^[0-9]+$/;

export function isRevision(value: unknown): value is string {
  return typeof value === 'string' && REVISION_SHAPE.test(value);
}
