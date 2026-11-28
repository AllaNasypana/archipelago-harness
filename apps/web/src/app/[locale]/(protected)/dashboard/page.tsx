import { Suspense } from 'react';
import { UnverifiedBannerGate } from '@/features/auth';
import { getMessages, resolveLocale } from '@/features/i18n';

type DashboardPageProps = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: DashboardPageProps) {
  return { title: getMessages(await resolveLocale(params)).dashboard.pageTitle };
}

export default async function DashboardPage({ params }: DashboardPageProps) {
  const locale = await resolveLocale(params);
  const { dashboard } = getMessages(locale);

  return (
    <>
      <h1 className="page-title" tabIndex={-1}>
        {dashboard.heading}
      </h1>
      <p className="page-subtitle">{dashboard.placeholder}</p>
      <Suspense fallback={null}>
        <UnverifiedBannerGate locale={locale} />
      </Suspense>
    </>
  );
}
