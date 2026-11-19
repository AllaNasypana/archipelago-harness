import { getMessages, resolveLocale } from '@/features/i18n';

type PrivacyPageProps = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: PrivacyPageProps) {
  return { title: getMessages(await resolveLocale(params)).legal.privacy.pageTitle };
}

export default async function PrivacyPage({ params }: PrivacyPageProps) {
  const { legal } = getMessages(await resolveLocale(params));

  return (
    <div className="text-center">
      <h1 className="page-title">{legal.privacy.heading}</h1>
      <p className="page-subtitle">{legal.inPreparation}</p>
    </div>
  );
}
