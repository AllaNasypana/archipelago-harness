import { formatInteger, formatMessage, getMessages, type Locale } from '@/features/i18n';
import { NeedsReviewBadge } from '@/components/ui/needs-review-badge';

type PlanVersionBadgesProps = { version: number; needsReview: boolean; locale: Locale };

/** The version badge of the Current plan and, when the api marks the plan, Needs Review. */
export function PlanVersionBadges({ version, needsReview, locale }: PlanVersionBadgesProps) {
  const text = getMessages(locale).focus.plan;

  return (
    <>
      <span className="badge badge-accent numeric">
        {version === 1
          ? text.versionOriginal
          : formatMessage(text.versionCurrent, { version: formatInteger(locale, version) })}
      </span>
      {needsReview ? <NeedsReviewBadge label={text.needsReview} /> : null}
    </>
  );
}
