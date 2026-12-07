import { Suspense } from 'react';
import { GoalList, GoalTableFallback } from '@/features/goals';
import { resolveLocale } from '@/features/i18n';

/**
 * Holds the list apart from the page: a filter navigation re-runs the page but not this layout, so
 * the list's rows stay mounted and only its key changes (`03-file-conventions/layout.md` → Query params).
 */
export default async function GoalsListLayout({
  children,
  params,
}: LayoutProps<'/[locale]/goals'>) {
  const locale = await resolveLocale(params);

  return (
    <>
      {children}
      <Suspense fallback={<GoalTableFallback />}>
        <GoalList locale={locale} />
      </Suspense>
    </>
  );
}
