import type { ReactElement } from 'react';
import { Banner } from '@/components/ui/banner';
import { formatDateTime, formatMessage, getMessages, type Locale } from '@/features/i18n';

type FinalizedBannerProps = { locale: Locale; finalizedAt: string; timeZone: string };

/** When the week was finalized, in its own timezone. */
export function FinalizedBanner({
  locale,
  finalizedAt,
  timeZone,
}: FinalizedBannerProps): ReactElement {
  const { focus, reflections } = getMessages(locale);

  return (
    <Banner
      tone="info"
      title={focus.page.finalizedBanner.title}
      description={formatMessage(reflections.week.finalizedDescription, {
        time: formatDateTime(locale, finalizedAt, timeZone),
      })}
    />
  );
}
