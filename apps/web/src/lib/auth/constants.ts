import 'server-only';

export const SESSION_COOKIE = '__Host-session';
export const UNVERIFIED_BANNER_COOKIE = 'unverified_banner_dismissed';
export const MAX_SESSION_SECONDS = 2_592_000;
/** The cookie outlives the row by this long, so a lapsed session is seen as `ended`, not `absent`. */
export const COOKIE_GRACE_SECONDS = 604_800;
