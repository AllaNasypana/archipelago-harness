import { Layers, Plus } from 'lucide-react';
import type { JSX } from 'react';
import { ButtonLink } from '@/components/ui/button-link';
import { StateBlock } from '@/components/ui/state-block';
import { getMessages, type Locale } from '@/features/i18n';

/** Replaces the form when there is no Active Project to create a Goal in (BR-009). */
export function CreateGoalNoProjects({ locale }: { locale: Locale }): JSX.Element {
  const { noProjects: text } = getMessages(locale).goals.create;

  return (
    <StateBlock
      icon={Layers}
      tone="bg-primary-soft text-primary"
      title={text.title}
      text={text.text}
      action={
        <ButtonLink href={`/${locale}/projects/create`}>
          <Plus aria-hidden="true" className="size-4" />
          {text.action}
        </ButtonLink>
      }
    />
  );
}
