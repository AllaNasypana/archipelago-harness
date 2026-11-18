export const PUBLIC_PATHS = ['/', '/login', '/register', '/session-expired'] as const;
export const AUTH_PATHS = ['/login', '/register', '/session-expired'] as const;
/** Request header the proxy sets so a server render knows the path the browser asked for. */
export const RETURN_TO_HEADER = 'x-return-to';
/** Same-origin channel that tells the other tabs to leave the signed-in area. */
export const SIGNED_OUT_CHANNEL = 'archipelago-session';
export const SIGNED_OUT_MESSAGE = 'signed-out';
