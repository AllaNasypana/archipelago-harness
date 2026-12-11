import { getMessages, type Locale } from '@/features/i18n';

export function VerifyEmailFallback({ locale }: { locale: Locale }) {
  return (
    <p role="status" className="page-subtitle text-center">
      {getMessages(locale).common.loading}
    </p>
  );
}
