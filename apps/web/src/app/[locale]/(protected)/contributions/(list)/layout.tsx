import { Suspense } from 'react';
import { PageHeader } from '@/components/ui/page-header';
import {
  AddContribution,
  ContributionAddAction,
  ContributionFormGate,
  ContributionList,
  ContributionListEmptyGate,
  ContributionRangeTotalGate,
  ContributionTableFallback,
} from '@/features/contributions';
import { getMessages, resolveLocale } from '@/features/i18n';

/**
 * Holds the header and the list apart from the page, so a later filter navigation keeps the rows
 * mounted (`03-file-conventions/layout.md` → Query params). Each gate reads what it shows.
 * `AddContribution` owns the open dialog above all of them, so a re-read swaps triggers and
 * blocks, never the form.
 */
export default async function ContributionsListLayout({
  children,
  params,
}: LayoutProps<'/[locale]/contributions'>) {
  const locale = await resolveLocale(params);
  const { list: text } = getMessages(locale).contributions;

  return (
    <AddContribution
      dialog={
        <Suspense fallback={null}>
          <ContributionFormGate locale={locale} />
        </Suspense>
      }
    >
      <PageHeader
        title={text.heading}
        subtitle={text.subtitle}
        actions={
          <Suspense fallback={null}>
            <ContributionAddAction locale={locale} />
          </Suspense>
        }
      />
      {children}
      <Suspense fallback={null}>
        <ContributionRangeTotalGate locale={locale} />
      </Suspense>
      <Suspense fallback={<ContributionTableFallback />}>
        <ContributionList
          locale={locale}
          empty={
            <Suspense fallback={<ContributionTableFallback />}>
              <ContributionListEmptyGate locale={locale} />
            </Suspense>
          }
        />
      </Suspense>
    </AddContribution>
  );
}
