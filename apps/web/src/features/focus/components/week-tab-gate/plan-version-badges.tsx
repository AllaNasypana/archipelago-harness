import { TriangleAlert } from 'lucide-react';
import { formatInteger, formatMessage, getMessages, type Locale } from '@/features/i18n';

type PlanVersionBadgesProps = { version: number; needsReview: boolean; locale: Locale };

/** The version badge of the Current plan and, when its total is below 100, Needs Review. */
export function PlanVersionBadges({ version, needsReview, locale }: PlanVersionBadgesProps) {
  const text = getMessages(locale).focus.plan;

  return (
    <>
      <span className="badge badge-accent numeric">
        {version === 1
          ? text.versionOriginal
          : formatMessage(text.versionCurrent, { version: formatInteger(locale, version) })}
      </span>
      {needsReview ? (
        <span className="badge badge-warning">
          <TriangleAlert aria-hidden="true" className="size-3" />
          {text.needsReview}
        </span>
      ) : null}
    </>
  );
}
