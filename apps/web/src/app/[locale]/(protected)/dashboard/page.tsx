import { requireAccount, UnverifiedBannerGate } from '@/features/auth';
import { getMessages, resolveLocale } from '@/features/i18n';

// The page awaits the `requireAccount` verdict before any markup (web-patterns §6), so a navigation
// into it blocks on the session by design; this opts it out of instant-navigation validation.
export const instant = false;

type DashboardPageProps = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: DashboardPageProps) {
  return { title: getMessages(await resolveLocale(params)).dashboard.pageTitle };
}

export default async function DashboardPage({ params }: DashboardPageProps) {
  const locale = await resolveLocale(params);
  await requireAccount(locale);
  const { dashboard } = getMessages(locale);

  return (
    <>
      <h1 className="page-title" tabIndex={-1}>
        {dashboard.heading}
      </h1>
      <p className="page-subtitle">{dashboard.placeholder}</p>
      <UnverifiedBannerGate locale={locale} />
    </>
  );
}
