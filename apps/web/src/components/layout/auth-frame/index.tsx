import type { ReactNode } from 'react';
import { cn } from '@/lib/utils/cn';

export type AuthFrameProps = {
  logo: ReactNode;
  toggle?: ReactNode;
  /** The wide card of the onboarding wizard. */
  isWide?: boolean;
  /** Sits beside the logo; without it the logo is centered. */
  headerAction?: ReactNode;
  children: ReactNode;
};

export function AuthFrame({ logo, toggle, isWide, headerAction, children }: AuthFrameProps) {
  const width = isWide ? 'max-w-2xl' : 'max-w-md';

  return (
    <div className="min-h-dvh bg-background px-4 py-6">
      {toggle ? <div className={cn('mx-auto flex w-full justify-end', width)}>{toggle}</div> : null}
      <main className={cn('mx-auto w-full pt-8', width)}>
        <div className={cn('card flex w-full flex-col gap-6', isWide && 'p-4 xs:p-6 sm:p-8')}>
          <div
            className={cn(
              'flex',
              headerAction ? 'items-center justify-between gap-4' : 'justify-center',
            )}
          >
            {logo}
            {headerAction}
          </div>
          {children}
        </div>
      </main>
    </div>
  );
}
