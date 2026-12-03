import { Pencil } from 'lucide-react';
import { ButtonLink } from '@/components/ui/button-link';
import { getMessages, type Locale } from '@/features/i18n';

type GoalEditLinkProps = { locale: Locale; id: string };

export function GoalEditLink({ locale, id }: GoalEditLinkProps) {
  return (
    <ButtonLink href={`/${locale}/goals/${id}/edit`} variant="outline">
      <Pencil aria-hidden="true" className="size-4" />
      {getMessages(locale).goals.details.edit}
    </ButtonLink>
  );
}
