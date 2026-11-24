export interface ErrorDescription {
  errorClass: string;
  errorCode: string;
}

const CLASS = /^[A-Za-z][A-Za-z0-9_]{0,79}$/;
const CODE = /^[A-Z][A-Z0-9_]{0,59}$/;

function stringProperty(error: object, key: string): unknown {
  return (error as Record<string, unknown>)[key];
}

/**
 * Identifier-only description of a failure. It never reads `message`, `stack` or `cause`, which
 * may carry an address, a link or a token (AGENTS.md §7).
 */
export function describeError(error: unknown): ErrorDescription {
  if (!(error instanceof Error)) {
    return { errorClass: 'NonError', errorCode: 'UNKNOWN' };
  }
  const name = error.name;
  const code = stringProperty(error, 'code');
  const responseCode = stringProperty(error, 'responseCode');

  let errorCode = 'UNKNOWN';
  if (typeof code === 'string' && CODE.test(code)) {
    errorCode = code;
  } else if (
    typeof responseCode === 'number' &&
    Number.isInteger(responseCode) &&
    responseCode >= 100 &&
    responseCode <= 599
  ) {
    errorCode = String(responseCode);
  }

  return {
    errorClass: typeof name === 'string' && CLASS.test(name) ? name : 'Error',
    errorCode,
  };
}

export function lastErrorOf(description: ErrorDescription): string {
  return `${description.errorClass}:${description.errorCode}`;
}
