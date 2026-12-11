import type { ReactNode } from 'react';

export type AuthFrameProps = { logo: ReactNode; toggle?: ReactNode; children: ReactNode };

export function AuthFrame({ logo, toggle, children }: AuthFrameProps) {
  return (
    <div className="min-h-dvh bg-background px-4 py-6">
      {toggle ? <div className="mx-auto flex w-full max-w-md justify-end">{toggle}</div> : null}
      <main className="mx-auto w-full max-w-md pt-8">
        <div className="card flex w-full flex-col gap-6">
          <div className="flex justify-center">{logo}</div>
          {children}
        </div>
      </main>
    </div>
  );
}
