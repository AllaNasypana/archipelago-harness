import { getMessages, resolveLocale } from '@/features/i18n';

export async function generateMetadata({ params }: PageProps<'/[locale]/contributions'>) {
  return { title: getMessages(await resolveLocale(params)).contributions.list.pageTitle };
}

/** The header and the list belong to the group layout; this is the slot of the filter bar of a later story. */
export default async function ContributionsPage({ params }: PageProps<'/[locale]/contributions'>) {
  await resolveLocale(params);
  return null;
}
