export const PUBLIC_PATHS = ['/', '/login', '/register', '/session-expired'] as const;
export const AUTH_PATHS = ['/login', '/register', '/session-expired'] as const;
/** Request header the proxy sets so a server render knows the path the browser asked for. */
export const RETURN_TO_HEADER = 'x-return-to';
