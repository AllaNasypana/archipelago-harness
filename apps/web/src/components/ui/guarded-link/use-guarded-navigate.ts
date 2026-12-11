import { useRouter } from 'next/navigation';
import { useLeaveGuard } from '@/hooks/use-leave-guard';

/** Click handler for a guarded link: while the guard is armed, holds the navigation until the user discards. */
export function useGuardedNavigate(href: string): (event: { preventDefault(): void }) => void {
  const guard = useLeaveGuard();
  const router = useRouter();

  return (event) => {
    if (!guard.isArmed()) return;
    event.preventDefault();
    guard.request(() => router.push(href));
  };
}
