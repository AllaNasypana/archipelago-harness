import { Suspense } from 'react';
import { UnverifiedBannerGate } from '@/features/auth';
import { resolveLocale } from '@/features/i18n';

// A layout is not rendered again when only the query changes: a period change neither re-reads
// the account nor brings a dismissed banner back.
export default async function DashboardLayout({
  children,
  params,
}: LayoutProps<'/[locale]/dashboard'>) {
  const locale = await resolveLocale(params);

  return (
    <div className="page-column">
      <Suspense fallback={null}>
        <UnverifiedBannerGate locale={locale} />
      </Suspense>
      {children}
    </div>
  );
}
