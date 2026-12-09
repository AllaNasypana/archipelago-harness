import { Suspense } from 'react';
import { PageHeader } from '@/components/ui/page-header';
import { ContributionList, ContributionTableFallback } from '@/features/contributions';
import { getMessages, resolveLocale } from '@/features/i18n';

/**
 * Holds the header and the list apart from the page, so a later filter navigation keeps the rows
 * mounted (`03-file-conventions/layout.md` → Query params). It reads no data.
 */
export default async function ContributionsListLayout({
  children,
  params,
}: LayoutProps<'/[locale]/contributions'>) {
  const locale = await resolveLocale(params);
  const { list: text } = getMessages(locale).contributions;

  return (
    <>
      <PageHeader title={text.heading} subtitle={text.subtitle} />
      {children}
      <Suspense fallback={<ContributionTableFallback />}>
        <ContributionList locale={locale} />
      </Suspense>
    </>
  );
}
