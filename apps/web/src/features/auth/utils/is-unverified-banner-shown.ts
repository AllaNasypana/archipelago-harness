/** The banner shows only for a known Unverified account whose dismissal is not recorded (F9). */
export function isUnverifiedBannerShown(
  account: { emailVerified: boolean } | null,
  isDismissed: boolean,
): boolean {
  return account?.emailVerified === false && !isDismissed;
}
