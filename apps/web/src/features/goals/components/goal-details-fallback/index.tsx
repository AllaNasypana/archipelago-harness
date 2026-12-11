import { DetailsSkeleton } from '@/components/ui/details-skeleton';

/** Mockup 09 Loading: header, Details card, Progress card with its bar, Contributions card. */
export function GoalDetailsFallback() {
  return (
    <DetailsSkeleton
      header={['h-4 w-16', 'h-8 w-72 max-w-full']}
      cards={[
        ['h-5 w-24', 'h-4 w-48', 'h-4 w-full max-w-md', 'h-4 w-40'],
        ['h-5 w-20', 'h-2 w-full max-w-md'],
        ['h-5 w-28', 'h-4 w-48', 'h-4 w-full', 'h-4 w-full'],
      ]}
    />
  );
}
