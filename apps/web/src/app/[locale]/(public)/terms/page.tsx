import { getMessages, resolveLocale } from '@/features/i18n';

type TermsPageProps = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: TermsPageProps) {
  return { title: getMessages(await resolveLocale(params)).legal.terms.pageTitle };
}

export default async function TermsPage({ params }: TermsPageProps) {
  const { legal } = getMessages(await resolveLocale(params));

  return (
    <div className="text-center">
      <h1 className="page-title">{legal.terms.heading}</h1>
      <p className="page-subtitle">{legal.inPreparation}</p>
    </div>
  );
}
