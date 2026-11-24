export const PUBLIC_PATHS = [
  '/',
  '/login',
  '/register',
  '/session-expired',
  '/terms',
  '/privacy',
  '/verify-email',
  '/forgot-password',
  '/reset-password',
] as const;
export const AUTH_PATHS = ['/login', '/register', '/session-expired', '/forgot-password'] as const;
/** Request header the proxy sets so a server render knows the path the browser asked for. */
export const RETURN_TO_HEADER = 'x-return-to';
/** Same-origin channel between the tabs of one browser; `SessionMessage` lists what it carries. */
export const SESSION_CHANNEL = 'archipelago-session';
export const SIGNED_OUT_MESSAGE = 'signed-out';
export const EMAIL_VERIFIED_MESSAGE = 'email-verified';
/** The five form fields, in tab order; the BFF and the form report errors for these only. */
export const REGISTER_FIELDS = [
  'fullName',
  'email',
  'password',
  'passwordConfirmation',
  'acceptTerms',
] as const;
/** WHATWG `type=email` pattern, copied from the US-01-03-api spec "Request DTO" so both sides agree. */
export const EMAIL_PATTERN =
  /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)*$/;
/** BR-004: the wait the countdown starts from after an accepted resend. */
export const RESEND_COOLDOWN_SECONDS = 60;
/** The Email card heading: the focus target after `409`, found again once the page is refreshed. */
export const ACCOUNT_EMAIL_HEADING_ID = 'account-email-heading';
/** The Google button's id: the focus target after the Google alert is dismissed. */
export const GOOGLE_BUTTON_ID = 'google-sign-in-button';

/** The pages that can start a Google flow; `GoogleFlowOrigin` is derived from this list. */
export const GOOGLE_FLOW_ORIGINS = ['login', 'register', 'session-expired'] as const;
