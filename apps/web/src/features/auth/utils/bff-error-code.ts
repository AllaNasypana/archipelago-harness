/** The `code` of a BFF error body, or `undefined` when the body is not an object. */
export function bffErrorCode(body: unknown): unknown {
  return typeof body === 'object' && body !== null
    ? (body as Record<string, unknown>).code
    : undefined;
}
