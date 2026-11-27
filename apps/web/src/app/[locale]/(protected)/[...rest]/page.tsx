import { notFound } from 'next/navigation';
import { getMessages, resolveLocale } from '@/features/i18n';

// The page always throws, so dev cannot validate it as an instant navigation.
export const instant = false;

export async function generateMetadata({ params }: PageProps<'/[locale]/[...rest]'>) {
  return { title: getMessages(await resolveLocale(params)).notFound.pageTitle };
}

// Matches every URL no route claims; not-found.tsx renders inside the shell.
export default function UnknownPage() {
  notFound();
}
