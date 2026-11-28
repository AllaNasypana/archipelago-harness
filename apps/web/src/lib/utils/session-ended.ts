export const SESSION_ENDED_CODES = ['session_invalid', 'session_expired'] as const;
/** BFF-only: the request carried no session cookie. */
export const SESSION_MISSING_CODE = 'session_missing';

export function isSessionEndedCode(code: unknown): code is (typeof SESSION_ENDED_CODES)[number] {
  return SESSION_ENDED_CODES.some((ended) => ended === code);
}

export type SessionEndedCode = (typeof SESSION_ENDED_CODES)[number];
