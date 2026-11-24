import 'server-only';

export const SESSION_COOKIE = '__Host-session';
export const UNVERIFIED_BANNER_COOKIE = 'unverified_banner_dismissed';
export const MAX_SESSION_SECONDS = 2_592_000;
/** The cookie outlives the row by this long, so a lapsed session is seen as `ended`, not `absent`. */
export const COOKIE_GRACE_SECONDS = 604_800;
export const GOOGLE_FLOW_COOKIE = '__Host-google-flow';
/** How long a Google flow row and its cookie live (US-01-11-web AC-7). */
export const GOOGLE_FLOW_SECONDS = 600;
