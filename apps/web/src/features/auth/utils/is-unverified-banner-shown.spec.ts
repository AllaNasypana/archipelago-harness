import { isUnverifiedBannerShown } from './is-unverified-banner-shown';

describe('isUnverifiedBannerShown', () => {
  it('shows for an Unverified account that has not dismissed (AC-1)', () => {
    expect(isUnverifiedBannerShown({ emailVerified: false }, false)).toBe(true);
  });

  it('hides for an Unverified account that dismissed (AC-2)', () => {
    expect(isUnverifiedBannerShown({ emailVerified: false }, true)).toBe(false);
  });

  it.each([[false], [true]])(
    'hides for a Verified account when dismissed is %s (AC-3)',
    (isDismissed) => {
      expect(isUnverifiedBannerShown({ emailVerified: true }, isDismissed)).toBe(false);
    },
  );

  it.each([[false], [true]])(
    'hides for a failed account read when dismissed is %s (AC-3)',
    (isDismissed) => {
      expect(isUnverifiedBannerShown(null, isDismissed)).toBe(false);
    },
  );
});
